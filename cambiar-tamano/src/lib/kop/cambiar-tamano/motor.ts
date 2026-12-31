// src/lib/kop/cambiar-tamano/motor.ts — hk10 · El motor de Cambiar el tamaño de tus fotos. El trabajo está en ./cambiar.ts.

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { abrir, mirarFoto, soltarFotos, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import { cambiarTamano, type OpcionesTamano } from "./cambiar";

export { medidaFinal } from "./cambiar";
export type Codigo = CodigoFoto | "opcion_mala";
export type Opciones = OpcionesTamano;
export interface Hecho { blob: Blob; w: number; h: number; ampliada: boolean; nombre: string }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: soltarFotos,
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => cambiarTamano(await abrir(archivo), extra!.opciones), "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => { const r = await reabrir(salida); return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null }; },
};
