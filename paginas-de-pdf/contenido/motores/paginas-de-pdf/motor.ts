// contenido/motores/paginas-de-pdf/motor.ts — El motor de Eliminar páginas y Ordenar páginas de un PDF. El trabajo está en ./armar.ts; cuáles
// páginas (las escritas y las que están en blanco), en ./elegir.ts.
import type { MotorArchivo, Visto } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { nom } from "../../../src/lib/kop/fotos";
import { traeFirma } from "../../../src/lib/kop/pdf/firma";
import { abrir, cargarPdfLib } from "../../../src/lib/kop/pdf/pdf-lib";
import { abrirPdf, dibujar, medidas, precargarPdfjs, soltarPdf, soltarPdfs } from "../../../src/lib/kop/pdf/pdfjs";
import { armarPdf, estanTodas, type Pagina } from "./armar";

export { buscarVacias, escribirPaginas, estaVacia, leerPaginas } from "./elegir";
export type { Pagina } from "./armar";
export type Codigo = "vacio" | "con_contrasena" | "pdf_ilegible" | "rango_malo" | "sin_paginas" | "no_se_pudo";
/** `paginas`: las que quedan, en orden. `fin`: lo que se le suma al nombre del archivo. */
export interface Opciones { paginas: Pagina[]; fin?: string }
export interface Hecho { salida: Blob; nombre: string; senas: string[]; antes: number; ahora: number; pesaba: number }
export interface VistoPdf extends Visto { firmado: boolean }

/** Un PDF bloqueado para editar se ve sin pedir clave, pero no se puede cambiar: se dice al abrirlo, no al final. */
async function traeClave(f: Blob): Promise<boolean> {
  const T = 4_000_000;
  for (let i = 0; i < f.size; i += T) if (/\/Encrypt\b/.test(new TextDecoder("latin1").decode(await f.slice(i, i + T + 16).arrayBuffer()))) return true;
  return false;
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs()]); },
  soltar: soltarPdfs,
  mirar: async (f) => {
    const r = await sinLanzar<VistoPdf, Codigo>(async () => {
      const paginas = await medidas(f);
      if (await traeClave(f)) await abrir(f);
      return { paginas, firmado: await traeFirma(f) };
    }, "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones;
    if (!o?.paginas) return fallar("sin_paginas");
    // La persona eligió mirando lo que dibuja pdf.js. Si pdf-lib cuenta otras páginas (un archivo mal hecho), los números no serían los mismos.
    const { doc } = await abrirPdf(f), { blob, senas, antes } = await armarPdf(f, o.paginas, doc.numPages);
    return { salida: blob, nombre: nom(f, `${o.fin ?? "-nuevo"}.pdf`), senas, antes, ahora: senas.length, pesaba: f.size };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: "application/pdf" }),
  // Con pdf-lib, que cada página sea la que debe; con pdf.js, que otro programa también lo abra y dibuje la primera.
  comprobar: async (salida, h) => {
    if (!(await estanTodas(salida, h.senas))) return { completa: false, miniatura: null };
    try {
      const { doc } = await abrirPdf(salida), r = doc.numPages === h.ahora ? await dibujar(salida, 1, { ancho: 360, calidad: 0.85 }) : null;
      return { completa: !!r, miniatura: r && URL.createObjectURL(r.blob) };
    } catch { return { completa: false, miniatura: null }; } finally { soltarPdf(salida); }
  },
};
