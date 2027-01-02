// src/lib/kop/ver-metadatos/trabajo.ts — hk6 · Lo que hace el motor con un archivo: leerlo, o quitarle los datos y volver a
// leerlo. Lo usan el trabajador (./trabajador.ts) y, si no arranca, la página (./motor.ts).

import { apuntar } from "../rastro";
import { leer, type CodigoLeer, type Leido, type Libs } from "./leer";

const libs: Partial<Record<keyof Libs, Promise<unknown>>> = {};
export const cargar = (que: keyof Libs): Promise<any> => (libs[que] ||= (
  que === "exifr" ? import("exifr").then((m) => (m as { default?: unknown }).default ?? m)
  : que === "PDFLib" ? import("pdf-lib")
  : import("jszip").then((m) => m.default ?? m)
).catch((e) => { delete libs[que]; throw e; }));
const nucleo = () => import("../../limpiador/nucleo");

export type CodigoVer = CodigoLeer | "tiff" | "heic" | "no_se_pudo";
export type Respuesta<T> = ({ ok: true } & T) | { ok: false; codigo: CodigoVer };
const codigoDe = (e: unknown): CodigoVer => {
  apuntar(e);
  const x = e as { codigo?: string; heif?: boolean };
  return x?.heif ? "heic" : ((x?.codigo as CodigoVer) ?? "no_se_pudo");
};

export const precargar = (): void => { for (const q of ["exifr", "PDFLib", "JSZip"] as const) cargar(q).catch(() => undefined); nucleo().catch(() => undefined); };

export async function hacerLeer(archivo: Blob): Promise<Respuesta<{ leido: Leido }>> {
  try { return { ok: true, leido: await leer(archivo, cargar) }; } catch (e) { return { ok: false, codigo: codigoDe(e) }; }
}

/** Limpia con el motor de Quitar IA (nucleo.js) y vuelve a leer lo que salió: `queda` es lo que de verdad quedó. */
export async function hacerQuitar(archivo: Blob, nombre: string): Promise<Respuesta<{ blob: Blob; queda: Leido }>> {
  try {
    const n = await nucleo().catch((e_) => { apuntar(e_); throw { codigo: "carga" }; });
    const tipo = n.detectar(new Uint8Array(await archivo.slice(0, 1024).arrayBuffer()));
    const con = {
      ...(tipo === "zip" ? { JSZip: await cargar("JSZip").catch((e_) => { apuntar(e_); throw { codigo: "carga" }; }) } : {}),
      ...(tipo === "pdf" ? { PDFLib: await cargar("PDFLib").catch((e_) => { apuntar(e_); throw { codigo: "carga" }; }) } : {}),
    };
    const r = await n.limpiarArchivo(archivo, nombre, con, { conservar: false });
    return { ok: true, blob: r.blob, queda: await leer(r.blob, cargar) };
  } catch (e) { return { ok: false, codigo: codigoDe(e) }; }
}
