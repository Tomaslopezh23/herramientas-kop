// contenido/motores/tarjeta-de-venta/leer.ts — Leer lo que la persona escribe: usuarios, nombres que se tapan, créditos y preguntas pegadas.

/** Los números de Instagram, en un solo lugar: caracteres y @ del texto de una publicación, e imágenes de un carrusel (revisado 2027-01-01). */
// https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media
// https://developers.facebook.com/documentation/instagram-platform/content-publishing
export const INSTAGRAM = { letras: 2200, arrobas: 20, imagenes: 20 } as const;
/** Cuántos ganadores caben en un anuncio, y cuántas filas de créditos. */
export const GANADORES = 10, FILAS = 30;

type Cortador = { segment(s: string): Iterable<{ segment: string }> };
let corta: Cortador | null | undefined;
/** Las letras como las ve la persona: un emoji o una tilde nunca se parte. */
export function letras(s: string): string[] {
  if (corta === undefined) { const S = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => Cortador }).Segmenter; corta = S ? new S(undefined, { granularity: "grapheme" }) : null; }
  return corta ? Array.from(corta.segment(s), (x) => x.segment) : s.match(/\P{M}(?:\p{M}|\u200d\P{M}|[\u{1F3FB}-\u{1F3FF}])*/gu) ?? Array.from(s);
}
/** Sin mitades de emoji ni caracteres de control, y con un solo tipo de salto de línea. */
export const limpio = (s: string) => String(s ?? "").replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/\t/g, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f\ufeff]/g, "").replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (x) => (x.length === 2 ? x : "")).trim();
export const unaLinea = (s: string) => limpio(s).replace(/\s+/g, " ");

const RED = /^(?:https?:\/\/)?(?:www\.|m\.|mobile\.)?(?:instagram|tiktok|facebook|threads|twitter|x|youtube)\.(?:com|net)\/@?([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i;
const NO_SON = /^(?:p|reels?|stories|explore|tv|watch|share|groups|photo|events|profile\.php|hashtag|channel)$/i;
export const esUsuario = (s: string) => /^[A-Za-z0-9._]{1,30}$/.test(s);
/** El usuario de un enlace de perfil. null: es un enlace, pero no de un perfil. undefined: no es un enlace. */
export function deEnlace(s: string): string | null | undefined {
  if (/^@/.test(s)) return undefined;
  const m = s.match(RED);
  if (m) return NO_SON.test(m[1]) ? null : m[1];
  return /:\/\/|^www\.|\.(?:com|net|co|org)\/|\.(?:com|net|org)$/i.test(s) ? null : undefined; // «tienda.co» también es un usuario
}

// ── Ganador ─────────────────────────────────────────────────────────────────
const PUNTOS = "•••";
function taparPalabra(p: string) {
  const l = letras(p), n = l.length;
  // De una sola letra se vería completo: ni esa.
  return n >= 7 ? l.slice(0, 3).join("") + PUNTOS + l.slice(-2).join("") : n >= 4 ? l[0] + PUNTOS + l[n - 1] : n >= 2 ? l[0] + PUNTOS : PUNTOS;
}
export interface Ganador { /** Como se escribe completo: solo para el mensaje privado. */ completo: string; tapado: string; usuario: boolean }
export type MalGanador = "contacto" | "enlace_malo" | "texto_largo";
export function leerGanador(linea: string): Ganador | { codigo: MalGanador } {
  let s = unaLinea(linea);
  if (/[^\s@]@[^\s@]+\.[^\s@]/.test(s)) return { codigo: "contacto" };
  const e = deEnlace(s);
  if (e === null) return { codigo: "enlace_malo" };
  if (e) s = "@" + e;
  if (/^@\S+$/.test(s)) s = s.replace(/\.+$/, ""); // ningún usuario termina en punto
  if (!/^@/.test(s) && /(?:^|[^\p{L}\d_.])\+?\d[\d\s().-]{5,}\d(?![\p{L}\d_])/u.test(s)) return { codigo: "contacto" };
  const sin = s.replace(/@\s*/g, "").trim();
  if (letras(sin).length > 60) return { codigo: "texto_largo" };
  const usuario = !/\s/.test(sin) && (/^@/.test(s) || /[\d._]/.test(sin));
  return { completo: (usuario ? "@" : "") + sin, tapado: (usuario ? "@" : "") + sin.split(" ").map(taparPalabra).join(" "), usuario };
}
/** «@ana, @luz y @sol» o «1. @ana 🎉»: los usuarios que hay, si no hay nada más escrito. */
export function usuariosDe(s: string): string[] | null {
  const l = s.match(/@[A-Za-z0-9._]+/g);
  return l && !/[\p{L}\p{N}@]/u.test(s.replace(/@[A-Za-z0-9._]+/g, " ").replace(/(^|\s)(?:y|e|and|con|with)(?=\s)/gi, " ")) ? l : null;
}
/** Un ganador por renglón, sin su número ni su viñeta; varios usuarios en el mismo renglón se separan. */
export const lineasDe = (s: string) => limpio(s).split("\n").map((x) => x.trim().replace(/^(?:\d{1,2}\s*[.)\-]\s+|[-•*·]\s*)(?=\S)/, "")).filter((x) => x.replace(/[@\s]/g, "")).flatMap((x) => usuariosDe(x) ?? x);
/** ¿Sale el nombre completo en algo que se publica? */
export function seVe(g: Ganador, publico: string): boolean {
  const quita = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\S\n]+/g, " "), n = quita(g.completo.replace(/^@/, "")), t = quita(publico);
  if (!g.usuario && !n.includes(" ") && letras(n).length < 5) return false; // «Luz» también es una palabra
  for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) if (!/[\p{L}\d_]/u.test(t[i - 1] ?? "") && !/[\p{L}\d_]/u.test(t[i + n.length] ?? "")) return true;
  return false;
}

// ── Créditos ────────────────────────────────────────────────────────────────
export interface Fila { /** Una de las de la lista, u «otra». */ funcion: string; otra: string; quien: string; fotos: string }
export interface Credito { funciones: { id: string; otra: string }[]; quienes: string[]; fotos: string }
export type MalCredito = "vacio" | "enlace_malo" | "fotos_malas" | "falta_funcion" | "texto_largo";
/** «ana» → «@ana»; un nombre con espacios queda igual; un enlace de perfil se vuelve usuario. */
export function leerQuien(s: string): { quien: string; puesta: boolean; raro: boolean } | null {
  const t = unaLinea(s), e = deEnlace(t);
  if (e === null) return null;
  if (e) return { quien: "@" + e, puesta: false, raro: false };
  const sin = t.replace(/^@\s*/, "").replace(/^(\S+?)\.+$/, "$1");
  if (esUsuario(sin)) return { quien: "@" + sin, puesta: !/^@/.test(t), raro: false };
  return { quien: t, puesta: false, raro: /^@/.test(t) };
}
/** «todas» o vacío → "" · «1, 2 a 4» → «1, 2-4» · null si no se entiende. */
export function leerFotos(s: string): string | null {
  const t = unaLinea(s).toLowerCase().replace(/^(?:(?:las?\s+)?fotos?|photos?)\s+(?=\S)/, "");
  if (!t || /^(?:todas?|all|every)$/.test(t)) return "";
  const r = t.replace(/\s*(?:-|–|—|\ba\b|\bto\b|\bal\b)\s*/g, "-").split(/\s*(?:,|;|\by\b|\band\b|&)\s*|\s+/).filter(Boolean);
  const ok = r.length > 0 && r.every((x) => { const m = x.match(/^([1-9]\d?)(?:-([1-9]\d?))?$/); return m && (!m[2] || Number(m[2]) > Number(m[1])); });
  return ok ? [...new Set(r)].join(", ") : null;
}
const clave = (s: string) => s.normalize("NFC").toLowerCase();
/** La misma persona en dos funciones se junta; dos personas con la misma función, también. */
export function juntar(filas: { funcion: string; otra: string; quien: string; fotos: string }[]): Credito[] {
  const porPersona: Credito[] = [];
  for (const f of filas) {
    const ya = porPersona.find((c) => clave(c.quienes[0]) === clave(f.quien) && c.fotos === f.fotos), igual = (x: { id: string; otra: string }) => x.id === f.funcion && clave(x.otra) === clave(f.otra);
    if (!ya) porPersona.push({ funciones: [{ id: f.funcion, otra: f.otra }], quienes: [f.quien], fotos: f.fotos }); else if (!ya.funciones.some(igual)) ya.funciones.push({ id: f.funcion, otra: f.otra });
  }
  const r: Credito[] = [], que = (c: Credito) => JSON.stringify([c.funciones.map((x) => [x.id, clave(x.otra)]), c.fotos]);
  for (const c of porPersona) { const ya = r.find((x) => que(x) === que(c)); if (ya) ya.quienes.push(...c.quienes); else r.push(c); }
  return r;
}

// ── Preguntas ───────────────────────────────────────────────────────────────
export interface Par { pregunta: string; respuesta: string }
const CHAT = /^\[?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s[^\]:]*:\d\d[^\]:]*(?::\d\d[^\]:]*)?(?:\]|\s-)\s*[^:]{1,40}:\s+/, PUNTO = /^((?:p|q)|(r|a))\s*(\d*)\s*[.)\-]\s+(?=\S)/i;
const SIGNO = "[?？؟]", P = /^(?:p|q|pregunta|question)\s*\d*\s*[:：]\s*/i, R = /^(?:r|a|respuesta|answer)\s*\d*\s*[:：]\s*/i, NUM = /^\d{1,2}\s*[.)\-]\s*(?!\d)/;
const sinAdorno = (s: string) => s.replace(/^(?:[*#>•·▪–-]+\s*)+(?=\S)/, "").replace(/\*+$/, "").replace(/(^|\s)\*\*(?=\S)|\*\*(?=\s|$)/g, "$1");
/** Separa lo pegado en preguntas y respuestas. Lo que no se reconoce queda a la vista, nunca se pierde. */
export function separar(texto: string): Par[] {
  // Lo copiado de un chat trae la fecha y el nombre en cada renglón. «P.» y «R.» valen como «P:» y «R:» solo si están las dos.
  let l = limpio(texto).split("\n").map((x) => x.trim().replace(CHAT, ""));
  const marcas = l.map((x) => sinAdorno(x).match(PUNTO)), r: Par[] = [];
  if (marcas.some((x) => x && !x[2]) && marcas.some((x) => x?.[2])) l = l.map((x, i) => (marcas[i] ? sinAdorno(x).replace(PUNTO, "$1$3: ") : x));
  const pregunta = (linea: string, abre: boolean): [string, string] | null => {
    const s = sinAdorno(linea), con = P.test(s), t = sinAdorno(s.replace(P, "").replace(NUM, "")), numerada = NUM.test(s);
    let m = t.match(new RegExp(`^([^\\p{L}\\p{N}¿?？؟"«“(]{0,8}(?:¿[^?？؟]+${SIGNO}\\s*)+)(.*)$`, "u"));
    if (m) return [m[1].trim(), m[2].trim().replace(/^(?:[,;:]\s*|[-–—]\s+)(?=\S)/, "")];
    if (new RegExp(`${SIGNO}["»”)]*$`).test(t) && !/[.!?？؟…]\s/.test(t)) return [t, ""];
    m = t.match(new RegExp(`^([^.!?？؟]{3,}${SIGNO})\\s+(\\S.*)$`, "u"));
    if (m && (con || numerada || abre)) return [m[1], m[2]];
    return con ? [t, ""] : null;
  };
  const hay = l.some((x, i) => x && pregunta(x, !i || !l[i - 1])), numeradas = !hay && l.filter((x) => NUM.test(sinAdorno(x))).length > 1;
  l.forEach((linea, i) => {
    const va = r[r.length - 1];
    if (!linea) { if (va?.respuesta) va.respuesta += "\n"; return; }
    const q = numeradas && NUM.test(sinAdorno(linea)) ? [sinAdorno(linea).replace(NUM, ""), ""] : R.test(sinAdorno(linea)) ? null : pregunta(linea, !i || !l[i - 1]);
    if (q) { r.push({ pregunta: q[0], respuesta: q[1] ? q[1].replace(R, "") : "" }); return; }
    const s = R.test(sinAdorno(linea)) ? sinAdorno(linea).replace(R, "") : linea;
    if (!va) r.push({ pregunta: "", respuesta: s }); else va.respuesta += (va.respuesta ? "\n" : "") + s;
  });
  return r.map((x) => ({ pregunta: x.pregunta.trim(), respuesta: x.respuesta.replace(/\n{2,}/g, "\n").trim() }));
}
