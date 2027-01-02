// src/lib/kop/ver-metadatos/motor.ts — hk6 · El motor de «Ver metadatos» con el contrato de la caja común
// (../CajaArchivo.tsx). Sale un informe, no un archivo; `quitar` limpia ese mismo archivo ahí y lo vuelve a leer.
//
// El trabajo corre en un trabajador. Si no arranca o se cae, se hace en la página con el mismo código (./trabajo.ts).

import { apuntar, sumarCausas } from "../rastro";
import type { MotorArchivo } from "../contrato";
import type { Leido } from "./leer";
import type { CodigoVer, Respuesta } from "./trabajo";

export type { CodigoVer } from "./trabajo";
export interface Revisado { archivo: File; leido: Leido }
export interface Limpio { archivo: File; queda: Leido; /** Una foto HEIC se convierte a JPG para poder limpiarla. */ convertida: boolean }

const trabajo = () => import("./trabajo");
let obrero: Worker | null = null, siguiente = 0;
const esperan = new Map<number, (r: unknown) => void>();
function abrir(): Worker | null {
  if (obrero || typeof Worker === "undefined") return obrero;
  try {
    obrero = new Worker(new URL("./trabajador.ts", import.meta.url));
    obrero.onmessage = (e) => { sumarCausas(e.data.causas); esperan.get(e.data.id)?.(e.data.r); esperan.delete(e.data.id); };
    // Se cayó: los que esperaban lo intentan en la página.
    obrero.onerror = (e) => { apuntar(e); obrero?.terminate(); obrero = null; const l = [...esperan.values()]; esperan.clear(); for (const f of l) f(null); };
  } catch (e_) { apuntar(e_); obrero = null; }
  return obrero;
}
async function pedir<T>(que: "leer" | "quitar", archivo: Blob, nombre: string): Promise<Respuesta<T>> {
  const w = abrir();
  const r = w && await new Promise<Respuesta<T> | null>((ok) => { const id = ++siguiente; esperan.set(id, ok as (r: unknown) => void); w.postMessage({ id, que, archivo, nombre }); });
  if (r && (r.ok || r.codigo !== "carga")) return r;
  try {
    const t = await trabajo();
    return (que === "leer" ? await t.hacerLeer(archivo) : await t.hacerQuitar(archivo, nombre)) as unknown as Respuesta<T>;
  } catch (e_) { apuntar(e_); return { ok: false, codigo: "carga" }; }
}

export const motor: MotorArchivo<null, Revisado, CodigoVer> = {
  precargar: () => { abrir()?.postMessage({ precargar: true }); trabajo().catch(() => undefined); },
  convertir: async (archivo) => {
    const r = await pedir<{ leido: Leido }>("leer", archivo, archivo.name);
    return r.ok ? { ok: true, interno: { archivo, leido: r.leido } } : r;
  },
};

/** Quita los datos de un archivo ya revisado, sin volver a pedirlo. */
export async function quitar(archivo: File): Promise<({ ok: true } & Limpio) | { ok: false; codigo: CodigoVer }> {
  let fuente: Blob = archivo, nombre = archivo.name, convertida = false;
  let r = await pedir<{ blob: Blob; queda: Leido }>("quitar", fuente, nombre);
  if (!r.ok && r.codigo === "heic") {
    try {
      const { heicTo } = await import("heic-to");
      fuente = await heicTo({ blob: archivo, type: "image/jpeg", quality: 0.92 });
      nombre = nombre.replace(/\.(heic|heif|avif)$/i, "") + ".jpg";
      convertida = true;
    } catch (e_) { apuntar(e_); return { ok: false, codigo: "heic" }; }
    r = await pedir<{ blob: Blob; queda: Leido }>("quitar", fuente, nombre);
  }
  if (!r.ok) return r;
  return { ok: true, archivo: new File([r.blob], nombre, { type: r.blob.type || (convertida ? "image/jpeg" : archivo.type) }), queda: r.queda, convertida };
}
