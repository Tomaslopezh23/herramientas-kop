// contenido/motores/horas-trabajadas/guardado.ts — La semana, guardada solo en este navegador para llenarla día por día.
// Lo guardado se revisa al leerlo: cualquiera pudo cambiarlo. Nada de aquí lanza.
import { apuntar } from "../../../src/lib/kop/rastro";
import { aMinutos, DIAS, semanaNueva, tieneAlgo, TOPES, turnoNuevo, type Semana, type Turno } from "./cuentas";

export const LLAVE = "kop:horas-trabajadas";
const hora = (v: unknown) => (typeof v === "string" && aMinutos(v) !== null ? v : "");
const objeto = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;

export const serie = (s: Semana) => JSON.stringify({ v: 1, dias: s.dias.map((d) => d.map(({ entrada, salida, descanso, parte }) => ({ entrada, salida, descanso, parte }))), noche: s.noche });
/** La semana que hay en ese texto, o null si no sirve. */
export function leer(crudo: string | null): Semana | null {
  let x: Record<string, unknown>;
  try { x = objeto(JSON.parse(crudo ?? "null")); } catch { apuntar(new Error("lo guardado no es JSON")); return null; } // el error del navegador trae un pedazo de lo guardado: serían sus horas
  if (x.v !== 1 || !Array.isArray(x.dias) || x.dias.length !== DIAS) return null;
  const n = objeto(x.noche), dias = x.dias.map((d: unknown) => {
    const l = (Array.isArray(d) ? d : []).slice(0, TOPES.turnos).map((y: unknown): Turno => {
      const t = objeto(y);
      return turnoNuevo({ entrada: hora(t.entrada), salida: hora(t.salida), descanso: typeof t.descanso === "string" ? t.descanso.slice(0, 6) : "0", parte: t.parte === "dia" || t.parte === "noche" ? t.parte : null });
    });
    return l.length ? l : [turnoNuevo()];
  });
  return { dias, noche: { va: n.va === true, desde: hora(n.desde), hasta: hora(n.hasta) } };
}
/** Lo escrito tal cual, para saber si otra pestaña lo cambió. */
export const crudo = (): string | null => { try { return localStorage.getItem(LLAVE); } catch { return null; } };
export const guardada = (): Semana | null => leer(crudo());
export const hayAlgo = (s: Semana | null) => !!s?.dias.some((d) => d.some(tieneAlgo));
/** ¿Quedó guardada? Un navegador en privado o sin espacio puede no dejar: entonces no se promete. */
export function guardar(s: Semana): boolean {
  const x = serie(s);
  try { localStorage.setItem(LLAVE, x); return localStorage.getItem(LLAVE) === x; } catch { return false; }
}
/** Se prueba antes de prometerlo, sin dejar nada. */
export function deja(): boolean {
  try { localStorage.setItem(`${LLAVE}:prueba`, "1"); localStorage.removeItem(`${LLAVE}:prueba`); return true; } catch { return false; }
}
export const otraSemana = (s: Semana): Semana => semanaNueva(s.noche);
