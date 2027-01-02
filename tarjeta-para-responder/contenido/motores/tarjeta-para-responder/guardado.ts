// contenido/motores/tarjeta-para-responder/guardado.ts — El reto, guardado solo en este navegador para volver cada día. La encuesta y la recomendación no se guardan.
import { DIAS, type Reto } from "./datos";
import { FORMAS, TEMAS, type Color, type Forma } from "./dibujo";

export const LLAVE = "kop:reto-de-7-dias";
export interface RetoGuardado { reto: Reto; forma: Forma; color: Color }
const texto = (v: unknown) => (typeof v === "string" ? v.slice(0, 600) : "");

/** Lo que había, revisado: cualquiera pudo cambiarlo. Null si no hay nada que sirva. */
export function leerReto(): RetoGuardado | null {
  try {
    const d = JSON.parse(localStorage.getItem(LLAVE) ?? "null") as Record<string, unknown> | null;
    if (!d || d.v !== 1 || !Array.isArray(d.dias) || d.dias.length !== DIAS) return null;
    const dias = d.dias.map((x: unknown) => { const y = (x && typeof x === "object" ? x : {}) as Record<string, unknown>; return { texto: texto(y.texto), hecho: y.hecho === true }; });
    const reto: Reto = { accion: "reto", nombre: texto(d.nombre), dias, regla: texto(d.regla) };
    if (!reto.nombre && dias.every((x) => !x.texto)) return null;
    return { reto, forma: Object.keys(FORMAS).includes(d.forma as string) ? (d.forma as Forma) : "historia", color: Object.keys(TEMAS).includes(d.color as string) ? (d.color as Color) : "noche" };
  } catch { return null; }
}
const serie = ({ reto, forma, color }: RetoGuardado) => JSON.stringify({ v: 1, nombre: reto.nombre, dias: reto.dias, regla: reto.regla, forma, color });
/** Lo que se guardó desde otra pestaña, si no es lo mismo que hay en esta. */
export function otroReto(x: RetoGuardado): RetoGuardado | null {
  try { return localStorage.getItem(LLAVE) === serie(x) ? null : leerReto(); } catch { return null; }
}
/** ¿Quedó guardado? Un navegador en privado o sin espacio puede no dejar: entonces no se promete. */
export function guardarReto(x: RetoGuardado): boolean {
  const s = serie(x);
  try { localStorage.setItem(LLAVE, s); return localStorage.getItem(LLAVE) === s; } catch { return false; }
}
export function borrarReto() { try { localStorage.removeItem(LLAVE); } catch { /* no dejó guardar: no hay nada que borrar */ } }
