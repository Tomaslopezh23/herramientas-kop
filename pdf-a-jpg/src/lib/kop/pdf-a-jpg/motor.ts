// src/lib/kop/pdf-a-jpg/motor.ts — hk8 · Cada página de un PDF en un JPG de 200 puntos por pulgada.
//
// Cada página es un trabajo aparte: se dibuja, se guarda y se suelta su memoria antes de la siguiente. Así una que falle no
// frena a las demás y un PDF largo no necesita tenerlas todas dibujadas. El PDF queda abierto de una a otra (../pdf/pdfjs.ts).

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { conExtension, reabrir } from "../lienzo";
import { abrirPdf, dibujar, medidas, precargarPdfjs, soltarPdfs } from "../pdf/pdfjs";

export const PPP = 200;
export type Codigo = "vacio" | "con_contrasena" | "pdf_ilegible" | "imagen_grande" | "no_se_pudo";
/** `pagina` desde 1. */
export interface Opciones { pagina: number }
export interface Hecho { blob: Blob; w: number; h: number; nombre: string }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: precargarPdfjs,
  soltar: soltarPdfs,
  mirar: async (archivo) => {
    const r = await sinLanzar<{ ancho: number; alto: number }[], Codigo>(() => medidas(archivo), "pdf_ilegible");
    return r.ok ? { ok: true, visto: { paginas: r.interno } } : r;
  },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const n = extra?.opciones.pagina ?? 1, { doc } = await abrirPdf(archivo);
    const r = (await dibujar(archivo, n, { escala: PPP / 72, calidad: 0.9 }))!;
    const cifras = String(n).padStart(String(doc.numPages).length, "0");
    return { ...r, nombre: conExtension(archivo.name, "jpg", "pdf").replace(/\.jpg$/, `-${cifras}.jpg`) };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "image/jpeg" }),
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  },
};
