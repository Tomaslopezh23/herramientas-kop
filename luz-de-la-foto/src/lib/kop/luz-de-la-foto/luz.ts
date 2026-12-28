// src/lib/kop/luz-de-la-foto/luz.ts — hk9 · Una foto sin HDR y con otra luz, y una foto derecha.
import { cabe, conHueco, cx, liso, lz, nom, suelta, type Foto } from "../fotos";
import { aBlob } from "../lienzo";

/** ¿Trae mapa de brillo HDR? Solo se puede decir de un JPG: una HEIC lo pierde al abrirse, así que de ella no se dice nada (null). */
export async function traeHdr(f: Blob): Promise<boolean | null> {
  const b = await f.slice(0, 3_000_000).arrayBuffer(), u = new Uint8Array(b, 0, Math.min(2, b.byteLength));
  if (u[0] !== 0xff || u[1] !== 0xd8) return null;
  return /hdrgm:Version|urn:iso:std:iso:ts:21496|HDRGainMap/i.test(new TextDecoder("latin1").decode(b));
}
/** Cuánta luz tiene la foto y cuánto conviene moverla: poco, y nada si ya está bien. */
export function medirLuz(a: Foto): { media: number; quemado: number; sugerida: number } {
  const m = cabe(a.w, a.h, 400 / Math.max(a.w, a.h)), c = lz(m.w, m.h), x = cx(c);
  liso(x, c.width, c.height, "#fff");
  x.drawImage(a.img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data, n = d.length / 4;
  suelta(c);
  let s = 0, q = 0;
  for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; if (l > 250) q++; }
  const media = s / n / 255, v = media < 0.36 ? Math.min(0.6, (0.42 - media) * 2.2) : media > 0.68 ? -Math.min(0.45, (media - 0.6) * 1.6) : 0;
  return { media, quemado: q / n, sugerida: Math.round(v * 100) / 100 };
}
/** Dibuja la foto con la luz corregida. `v` de -1 (más oscura) a 1 (más clara). */
export function pintarLuz(c: HTMLCanvasElement, a: Foto, v: number) {
  const x = cx(c, { colorSpace: "srgb" });
  liso(x, c.width, c.height, "#fff");
  x.drawImage(a.img, 0, 0, c.width, c.height);
  if (!v) return;
  const g = Math.pow(2, -v), T = new Uint8ClampedArray(256), I = x.getImageData(0, 0, c.width, c.height), d = I.data;
  for (let i = 0; i < 256; i++) T[i] = Math.round(255 * Math.pow(i / 255, g));
  for (let i = 0; i < d.length; i += 4) { d[i] = T[d[i]]; d[i + 1] = T[d[i + 1]]; d[i + 2] = T[d[i + 2]]; }
  x.putImageData(I, 0, 0);
}
export interface OpcionesLuz { luz?: number; auto?: boolean; /** Infinity: la medida original (hasta lo que aguanta el celular). */ ancho?: number }
export async function luz(a: Foto, { luz: v = 0, auto = false, ancho = 1080 }: OpcionesLuz = {}) {
  const r = medirLuz(a), m = cabe(a.w, a.h, ancho / a.w), c = lz(m.w, m.h);
  if (auto) v = r.sugerida;
  try {
    pintarLuz(c, a, v);
    return { w: c.width, h: c.height, blob: await aBlob(c, "image/jpeg", 0.92), luz: v, media: r.media, quemado: r.quemado, teniaHdr: await traeHdr(a.f), nombre: nom(a.f, "-lista.jpg") };
  } finally { suelta(c); }
}

export interface OpcionesGiro { /** 0, 90, 180 o 270, hacia la derecha. */ giro?: number; /** De -15 a 15 grados. */ angulo?: number }
/** Las medidas que quedan después de girar y de quitar los bordes vacíos. */
export function medidaGirada(w: number, h: number, { giro = 0, angulo = 0 }: OpcionesGiro) {
  let W = giro % 180 ? h : w, H = giro % 180 ? w : h;
  if (angulo) { const t = (angulo * Math.PI) / 180, s = Math.abs(Math.sin(t)), c = Math.abs(Math.cos(t)), k = Math.min(W / (W * c + H * s), H / (W * s + H * c)); W *= k; H *= k; }
  return { w: W, h: H };
}
/** Dibuja la foto ya derecha, llenando el lienzo. `e`: cuánto se encoge. */
export function pintarGiro(x: CanvasRenderingContext2D, a: Foto, { giro = 0, angulo = 0 }: OpcionesGiro, W: number, H: number, e: number) {
  x.save();
  x.translate(W / 2, H / 2);
  x.rotate(((angulo + giro) * Math.PI) / 180);
  x.drawImage(a.img, (-a.w * e) / 2, (-a.h * e) / 2, a.w * e, a.h * e);
  x.restore();
}
/** Aplica el giro que traía anotado y, si se pide, un cuarto de vuelta o un ángulo corto. Con partes transparentes sale en PNG; lo demás, en JPG. */
export async function enderezar(a: Foto, o: OpcionesGiro = {}) {
  const giro = (((o.giro ?? 0) % 360) + 360) % 360, m = cabe(a.w, a.h), e = m.w / a.w, r = medidaGirada(m.w, m.h, { giro, angulo: o.angulo }), c = lz(Math.floor(r.w + 1e-6), Math.floor(r.h + 1e-6)), x = cx(c);
  try {
    pintarGiro(x, a, { giro, angulo: o.angulo }, c.width, c.height, e);
    const png = conHueco(a.f) && huecos(c);
    if (!png && conHueco(a.f)) { x.globalCompositeOperation = "destination-over"; liso(x, c.width, c.height, "#fff"); }
    return { w: c.width, h: c.height, blob: await aBlob(c, png ? "image/png" : "image/jpeg", 0.95), nombre: nom(a.f, png ? "-derecha.png" : "-derecha.jpg") };
  } finally { suelta(c); }
}
/** ¿Tiene partes transparentes de verdad? */
export function huecos(c: HTMLCanvasElement): boolean {
  const m = lz(64, 64), x = cx(m);
  x.drawImage(c, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data;
  suelta(m);
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}
