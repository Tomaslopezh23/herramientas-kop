// src/lib/kop/mirar-fotos/mirar.ts — hk9 · Mirar fotos sin cambiarlas: dónde se lee un texto, sobre qué fondos se ve un logo, qué
// cambió entre dos, cuál gusta más y cuáles no cumplen. Nada de aquí reconoce personas ni juzga si una foto es buena.
import { codigoDe } from "../fallo";
import { abrir, cx, liso, lz, medida, suelta, textoEnCaja, type Foto } from "../fotos";
import { aBlob } from "../lienzo";

const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contraste = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const rgbDe = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

// ── Texto sobre la foto ─────────────────────────────────────────────────────
export interface Zona { x: number; y: number; w: number; h: number; color: string; contraste: number; placa: boolean }
/** Dónde se lee mejor un texto. Usa el PEOR 5 % de cada zona, no el promedio: con el promedio se cuela una letra ilegible. */
export function zonasTexto(a: Foto, { alto = 0.2, ancho = 0.8, colores = ["#ffffff", "#111111"] }: { alto?: number; ancho?: number; colores?: string[] } = {}): Zona[] {
  const W = 120, H = Math.max(20, Math.round((120 * a.h) / a.w)), c = lz(W, H), x = cx(c);
  liso(x, W, H, "#fff");
  x.drawImage(a.img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  suelta(c);
  const L = Array.from({ length: W * H }, (_, i) => lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])), C = colores.map((k): [string, number] => [k, lum(...rgbDe(k))]), zw = Math.round(W * ancho), zh = Math.max(1, Math.round(H * alto)), r: Zona[] = [];
  for (let k = 0; k <= 8; k++) for (const px of [0, 0.5, 1]) {
    const x0 = Math.round((W - zw) * px), y0 = Math.round(((H - zh) * k) / 8), v: number[] = [];
    for (let j = 0; j < zh; j++) for (let i = 0; i < zw; i++) v.push(L[(y0 + j) * W + x0 + i]);
    for (const [color, l] of C) { const q = v.map((m) => contraste(m, l)).sort((m, n) => m - n), peor = q[Math.floor(q.length * 0.05)]; r.push({ x: x0 / W, y: y0 / H, w: ancho, h: alto, color, contraste: Math.round(peor * 10) / 10, placa: peor < 3 }); }
  }
  r.sort((m, n) => n.contraste - m.contraste);
  const o: Zona[] = [];
  for (const z of r) if (!o.some((q) => Math.abs(q.y - z.y) < alto * 0.8 && Math.abs(q.x - z.x) < 0.3)) { o.push(z); if (o.length === 3) break; }
  return o;
}
/** El color de la placa que hace leer mejor esa letra. */
export const placaPara = (color: string) => (lum(...rgbDe(color)) > 0.4 ? "rgba(17,17,17,.72)" : "rgba(255,255,255,.82)");
/** La foto con el texto de prueba en su zona, en W×H. */
export function pintarTexto(x: CanvasRenderingContext2D, a: Foto, W: number, H: number, z: Zona, texto: string, placa = z.placa) {
  liso(x, W, H, "#fff");
  x.drawImage(a.img, 0, 0, W, H);
  if (texto.trim()) textoEnCaja(x, texto, z.x * W, z.y * H, z.w * W, z.h * H, { color: z.color, placa: placa ? placaPara(z.color) : null, max: Math.min(W, H) * 0.14, min: Math.max(8, Math.min(W, H) * 0.02) });
}

// ── Logo sobre fondos ───────────────────────────────────────────────────────
export const FONDOS = ["#ffffff", "#111111", "#F3E8DC", "#D9480F", "#1D4ED8"];
export interface Prueba { fondo: string | Foto; seVe: number; url: string }
const S = 300;
/** Un logo sobre varios fondos (colores o fotos). `seVe`: el porcentaje del dibujo que se distingue de lo que tiene detrás. */
export function logoSobre(a: Foto, fondos: (string | Foto)[] = FONDOS): { transparente: boolean; resultados: Prueba[] } {
  const e = Math.min((S - 80) / a.w, (S - 80) / a.h), w = a.w * e, h = a.h * e, X = (S - w) / 2, Y = (S - h) / 2, c = lz(S, S), x = cx(c);
  x.drawImage(a.img, X, Y, w, h);
  const D = x.getImageData(0, 0, S, S).data;
  suelta(c);
  let op = 0;
  for (let i = 3; i < D.length; i += 4) if (D[i] > 25) op++;
  const resultados = fondos.map((f): Prueba => {
    const g = lz(S, S), y = cx(g);
    if (typeof f === "string") liso(y, S, S, f);
    else { const k = Math.max(S / f.w, S / f.h); liso(y, S, S, "#fff"); y.drawImage(f.img, (S - f.w * k) / 2, (S - f.h * k) / 2, f.w * k, f.h * k); }
    const F = y.getImageData(0, 0, S, S).data;
    y.drawImage(a.img, X, Y, w, h);
    const P = y.getImageData(0, 0, S, S).data;
    let ok = 0;
    for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 25 && (contraste(lum(P[i], P[i + 1], P[i + 2]), lum(F[i], F[i + 1], F[i + 2])) >= 1.6 || Math.hypot(P[i] - F[i], P[i + 1] - F[i + 1], P[i + 2] - F[i + 2]) > 90)) ok++;
    const r = { fondo: f, seVe: op ? Math.round((100 * ok) / op) : 0, url: g.toDataURL("image/png") };
    suelta(g);
    return r;
  });
  return { transparente: op < Math.round(w) * Math.round(h) * 0.985, resultados };
}
/** Todas las pruebas en una sola imagen, con su porcentaje. */
export async function hojaDeLogo(a: Foto, fondos: (string | Foto)[], textos: { titulo: string; dice: (seVe: number) => string }): Promise<Blob> {
  const { resultados } = logoSobre(a, fondos), col = 3, m = 40, t = 360, cab = 110, fil = Math.ceil(resultados.length / col), c = lz(m + col * (t + m), cab + fil * (t + 90)), x = cx(c);
  try {
    liso(x, c.width, c.height, "#ffffff");
    textoEnCaja(x, textos.titulo, m - 20, 20, c.width - 2 * m, 70, { color: "#1b1b1f", max: 44, al: "left" });
    for (const [i, r] of resultados.entries()) {
      const px = m + (i % col) * (t + m), py = cab + Math.floor(i / col) * (t + 90), im = new Image();
      im.src = r.url;
      await im.decode();
      x.drawImage(im, px, py, t, t);
      x.strokeStyle = "#d4d4d8"; x.lineWidth = 2; x.strokeRect(px, py, t, t);
      textoEnCaja(x, textos.dice(r.seVe) + (typeof r.fondo === "string" ? ` · ${r.fondo}` : ""), px, py + t + 10, t, 40, { color: "#1b1b1f", max: 26, min: 14, peso: 600 });
    }
    return await aBlob(c, "image/png");
  } finally { suelta(c); }
}

// ── Comparar dos ────────────────────────────────────────────────────────────
export interface Cambio { x: number; y: number; w: number; h: number; cuanto: number }
const huella = async (f: Blob) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))].join();
/** Medidas, peso y dónde cambian. Alinea solo el tamaño; no dice por qué ni reconoce personas. */
export async function comparar(a: Foto, b: Foto) {
  const ra = a.w / a.h, igualForma = Math.abs(ra / (b.w / b.h) - 1) < 0.01, W = ra >= 1 ? 480 : Math.max(16, Math.round(480 * ra)), H = Math.max(16, Math.round(W / ra));
  const dib = (f: Foto) => { const c = lz(W, H), x = cx(c); liso(x, W, H, "#fff"); x.drawImage(f.img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; suelta(c); return d; };
  const identicas = a.f.size === b.f.size && (await huella(a.f)) === (await huella(b.f)), zonas: Cambio[] = [];
  let cambio = 0;
  if (igualForma && !identicas) {
    const A = dib(a), B = dib(b), T = 16, gw = Math.ceil(W / T), gh = Math.ceil(H / T), G = new Float32Array(gw * gh), K = new Float32Array(gw * gh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, g = ((y / T) | 0) * gw + ((x / T) | 0); G[g] += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); K[g] += 3; }
    const v = Array.from(G, (s, i) => s / K[i]), o = [...v].sort((p, q) => p - q), u = Math.max(12, o[o.length >> 1] * 3 + 6);
    v.forEach((s, i) => { if (s > u) { const x = ((i % gw) * T) / W, y = (((i / gw) | 0) * T) / H; zonas.push({ x, y, w: Math.min(T / W, 1 - x), h: Math.min(T / H, 1 - y), cuanto: Math.round(s) }); } });
    cambio = zonas.length / v.length;
  }
  const inf = (f: Foto) => ({ w: f.real.w, h: f.real.h, bytes: f.f.size, mp: Math.round((f.real.w * f.real.h) / 1e5) / 10 });
  return { a: inf(a), b: inf(b), identicas, igualForma, zonas, cambio, menosPuntos: Math.round(100 * (1 - Math.min(1, (b.real.w * b.real.h) / (a.real.w * a.real.h)))) };
}
/** Los cuadros que se tocan, juntos en un solo recuadro: es lo que se cuenta y se dibuja. */
export function juntarZonas(z: Cambio[]): Cambio[] {
  const r = z.map((q) => ({ ...q })), toca = (a: Cambio, b: Cambio) => a.x <= b.x + b.w + 1e-3 && b.x <= a.x + a.w + 1e-3 && a.y <= b.y + b.h + 1e-3 && b.y <= a.y + a.h + 1e-3;
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (toca(r[i], r[j])) {
    const a = r[i], b = r[j], x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    r[i] = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y, cuanto: Math.max(a.cuanto, b.cuanto) };
    r.splice(j, 1);
    j = i; // creció: se mira otra vez contra las demás
  }
  return r;
}

// ── Torneo ──────────────────────────────────────────────────────────────────
export type Gana = "a" | "b" | "empate";
/** De a dos, por inserción binaria: 10 fotos son unas 25 preguntas y no 45. Cambia de lado una de cada dos veces. */
export async function torneo<T>(ids: T[], elegir: (a: T, b: T) => Promise<Gana> | Gana): Promise<{ puestos: T[][]; preguntas: number }> {
  const o: T[][] = [];
  let preguntas = 0;
  for (const n of ids) {
    let lo = 0, hi = o.length, empate = false;
    while (lo < hi) {
      const m = (lo + hi) >> 1, alReves = ++preguntas % 2 === 0, r = await (alReves ? elegir(o[m][0], n) : elegir(n, o[m][0]));
      if (r === "empate") { o[m].push(n); empate = true; break; }
      if (r === (alReves ? "b" : "a")) hi = m; else lo = m + 1;
    }
    if (!empate) o.splice(lo, 0, [n]);
  }
  return { puestos: o, preguntas };
}
/** Cuántas preguntas faltan, a lo más: con `puestos` ya ordenados y `faltan` por entrar. */
export const cuantasFaltan = (puestos: number, faltan: number) => { let s = 0; for (let i = 0; i < faltan; i++) s += Math.ceil(Math.log2(puestos + i + 1)); return s; };

// ── Lote ────────────────────────────────────────────────────────────────────
export type Problema = "chica" | "otra_proporcion" | "transparente" | "pesada" | "repetida" | "danado" | "vacio" | "no_compatible" | "avif_no_compatible" | "imagen_grande" | "no_se_pudo";
/** Lo que se sabe de cada foto, sin juzgarla. Se mira una sola vez: cambiar el destino no la vuelve a abrir. */
export interface Ficha { nombre: string; w: number; h: number; bytes: number; transparente: boolean; huella: string; fallo?: Problema }
export interface Pide { prop?: string | null; /** ancho / alto, si es una medida propia */ razon?: number | null; minAncho?: number; minAlto?: number; maxBytes?: number }
export async function fichaDe(f: File): Promise<Ficha> {
  const r: Ficha = { nombre: f.name, w: 0, h: 0, bytes: f.size, transparente: false, huella: f.size ? await huella(f) : "" };
  try {
    const a = await abrir(f);
    r.w = a.w; r.h = a.h;
    if (/png|webp|gif|avif/i.test(f.type || f.name)) {
      const c = lz(40, 40), x = cx(c);
      x.drawImage(a.img, 0, 0, 40, 40);
      r.transparente = x.getImageData(0, 0, 40, 40).data.some((v, i) => i % 4 === 3 && v < 250);
      suelta(c);
    }
  } catch (e) { r.fallo = codigoDe<Problema>(e, "danado"); }
  return r;
}
const base = (s: string) => s.trim().toLowerCase().replace(/\.[a-z0-9]{2,5}$/, "");
export function revisarFichas(fs: Ficha[], { prop = null, razon = null, minAncho = 1080, minAlto = 0, maxBytes = 30e6 }: Pide = {}, esperados: string[] = []) {
  const quiere = prop ? medida(prop)[0] / medida(prop)[1] : razon, vistas = new Set<string>();
  const filas = fs.map((f) => {
    const p: Problema[] = [];
    if (f.fallo) p.push(f.fallo);
    else {
      if (f.w < minAncho || f.h < minAlto) p.push("chica");
      if (quiere && Math.abs(f.w / f.h / quiere - 1) > 0.01) p.push("otra_proporcion");
      if (f.transparente) p.push("transparente");
    }
    if (f.bytes > maxBytes) p.push("pesada");
    if (f.huella) { if (vistas.has(f.huella)) p.push("repetida"); else vistas.add(f.huella); }
    return { nombre: f.nombre, w: f.w, h: f.h, bytes: f.bytes, problemas: p };
  }), hay = new Set(fs.map((f) => base(f.nombre)));
  return { filas, faltan: esperados.map((e) => e.trim()).filter((e) => e && !hay.has(base(e))) };
}
/** El informe como tabla. Un nombre que empieza como fórmula no se ejecuta en Excel. */
export function aCsv(filas: (string | number)[][]): string {
  const c = (v: string | number) => { let s = String(v); if (typeof v === "string" && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return String.fromCharCode(0xfeff) + filas.map((f) => f.map(c).join(",")).join("\r\n");
}
