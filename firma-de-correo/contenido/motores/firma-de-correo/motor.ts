// contenido/motores/firma-de-correo/motor.ts — Arma una firma de correo con lo que la persona escribe y la vuelve a leer antes de darla por buena.
//
// Aquí no entra ningún archivo: los datos llegan en `opciones`. La firma, ./firma.ts; el logo, que va aparte, ./logo.ts; lo guardado en el navegador,
// ./guardado.ts. `hacer` es inmediato: la caja lo usa mientras se escribe. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { estaBien, estaVacia, hacer, limpio, TOPE, type Datos, type Firma } from "./firma";

export { contrasteBlanco, enlaceDe, estaBien, estaVacia, hacer, limpio, numeroDe, paginaDe, TOPE, VACIA } from "./firma";
export type { Aviso, Datos, Diseno, Enlace, Firma, TipoEnlace } from "./firma";
export { borrarDatos, guardarDatos, leer, LLAVE } from "./guardado";
export type { CodigoLogo, Logo } from "./logo";
export const cargarLogo = () => import("./logo");

export type Codigo = "vacio" | "falta_nombre" | "texto_largo" | "no_se_pudo";
export type Hecho = Firma & { datos: Datos };

/** Por qué no se puede copiar todavía, o null. */
export function falta(d: Datos, f: Firma): Codigo | null {
  if (estaVacia(d)) return "vacio";
  if (!limpio(d.nombre)) return "falta_nombre";
  if (f.html.length > TOPE) return "texto_largo";
  return estaBien(f.html, f.texto, d) ? null : "no_se_pudo";
}

export const motor: MotorArchivo<Datos, Hecho, Codigo> = {
  precargar: async () => { await cargarLogo(); },
  convertir: (_, extra) => sinLanzar(async () => {
    const d = extra!.opciones, f = hacer(d), q = falta(d, f);
    if (q) fallar(q);
    return { ...f, datos: d };
  }, "no_se_pudo"),
  /** Lo que se copia, como archivo: solo para revisarlo. A la persona no se le da. */
  armar: (h) => new File([h.html], "firma.html", { type: "text/html" }),
  comprobar: async (salida, h) => ({ completa: estaBien(await salida.text(), h.texto, h.datos), miniatura: null }),
};
