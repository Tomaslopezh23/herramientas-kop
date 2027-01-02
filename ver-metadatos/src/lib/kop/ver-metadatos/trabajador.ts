// src/lib/kop/ver-metadatos/trabajador.ts — hk6 · El trabajador: los archivos se leen fuera de la página, para que un PDF o un
// video grande no la congele. { id, que: "leer" | "quitar", archivo, nombre } → { id, r }. { precargar: true } no responde.
import { tomarCausas } from "../rastro";
import { hacerLeer, hacerQuitar, precargar } from "./trabajo";

const ctx = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent) => void) | null };
ctx.onmessage = async (e: MessageEvent) => {
  const { id, que, archivo, nombre, precargar: antes } = e.data;
  if (antes) return precargar();
  const r = que === "leer" ? await hacerLeer(archivo) : await hacerQuitar(archivo, nombre);
  ctx.postMessage({ id, r, causas: r.ok ? undefined : tomarCausas() });
};
