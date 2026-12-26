// src/lib/kop/fallo.ts — hk8 · Un fallo dentro de un motor es un CÓDIGO de la lista cerrada (src/lib/medicion/eventos.ts).
// Por dentro viaja como error; el motor lo atrapa y entrega { ok: false, codigo }: hacia afuera nunca lanza.

export class Fallo extends Error {}
export const fallar = (codigo: string): never => { throw new Fallo(codigo); };
/** El código de un error: el suyo si es un Fallo; si no, `otro`. */
export const codigoDe = <C extends string>(e: unknown, otro: C): C => (e instanceof Fallo ? (e.message as C) : otro);

/** Corre un trabajo y lo entrega con la forma del contrato. */
export async function sinLanzar<T, C extends string>(f: () => Promise<T>, otro: C): Promise<{ ok: true; interno: T } | { ok: false; codigo: C }> {
  try { return { ok: true, interno: await f() }; } catch (e) { return { ok: false, codigo: codigoDe(e, otro) }; }
}
