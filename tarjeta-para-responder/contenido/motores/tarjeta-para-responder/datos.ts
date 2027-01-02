// contenido/motores/tarjeta-para-responder/datos.ts — Lo que lleva cada tarjeta: sus topes, lo que le falta, el enlace y el mensaje de texto.
import type { Foto } from "../../../src/lib/kop/fotos";
import { cuantas, limpio } from "./letras";

/** Una foto ya reducida, con el lugar que se ve. */
export interface Puesta { img: Foto; fx: number; fy: number }
export interface Encuesta { accion: "encuesta"; pregunta: string; opciones: { texto: string; foto?: Puesta | null }[]; pie: string }
export interface Reto { accion: "reto"; nombre: string; dias: { texto: string; hecho: boolean }[]; regla: string }
export interface Recomendar { accion: "recomendar"; lista: { nombre: string; de: string; enlace: string }[]; para: string; porque: string; pedir: boolean; foto?: Puesta | null; qr: boolean }
export type Datos = Encuesta | Reto | Recomendar;
/** Lo que la tarjeta dice por su cuenta, en el idioma de la página. */
export interface Rotulos { dia: string; avance: string; para: string; recomiendo: string; pedir: string; escanea: string; soloFoto: string }

/** Las letras que caben en cada campo. */
export const TOPES = { pregunta: 90, op: 40, pie: 50, nombre: 50, dia: 45, regla: 70, nom: 60, de: 40, para: 30, porque: 120 } as const;
export const MAX_OPCIONES = 4, MAX_LISTA = 5, DIAS = 7;
export const LETRAS = ["A", "B", "C", "D"] as const;
export const topeDe = (campo: string): number => TOPES[campo.replace(/\d+$/, "") as keyof typeof TOPES] ?? Infinity;

export interface Falta { codigo: string; campo: string }
const pon = (t: string, v: Record<string, string | number>) => t.replace(/\{([A-Z]+)\}/g, (x, k) => (k in v ? String(v[k]) : x));

/** El enlace que hay en lo escrito, tal cual: solo se le agrega https:// si no lo trae. Las apps suelen copiar una frase con el enlace adentro. */
export function enlaceDe(s: string): { url: string; completo: boolean } | { codigo: "enlace_malo" | "dos_enlaces" } | null {
  const t = limpio(s), malo = { codigo: "enlace_malo" } as const;
  if (!t) return null;
  // Dos pegados sin espacio: «…/ahttps://…» o «…/a,https://…». Uno adentro de otro («?u=https://…») no se toca.
  const suelto = t.replace(/([\p{L}\p{N}])(https?:\/\/)/giu, "$1 $2").replace(/[,;|]+(https?:\/\/)/gi, " $1"), sin = (x: string) => {
    x = x.replace(/[.,;:!?…'"»”’\]}>]+$/u, "");
    for (let sobran = Math.min(20, x.split(")").length - x.split("(").length); sobran > 0 && x.endsWith(")"); sobran--) x = x.slice(0, -1).replace(/[.,;:!?…]+$/u, "");
    return x;
  };
  let hay = [...suelto.matchAll(/(^|[^\p{L}\p{N}=&?/%#])(https?:\/\/[^\s<>"«»“”]+)/giu)].map((m) => sin(m[2])), completo = false;
  if (!hay.length) {
    if (/:\/\/|^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t)) return malo;
    const solo = !t.includes(" ");
    hay = t.split(" ").map((x) => sin(x.replace(/^[("'«“¡¿[]+/u, ""))).filter((x) => /^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+(:\d+)?([/?#]\S*)?$/u.test(x) && (solo || /^www\./i.test(x) || x.includes("/")))
      .filter((x) => x.includes("/") || !/\.(mp3|mp4|m4a|wav|pdf|jpe?g|png|docx?|txt)$/i.test(x)).map((x) => "https://" + x);
    completo = true;
  }
  const distintos = [...new Set(hay)];
  if (distintos.length > 1) return { codigo: "dos_enlaces" };
  if (!distintos.length) return malo;
  try {
    const u = new URL(distintos[0]), casa = u.hostname;
    if (!/^https?:$/.test(u.protocol) || !/^(?:[^.]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(casa) && !/^\d+\.\d+\.\d+\.\d+$/.test(casa) || (completo && /^[\d.]+$/.test(casa))) return malo;
    return { url: distintos[0], completo };
  } catch { return malo; }
}

/** Lo mismo que se escribió, ya limpio y sin lo vacío. `campo` recuerda de dónde salió cada cosa. */
export type Lista =
  | { accion: "encuesta"; pregunta: string; opciones: { campo: string; letra: string; texto: string; foto: Puesta | null }[]; pie: string }
  | { accion: "reto"; nombre: string; dias: { campo: string; n: number; texto: string; hecho: boolean }[]; hechos: number; regla: string }
  | { accion: "recomendar"; lista: { campo: string; i: number; nombre: string; de: string; enlace: string }[]; para: string; porque: string; pedir: boolean; foto: Puesta | null; /** El enlace que va en el código; vacío si no lleva. */ qr: string };

export function ordenar(d: Datos): Lista {
  if (d.accion === "encuesta") return {
    accion: d.accion, pregunta: limpio(d.pregunta), pie: limpio(d.pie),
    opciones: d.opciones.slice(0, MAX_OPCIONES).map((o, i) => ({ campo: "op" + i, letra: "", texto: limpio(o.texto), foto: o.foto ?? null })).filter((o) => o.texto || o.foto).map((o, i) => ({ ...o, letra: LETRAS[i] })),
  };
  if (d.accion === "reto") {
    const dias = Array.from({ length: DIAS }, (_, i) => ({ campo: "dia" + i, n: i + 1, texto: limpio(d.dias[i]?.texto ?? ""), hecho: !!d.dias[i]?.hecho }));
    return { accion: d.accion, nombre: limpio(d.nombre), dias, hechos: dias.filter((x) => x.hecho).length, regla: limpio(d.regla) };
  }
  const lista = d.lista.slice(0, MAX_LISTA).map((x, i) => { const e = enlaceDe(x.enlace); return { campo: "nom" + i, i, nombre: limpio(x.nombre), de: limpio(x.de), enlace: e && "url" in e ? e.url : "" }; }).filter((x) => x.nombre || x.de || limpio(d.lista[x.i].enlace));
  return { accion: d.accion, lista, para: limpio(d.para), porque: limpio(d.porque), pedir: d.pedir, foto: d.foto ?? null, qr: d.qr && lista.length === 1 ? lista[0].enlace : "" };
}

/** Lo primero que falta o que sobra, con el campo que hay que arreglar. Null si ya se puede hacer la tarjeta. */
export function revisar(d: Datos): Falta | null {
  const l = ordenar(d), largo = (campos: [string, string][]) => { const x = campos.find(([c, t]) => cuantas(t) > topeDe(c)); return x ? { codigo: "texto_largo", campo: x[0] } : null; };
  if (l.accion === "encuesta") {
    if (!l.pregunta && !l.opciones.length) return { codigo: "vacio", campo: "pregunta" };
    if (!l.pregunta) return { codigo: "falta_pregunta", campo: "pregunta" };
    if (l.opciones.length < 2) { const i = (d as Encuesta).opciones.findIndex((o) => !limpio(o.texto) && !o.foto); return { codigo: "faltan_opciones", campo: "op" + Math.max(0, i) }; }
    return largo([["pregunta", l.pregunta], ...l.opciones.map((o): [string, string] => [o.campo, o.texto]), ["pie", l.pie]]);
  }
  if (l.accion === "reto") {
    const dia = l.dias.find((x) => !x.texto);
    if (!l.nombre && l.dias.every((x) => !x.texto)) return { codigo: "vacio", campo: "nombre" };
    if (!l.nombre) return { codigo: "falta_nombre", campo: "nombre" };
    if (dia) return { codigo: "falta_dia", campo: dia.campo };
    return largo([["nombre", l.nombre], ...l.dias.map((x): [string, string] => [x.campo, x.texto]), ["regla", l.regla]]);
  }
  if (!l.lista.length) return { codigo: "vacio", campo: "nom0" };
  const sin = l.lista.find((x) => !x.nombre);
  if (sin) return { codigo: "falta_nombre", campo: sin.campo };
  for (const x of l.lista) { const e = enlaceDe((d as Recomendar).lista[x.i].enlace); if (e && "codigo" in e) return { codigo: e.codigo, campo: "enl" + x.i }; }
  return largo([...l.lista.flatMap((x): [string, string][] => [[x.campo, x.nombre], ["de" + x.i, x.de]]), ["para", l.para], ["porque", l.porque]]);
}
/** ¿Hay dos opciones que dicen lo mismo? */
export function repetidas(d: Encuesta): boolean {
  const l = d.opciones.map((o) => limpio(o.texto).normalize("NFKC").toLowerCase()).filter(Boolean);
  return new Set(l).size < l.length;
}

/** Cada texto que tiene que verse en la imagen, en orden. Lo dibujado se compara con esto antes de entregarla. */
export function dichos(l: Lista, r: Rotulos): { campo: string; texto: string }[] {
  const v: [string, string][] =
    l.accion === "encuesta" ? [["pregunta", l.pregunta], ...l.opciones.flatMap((o): [string, string][] => [["letra" + o.campo.slice(2), o.letra], [o.campo, o.texto]]), ["pie", l.pie]]
    : l.accion === "reto" ? [["nombre", l.nombre], ["avance", l.hechos ? pon(r.avance, { N: l.hechos, T: DIAS }) : ""], ...l.dias.flatMap((x): [string, string][] => [["rot" + (x.n - 1), pon(r.dia, { N: x.n })], [x.campo, x.texto]]), ["regla", l.regla]]
    : [["para", l.para ? pon(r.para, { NOMBRE: l.para }) : r.recomiendo], ...l.lista.flatMap((x, i): [string, string][] => [["num" + x.i, l.lista.length > 1 ? String(i + 1) : ""], [x.campo, x.nombre], ["de" + x.i, x.de]]), ["porque", l.porque], ["pedir", l.pedir ? r.pedir : ""], ["escanea", l.qr ? r.escanea : ""]];
  return v.filter(([, t]) => t).map(([campo, t]) => ({ campo, texto: limpio(t) }));
}

/** La tarjeta, en palabras: los mismos textos y en el mismo orden. Aquí los enlaces sí se pueden tocar. */
export function mensaje(d: Datos, r: Rotulos): string {
  const l = ordenar(d), partes: string[] = [];
  if (l.accion === "encuesta") partes.push(l.pregunta, l.opciones.map((o) => `${o.letra}. ${o.texto || r.soloFoto}`).join("\n"), l.pie);
  else if (l.accion === "reto") partes.push([l.nombre, l.hechos ? pon(r.avance, { N: l.hechos, T: DIAS }) : ""].filter(Boolean).join("\n"), l.dias.map((x) => `${x.hecho ? "✅ " : ""}${pon(r.dia, { N: x.n })}: ${x.texto}`).join("\n"), l.regla);
  else partes.push(l.para ? pon(r.para, { NOMBRE: l.para }) : r.recomiendo, ...l.lista.map((x, i) => [(l.lista.length > 1 ? `${i + 1}. ` : "") + x.nombre, x.de, x.enlace].filter(Boolean).join("\n")), l.porque, l.pedir ? r.pedir : "");
  return partes.filter(Boolean).join("\n\n");
}
