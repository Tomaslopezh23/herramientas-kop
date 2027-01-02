// src/lib/kop/tabla-a-excel/excel.ts — hk8 · Las tablas en un .xlsx, cada una en su hoja, y la comprobación: se vuelve a abrir y se
// compara celda por celda. Lanza Fallo("sin_tablas") si no hay ninguna.

import { apuntar } from "../rastro";
import { fallar } from "../fallo";
import { masAncha, valores, type Celda, type Lectura, type Tabla } from "./tablas";

export const cargarXlsx = () => import("xlsx");
export interface Libro { blob: Blob; dudosas: number; hojas: Celda[][][] }
const TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** `nombre`: «Tabla 1»; el número lo pone aquí. */
export async function tablasAExcel(tablas: Tabla[], { nombre = "Tabla", ...lectura }: Lectura & { nombre?: string } = {}): Promise<Libro> {
  const X = await cargarXlsx();
  if (!tablas.length) fallar("sin_tablas");
  const wb = X.utils.book_new(), hojas = tablas.map((t) => valores(t, lectura));
  let dudosas = 0;
  hojas.forEach((filas, i) => {
    const ws: Record<string, unknown> = {}, n = masAncha(filas);
    filas.forEach((f, r) => f.forEach((c, k) => {
      if (c.dudosa) dudosas++;
      if (c.v !== "") ws[X.utils.encode_cell({ r, c: k })] = { v: typeof c.v === "string" ? c.v.slice(0, 32767) : c.v, t: c.t, ...(c.z ? { z: c.z } : {}) };
    }));
    ws["!ref"] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: filas.length - 1, c: n - 1 } });
    ws["!cols"] = Array.from({ length: n }, (_, k) => ({ wch: Math.min(60, tablas[i].reduce((m, f) => Math.max(m, (f[k] ?? "").length + 2), 8)) }));
    X.utils.book_append_sheet(wb, ws, `${nombre} ${i + 1}`.replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
  });
  return { blob: new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: TIPO }), dudosas, hojas };
}

/** ¿El Excel que salió abre y trae cada celda con su valor? */
export async function comprobarLibro(salida: Blob, { hojas }: Libro): Promise<boolean> {
  try {
    const X = await cargarXlsx(), wb = X.read(await salida.arrayBuffer(), { type: "array" });
    return wb.SheetNames.length === hojas.length && hojas.every((filas, i) => {
      const ws = wb.Sheets[wb.SheetNames[i]];
      return filas.every((f, r) => f.every((c, k) => {
        const x = ws[X.utils.encode_cell({ r, c: k })] as { v?: unknown } | undefined;
        if (c.v === "") return !x || x.v === "" || x.v === undefined;
        return typeof c.v === "number" ? typeof x?.v === "number" && Math.abs(x.v - c.v) <= Math.abs(c.v) * 1e-12 : String(x?.v).replace(/\r\n?/g, "\n") === c.v;
      }));
    });
  } catch (e_) { apuntar(e_); return false; }
}
