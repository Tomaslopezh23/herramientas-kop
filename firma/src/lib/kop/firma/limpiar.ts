// src/lib/kop/firma/limpiar.ts — hk10 · La firma en papel → la firma sola, y un JPG entre dos pesos.
//
// Cada punto se compara con el papel que tiene ALREDEDOR, no con un blanco fijo: así una sombra, una hoja amarilla o la luz de una
// lámpara no manchan. Lo que toca mucho el borde (la mesa, un dedo) y las motas se descartan. Lanza Fallo con su código.

import { fallar } from "../fallo";
import { cx, lz, nom, suelta, type Foto } from "../fotos";
import { aBlob } from "../lienzo";

export interface Limpieza { /** «original» o un color #rrggbb. */ tinta?: string; /** 0 a 1: cuánto se exige para ser tinta. */ limpieza?: number }
export interface Limpia { blob: Blob; lienzo: HTMLCanvasElement; w: number; h: number; nombre: string }
interface Mancha { n: number; x0: number; x1: number; y0: number; y1: number; borde: number }

const mediana = (v: number[], parte: number) => { v.sort((a, b) => a - b); return v[Math.floor(v.length * parte)]; };

/** La foto de una firma en papel → un lienzo sin fondo, recortado a los trazos. */
export async function firmaSinFondo(a: Foto, { tinta = "original", limpieza = 0.6 }: Limpieza = {}, { ancho = 1600, margen = 0.04 } = {}): Promise<Limpia> {
  const e = Math.min(1, ancho / Math.max(a.w, a.h)), c = lz(Math.max(1, a.w * e), Math.max(1, a.h * e)), x = cx(c, { willReadFrequently: true }), W = c.width, H = c.height, N = W * H;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, W, H);
  x.drawImage(a.img, 0, 0, W, H);
  const I = x.getImageData(0, 0, W, H), d = I.data, L = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];

  // El papel: el percentil 85 de cada cuadro, suavizado con sus vecinos.
  const T = Math.max(12, Math.round(Math.max(W, H) / 40)), gw = Math.ceil(W / T), gh = Math.ceil(H / T), G = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const v: number[] = [];
    for (let y = gy * T; y < Math.min(H, gy * T + T); y += 2) for (let q = gx * T; q < Math.min(W, gx * T + T); q += 2) v.push(L[y * W + q]);
    G[gy * gw + gx] = mediana(v, 0.85);
  }
  // La mesa o un fondo oscuro no son papel: el papel nunca baja de un tercio de lo más claro.
  const og = Float32Array.from(G).sort(), piso = og[Math.floor(og.length * 0.9)] * 0.35;
  const S = G.map((_, i) => {
    const px = i % gw, py = (i / gw) | 0, v: number[] = [];
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const u = px + k, w = py + j; if (u >= 0 && w >= 0 && u < gw && w < gh) v.push(G[w * gw + u]); }
    return Math.max(piso, mediana(v, 0.7));
  });
  const papel = (px: number, py: number) => {
    const u = Math.min(gw - 1, Math.max(0, px / T - 0.5)), v = Math.min(gh - 1, Math.max(0, py / T - 0.5)), i = u | 0, j = v | 0, fu = u - i, fv = v - j, i1 = Math.min(gw - 1, i + 1), j1 = Math.min(gh - 1, j + 1);
    return (S[j * gw + i] * (1 - fu) + S[j * gw + i1] * fu) * (1 - fv) + (S[j1 * gw + i] * (1 - fu) + S[j1 * gw + i1] * fu) * fv;
  };
  const corte = 0.93 - 0.2 * limpieza, lleno = corte - 0.25, A = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const i = y * W + q; A[i] = Math.min(1, Math.max(0, (corte - L[i] / Math.max(20, papel(q, y))) / (corte - lleno))); }

  // Las manchas, una por una: cuánto miden y cuánto tocan el borde.
  const V = new Int32Array(N), pila = new Int32Array(N), M: (Mancha | null)[] = [null];
  for (let i = 0; i < N; i++) {
    if (A[i] <= 0.35 || V[i]) continue;
    const id = M.length, m: Mancha = { n: 0, x0: W, x1: 0, y0: H, y1: 0, borde: 0 };
    let t = 0;
    pila[t++] = i;
    V[i] = id;
    while (t) {
      const p = pila[--t], px = p % W, py = (p / W) | 0;
      m.n++;
      if (px < m.x0) m.x0 = px;
      if (px > m.x1) m.x1 = px;
      if (py < m.y0) m.y0 = py;
      if (py > m.y1) m.y1 = py;
      if (!px || !py || px === W - 1 || py === H - 1) m.borde++;
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const u = px + k, w = py + j, r = w * W + u; if (u >= 0 && w >= 0 && u < W && w < H && A[r] > 0.35 && !V[r]) { V[r] = id; pila[t++] = r; } }
    }
    M.push(m);
  }
  const vale = M.map((m) => !!m && !(m.borde > 0.02 * (W + H))), mayor = M.reduce((s, m, i) => (m && vale[i] ? Math.max(s, m.n) : s), 0);
  if (mayor < N * 0.0004) { suelta(c); fallar("sin_firma"); }
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  M.forEach((m, i) => {
    if (m && m.n < Math.max(6, mayor * 0.006)) vale[i] = false;
    if (m && vale[i]) { x0 = Math.min(x0, m.x0); x1 = Math.max(x1, m.x1); y0 = Math.min(y0, m.y0); y1 = Math.max(y1, m.y1); }
  });
  const cerca = (i: number) => {
    if (V[i]) return vale[V[i]];
    const px = i % W, py = (i / W) | 0;
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const u = px + k, w = py + j; if (u >= 0 && w >= 0 && u < W && w < H) { const r = V[w * W + u]; if (r && vale[r]) return true; } }
    return false;
  };
  const fijo = tinta === "original" ? null : [1, 3, 5].map((k) => parseInt(tinta.slice(k, k + 2), 16));
  for (let i = 0; i < N; i++) {
    const al = A[i] > 0.02 && cerca(i) ? A[i] : 0, k = i * 4;
    if (al && fijo) for (let n = 0; n < 3; n++) d[k + n] = fijo[n];
    // Sin el papel que se le mezcla en el borde del trazo.
    else if (al) { const p = papel(i % W, (i / W) | 0); for (let n = 0; n < 3; n++) d[k + n] = Math.max(0, Math.min(255, (d[k + n] - p * (1 - al)) / al)); }
    d[k + 3] = Math.round(al * 255);
  }
  x.putImageData(I, 0, 0);
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * margen) + 2, sx = Math.max(0, x0 - m), sy = Math.max(0, y0 - m), sw = Math.min(W, x1 + m + 1) - sx, sh = Math.min(H, y1 + m + 1) - sy, o = lz(sw, sh);
  cx(o).drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
  suelta(c);
  return { blob: await aBlob(o, "image/png"), lienzo: o, w: sw, h: sh, nombre: nom(a.f, "-sin-fondo.png") };
}

export interface Rango { /** En bytes. */ min?: number; max: number; w?: number; h?: number }
/** Un JPG entre `min` y `max` bytes. Con `w` y `h`, a esa medida exacta, completa sobre blanco. */
export async function entrePesos(fuente: { img: CanvasImageSource; w: number; h: number }, { min = 0, max, w, h }: Rango): Promise<{ blob: Blob; w: number; h: number }> {
  if (!(max >= 2000) || min >= max) fallar("opcion_mala");
  const fija = !!(w && h);
  const pintar = (k: number) => {
    const c = lz(Math.max(1, fija ? w! : fuente.w * k), Math.max(1, fija ? h! : fuente.h * k)), x = cx(c), s = Math.min(c.width / fuente.w, c.height / fuente.h), dw = fuente.w * s, dh = fuente.h * s;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fuente.img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    return c;
  };
  const jpg = (c: HTMLCanvasElement, q: number) => aBlob(c, "image/jpeg", q);
  let e = fija ? 1 : Math.min(1, 1200 / fuente.w), agrandada = false;
  for (let v = 0; v < 24; v++) {
    const c = pintar(e), cw = c.width, ch = c.height;
    let b = await jpg(c, 1);
    if (b.size > max) {
      let lo = 0.3, hi = 1;
      b = await jpg(c, lo);
      if (b.size <= max) for (let k = 0; k < 7; k++) { const q = (lo + hi) / 2, t = await jpg(c, q); if (t.size <= max) { b = t; lo = q; } else hi = q; }
    }
    suelta(c);
    if (b.size > max) {
      if (fija) fallar("no_baja_mas");
      e *= Math.max(0.5, Math.min(0.9, Math.sqrt(max / b.size)));
      if (fuente.w * e < 60) fallar("no_baja_mas");
      continue;
    }
    if (b.size < min) {
      // Primero, un poco más grande; si no cae en el rango, un comentario dentro del archivo.
      if (!fija && !agrandada && fuente.w * e < 1600) {
        agrandada = true;
        const t = pintar(e * Math.min(2.5, Math.sqrt((min / b.size) * 1.3))), g = await jpg(t, 1), r = { blob: g, w: t.width, h: t.height };
        suelta(t);
        if (g.size >= min && g.size <= max) return r;
      }
      b = await rellenarJpg(b, Math.min(max, min + 200));
      if (b.size > max || b.size < min) fallar("no_baja_mas");
    }
    return { blob: b, w: cw, h: ch };
  }
  return fallar("no_baja_mas");
}

/** Un JPG muy liviano llega al mínimo con comentarios de espacios: la imagen no cambia. Van después de la cabecera JFIF, que tiene que ir primero. */
async function rellenarJpg(b: Blob, meta: number): Promise<Blob> {
  const u = new Uint8Array(await b.arrayBuffer()), en = u[2] === 0xff && u[3] === 0xe0 ? 4 + ((u[4] << 8) | u[5]) : 2, t: Uint8Array[] = [];
  for (let r = meta - u.length; r > 0; r -= 65000) {
    const n = Math.min(65000, Math.max(4, r)), s = new Uint8Array(n).fill(32);
    s.set([0xff, 0xfe, (n - 2) >> 8, (n - 2) & 255]);
    t.push(s);
  }
  return new Blob([u.subarray(0, en), ...t, u.subarray(en)] as BlobPart[], { type: "image/jpeg" });
}
