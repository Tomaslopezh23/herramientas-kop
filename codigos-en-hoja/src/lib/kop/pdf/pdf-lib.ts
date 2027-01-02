// src/lib/kop/pdf/pdf-lib.ts — hk8 · Abrir y guardar un PDF con pdf-lib, y volver a abrir el que salió.
import { apuntar } from "../rastro";
import { fallar } from "../fallo";

export const cargarPdfLib = () => import("pdf-lib");
type Doc = import("pdf-lib").PDFDocument;

/** Abre un PDF para cambiarlo. Lanza vacio, con_contrasena o pdf_ilegible. */
export async function abrir(f: Blob): Promise<Doc> {
  const { PDFDocument } = await cargarPdfLib();
  if (!f.size) fallar("vacio");
  let d: Doc;
  try { d = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false }); d.getPageCount(); }
  catch (e) { return fallar(/encrypt/i.test(String(e)) ? "con_contrasena" : "pdf_ilegible", e); }
  return d.getPageCount() ? d : fallar("pdf_ilegible");
}
export const guardarPdf = async (d: Doc) => new Blob([(await d.save()) as BlobPart], { type: "application/pdf" });

/** ¿El PDF que salió abre y tiene esas páginas? */
export async function tienePaginas(salida: Blob, n: number): Promise<boolean> {
  try { return (await abrir(salida)).getPageCount() === n; } catch (e_) { apuntar(e_); return false; }
}
