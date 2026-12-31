// src/lib/kop/cambiar-tamano/cambiar.ts — hk10 · Una foto a otra medida: en píxeles, centímetros, pulgadas o porcentaje.

import { fallar } from "../fallo";
import { cx, lz, nom, suelta, type Foto } from "../fotos";
import { TOPE, aBlob } from "../lienzo";

export type Unidad = "px" | "cm" | "in" | "pct";
export interface Medida { unidad: Unidad; /** Con un solo lado, el otro sale en proporción. */ w?: number; h?: number; pct?: number; ppp?: number }
export interface OpcionesTamano extends Medida { /** Con los dos lados: recorta lo que sobra, o la deja completa con fondo. */ modo?: "recortar" | "completa"; fondo?: string; fx?: number; fy?: number }

export function medidaFinal(a: { w: number; h: number }, { unidad, w, h, pct, ppp = 300 }: Medida): [number, number] {
  if (unidad === "pct") return pct && pct > 0 ? [Math.max(1, Math.round((a.w * pct) / 100)), Math.max(1, Math.round((a.h * pct) / 100))] : fallar("opcion_mala");
  const k = unidad === "cm" ? ppp / 2.54 : unidad === "in" ? ppp : 1, W = w ? w * k : null, H = h ? h * k : null;
  if (!W && !H) fallar("opcion_mala");
  return [Math.max(1, Math.round(W ?? (H! * a.w) / a.h)), Math.max(1, Math.round(H ?? (W! * a.h) / a.w))];
}

export async function cambiarTamano(a: Foto, { modo = "recortar", fondo = "#ffffff", fx = 0.5, fy = 0.5, ...o }: OpcionesTamano): Promise<{ blob: Blob; w: number; h: number; ampliada: boolean; nombre: string }> {
  const [W, H] = medidaFinal(a, o);
  if (W * H > TOPE) fallar("imagen_grande");
  const c = lz(W, H), x = cx(c), png = /png|webp|gif|svg/i.test(a.f.type) || /\.(png|webp|gif|svg)$/i.test(a.f.name), junta = modo === "completa" ? Math.min : Math.max, e = junta(W / a.w, H / a.h);
  let s: CanvasImageSource = a.img, sw = a.w, sh = a.h, t: HTMLCanvasElement | null = null;
  try {
    if (!png || modo === "completa") { x.fillStyle = fondo; x.fillRect(0, 0, W, H); }
    // Muy achicada de un solo salto queda dentada en algunos navegadores: se baja de a mitades.
    for (let k = e; k < 0.5 && sw * sh <= TOPE * 4; k *= 2) {
      const n = lz(Math.max(1, sw / 2), Math.max(1, sh / 2));
      cx(n).drawImage(s, 0, 0, n.width, n.height);
      suelta(t);
      t = s = n;
      sw = n.width;
      sh = n.height;
    }
    const z = junta(W / sw, H / sh), dw = sw * z, dh = sh * z;
    x.drawImage(s, (W - dw) * fx, (H - dh) * fy, dw, dh);
    let b = await aBlob(c, png ? "image/png" : "image/jpeg", 0.94);
    if (!png && (o.unidad === "cm" || o.unidad === "in")) b = await conPuntos(b, o.ppp ?? 300);
    return { blob: b, w: W, h: H, ampliada: e > 1.02, nombre: nom(a.f, `-${W}x${H}.${png ? "png" : "jpg"}`) };
  } finally { suelta(c, t); }
}
/** Escribe en el JPG sus puntos por pulgada: así un programa lo abre del tamaño en centímetros que se pidió. */
async function conPuntos(b: Blob, ppp: number): Promise<Blob> {
  const u = new Uint8Array(await b.arrayBuffer());
  if (u[2] !== 0xff || u[3] !== 0xe0) return b;
  u[13] = 1;
  u[14] = u[16] = ppp >> 8;
  u[15] = u[17] = ppp & 255;
  return new Blob([u], { type: "image/jpeg" });
}
