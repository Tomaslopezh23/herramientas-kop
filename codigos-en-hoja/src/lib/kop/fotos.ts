// src/lib/kop/fotos.ts — hk9 · Lo que comparten los motores que reciben fotos: abrirlas derechas, dibujarlas en un marco y
// escribir encima.
//
// Abrir: una HEIC pasa primero por su motor; todas, por el filtro que detecta imágenes cortadas (convertirImagen con soloMirar).
// La grande se abre UNA a la vez y no se guarda: 30 fotos de 12 megapíxeles abiertas no caben en un celular. Para las vistas en
// vivo queda una copia chica (miniDe): los dibujos trabajan en las medidas finales y la vista solo los encoge.

import { convertirImagen } from "./convertir-imagen/convertir";
import { Fallo, fallar } from "./fallo";
import { convertir as abrirHeic } from "./heic/convertir";
import { marcaHeif } from "./heic/exif";
import { TOPE, aBlob, abrirImagen, lienzo as crudo, soltarLienzo } from "./lienzo";
import type { Visto } from "./contrato";

export type CodigoFoto = "vacio" | "danado" | "imagen_grande" | "avif_no_compatible" | "no_compatible" | "no_se_pudo";
/** Una foto abierta. `w` y `h` son las de `img`; `real`, las del archivo (en una copia chica no son las mismas). */
export interface Foto { img: CanvasImageSource; w: number; h: number; f: File; real: { w: number; h: number } }
export interface Foco { fx?: number; fy?: number }

export const PROP: Record<string, [number, number]> = { "1:1": [1080, 1080], "4:5": [1080, 1350], "3:4": [1080, 1440], "9:16": [1080, 1920], "1.91:1": [1080, 566] };
export const medida = (p: string): [number, number] => PROP[p] ?? fallar("opcion_mala");

export const lz = (w: number, h: number): HTMLCanvasElement => { w = Math.round(w); h = Math.round(h); return w < 1 || h < 1 || w * h > TOPE ? fallar("imagen_grande") : crudo(w, h); };
export const suelta = (...cs: (HTMLCanvasElement | null | undefined)[]) => cs.forEach((c) => c && soltarLienzo(c));
export const cx = (c: HTMLCanvasElement, o?: CanvasRenderingContext2DSettings) => { const x = c.getContext("2d", o); if (!x) throw new Fallo("imagen_grande"); x.imageSmoothingQuality = "high"; return x; };
export const nom = (f: { name?: string } | null | undefined, fin: string) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;
export const limpiaNombre = (s: string) => s.replace(/[\\/:*?"<>|#&]/g, "").trim();
/** Las medidas de una foto achicadas para caber en un lienzo de iPhone. Hacia abajo: redondear hacia arriba se pasaría del tope. */
export function cabe(w: number, h: number, max = 1): { w: number; h: number; e: number } {
  const e = Math.min(max, 1, Math.sqrt(TOPE / (w * h)));
  return e === 1 ? { w, h, e } : { w: Math.max(1, Math.floor(w * e)), h: Math.max(1, Math.floor(h * e)), e };
}

/** La foto en algo que el navegador abre: las HEIC, ya en JPG; un SVG, en PNG. */
let listas = new WeakMap<File, Blob>();
const minis = new WeakMap<File, Foto>();
export async function blobDe(f: File): Promise<Blob> {
  const ya = listas.get(f);
  if (ya) return ya;
  if (!f.size) fallar("vacio");
  let b: Blob = f;
  if (marcaHeif(new Uint8Array(await f.slice(0, 64).arrayBuffer())) === "heic") {
    const r = await abrirHeic(f);
    b = r.ok ? r.base : fallar("danado");
  } else if (/svg/i.test(f.type) || /\.svg$/i.test(f.name)) b = (await convertirImagen(f, { a: "png", anchoSvg: 1600 })).blob;
  else await convertirImagen(f, { a: "png", soloMirar: true });
  listas.set(f, b);
  return b;
}
/** Abre la foto completa. Quien la pide la suelta al terminar (solo se deja de usar: el navegador la libera). */
export async function abrir(f: File): Promise<Foto> {
  const b = await blobDe(f), u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u), w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) fallar("danado");
    return { img, w, h, f, real: { w, h } };
  } catch (e) { throw e instanceof Fallo ? e : new Fallo("danado", e); } finally { setTimeout(() => URL.revokeObjectURL(u), 0); }
}
/** Una copia de hasta `lado` píxeles, en un lienzo: para juntar varias en una sola imagen sin tener todas las grandes abiertas. */
export async function abrirReducida(f: File, lado = 2400): Promise<Foto & { img: HTMLCanvasElement }> {
  const a = await abrir(f), m = cabe(a.w, a.h, lado / Math.max(a.w, a.h)), c = lz(m.w, m.h);
  cx(c).drawImage(a.img, 0, 0, c.width, c.height);
  return { img: c, w: c.width, h: c.height, f, real: a.real };
}
/** La copia chica de las vistas en vivo (hasta 1.000 px). Se hace una vez por archivo. */
export async function miniDe(f: File): Promise<Foto> {
  const ya = minis.get(f);
  if (ya) return ya;
  const r = await abrirReducida(f, 1000), claro = conHueco(f), b = await aBlob(r.img, claro ? "image/png" : "image/jpeg", 0.86);
  suelta(r.img);
  const u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u), m: Foto = { img, w: img.naturalWidth, h: img.naturalHeight, f, real: r.real };
    minis.set(f, m);
    return m;
  } finally { setTimeout(() => URL.revokeObjectURL(u), 0); }
}
/** La copia chica si ya se hizo: para dibujar sin esperar. */
export const mini = (f: File): Foto | null => minis.get(f) ?? null;
export async function mirarFoto(f: File): Promise<Visto> {
  const m = await miniDe(f), e = 360 / Math.max(m.w, m.h, 360), c = lz(m.w * e, m.h * e);
  cx(c).drawImage(m.img, 0, 0, c.width, c.height);
  try { return { url: URL.createObjectURL(await aBlob(c, conHueco(f) ? "image/png" : "image/jpeg", 0.82)) }; } finally { suelta(c); }
}
export const soltarFotos = () => { listas = new WeakMap(); };

/** ¿Puede traer partes transparentes? */
export const conHueco = (f: File) => /png|webp|gif|svg/i.test(f.type) || /\.(png|webp|gif|svg)$/i.test(f.name);

type X = CanvasRenderingContext2D;
/** Dibuja llenando el marco (recorta). foco 0..1. */
export function llenar(x: X, a: Foto, dx: number, dy: number, dw: number, dh: number, fx = 0.5, fy = 0.5, zoom = 1) {
  const e = Math.max(dw / a.w, dh / a.h) * zoom, sw = dw / e, sh = dh / e;
  x.drawImage(a.img, (a.w - sw) * fx, (a.h - sh) * fy, sw, sh, dx, dy, dw, dh);
}
export function caber(x: X, a: Foto, dx: number, dy: number, dw: number, dh: number) {
  const e = Math.min(dw / a.w, dh / a.h), w = a.w * e, h = a.h * e;
  x.drawImage(a.img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}
export const liso = (x: X, W: number, H: number, color: string) => { x.fillStyle = color; x.fillRect(0, 0, W, H); };
export function fondoDe(x: X, a: Foto, W: number, H: number, fondo: string) {
  if (fondo !== "borroso") return liso(x, W, H, fondo);
  // Sin ctx.filter: Safari no lo trae. Achicar y volver a agrandar da el mismo desenfoque.
  let c = lz(32, Math.max(8, Math.round((32 * H) / W)));
  const p = cx(c);
  liso(p, c.width, c.height, "#fff"); // lo transparente, en blanco
  llenar(p, a, 0, 0, c.width, c.height);
  for (const k of [4, 12]) { const d = lz(32 * k, Math.round((32 * k * H) / W)); cx(d).drawImage(c, 0, 0, d.width, d.height); suelta(c); c = d; }
  x.drawImage(c, 0, 0, W, H);
  liso(x, W, H, "rgba(0,0,0,.18)");
  suelta(c);
}

export const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function lineas(x: X, t: string, ancho: number): string[] {
  const r: string[] = [];
  for (const p of String(t).split("\n")) {
    let l = "";
    for (const q of p.split(/\s+/).filter(Boolean)) {
      if (x.measureText(q).width > ancho) { // una palabra más ancha que la caja: se parte
        if (l) { r.push(l); l = ""; }
        for (const ch of Array.from(q)) { if (l && x.measureText(l + ch).width > ancho) { r.push(l); l = ""; } l += ch; }
        continue;
      }
      const s = l ? l + " " + q : q;
      if (x.measureText(s).width > ancho) { r.push(l); l = q; } else l = s;
    }
    r.push(l);
  }
  return r;
}
export interface Letra { color?: string; placa?: string | null; max?: number; min?: number; peso?: number; y?: number; al?: "center" | "left" }
/** Escribe lo más grande que quepa y devuelve el tamaño usado. */
export function textoEnCaja(x: X, t: string, dx: number, dy: number, w: number, h: number, { color = "#fff", placa, max = 100, min = 22, peso = 800, y = 0.5, al = "center" }: Letra = {}) {
  let s = max, L: string[] = [];
  for (; s >= min; s -= 2) { x.font = `${peso} ${s}px ${FUENTE}`; L = lineas(x, t, w - s * 0.8); if (L.length * s * 1.18 <= h) break; }
  if (s < min) fallar("texto_largo");
  const lh = s * 1.18, H = L.length * lh, y0 = dy + (h - H) * y, an = Math.max(...L.map((l) => x.measureText(l).width));
  if (placa) { const bw = an + s * 0.8, bx = al === "center" ? dx + (w - bw) / 2 : dx; x.fillStyle = placa; x.beginPath(); x.roundRect(bx, y0 - s * 0.25, bw, H + s * 0.4, s * 0.3); x.fill(); }
  x.fillStyle = color; x.textBaseline = "top"; x.textAlign = al;
  L.forEach((l, i) => x.fillText(l, al === "center" ? dx + w / 2 : dx + 20, y0 + i * lh));
  x.textAlign = "left";
  return { tam: s, alto: H, y0 };
}

/** Dibuja en un lienzo de W×H y lo entrega como archivo. */
export async function aImagen(W: number, H: number, pintar: (x: X, c: HTMLCanvasElement) => void, tipo = "image/jpeg", q = 0.95): Promise<{ w: number; h: number; blob: Blob }> {
  const c = lz(W, H);
  try { pintar(cx(c), c); return { w: c.width, h: c.height, blob: await aBlob(c, tipo, q) }; } finally { suelta(c); }
}
/** La misma imagen en chico, como url de datos (el perfil, el círculo). */
export function enChico(c: HTMLCanvasElement, w: number, h: number, o: { sx?: number; sy?: number; sw?: number; sh?: number; circulo?: boolean } = {}): string {
  const m = lz(w, h), y = cx(m);
  if (o.circulo) { y.beginPath(); y.arc(w / 2, h / 2, w / 2, 0, 7); y.clip(); }
  y.drawImage(c, o.sx ?? 0, o.sy ?? 0, o.sw ?? c.width, o.sh ?? c.height, 0, 0, w, h);
  const u = o.circulo ? m.toDataURL() : m.toDataURL("image/jpeg", 0.85);
  suelta(m);
  return u;
}
