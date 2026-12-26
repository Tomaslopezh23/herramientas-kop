// src/lib/kop/tabla-a-excel/motor.ts — hk8 · El motor de las tablas de un chat a Excel. La persona pega: el «archivo» es el texto
// (o el HTML) que pegó. Leer está en ./tablas.ts; escribir y comprobar, en ./excel.ts.

import type { MotorArchivo } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { cargarXlsx, comprobarLibro, tablasAExcel, type Libro } from "./excel";
import { leerTablas, type Lectura, type Tabla } from "./tablas";

export { decimalDe, leerTablas, valores } from "./tablas";
export { comprobarLibro, tablasAExcel } from "./excel";
export type Codigo = "vacio" | "sin_tablas" | "no_se_pudo";
export interface Opciones extends Lectura { nombre?: string; archivo?: string }
export interface Hecho { tablas: Tabla[]; libro: Libro }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await cargarXlsx(); },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const texto = await archivo.text();
    if (!texto.trim()) fallar("vacio");
    const html = /html/i.test(archivo.type) || /\.html?$/i.test(archivo.name), tablas = leerTablas(html ? "" : texto, html ? texto : "");
    return { tablas, libro: await tablasAExcel(tablas, extra?.opciones) };
  }, "no_se_pudo"),
  armar: async (h, o) => {
    h.libro = await tablasAExcel(h.tablas, o);
    return new File([h.libro.blob], (o?.archivo || "tabla") + ".xlsx", { type: h.libro.blob.type });
  },
  comprobar: async (salida, h) => ({ completa: await comprobarLibro(salida, h.libro), miniatura: null }),
};
