// contenido/motores/enlaces/utm.ts — De una página, una campaña, unos creadores y unos lugares, un enlace con etiquetas por cada par.
//
// Google Analytics distingue mayúsculas (https://support.google.com/analytics/answer/10917952): todo sale en minúsculas, sin tildes y con _
// en vez de espacios. Lo que la página ya traía se deja como estaba; solo se cambian las cuatro etiquetas de aquí.
import { fallar } from "../../../src/lib/kop/fallo";

export const TOPE_CREADORES = 200, TOPE_ENLACES = 1000;
export const ETIQUETAS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;
/** Dónde se pone. `tipo` solo si no es una red social: esa es `social`, o `paid_social` si es pagada. */
export interface Lugar { red: string; nombreRed: string; lugar: string; tipo?: "email" | "whatsapp" }
export interface DatosUtm {
  pagina: string; campana: string; creadores: string; lugares: Lugar[]; pagada: boolean;
  /** Los títulos de la hoja de cálculo: creador, red, lugar y enlace. */
  columnas: [string, string, string, string]; separador: "," | ";"; /** Sin la extensión. */ nombre: string;
}
export interface Enlace { creador: string; nombreRed: string; lugar: string; /** source, medium, campaign, content. */ v: [string, string, string, string]; url: string }
export interface HechoUtm {
  accion: "utm"; enlaces: Enlace[]; /** La página, como quedó, sin sus parámetros. */ pagina: string; cuantos: number; datos: DatosUtm;
  avisos: { completada: boolean; /** Un perfil o un chat: ahí las etiquetas no cuentan nada. */ ajena: boolean; reemplazadas: boolean; repetidos: string[]; saltados: string[]; personales: string[] };
}

/** Lo que se pega al copiar y no se ve, y los emoji partidos. Sin mirar hacia atrás en la expresión: un iPhone de antes de iOS 16.4 no la entiende. */
const visible = (s: string) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => (x.length > 1 ? x : "")).replace(/[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufe0e\ufe0f\u20e3\ufeff]/g, "");
const SUELTAS: Record<string, string> = { ß: "ss", ø: "o", æ: "ae", œ: "oe", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i" };
/** Primero cada tramo que no sirve queda en un espacio: así un pegado enorme no traba el navegador. */
const NO = /[^\p{L}\p{N}\p{M}._-]+/gu, MEDIO = / (?:[-_]+ )*/g;
/** «Día de Mamá» → «dia_de_mama». Otros alfabetos se quedan como son. Sin una letra ni un número, vacío. */
export function limpiar(s: string): string {
  const x = visible(s).normalize("NFKD").toLowerCase().replace(/[ßøæœłđðþı]/g, (c) => SUELTAS[c]).replace(/([a-z])[\u0300-\u036f]+/g, "$1").normalize("NFC").replace(NO, " ").trim().replace(MEDIO, "_");
  return /[\p{L}\p{N}]/u.test(x) ? x : "";
}
const sinOrillas = (s: string) => limpiar(s).replace(/^[._-]+|[._-]+$/g, "");

/** El error del navegador trae lo que se escribió: no se pasa, solo se sabe que no es una dirección. */
const comoUrl = (s: string): URL | null => { try { return new URL(s); } catch { return null; } };
export function leerPagina(s: string): { u: URL; completada: boolean } {
  const x = visible(s).trim().replace(/^[<"'«“]+|[>"'»”]+$/g, "");
  if (!x) fallar("falta_pagina");
  const con = /^https?:\/\//i.test(x);
  if ((!con && /^[a-z]*:?\/\//i.test(x) && !x.startsWith("//")) || /\s\S*:\/\//.test(x)) fallar("pagina_mala");
  const u = comoUrl(con ? x : "https://" + x.replace(/^\/+/, ""));
  // El navegador acepta de más: «3001234567» lo vuelve una dirección de red, y un correo, una página.
  if (!u || u.username || u.password || /^[^/?#]*@/.test(x) || !/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(u.hostname) || (!con && /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(u.hostname))) return fallar("pagina_mala");
  return { u, completada: !con };
}
const clave = (p: string) => { const k = p.split("=")[0].replace(/\+/g, " "); try { return decodeURIComponent(k); } catch { return k; } };
const esNuestra = (p: string) => (ETIQUETAS as readonly string[]).includes(clave(p).toLowerCase());
/** Los parámetros tal como venían, sin volverlos a escribir. */
const partes = (u: URL) => u.search.slice(1).split("&").filter(Boolean);
function conEtiquetas(u: URL, v: readonly string[]): string {
  return `${u.origin}${u.pathname}?${[...partes(u).filter((p) => !esNuestra(p)), ...ETIQUETAS.map((k, i) => `${k}=${encodeURIComponent(v[i])}`)].join("&")}${u.hash}`;
}

/** Donde nadie puede poner su Google Analytics. */
const AJENA = /(^|\.)(instagram\.com|tiktok\.com|facebook\.com|fb\.com|m\.me|youtube\.com|youtu\.be|wa\.me|whatsapp\.com|t\.me|threads\.(net|com)|twitter\.com|x\.com|pinterest\.com)\.?$/;

const PERFIL = /^(?:https?:\/\/)?(?:[a-z]{1,3}\.)?(?:(?:instagram|tiktok|youtube|facebook|threads|x|twitter|linkedin)\.(?:com|net)|twitch\.tv|pinterest\.[a-z.]{2,6})\/([^?#]*)/i;
/** Lo que va en el lugar del usuario y no es uno: una publicación, un video, una búsqueda. */
const NO_ES = /^(p|t|i|v|reels?|tv|live|explore|watch|shorts|embed|clips?|share|photos?|photo\.php|story\.php|permalink\.php|profile\.php|playlist|results|search|hashtag|tag|highlights|groups|events|feed|posts|pin|home|music|discover|marketplace)$/i;
/** El usuario que hay en la dirección de un perfil. La de una publicación no dice de quién es: null. */
function usuarioDe(s: string): string | null {
  if (/^(?:https?:\/\/)?(?:v[mt]\.tiktok\.com|youtu\.be|fb\.watch|pin\.it)(?:\/|$)/i.test(s)) return null;
  const m = PERFIL.exec(s);
  // La página propia de alguien: sin lo que no dice nada.
  if (!m) return /^https?:\/\//i.test(s) ? s.replace(/^https?:\/\/(?:www\.)?|[?#].*$/gi, "") : s;
  const [a = "", b = ""] = m[1].split("/").filter(Boolean);
  const x = /^(c|user|channel|stories|_u|people|in|company)$/i.test(a) ? b : a;
  if (!x || NO_ES.test(x)) return null;
  try { return decodeURIComponent(x); } catch { return x; }
}
/** Una celda con un salto de línea adentro llega entre comillas al pegarla de una hoja: es una sola persona. */
const celdas = (s: string) => s.replace(/(^|[\t\n])"((?:[^"]|"")*)"(?=[\t\n]|$)/g, (_, a: string, x: string) => a + x.replace(/""/g, '"').replace(/\s+/g, " "));
/** La viñeta o el número de una lista copiada de un chat: «- ana», «1. ana». «-ana» se queda. */
const sinVineta = (s: string) => s.replace(/^(?:[-–—•*·]|\d{1,3}[.)])\s+(?=\S)/, "");
/** Los renglones: uno por línea, la primera celda con una letra si vienen de una hoja, o separados por comas si es una sola línea. */
function renglones(s: string): string[] {
  const l = celdas(s.replace(/\r\n?/g, "\n")).split("\n").map((x) => { const c = x.split("\t"); return sinVineta(visible(c.find((y) => /\p{L}/u.test(y)) ?? c.find((y) => y.trim()) ?? "").trim()); }).filter(Boolean);
  return l.length === 1 ? l[0].split(/[,;]/).map((x) => x.trim()).filter(Boolean) : l;
}
/** La misma red escrita de otra forma partiría los datos en dos: «IG» y el botón de Instagram dicen lo mismo. */
const RED: Record<string, string> = { ig: "instagram", insta: "instagram", fb: "facebook", yt: "youtube", tik_tok: "tiktok", wa: "whatsapp", whats_app: "whatsapp", mail: "email", "e-mail": "email", e_mail: "email", correo: "email", correo_electronico: "email" };
const medioDe = (red: string, pagada: boolean) => (red === "whatsapp" ? "whatsapp" : /^(email|newsletter|boletin|mailing)([-_]|$)/.test(red) ? "email" : pagada ? "paid_social" : "social");
const esPersonal = (s: string) => /[^\s@]@[^\s@]+\.[^\s@]{2,}/.test(s) || (/^[\d\s()+.-]+$/.test(s) && s.replace(/\D/g, "").length >= 7);

/** Las personas de la lista, cada una una vez, y lo que hay que decir de las demás. */
export function leerCreadores(s: string) {
  const lista = renglones(s), repetidos: string[] = [], saltados: string[] = [], personales: string[] = [], quienes: { nombre: string; slug: string }[] = [], ya = new Set<string>();
  for (const r of lista) {
    const x = usuarioDe(r), nombre = (x ?? "").replace(/^@+/, "").trim(), slug = limpiar(nombre);
    if (!slug) { saltados.push(r); continue; }
    if (ya.has(slug)) { repetidos.push(nombre); continue; }
    if (esPersonal(nombre)) personales.push(nombre);
    ya.add(slug);
    quienes.push({ nombre, slug });
  }
  return { quienes, repetidos, saltados, personales, escritos: lista.length };
}

export function hacerUtm(d: DatosUtm): HechoUtm {
  const { u, completada } = leerPagina(d.pagina), campana = sinOrillas(d.campana);
  if (!campana) fallar("falta_campana");
  if (!d.lugares.length) fallar("falta_lugar");
  const lugares = d.lugares.map((l) => {
    const escrita = sinOrillas(l.red), red = Object.hasOwn(RED, escrita) ? RED[escrita] : escrita, lugar = sinOrillas(l.lugar);
    if (!red || !lugar) fallar("falta_otro");
    return { ...l, red, slug: lugar, medio: l.tipo ?? medioDe(red, d.pagada) };
  });
  const { quienes, repetidos, saltados, personales, escritos } = leerCreadores(d.creadores);
  if (escritos && !quienes.length) fallar("creadores_malos");
  if (quienes.length > TOPE_CREADORES) fallar("muchos_creadores");
  if (quienes.length * lugares.length > TOPE_ENLACES) fallar("muchos_enlaces");
  const enlaces: Enlace[] = [], urls = new Set<string>();
  for (const q of quienes.length ? quienes : [{ nombre: "", slug: "" }]) for (const l of lugares) {
    const v: Enlace["v"] = [l.red, l.medio, campana, q.slug ? `${q.slug}_${l.slug}` : l.slug], url = conEtiquetas(u, v);
    // «ana» en «b_c» y «ana_b» en «c» dirían lo mismo; también un lugar escrito a mano que ya estaba marcado.
    if (urls.has(url)) { repetidos.push([q.nombre, l.nombreRed, l.lugar].filter(Boolean).join(" ")); continue; }
    urls.add(url);
    enlaces.push({ creador: q.nombre, nombreRed: l.nombreRed.trim(), lugar: l.lugar.trim(), v, url });
  }
  return { accion: "utm", enlaces, pagina: u.origin + u.pathname, cuantos: enlaces.length, datos: d, avisos: { completada, ajena: AJENA.test(u.hostname), reemplazadas: partes(u).some(esNuestra), repetidos, saltados, personales } };
}

/** Una celda que empieza por = + - @ la corre Excel como fórmula: va con ' adelante. */
const segura = (s: string) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
const celda = (s: string) => `"${segura(s).replace(/"/g, '""')}"`;
const fila = (e: Enlace) => [e.creador, e.nombreRed, e.lugar, ...e.v, e.url];
export function enCsv(h: HechoUtm): string {
  const [a, b, c, z] = h.datos.columnas;
  return "\ufeff" + [[a, b, c, ...ETIQUETAS, z], ...h.enlaces.map(fila)].map((f) => f.map(celda).join(h.datos.separador)).join("\r\n") + "\r\n";
}
/** Para pegar en una hoja de cálculo: cada dato cae en su columna. */
export const paraPegar = (h: HechoUtm): string => {
  const limpio = (s: string) => segura(s.replace(/[\t\r\n"]+/g, " ").trim());
  return h.enlaces.map((e) => [...(e.creador ? [e.creador] : []), `${e.nombreRed} ${e.lugar}`, e.url].map(limpio).join("\t")).join("\n");
};

function leerCsv(s: string, sep: string): string[][] {
  const filas: string[][] = [[]];
  let x = "", dentro = false;
  for (let i = s.charCodeAt(0) === 0xfeff ? 1 : 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) { if (c !== '"') x += c; else if (s[i + 1] === '"') { x += c; i++; } else dentro = false; }
    else if (c === '"') dentro = true;
    else if (c === sep) { filas.at(-1)!.push(x); x = ""; }
    else if (c === "\n") { filas.at(-1)!.push(x); x = ""; filas.push([]); }
    else if (c !== "\r") x += c;
  }
  return filas.slice(0, -1);
}
/** Lee la hoja que salió y abre cada enlace: las cuatro etiquetas, los demás parámetros, la página y el #. */
export function comprobarUtm(csv: string, h: HechoUtm): boolean {
  const filas = leerCsv(csv, h.datos.separador).slice(1), { u } = leerPagina(h.datos.pagina), otros = partes(u).filter((p) => !esNuestra(p)).join("&");
  return filas.length === h.cuantos && h.cuantos === h.enlaces.length && new Set(h.enlaces.map((e) => e.url)).size === h.cuantos && h.enlaces.every((e, i) => {
    const r = comoUrl(e.url), f = filas[i];
    return !!r && fila(e).every((c, j) => f[j] === segura(c)) && r.origin === u.origin && r.pathname === u.pathname && r.hash === u.hash
      && partes(r).filter((p) => !esNuestra(p)).join("&") === otros && ETIQUETAS.every((k, j) => { const t = r.searchParams.getAll(k); return t.length === 1 && !!t[0] && t[0] === e.v[j]; });
  });
}
