// src/lib/kop/rastro.ts — er1 · La caja negra de una herramienta: lo último que pasó y los errores originales, en la memoria de la página.
//
// Un motor convierte sus fallos en un código corto («danado») para poder decírselos a la persona. El error de verdad —qué dijo el navegador y
// en qué línea— se guarda aquí, y sale en el informe si la herramienta termina fallando (src/lib/medicion/informe.ts). Si todo sale bien, no
// se usa ni sale de la página.
//
//   anotar("abrió el PDF: 12 páginas")   un paso del trabajo, en palabras nuestras. Nunca un nombre de archivo ni lo que alguien escribió.
//   apuntar(e)                           un error atrapado, aunque se siga por otro camino. Lo llama cada catch que cambia un error por un código.
//
// El estado cuelga de globalThis: la página, un motor empacado y un trabajador usan la misma forma. Sin dependencias.

export interface Apunte { en: number; que: string }
/** Un error ya leído: se puede mandar de un trabajador a la página. */
export interface Causa { en: number; clase: string; mensaje: string; pila: string; codigo?: string; porque?: Causa }
interface Rastro { pasos: Apunte[]; causas: (Causa | { en: number; e: unknown })[]; senal: number }

const CLAVE = Symbol.for("koptiva.rastro"), g = globalThis as unknown as Record<symbol, Rastro | undefined>;
export const rastro = (): Rastro => (g[CLAVE] ??= { pasos: [], causas: [], senal: 0 });
const ahora = () => Math.round(performance.now());

export function anotar(que: string): void {
  const r = rastro();
  r.senal = ahora();
  r.pasos.push({ en: r.senal, que: String(que).slice(0, 160) });
  if (r.pasos.length > 40) r.pasos.splice(5, r.pasos.length - 40); // los primeros dicen cómo empezó
}
/** El trabajo avanza, aunque no haya nada que contar: sin señales un minuto, se informa como trabado. */
export const sigue = (): void => { rastro().senal = ahora(); };

export function apuntar(e: unknown): void {
  const { causas } = rastro();
  if (causas.some((c) => "e" in c && c.e === e)) return;
  causas.push({ en: ahora(), e }); // se lee solo si hace falta: un catch en un ciclo no cuesta nada
  if (causas.length > 12) causas.shift();
}
/** Lo que mandó un trabajador. */
export const sumarCausas = (l: unknown): void => { if (Array.isArray(l)) { const { causas } = rastro(); for (const c of l.slice(-6)) if (c && typeof c === "object") causas.push({ ...(c as Causa), en: ahora() }); while (causas.length > 12) causas.shift(); } };

/** Un error cualquiera, en palabras: también los que no son un Error (un texto, un objeto con código, un evento). */
export function leerCausa(e: unknown, en = ahora(), hondo = 0): Causa {
  const x = e as { name?: unknown; message?: unknown; stack?: unknown; cause?: unknown; codigo?: unknown; type?: unknown } | null | undefined;
  const t = (v: unknown, n: number) => { try { return v == null ? "" : String(v).slice(0, n); } catch { return "(no se puede leer)"; } };
  const suelto = !x || typeof x !== "object";
  return {
    en, clase: suelto ? typeof e : t(x.name, 60) || t((x as object).constructor?.name, 60) || "Objeto",
    mensaje: suelto ? t(e, 400) : t(x.message, 400) || (x.type ? `evento ${t(x.type, 40)}` : ""), pila: suelto ? "" : t(x.stack, 3000),
    ...(!suelto && x.codigo ? { codigo: t(x.codigo, 40) } : {}), ...(!suelto && x.cause != null && hondo < 3 ? { porque: leerCausa(x.cause, en, hondo + 1) } : {}),
  };
}
export const causas = (): Causa[] => rastro().causas.map((c) => ("e" in c ? leerCausa(c.e, c.en) : c));
/** Las causas, y se vacía: cada fallo se lleva las suyas. */
export function tomarCausas(): Causa[] { const l = causas(); rastro().causas = []; return l; }
/** Salió bien: lo que falló en el camino ya no explica nada. */
export const olvidarCausas = (): void => { rastro().causas = []; };
