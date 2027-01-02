// src/lib/kop/fallo.ts — hk8 · Un fallo dentro de un motor es un CÓDIGO de la lista cerrada (src/lib/medicion/eventos.ts).
// Por dentro viaja como error; el motor lo atrapa y entrega { ok: false, codigo }: hacia afuera nunca lanza.

// er1 · El error original no se pierde: queda apuntado (./rastro.ts) y sale en el informe si la herramienta termina fallando.
// Un catch que cambia un error por un código lo pasa: catch (e) { fallar("danado", e); }

import { apuntar } from "./rastro";

export class Fallo extends Error {
  /** `porque`: el error que lo causó. */
  constructor(codigo: string, porque?: unknown) { super(codigo); this.name = "Fallo"; if (porque !== undefined) this.cause = porque; }
}
export const fallar = (codigo: string, porque?: unknown): never => { throw new Fallo(codigo, porque); };
/** El código de un error: el suyo si es un Fallo; si no, `otro`. */
export const codigoDe = <C extends string>(e: unknown, otro: C): C => { apuntar(e); return e instanceof Fallo ? (e.message as C) : otro; };

/** Corre un trabajo y lo entrega con la forma del contrato. */
export async function sinLanzar<T, C extends string>(f: () => Promise<T>, otro: C): Promise<{ ok: true; interno: T } | { ok: false; codigo: C }> {
  try { return { ok: true, interno: await f() }; } catch (e) { return { ok: false, codigo: codigoDe(e, otro) }; }
}
