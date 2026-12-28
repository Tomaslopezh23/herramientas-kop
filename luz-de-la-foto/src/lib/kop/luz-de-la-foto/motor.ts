// src/lib/kop/luz-de-la-foto/motor.ts — hk9 · El motor de «Foto sin HDR» y «Enderezar fotos».
import type { MotorArchivo, Visto } from "../contrato";
import { sinLanzar } from "../fallo";
import { abrir, mirarFoto, soltarFotos, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import { enderezar, luz, type OpcionesGiro, type OpcionesLuz } from "./luz";

export type Codigo = CodigoFoto;
export type Opciones = ({ accion: "luz" } & OpcionesLuz) | ({ accion: "enderezar" } & OpcionesGiro);
export interface Hecho { w: number; h: number; blob: Blob; nombre: string; teniaHdr?: boolean | null; quemado?: number }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: soltarFotos,
  mirar: async (f) => { const r = await sinLanzar<Visto, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => { const o = extra?.opciones, a = await abrir(f); return o?.accion === "enderezar" ? enderezar(a, o) : luz(a, o); }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => { const r = await reabrir(salida); return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null }; },
};
