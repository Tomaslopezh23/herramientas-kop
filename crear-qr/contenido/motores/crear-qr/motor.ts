// contenido/motores/crear-qr/motor.ts — Arma un código QR (o un enlace de WhatsApp con el suyo) y lo lee antes de darlo por bueno.
//
// Aquí no entra ningún archivo: lo que la persona escribe llega en `opciones.dato`. Todo pasa en el navegador. Qué va adentro, ./dato.ts;
// el número, ./numeros.ts; el dibujo y la lectura, ./dibujo.ts. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { armarDato, cargarNumeros, type Aviso, type Dato } from "./dato";
import { contraste, cuadrosDe, dice, enPng, enSvg, MUCHO, precargar, type Estilo } from "./dibujo";

export type { Aviso, Dato } from "./dato";
export type Codigo =
  | "vacio" | "texto_largo" | "enlace_malo" | "numero_malo" | "red_larga" | "falta_clave" | "clave_corta" | "falta_nombre" | "falta_dato"
  | "telefono_malo" | "correo_malo" | "sin_contraste" | "no_se_lee" | "no_se_pudo";
export interface Opciones extends Estilo { dato: Dato; /** Sin la extensión. */ nombre: string }
export interface Hecho {
  /** Lo que dice el código, exacto. En WhatsApp, el enlace. */
  texto: string; avisos: Aviso[]; numero?: string; pais?: string;
  png: Blob; svg: Blob; nombre: string; w: number; h: number; /** Cuadritos por lado. */ n: number; /** Lo mínimo para imprimirlo, en centímetros. */ cm: number;
}
/** Para empezar: lo que lee cualquier celular. */
export const ESTILO: Estilo = { color: "#000000", fondo: "#ffffff", tamano: 1000, margen: 4, pie: "" };
/** Con menos contraste que esto no se entrega; con menos que lo segundo, se avisa. */
export const CONTRASTE = [3, 4.5] as const;
export { cargarNumeros };

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar,
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones, a = await armarDato(o.dato), q = await cuadrosDe(a.texto), c = contraste(o.color, o.fondo), avisos = [...a.avisos];
    if (!(c.razon >= CONTRASTE[0])) fallar("sin_contraste");
    if (c.alReves) avisos.push("al_reves"); else if (c.razon < CONTRASTE[1]) avisos.push("poco_contraste");
    if (o.margen < 4) avisos.push("margen");
    if (q.n >= MUCHO) avisos.push("mucho");
    const { blob, w, h } = await enPng(q, o), svg = enSvg(q, o);
    // Medio milímetro por cuadrito, con su margen, y nunca menos de 2 cm.
    return { texto: a.texto, avisos, numero: a.numero, pais: a.pais, png: blob, svg, nombre: o.nombre, w, h, n: q.n, cm: Math.max(2, Math.ceil((q.n + o.margen * 2) * 0.05)) };
  }, "no_se_pudo"),
  armar: (h) => new File([h.png], h.nombre + ".png", { type: "image/png" }),
  /** Lee el PNG que se va a guardar y también el SVG: los dos tienen que decir lo que se escribió. */
  comprobar: async (salida, h) => {
    const p = await dice(salida, h.texto, h.n), s = p.bien && (await dice(h.svg, h.texto, h.n));
    return { completa: p.bien && p.w === h.w && p.h === h.h && !!s && s.bien, miniatura: null };
  },
};
