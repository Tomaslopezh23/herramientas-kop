// contenido/motores/cuentas-de-precio/guardado.ts — Los productos y los combos, guardados solo en este navegador para volver al otro día.
// Las otras dos cuentas no guardan nada. Lo guardado se revisa al leerlo: cualquiera pudo cambiarlo. Nada de aquí lanza.
import { apuntar } from "../../../src/lib/kop/rastro";
import { comboNuevo, cosaNueva, hayCombos, TOPES, type Combos } from "./combos";

export const LLAVE = "kop:cuentas-de-precio:combos";
const objeto = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>, lista = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []).map(objeto);
const texto = (v: unknown, n: number, si = "") => (typeof v === "string" ? v.slice(0, n) : si);
export const LARGO = { nombre: 60, numero: 40, simbolo: 5 };

export const serie = (s: Combos) => JSON.stringify({ v: 1, ...s });
/** Lo que hay en ese texto, o null si no sirve. Los números de cada producto se dan de nuevo: así no hay dos iguales. */
export function leerGuardado(crudo: string | null): Combos | null {
  let x: Record<string, unknown>;
  try { x = objeto(JSON.parse(crudo ?? "null")); } catch { apuntar(new Error("lo guardado no es JSON")); return null; } // el error del navegador trae un pedazo de lo guardado: serían sus productos o sus costos
  if (x.v !== 1 || !Array.isArray(x.cosas) || !Array.isArray(x.combos)) return null;
  const ids = new Map<string, number>();
  const cosas = lista(x.cosas, TOPES.productos).map((y) => {
    const c = cosaNueva({ nombre: texto(y.nombre, LARGO.nombre), hay: texto(y.hay, LARGO.numero), apartados: texto(y.apartados, LARGO.numero, "0"), precio: texto(y.precio, LARGO.numero), costo: texto(y.costo, LARGO.numero) });
    if (!ids.has(String(y.id))) ids.set(String(y.id), c.id);
    return c;
  });
  const combos = lista(x.combos, TOPES.combos).map((y) => {
    const lleva: Record<string, number> = {};
    for (const [k, n] of Object.entries(objeto(y.lleva))) { const id = ids.get(k); if (id && Number.isInteger(n) && (n as number) > 0) lleva[id] = Math.min(n as number, TOPES.lleva); }
    return comboNuevo({ nombre: texto(y.nombre, LARGO.nombre), lleva, precio: texto(y.precio, LARGO.numero), ofrece: texto(y.ofrece, LARGO.numero) });
  });
  return { cosas: cosas.length ? cosas : [cosaNueva()], combos: combos.length ? combos : [comboNuevo()], simbolo: texto(x.simbolo, LARGO.simbolo) };
}
/** Tal cual, para saber si otra pestaña lo cambió. */
export const crudo = (): string | null => { try { return localStorage.getItem(LLAVE); } catch { return null; } };
export const guardados = (): Combos | null => { const c = crudo(), s = c ? leerGuardado(c) : null; return hayCombos(s) ? s : null; };
/** ¿Quedó guardado? Un navegador en privado o sin espacio puede no dejar: entonces no se promete. */
export function guardarCombos(s: Combos): boolean { const x = serie(s); try { localStorage.setItem(LLAVE, x); return localStorage.getItem(LLAVE) === x; } catch { return false; } }
export function olvidar(): void { try { localStorage.removeItem(LLAVE); } catch { /* no dejaba guardar: no hay nada */ } }
/** Se prueba antes de prometerlo, sin dejar nada. */
export function deja(): boolean { try { localStorage.setItem(`${LLAVE}:prueba`, "1"); localStorage.removeItem(`${LLAVE}:prueba`); return true; } catch { return false; } }
