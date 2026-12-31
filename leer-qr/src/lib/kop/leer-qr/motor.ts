// src/lib/kop/leer-qr/motor.ts — hk10 · El motor de Leer un QR desde una imagen. Da un informe: no sale ningún archivo.
// El trabajo está en ./leer.ts.

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { abrir, mirarFoto, soltarFotos, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { leerQr, type Lectura } from "./leer";

export type { Lectura } from "./leer";
export type Codigo = CodigoFoto | "sin_qr";
export interface Hecho { lecturas: Lectura[]; w: number; h: number; url: string | null }

let urls: string[] = [];
export const motor: MotorArchivo<Record<string, never>, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([import("jsqr"), precargarHeic()]); },
  soltar: () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; soltarFotos(); },
  convertir: (archivo) => sinLanzar<Hecho, Codigo>(async () => {
    const a = await abrir(archivo), lecturas = await leerQr(a), url = (await mirarFoto(archivo)).url ?? null;
    if (url) urls.push(url);
    return { lecturas, w: a.w, h: a.h, url };
  }, "no_se_pudo"),
};
