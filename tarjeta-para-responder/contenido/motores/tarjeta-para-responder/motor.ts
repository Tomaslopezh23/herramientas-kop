// contenido/motores/tarjeta-para-responder/motor.ts — Hace la tarjeta (una encuesta, un reto de 7 días o una recomendación) y la vuelve a abrir antes de darla.
//
// Aquí no entra ningún archivo: lo que la persona escribe llega en `opciones.datos`, y sus fotos, ya reducidas (abrirFoto). Todo pasa en el
// navegador. Qué lleva y qué falta, ./datos.ts; los renglones, ./letras.ts; el dibujo, ./dibujo.ts; el código del enlace, ./qr.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { abrirReducida, aImagen, type CodigoFoto, type Foto } from "../../../src/lib/kop/fotos";
import { abrirImagen, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { ordenar, revisar, type Datos, type Rotulos } from "./datos";
import { cuadra, planear, type Color, type Forma } from "./dibujo";
import { cuadrosDe, dice, precargarQr } from "./qr";

export { dichos, enlaceDe, mensaje, ordenar, repetidas, revisar, topeDe } from "./datos";
export type { Datos, Encuesta, Falta, Puesta, Recomendar, Reto, Rotulos } from "./datos";
export { cuadra, FORMAS, MINIMO, NoCabe, planear, TEMAS } from "./dibujo";
export type { Color, Forma, Plano } from "./dibujo";
export { borrarReto, guardarReto, leerReto, otroReto } from "./guardado";
export { aMano, cuantas, letras, limpio } from "./letras";
export { llenar } from "../../../src/lib/kop/fotos";
export { cuadrosDe } from "./qr";
export type { Cuadros } from "./qr";

export type Codigo =
  | CodigoFoto | "falta_pregunta" | "faltan_opciones" | "falta_nombre" | "falta_dia" | "texto_largo" | "no_cabe" | "enlace_malo" | "dos_enlaces" | "enlace_largo" | "no_se_lee";
export interface Opciones { datos: Datos; rotulos: Rotulos; forma: Forma; color: Color; /** Cómo se llama, escrito normal y sin la extensión. */ nombre: string }
export interface Hecho { salida: Blob; nombre: string; w: number; h: number; /** El enlace del código, si lleva. */ enlace: string; chulos: number }

/** El lado más largo de una foto en la tarjeta: cuatro juntas caben en la memoria de un celular. */
const LADO_FOTO = 1440;
/** Abre una foto (también HEIC) y deja solo una copia chica y derecha, sin los datos que traía. Nunca lanza. */
export const abrirFoto = (f: File): Promise<{ ok: true; interno: Foto } | { ok: false; codigo: CodigoFoto }> => sinLanzar(() => abrirReducida(f, LADO_FOTO), "no_se_pudo");
export const soltarFoto = (f: Foto) => { if (f.img instanceof HTMLCanvasElement) soltarLienzo(f.img); };

/** «Reto de 7 días» → «reto-de-7-dias». */
const nombreDe = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

/** ¿Se ve algo, o salió de un solo color? Un lienzo que no alcanzó la memoria sale en blanco sin avisar. */
function seVe(img: HTMLImageElement): boolean {
  const c = lienzo(54, Math.round((54 * img.naturalHeight) / img.naturalWidth));
  try {
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) n++;
    return d[3] === 255 && n > 20;
  } finally { soltarLienzo(c); }
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: precargarQr,
  convertir: (_, extra) => sinLanzar(async () => {
    const { datos, rotulos, forma, color, nombre } = extra!.opciones, falta = revisar(datos);
    if (falta) fallar(falta.codigo);
    const l = ordenar(datos), enlace = l.accion === "recomendar" ? l.qr : "", p = planear(l, rotulos, forma, color, enlace ? await cuadrosDe(enlace) : null);
    if (!cuadra(p, l, rotulos, forma) || !!enlace !== !!p.qr) fallar("no_se_pudo");
    const conFoto = Object.keys(p.marcos).length > 0, r = await aImagen(p.w, p.h, p.pinta, conFoto ? "image/jpeg" : "image/png", 0.92);
    return { salida: r.blob, nombre: nombreDe(nombre) + (conFoto ? ".jpg" : ".png"), w: p.w, h: p.h, enlace, chulos: p.chulos.length };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** La abre otra vez: mide lo que debe, se ve algo y el código, si lleva, dice exactamente el enlace. */
  comprobar: async (salida, h) => {
    const url = URL.createObjectURL(salida);
    try {
      const img = await abrirImagen(url);
      return { completa: salida.size > 0 && img.naturalWidth === h.w && img.naturalHeight === h.h && seVe(img) && (!h.enlace || (await dice(img, h.w, h.h, h.enlace))), miniatura: null };
    } catch { return { completa: false, miniatura: null }; } finally { URL.revokeObjectURL(url); }
  },
};
