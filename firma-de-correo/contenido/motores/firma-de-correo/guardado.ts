// contenido/motores/firma-de-correo/guardado.ts — Lo escrito, guardado solo en este navegador para volver a cambiar un dato. El logo no se guarda.
import { apuntar } from "../../../src/lib/kop/rastro";
import { TEXTOS_DE, VACIA, estaVacia, type Datos, type Enlace } from "./firma";

export const LLAVE = "kop:firma-de-correo";
const TIPOS = ["instagram", "linkedin", "whatsapp", "otro"];
const texto = (v: unknown) => (typeof v === "string" ? v.slice(0, 2000) : "");

/** Lo que había, revisado: cualquiera pudo cambiarlo. Null si no hay nada que sirva. */
export function leer(): Datos | null {
  try {
    const d = JSON.parse(localStorage.getItem(LLAVE) ?? "null") as Record<string, unknown> | null;
    if (!d || d.v !== 1) return null;
    const l = Array.isArray(d.enlaces) ? d.enlaces : [], r: Datos = {
      ...VACIA, ...Object.fromEntries(TEXTOS_DE.map((k) => [k, texto(d[k])])),
      enlaces: VACIA.enlaces.map((e, i) => { const x = (l[i] && typeof l[i] === "object" ? l[i] : {}) as Record<string, unknown>; return { tipo: TIPOS.includes(x.tipo as string) ? (x.tipo as Enlace["tipo"]) : e.tipo, valor: texto(x.valor), nombre: texto(x.nombre) }; }),
      diseno: d.diseno === "sencilla" ? "sencilla" : "linea", color: typeof d.color === "string" && /^#[\da-f]{6}$/i.test(d.color) ? d.color : VACIA.color,
    };
    return estaVacia(r) ? null : r;
  } catch (e) { apuntar(e); return null; }
}
/** ¿Quedó guardado? En privado o sin espacio puede no dejar: entonces no se promete. */
export function guardarDatos(d: Datos): boolean {
  try {
    if (estaVacia(d)) { localStorage.removeItem(LLAVE); return true; }
    const s = JSON.stringify({ v: 1, ...d });
    localStorage.setItem(LLAVE, s);
    return localStorage.getItem(LLAVE) === s;
  } catch (e) { apuntar(e); return false; }
}
export function borrarDatos() { try { localStorage.removeItem(LLAVE); } catch (e) { apuntar(e); /* no dejó guardar: no hay nada que borrar */ } }
