// src/lib/kop/recortar-audio/motor.ts — hk10 · El motor de Recortar un audio. Cortar y dibujar la onda los hace
// ../convertir-audio/convertir.ts, con sus dos caminos (por partes, y en memoria para los iPhone de antes de iOS 26).

import type { MotorArchivo, Visto } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { nom } from "../fotos";
import { aMp3, duracionDe, picosDe, precargarAudio } from "../convertir-audio/convertir";

export type Codigo = "vacio" | "danado" | "sin_audio" | "audio_no_compatible" | "muy_largo" | "muy_corto" | "opcion_mala" | "no_se_pudo";
/** En segundos. `sinCodecs` es solo para la prueba. */
export interface Opciones { desde: number; hasta: number; sinCodecs?: boolean }
export interface Hecho { blob: Blob; segundos: number; nombre: string; desde: number; via: string }
export interface VistoAudio extends Visto { duracion: number; picos: number[] }
export const PICOS = 240;

/** Dónde empieza y termina la voz: el recorte sugerido, con un poco de aire. */
export function sinSilencios(w: number[], duracion: number, { umbral = 0.06, aire = 0.15 } = {}): [number, number] {
  const i = w.findIndex((v) => v > umbral);
  let j = w.length - 1;
  while (j >= 0 && !(w[j] > umbral)) j--;
  return i < 0 ? [0, duracion] : [Math.max(0, (i / w.length) * duracion - aire), Math.min(duracion, ((j + 1) / w.length) * duracion + aire)];
}
/** El tramo solo, para oírlo donde el navegador no sabe tocar el original (una nota de WhatsApp en un iPhone). */
export const tramo = async (f: File, desde: number, hasta: number) => (await aMp3(f, { desde, hasta })).blob;

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: precargarAudio,
  mirar: async (f) => { const r = await sinLanzar<VistoAudio, Codigo>(() => picosDe(f, PICOS), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), r = await aMp3(archivo, { desde: o.desde, hasta: o.hasta, avance: extra?.avance, sinCodecs: o.sinCodecs });
    return { ...r, desde: o.desde, nombre: nom(archivo, "-recorte.mp3") };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "audio/mpeg" }),
  // Se vuelve a abrir el MP3: dura lo que se marcó, con dos décimas de margen.
  comprobar: async (salida, h) => { const s = await duracionDe(salida); return { completa: s !== null && Math.abs(s - h.segundos) <= 0.2, miniatura: null }; },
};
