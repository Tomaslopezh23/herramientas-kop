// src/lib/kop/convertir-audio/motor.ts — hk8 · El motor de Opus, OGG, M4A y video → MP3, con el contrato de la caja común.
// El trabajo está en ./convertir.ts.

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { conExtension } from "../lienzo";
import { aMp3, duracionDe, precargarAudio, type Mp3 } from "./convertir";

export type Codigo = "vacio" | "danado" | "sin_audio" | "audio_no_compatible" | "muy_largo" | "no_se_pudo";
/** `sinCodecs` es solo para la prueba. */
export interface Opciones { sinCodecs?: boolean }
export interface Hecho extends Mp3 { nombre: string; antes: number }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: precargarAudio,
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const r = await aMp3(archivo, { avance: extra?.avance, sinCodecs: extra?.opciones.sinCodecs });
    return { ...r, nombre: conExtension(archivo.name, "mp3", "audio"), antes: archivo.size };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "audio/mpeg" }),
  // Se vuelve a abrir el MP3: tiene que durar lo mismo que el original, con dos décimas de margen.
  comprobar: async (salida, h) => {
    const s = await duracionDe(salida);
    return { completa: s !== null && Math.abs(s - h.segundos) <= 0.2, miniatura: null };
  },
};
