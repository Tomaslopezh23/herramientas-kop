// src/lib/kop/etiqueta/motor.ts — hk10 · El motor de Etiqueta de envío a 10 × 15. El trabajo está en ./recortar.ts.
// Una foto o una captura entra también: se pasa a PDF (sin volver a comprimirla) y sigue el mismo camino.

import { apuntar } from "../rastro";
import type { MotorArchivo, Visto } from "../contrato";
import { sinLanzar } from "../fallo";
import { blobDe, cx, lz, miniDe, mirarFoto, nom, soltarFotos, suelta, type CodigoFoto } from "../fotos";
import { fotosAPdf } from "../fotos-a-pdf/armar";
import { precargar as precargarHeic } from "../heic/convertir";
import { abrir as abrirDoc, cargarPdfLib } from "../pdf/pdf-lib";
import { enLienzo, medidas, precargarPdfjs, soltarPdfs } from "../pdf/pdfjs";
import { bloques, etiquetas, type Caja, type Corte, type Rollo } from "./recortar";

export type { Caja, Corte } from "./recortar";
export type Codigo = CodigoFoto | "con_contrasena" | "pdf_ilegible" | "hoja_vacia" | "opcion_mala";
export interface Opciones extends Rollo { cortes: Corte[] }
export interface Hecho { blob: Blob; paginas: number; W: number; H: number; nombre: string }
export interface VistoGuia extends Visto { foto: boolean; /** Los recortes que encontró Kop en cada página. */ cajas: Caja[][] }

const esPdf = async (f: File) => new TextDecoder("latin1").decode(await f.slice(0, 1024).arrayBuffer()).includes("%PDF-") || /\.pdf$/i.test(f.name) || f.type === "application/pdf";
/** Un milímetro de aire alrededor de lo que se encontró, para no rozar la línea de la etiqueta. */
const conAire = ([a, b, c, d]: Caja): Caja => [Math.max(0, a - 0.004), Math.max(0, b - 0.004), Math.min(1, c + 0.004), Math.min(1, d + 0.004)].map((v) => +v.toFixed(4)) as Caja;

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarPdfjs(), precargarHeic()]); },
  soltar: () => { soltarPdfs(); soltarFotos(); },
  mirar: async (f) => {
    const pdf = await esPdf(f);
    const r = await sinLanzar<VistoGuia, Codigo>(async () => {
      if (pdf) {
        const paginas = await medidas(f), cajas: Caja[][] = [];
        for (let n = 1; n <= paginas.length; n++) cajas.push(((await enLienzo(f, n, { ancho: 700 }, (c) => bloques(c))) ?? []).map(conAire));
        return { paginas, cajas, foto: false };
      }
      const v = await mirarFoto(f), m = await miniDe(f), c = lz(700, Math.max(1, (700 * m.h) / m.w)), x = cx(c);
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(m.img, 0, 0, c.width, c.height);
      const b = bloques(c);
      suelta(c);
      // Una foto no tiene fondo blanco parejo: si no se separa nada claro, va entera.
      return { ...v, paginas: [{ ancho: m.real.w, alto: m.real.h }], cajas: [b.length ? b.map(conAire) : [[0, 0, 1, 1]]], foto: true };
    }, pdf ? "pdf_ilegible" : "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const todos = extra?.archivos ?? [archivo], pdfs: Blob[] = [], o = extra!.opciones;
    for (const f of todos) pdfs.push((await esPdf(f)) ? f : await fotosAPdf([f], { hoja: "foto", heicAJpg: blobDe }));
    return { ...(await etiquetas(pdfs, o.cortes, o, extra?.avance)), nombre: nom(archivo, "-etiqueta.pdf") };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir: una página por etiqueta, y cada una con la medida del rollo.
  comprobar: async (salida, h) => {
    try { const P = (await abrirDoc(salida)).getPages(); return { completa: P.length === h.paginas && P.every((p) => Math.abs(p.getWidth() - h.W) < 0.1 && Math.abs(p.getHeight() - h.H) < 0.1), miniatura: null }; }
    catch (e_) { apuntar(e_); return { completa: false, miniatura: null }; }
  },
};
