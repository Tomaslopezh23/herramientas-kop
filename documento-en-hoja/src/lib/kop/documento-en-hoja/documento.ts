// src/lib/kop/documento-en-hoja/documento.ts — hk9 · Los dos lados de una cédula en una hoja, a medida real.
//
// Encontrar las esquinas, enderezar la foto y ponerla en el PDF. Las esquinas van en fracciones de la foto, siempre en el orden
// [arriba-izquierda, arriba-derecha, abajo-derecha, abajo-izquierda].

import { apuntar } from "../rastro";
import { fallar } from "../fallo";
import { cabe, cx, lz, suelta, type Foto } from "../fotos";
import { aBlob } from "../lienzo";
import { cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

export type Punto = [number, number];
export type Cuatro = [Punto, Punto, Punto, Punto];
/** En milímetros, ISO/IEC 7810 ID-1: cédula, INE, DNI y licencias de ese tamaño. */
export const TARJETA: [number, number] = [85.6, 53.98];
const PT = 72 / 25.4;
export const HOJAS = { carta: [612, 792], a4: [595.28, 841.89], oficio: [612, 936] } as const;
export type Hoja = keyof typeof HOJAS;

/** Busca las cuatro esquinas del documento sobre un fondo parejo. Si no está claro, null: las pone la persona. */
export function esquinas(a: Foto): Cuatro | null {
  const e = 400 / Math.max(a.w, a.h), c = lz(a.w * e, a.h * e), x = cx(c), W = c.width, H = c.height;
  x.drawImage(a.img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  suelta(c);
  const bor: number[] = [];
  for (let i = 0; i < W; i += 2) bor.push(i, (H - 1) * W + i, W + i);
  for (let j = 0; j < H; j += 2) bor.push(j * W, j * W + W - 1);
  const med = (k: number) => { const v = bor.map((i) => d[i * 4 + k]).sort((p, q) => p - q); return v[v.length >> 1]; }, f = [med(0), med(1), med(2)];
  const dist = (i: number) => Math.hypot(d[i * 4] - f[0], d[i * 4 + 1] - f[1], d[i * 4 + 2] - f[2]);
  const db = bor.map(dist).sort((p, q) => p - q), ruido = db[Math.floor(db.length * 0.9)];
  if (ruido > 45) return null;
  const u = Math.max(28, ruido * 1.8), M = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) M[i] = dist(i) > u ? 1 : 0;
  // La mancha más grande.
  const V = new Int32Array(W * H), pila = new Int32Array(W * H);
  let mejor = 0, cual = 0, id = 0;
  for (let i = 0; i < W * H; i++) if (M[i] && !V[i]) {
    id++;
    let n = 0, t = 0;
    pila[t++] = i; V[i] = id;
    while (t) { const q = pila[--t]; n++; const px = q % W; for (const r of [px ? q - 1 : -1, px < W - 1 ? q + 1 : -1, q - W, q + W]) if (r >= 0 && r < W * H && M[r] && !V[r]) { V[r] = id; pila[t++] = r; } }
    if (n > mejor) { mejor = n; cual = id; }
  }
  if (mejor < W * H * 0.08) return null;
  // Los puntos más lejanos en 32 direcciones; de ahí, el cuadrilátero de mayor área.
  const ext: Punto[] = [];
  for (let k = 0; k < 32; k++) {
    const t = (k * Math.PI) / 16, co = Math.cos(t), se = Math.sin(t);
    let m = -1e9, q = 0;
    for (let i = 0; i < W * H; i++) if (V[i] === cual) { const v = (i % W) * co + ((i / W) | 0) * se; if (v > m) { m = v; q = i; } }
    ext.push([q % W, (q / W) | 0]);
  }
  const P = ext.filter((p, i) => ext.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) === i), n = P.length;
  const cr = (a: Punto, b: Punto, c: Punto) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let ar = 0, Q: Punto[] | null = null;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) for (let l = k + 1; l < n; l++) { const s = Math.abs(cr(P[i], P[j], P[k])) + Math.abs(cr(P[i], P[k], P[l])); if (s > ar) { ar = s; Q = [P[i], P[j], P[k], P[l]]; } }
  if (!Q || mejor / (ar / 2) < 0.75 || mejor / (ar / 2) > 1.25) return null;
  const s = [...Q].sort((p, q) => p[0] + p[1] - q[0] - q[1]), [r1, r2] = [s[1], s[2]].sort((p, q) => q[0] - p[0]);
  return [s[0], r1, s[3], r2].map(([p, q]): Punto => [p / W, q / H]) as Cuatro;
}
/** El marco de partida cuando no se encuentran: el 80 % del centro. */
export const MARCO: Cuatro = [[0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]];
/** ¿El cuadrilátero tiene forma (no cruzado ni aplastado)? */
export function valido(q: Cuatro): boolean {
  let s = 0, area = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-4) return false;
    s += Math.sign(z);
    area += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) === 4 && Math.abs(area / 2) > 0.02;
}

/** Endereza el cuadrilátero a una tarjeta plana, acostada. */
export function aplanar(a: Foto, q: Cuatro, { ancho = 1400, alReves = false }: { ancho?: number; alReves?: boolean } = {}): HTMLCanvasElement {
  if (!valido(q)) fallar("esquinas_malas");
  const P = q.map(([x, y]): Punto => [x * a.w, y * a.h]), l = (i: number, j: number) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  let R = l(0, 3) + l(1, 2) > l(0, 1) + l(3, 2) ? [P[3], P[0], P[1], P[2]] : P;
  if (alReves) R = [R[2], R[3], R[0], R[1]];
  const W = ancho, H = Math.round((ancho * TARJETA[1]) / TARJETA[0]), [p0, p1, p2, p3] = R;
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1], D = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(D) < 1) fallar("esquinas_malas");
  const g = (dx3 * dy2 - dx2 * dy3) / D, h = (dx1 * dy3 - dx3 * dy1) / D, A = p1[0] - p0[0] + g * p1[0], B = p3[0] - p0[0] + h * p3[0], E = p1[1] - p0[1] + g * p1[1], F = p3[1] - p0[1] + h * p3[1];
  const m = cabe(a.w, a.h, 3000 / Math.max(a.w, a.h)), s = lz(m.w, m.h), sx = cx(s);
  sx.drawImage(a.img, 0, 0, s.width, s.height);
  const sw = s.width, sh = s.height, ex = sw / a.w, ey = sh / a.h, sd = sx.getImageData(0, 0, sw, sh).data;
  suelta(s);
  const c = lz(W, H), x = cx(c), O = x.createImageData(W, H), o = O.data;
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const U = (u + 0.5) / W, Vv = (v + 0.5) / H, z = g * U + h * Vv + 1;
    const px = Math.min(sw - 1.001, Math.max(0, ((A * U + B * Vv + p0[0]) / z) * ex - 0.5)), py = Math.min(sh - 1.001, Math.max(0, ((E * U + F * Vv + p0[1]) / z) * ey - 0.5));
    const ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, i = (iy * sw + ix) * 4, k = (v * W + u) * 4;
    for (let n = 0; n < 3; n++) o[k + n] = (sd[i + n] * (1 - fx) + sd[i + 4 + n] * fx) * (1 - fy) + (sd[i + sw * 4 + n] * (1 - fx) + sd[i + sw * 4 + 4 + n] * fx) * fy;
    o[k + 3] = 255;
  }
  x.putImageData(O, 0, 0);
  return c;
}

export function aGris(c: HTMLCanvasElement) {
  const x = cx(c), q = x.getImageData(0, 0, c.width, c.height), v = q.data;
  for (let k = 0; k < v.length; k += 4) v[k] = v[k + 1] = v[k + 2] = 0.3 * v[k] + 0.59 * v[k + 1] + 0.11 * v[k + 2];
  x.putImageData(q, 0, 0);
}
export interface OpcionesHoja { escala?: 100 | 150 | 200; hoja?: Hoja; bn?: boolean }
/** Los rectángulos en puntos, desde abajo a la izquierda. */
export function lugares(cuantos: number, { escala = 150, hoja = "carta" }: OpcionesHoja) {
  if (cuantos < 1 || cuantos > 2) fallar("cantidad");
  const [W, H] = HOJAS[hoja] ?? fallar("opcion_mala"), w = (TARJETA[0] * PT * escala) / 100, h = (TARJETA[1] * PT * escala) / 100;
  if (w > W - 20 || 2 * h + 30 > H) fallar("no_cabe");
  const g = Math.min(40, (H - 2 * h) / 3), T = cuantos * h + (cuantos - 1) * g;
  return { W, H, w, h, y: Array.from({ length: cuantos }, (_, i) => H - (H - T) / 2 - (i + 1) * h - i * g), x: (W - w) / 2 };
}
/** Los lados (lienzos ya aplanados) en una hoja, a tamaño real × escala. Suelta cada lienzo al usarlo. */
export async function documentoEnHoja(lados: HTMLCanvasElement[], o: OpcionesHoja = {}) {
  const r = lugares(lados.length, o), { PDFDocument, rgb } = await cargarPdfLib(), d = await PDFDocument.create(), p = d.addPage([r.W, r.H]);
  for (const [i, c] of lados.entries()) {
    if (o.bn) aGris(c);
    const im = await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.92)).arrayBuffer()), en = { x: r.x, y: r.y[i], width: r.w, height: r.h };
    suelta(c);
    p.drawImage(im, en);
    p.drawRectangle({ ...en, borderColor: rgb(0.75, 0.75, 0.75), borderWidth: 0.4 });
  }
  return { blob: await guardarPdf(d), anchoMm: r.w / PT, altoMm: r.h / PT, paginas: 1, nombre: "documento.pdf" };
}
/** Vuelve a abrir el PDF y mide el rectángulo donde se dibujó cada lado, en milímetros. */
export async function medirHoja(b: Blob): Promise<{ paginas: number; lados: [number, number][] } | null> {
  const { PDFDocument, PDFArray, PDFRawStream, decodePDFRawStream } = await cargarPdfLib();
  try {
    const d = await PDFDocument.load(await b.arrayBuffer()), c = d.getPage(0).node.Contents(), partes = c instanceof PDFArray ? c.asArray().map((x) => d.context.lookup(x)) : [c];
    const t = partes.map((s) => (s instanceof PDFRawStream ? new TextDecoder("latin1").decode(decodePDFRawStream(s).decode()) : s ? new TextDecoder("latin1").decode((s as unknown as { getContents(): Uint8Array }).getContents()) : "")).join("\n");
    // pdf-lib escribe cada imagen como: mover · girar · escalar «w 0 0 h 0 0 cm» · dibujar «/Image… Do».
    const lados = [...t.matchAll(/([\d.]+) 0 0 ([\d.]+) 0 0 cm\s+(?:1 0 0 1 0 0 cm\s+)?\/\S+ Do/g)].map((m): [number, number] => [Number(m[1]) / PT, Number(m[2]) / PT]);
    return { paginas: d.getPageCount(), lados };
  } catch (e_) { apuntar(e_); return null; }
}
