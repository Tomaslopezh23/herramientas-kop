// contenido/motores/enlaces/motor.ts — Arma enlaces con lo que la persona escribe y los vuelve a abrir antes de entregarlos.
//
// «utm»: un enlace por creador y lugar (./utm.ts). «dedicar»: un mensaje, una canción y hasta tres fotos dentro de un solo enlace
// (./carta.ts, ./fotos.ts, ./qr.ts). Aquí no entra ningún archivo: todo llega en `opciones`. No visita ningún enlace y no sale nada a
// internet. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { sinLanzar } from "../../../src/lib/kop/fallo";
import { leerEnlace, precargarCarta, revisar, type Carta } from "./carta";
import { abre, conFotos, soltarChicas } from "./fotos";
import { diceQr, hacerQr, precargarQr } from "./qr";
import { comprobarUtm, enCsv, hacerUtm, type DatosUtm, type HechoUtm } from "./utm";

export type { DatosUtm, Enlace, HechoUtm, Lugar } from "./utm";
export type { Carta } from "./carta";
export { leerCreadores, paraPegar } from "./utm";
export { appDe, comoBlob, esCarta, escribirEnlace, leerCancion, leerEnlace, letras } from "./carta";
export { abre, chicaDe, conFotos } from "./fotos";

export type Codigo =
  | "falta_pagina" | "falta_mensaje" | "pagina_mala" | "falta_campana" | "falta_lugar" | "falta_otro" | "creadores_malos" | "muchos_creadores" | "muchos_enlaces"
  | "texto_largo" | "nombre_largo" | "cancion_mala" | "cantidad" | "no_cabe" | "danado" | "no_compatible" | "avif_no_compatible" | "imagen_grande" | "no_se_pudo";
export interface DatosCarta { /** La dirección de la página que la va a mostrar, sin #. */ base: string; para: string; mensaje: string; de: string; cancion: string; estilo: number; fotos: File[]; nombre: string }
export type Opciones = ({ accion: "utm" } & DatosUtm) | ({ accion: "dedicar" } & DatosCarta);
export interface HechoCarta { accion: "dedicar"; url: string; carta: Carta; qr: Blob | null; nombre: string }
export type Hecho = HechoUtm | HechoCarta;

const iguales = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([precargarCarta(), precargarQr()]); },
  convertir: (_, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra!.opciones;
    if (o.accion === "utm") return hacerUtm(o);
    const { url, carta } = await conFotos(o.base, revisar(o), o.fotos), qr = await hacerQr(url);
    return { accion: "dedicar", url, carta, qr: qr && (await diceQr(qr, url)) ? qr : null, nombre: o.nombre };
  }, "no_se_pudo"),
  /** La hoja de cálculo, o el enlace en un archivo de texto. */
  armar: (h) => (h.accion === "utm" ? new File([enCsv(h)], h.datos.nombre + ".csv", { type: "text/csv" }) : new File([h.url], h.nombre + ".txt", { type: "text/plain" })),
  /** Vuelve a leer lo que se va a entregar y lo compara con lo escrito. */
  comprobar: async (salida, h) => {
    if (h.accion === "utm") {
      // text() le quita la marca del principio; los bytes, no.
      const b = new Uint8Array(await salida.arrayBuffer());
      return { completa: b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf && comprobarUtm(new TextDecoder().decode(b), h), miniatura: null };
    }
    const url = await salida.text(), r = await leerEnlace(new URL(url).hash), a = h.carta;
    if (url !== h.url || !("carta" in r)) return { completa: false, miniatura: null };
    const c = r.carta, bien = c.para === a.para && c.mensaje === a.mensaje && c.de === a.de && c.cancion === a.cancion && c.estilo === a.estilo && c.fotos.length === a.fotos.length && c.fotos.every((f, i) => iguales(f, a.fotos[i]));
    return { completa: bien && (await Promise.all(c.fotos.map(abre))).every(Boolean), miniatura: null };
  },
  soltar: soltarChicas,
};
