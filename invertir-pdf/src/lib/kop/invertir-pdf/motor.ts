// src/lib/kop/invertir-pdf/motor.ts — hk10 · El motor de Quitar el fondo negro de un PDF. El trabajo está en ./invertir.ts.

import type { MotorArchivo, Visto } from "../contrato";
import { sinLanzar } from "../fallo";
import { traeFirma } from "../pdf/firma";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { enLienzo, medidas, precargarPdfjs, soltarPdf, soltarPdfs } from "../pdf/pdfjs";
import { claridad, invertirPdf, subida } from "./invertir";

export { OSCURA } from "./invertir";
export type Codigo = "vacio" | "con_contrasena" | "pdf_ilegible" | "nada_que_invertir" | "rango_malo" | "no_se_pudo";
export interface Opciones { paginas: { i: number; sube?: number }[]; aNegro?: boolean }
export interface Hecho { blob: Blob; paginas: number; invertidas: number; nombre: string; aNegro: boolean; /** La primera que se invirtió (desde 1). */ una: number; /** Su alto entre su ancho. */ razon: number }
export interface VistoPdf extends Visto { firmado: boolean }

/** La claridad de una página y lo que habría que subirle la luz. */
export const mirarHoja = (f: File, n: number, vigente?: () => boolean) => enLienzo(f, n, { ancho: 300, vigente }, (c) => ({ luz: claridad(c), sube: subida(c) }));

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs()]); },
  soltar: soltarPdfs,
  mirar: async (f) => { const r = await sinLanzar<VistoPdf, Codigo>(async () => ({ paginas: await medidas(f), firmado: await traeFirma(f) }), "pdf_ilegible"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra!.opciones;
    const i = o.paginas[0]?.i ?? 0, r = await invertirPdf(archivo, o.paginas, o.aNegro), m = (await medidas(archivo))[i];
    return { ...r, aNegro: !!o.aNegro, una: i + 1, razon: m.alto / m.ancho };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Abre, tiene las mismas páginas, y una de las cambiadas de verdad quedó del otro color.
  comprobar: async (salida, h) => {
    if (!(await tienePaginas(salida, h.paginas))) return { completa: false, miniatura: null };
    const luz = await mirarHoja(salida, h.una).catch(() => null);
    soltarPdf(salida);
    return { completa: !!luz && (h.aNegro ? luz.luz < 0.55 : luz.luz > 0.55), miniatura: null };
  },
};
