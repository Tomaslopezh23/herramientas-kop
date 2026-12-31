// src/lib/kop/dividir-pdf/motor.ts — hk10 · El motor de Dividir PDF y Dividir PDF por tamaño. El trabajo está en ./dividir.ts.
// Por páginas, cada parte es un trabajo y un archivo; por peso no se sabe cuántas saldrán, y van todas en un informe.

import type { MotorArchivo, Visto } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { traeFirma } from "../pdf/firma";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { medidas, precargarPdfjs, soltarPdfs } from "../pdf/pdfjs";
import { dividirPorPeso, sacarPaginas, soltarDividir, type Parte } from "./dividir";

export { cadaTantas, leerRangos } from "./dividir";
export type Codigo = "vacio" | "con_contrasena" | "pdf_ilegible" | "rango_malo" | "peso_muy_bajo" | "opcion_mala" | "no_se_pudo";
export type Opciones = { accion: "paginas"; paginas: number[]; i?: number; n?: number } | { accion: "peso"; max: number };
export interface Hecho { partes: Parte[]; total: number; yaCumplia?: boolean; max?: number }
export interface VistoPdf extends Visto { firmado: boolean }

const comun = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs()]); },
  soltar: () => { soltarPdfs(); soltarDividir(); },
  mirar: async (f: File) => {
    const r = await sinLanzar<VistoPdf, Codigo>(async () => ({ paginas: await medidas(f), firmado: await traeFirma(f) }), "pdf_ilegible");
    return r.ok ? { ok: true as const, visto: r.interno } : r;
  },
};
export const porPaginas: MotorArchivo<Opciones, Hecho, Codigo> = {
  ...comun,
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones;
    if (o?.accion !== "paginas") return fallar("opcion_mala");
    const p = await sacarPaginas(archivo, o.paginas, o.i, o.n);
    return { partes: [p], total: p.paginas };
  }, "no_se_pudo"),
  armar: ({ partes: [p] }) => new File([p.blob], p.nombre, { type: "application/pdf" }),
  comprobar: async (salida, { partes: [p] }) => ({ completa: await tienePaginas(salida, p.paginas), miniatura: null }),
};
export const porPeso: MotorArchivo<Opciones, Hecho, Codigo> = {
  ...comun,
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones;
    return o?.accion === "peso" ? { ...(await dividirPorPeso(archivo, o.max, extra?.avance)), max: o.max } : fallar("opcion_mala");
  }, "no_se_pudo"),
  // Las partes suman las páginas del original, cada una abre, y ninguna pasa del límite. Con una hoja que se pasa, no hay sello.
  comprobar: async (_, h) => {
    let bien = h.partes.reduce((s, p) => s + p.paginas, 0) === h.total && h.partes.every((p) => !p.pasa && p.blob.size <= h.max!);
    for (const p of h.partes) bien = bien && (await tienePaginas(p.blob, p.paginas));
    return { completa: bien, miniatura: null };
  },
};
export const motorDe = (accion: string) => (accion === "peso" ? porPeso : porPaginas);
