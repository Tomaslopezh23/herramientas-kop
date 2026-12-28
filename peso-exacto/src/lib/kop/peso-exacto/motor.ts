// src/lib/kop/peso-exacto/motor.ts — hk9 · El motor de «Reducir foto» y «Reducir PDF»: un archivo y un tope de peso.

import type { MotorArchivo, Visto } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { abrir, mirarFoto, soltarFotos, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { medidas, precargarPdfjs, soltarPdfs } from "../pdf/pdfjs";
import { fotoAPeso, type FotoLigera } from "./foto";
import { pdfAPeso, traeFirma, type PdfLigero, type Via } from "./pdf";

export type Codigo = CodigoFoto | "con_contrasena" | "pdf_ilegible" | "peso_muy_bajo" | "no_baja_mas" | "opcion_mala";
export interface Opciones { max: number; aplanar?: boolean }
export interface Hecho extends Omit<FotoLigera, "w" | "h"> { antes: number; max: number; w?: number; h?: number; paginas?: number; via?: Via; falta?: number; /** Ya se probó con cada hoja como imagen. */ aplanada?: boolean; original: File }
export interface VistoPdf extends Visto { firmado: boolean }

const FOTO: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: soltarFotos,
  mirar: async (f) => { const r = await sinLanzar<Visto, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala");
    return { ...(await fotoAPeso(await abrir(f), o.max, { avance: extra?.avance })), antes: f.size, max: o.max, original: f };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "image/jpeg" }),
  comprobar: async (salida, h) => { const r = await reabrir(salida); return { completa: !!r && salida.size <= h.max && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null }; },
};
const PDF: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs()]); },
  soltar: soltarPdfs,
  mirar: async (f) => { const r = await sinLanzar<VistoPdf, Codigo>(async () => ({ paginas: await medidas(f), firmado: await traeFirma(f) }), "pdf_ilegible"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), r: PdfLigero = await pdfAPeso(f, o.max, { aplanar: o.aplanar, avance: extra?.avance });
    return { ...r, antes: f.size, max: o.max, aplanada: o.aplanar, original: f };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Sin llegar al peso no hay sello, aunque el PDF abra bien.
  comprobar: async (salida, h) => ({ completa: h.via !== "no_llega" && salida.size <= h.max && (await tienePaginas(salida, h.paginas!)), miniatura: null }),
};
export const motorDe = (de: "foto" | "pdf") => (de === "pdf" ? PDF : FOTO);
export const motor = FOTO;
