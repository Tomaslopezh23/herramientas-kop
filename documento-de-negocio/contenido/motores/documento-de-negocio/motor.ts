// contenido/motores/documento-de-negocio/motor.ts — De unos campos a un PDF: cotización, orden de compra, media kit e informe de redes.
//
// Aquí no entra ningún archivo: lo que la persona escribe llega en `opciones.d`. Las cuentas, ./cuentas.ts; cómo se leen los números,
// ./numeros.ts; qué falta, ./problemas.ts; cómo se ve, ./hoja-negocio.ts, ./media-kit.ts e ./informe.ts. Antes de entregarlo lo vuelve a
// abrir (./comprobar.ts). Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import { limpiaNombre } from "../../../src/lib/kop/fotos";
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { precargarPdfjs } from "../../../src/lib/kop/pdf/pdfjs";
import { abrirYLeer, cuadra, dicenLoMismo, sumanBien } from "./comprobar";
import { hojaInforme, leerInforme } from "./informe";
import { hojaNegocio, type Rejas } from "./hoja-negocio";
import { limpio } from "./letra";
import { hojaMedia, leerMedia } from "./media-kit";
import { MUESTRA, type Accion, type Documento, type Informe, type Media, type Negocio } from "./modelo";
import { leerNegocio, type Leida } from "./negocio";
import { estiloDe, type Estilo } from "./numeros";
import { cargarTaller, type Papel, type Suma } from "./pdf";
import { hayAlgo, type CodigoCampo, type Problema } from "./problemas";
import type { TextosPdf } from "./textos";

export type Codigo = CodigoCampo | "vacio" | "carga" | "no_cuadra" | "no_se_pudo";
export interface Opciones { accion: Accion; d: Documento; t: TextosPdf; lang: string }
export interface Hecho { pdf: Blob; nombre: string; escrito: string[]; sumas: Suma[]; estilo: Estilo; tabla: { L: Leida; rejas: Rejas } | null; imagenes: number }

/** Lo que falta o no se entiende, con su lugar. Vacío: se puede hacer. */
export function revisar({ accion: a, d, t, lang }: Opciones): { problemas: Problema[]; /** Los números sin origen (media kit): se avisa, no se impide. */ sinOrigen: string[] } {
  if (!hayAlgo({ ...d, moneda: "", fecha: "", mes: "", hoja: "", color: "" }, MUESTRA[a]) && !("logo" in d && d.logo)) return { problemas: [{ codigo: "vacio", ruta: a === "informe" ? "cliente" : a === "media-kit" ? "nombre" : "emisor.nombre" }], sinOrigen: [] };
  if (a === "media-kit") return leerMedia(d as Media, t, lang);
  return { problemas: a === "informe" ? leerInforme(d as Informe, t, lang).problemas : leerNegocio(a, d as Negocio, t, lang).problemas, sinOrigen: [] };
}
const nombreDe = (partes: string[]) => limpiaNombre(partes.map((x) => limpio(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "")).filter(Boolean).join("-").slice(0, 80)) + ".pdf";

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarTaller(), precargarPdfjs()]); },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones, { accion: a, d, t, lang } = o, p = revisar(o).problemas[0]; if (p) fallar(p.codigo);
    const hecho = (x: { pdf: Blob; papel: Papel }, nombre: string, estilo: Estilo, tabla: Hecho["tabla"] = null): Hecho => ({ pdf: x.pdf, nombre, escrito: x.papel.escrito, sumas: x.papel.sumas, estilo, tabla, imagenes: x.papel.imagenes });
    if (a === "media-kit") { const m = d as Media; return hecho(await hojaMedia(m, leerMedia(m, t, lang), lang, t), nombreDe([t.archivos.deMedia, m.nombre]), estiloDe(lang, m.miles)); }
    if (a === "informe") { const i = d as Informe, L = leerInforme(i, t, lang); return hecho(await hojaInforme(i, L, lang, t), nombreDe([t.archivos.deInforme, i.cliente, i.campana ? i.nombreCampana : i.mes]), L.moneda.estilo); }
    const n = d as Negocio, L = leerNegocio(a, n, t, lang), h = await hojaNegocio(a, n, L, lang, t);
    return hecho(h, nombreDe([a === "orden" ? t.archivos.deOrden : n.presupuesto ? t.archivos.dePresupuesto : t.archivos.deCotizacion, n.numero]), L.moneda.estilo, { L, rejas: h.rejas });
  }, "no_se_pudo"),
  armar: (h) => new File([h.pdf], h.nombre, { type: "application/pdf" }),
  /** Lo vuelve a abrir: está todo lo que se escribió, y las cuentas, hechas otra vez desde el papel, dan lo mismo. */
  comprobar: async (salida, h) => { try { return { completa: await abrirYLeer(salida, ({ paginas, lista, dentro }) => paginas > 0 && dentro && dicenLoMismo(lista, h.escrito) && sumanBien(h.sumas, h.estilo) && (!h.tabla || cuadra(lista, h.tabla.L, h.tabla.rejas))), miniatura: null }; } catch { return { completa: false, miniatura: null }; } },
};

// Lo que usan la prueba y las medidas.
export { soltarPdf } from "../../../src/lib/kop/pdf/pdfjs";
export { alCambiarMiles, otra, paraGuardar, sano, siguiente, vacio } from "./modelo";
export { reducir } from "./imagenes";
export { dibuja, encima, enlace, legible, contraste, noDibuja, sinEso } from "./letra";
export { escribir, estiloDe, leer, leerCantidad, monedaDe, plata, releer } from "./numeros";
export { cuentas } from "./cuentas";
export { MUESTRA, leerNegocio, leerInforme };
export * as fechas from "./fechas";
