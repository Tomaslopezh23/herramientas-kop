// src/lib/kop/editar-pdf/motor.ts — hk8 · El motor de unir, girar y numerar PDF, con el contrato de la caja común.
// El trabajo está en ./editar.ts (pdf-lib). pdf.js solo se usa para mostrar las páginas, y al unir ni se baja.

import type { MotorArchivo, Visto } from "../contrato";
import { sinLanzar } from "../fallo";
import { conExtension } from "../lienzo";
import { abrir, cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { dibujar, medidas, precargarPdfjs, soltarPdf, soltarPdfs } from "../pdf/pdfjs";
import { girarPdf, numerarPdf, unirPdf, type Giros, type Numeracion } from "./editar";

export type Accion = "unir" | "girar" | "numerar";
export type Codigo = "vacio" | "con_contrasena" | "pdf_ilegible" | "no_se_pudo";
export interface Opciones { giros?: Giros; numeracion?: Numeracion; /** «contrato» → «contrato-unido.pdf». */ sufijo?: string }
export interface Hecho { blob: Blob; nombre: string; paginas: number; /** Para la miniatura: solo donde ya está pdf.js. */ ver: boolean }

const paginasDe = async (f: File) => (await abrir(f)).getPageCount();

/** Un motor por página de la fábrica: lo que cambia es qué hace y si necesita mostrar las páginas. */
export const motorDe = (accion: Accion): MotorArchivo<Opciones, Hecho, Codigo> => ({
  precargar: async () => { await cargarPdfLib(); if (accion !== "unir") await precargarPdfjs(); },
  soltar: soltarPdfs,
  mirar: async (archivo) => {
    const r = await sinLanzar<Visto, Codigo>(async () => {
      // Se abre también con el que lo va a cambiar: mejor saber aquí que no se puede, y no al final.
      const n = await paginasDe(archivo);
      return { paginas: accion === "unir" ? Array.from({ length: n }, () => ({ ancho: 0, alto: 0 })) : await medidas(archivo) };
    }, "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? {}, todos = extra?.archivos ?? [archivo];
    let paginas = 0;
    for (const f of todos) paginas += await paginasDe(f);
    const blob = accion === "unir" ? await unirPdf(todos, extra?.avance) : accion === "girar" ? await girarPdf(archivo, o.giros ?? {} as Giros) : await numerarPdf(archivo, o.numeracion);
    return { blob, nombre: conExtension(archivo.name, "pdf", "documento").replace(/\.pdf$/, (o.sufijo ? "-" + o.sufijo : "") + ".pdf"), paginas, ver: accion !== "unir" };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir el PDF que salió: tiene que traer todas las páginas.
  comprobar: async (salida, h) => {
    const completa = await tienePaginas(salida, h.paginas);
    const m = completa && h.ver ? await dibujar(salida, 1, { ancho: 360, calidad: 0.82 }).catch(() => null) : null;
    soltarPdf(salida);
    return { completa, miniatura: m ? URL.createObjectURL(m.blob) : null };
  },
});

/** El de la primera página que lo usó. */
export const motor = motorDe("unir");
