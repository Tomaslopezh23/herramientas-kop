// src/lib/kop/documento-en-hoja/motor.ts — hk9 · El motor de «Cédula en una hoja»: una o dos fotos entran, sale un PDF de una página.

import type { MotorArchivo } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { abrir, mirarFoto, soltarFotos, suelta, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { cargarPdfLib } from "../pdf/pdf-lib";
import { TARJETA, aplanar, documentoEnHoja, medirHoja, type Cuatro, type OpcionesHoja } from "./documento";

export type Codigo = CodigoFoto | "cantidad" | "esquinas_malas" | "no_cabe" | "opcion_mala";
export interface Lado { esquinas: Cuatro; alReves?: boolean }
export interface Opciones extends OpcionesHoja { lados: Lado[] }
export interface Hecho { blob: Blob; nombre: string; anchoMm: number; altoMm: number; escala: number; lados: number }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => { precargarHeic(); void cargarPdfLib(); },
  soltar: soltarFotos,
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), fotos = extra?.archivos ?? [archivo], planas: HTMLCanvasElement[] = [];
    if (fotos.length > 2) fallar("cantidad");
    try {
      for (const [i, f] of fotos.entries()) { planas.push(aplanar(await abrir(f), o.lados[i].esquinas, { alReves: o.lados[i].alReves })); extra?.avance?.((i + 1) / (fotos.length + 1)); }
      return { ...(await documentoEnHoja(planas, o)), escala: o.escala ?? 150, lados: fotos.length };
    } finally { suelta(...planas); }
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // El sello: se vuelve a abrir y se mide cada lado. Medio milímetro de tolerancia.
  comprobar: async (salida, h) => {
    const r = await medirHoja(salida), bien = ([a, b]: [number, number]) => Math.abs(a - (TARJETA[0] * h.escala) / 100) <= 0.5 && Math.abs(b - (TARJETA[1] * h.escala) / 100) <= 0.5;
    return { completa: !!r && r.paginas === 1 && r.lados.length === h.lados && r.lados.every(bien), miniatura: null };
  },
};
