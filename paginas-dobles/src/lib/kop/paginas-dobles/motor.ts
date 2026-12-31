// src/lib/kop/paginas-dobles/motor.ts — hk10 · El motor de Separar páginas dobles. El trabajo está en ./separar.ts.
// Si llegan fotos del libro abierto, primero se arma el PDF con el motor de Fotos a PDF: una por página, en su orden.

import type { MotorArchivo, Visto } from "../contrato";
import { sinLanzar } from "../fallo";
import { blobDe, cx, lz, miniDe, mirarFoto, soltarFotos, suelta, type CodigoFoto } from "../fotos";
import { fotosAPdf } from "../fotos-a-pdf/armar";
import { precargar as precargarHeic } from "../heic/convertir";
import { traeFirma } from "../pdf/firma";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { enLienzo, medidas, precargarPdfjs, soltarPdfs } from "../pdf/pdfjs";
import { doblez, separarDobles } from "./separar";

export { esDoble } from "./separar";
export type Codigo = CodigoFoto | "con_contrasena" | "pdf_ilegible" | "nada_que_separar";
export interface Opciones { cortes: (number | null)[]; derechaPrimero?: boolean }
export interface Hecho { blob: Blob; paginas: number; separadas: number; nombre: string }
export interface VistoLibro extends Visto { foto: boolean; firmado: boolean }

/** Por dentro, no por el nombre: un PDF empieza por %PDF (a veces, unos bytes después). */
export const esPdf = async (f: File) => new TextDecoder("latin1").decode(await f.slice(0, 1024).arrayBuffer()).includes("%PDF-") || /\.pdf$/i.test(f.name) || f.type === "application/pdf";

/** El doblez de una hoja: página `n` (desde 1) de un PDF, o la foto. */
export async function corteDe(f: File, n: number, foto: boolean, vigente?: () => boolean): Promise<number | null> {
  if (!foto) return enLienzo(f, n, { ancho: 500, vigente }, (c) => +doblez(c).toFixed(3));
  const m = await miniDe(f), c = lz(500, Math.max(1, (500 * m.h) / m.w));
  try { cx(c).drawImage(m.img, 0, 0, c.width, c.height); return +doblez(c).toFixed(3); } finally { suelta(c); }
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs(), precargarHeic()]); },
  soltar: () => { soltarPdfs(); soltarFotos(); },
  mirar: async (f) => {
    const pdf = await esPdf(f);
    const r = await sinLanzar<VistoLibro, Codigo>(async () => {
      if (pdf) return { paginas: await medidas(f), firmado: await traeFirma(f), foto: false };
      const v = await mirarFoto(f), m = await miniDe(f);
      return { ...v, paginas: [{ ancho: m.real.w, alto: m.real.h }], firmado: false, foto: true };
    }, pdf ? "pdf_ilegible" : "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra!.opciones, fotos = !(await esPdf(archivo));
    const pdf = fotos ? await fotosAPdf(extra?.archivos ?? [archivo], { hoja: "foto", heicAJpg: blobDe, avance: (p) => extra?.avance?.(p * 0.8) }) : archivo;
    return separarDobles(fotos ? new File([pdf], archivo.name) : archivo, o);
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  comprobar: async (salida, h) => ({ completa: await tienePaginas(salida, h.paginas), miniatura: null }),
};
