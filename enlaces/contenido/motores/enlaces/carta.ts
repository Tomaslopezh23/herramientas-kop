// contenido/motores/enlaces/carta.ts — Una dedicatoria entera dentro de un enlace, y de vuelta.
//
//   https://koptiva.com/pagina-para-dedicar#d1.<largo>.<suma>.<datos>k
//
// Todo va después del #, que el navegador no manda al servidor. ESTE FORMATO ES PARA SIEMPRE: un enlace mandado hoy tiene que abrir en años.
// La versión 1 no se cambia; una nueva es `d2` y se suma a `leerEnlace`, que sigue leyendo esta. ./prueba.mjs guarda uno que siempre abre.
//   largo y suma   cuántas letras tienen los datos y su CRC-32, en base 36: un enlace cortado o cambiado se nota
//   datos          base64url de: 2 bytes (cuánto mide lo que sigue) + {p, m, d, c, e, f} en JSON con deflate + las fotos, una tras otra
//   k              la última letra: si una aplicación deja por fuera un «-» o un «_» del final, no se pierde nada
// Cualquiera puede fabricar un enlace con nuestro dominio: todo lo que se lee se valida campo por campo.
import { fallar } from "../../../src/lib/kop/fallo";

export const TOPE_MENSAJE = 1500, TOPE_NOMBRE = 60, TOPE_FOTOS = 3, ESTILOS = 4;
/** El presupuesto de todo el enlace, en letras. Más largo, algunas aplicaciones lo cortan. */
export const TOPE_ENLACE = 24000;
/** Topes al leer: lo que no salió de aquí no llena la memoria. */
const LEE_LETRAS = 60000, LEE_TEXTO = 65536, LEE_LADO = 640;
export interface Carta { para: string; mensaje: string; de: string; /** Ya revisada (leerCancion) o vacía. */ cancion: string; estilo: number; fotos: Uint8Array[] }

const cargar = () => import("fflate");
export const precargarCarta = async () => { await cargar(); };
/** Cuántas letras tiene, con cada emoji como una. */
export const letras = (s: string) => [...s].length;
/** Sin emoji partidos ni signos de control, que no se ven. Los saltos de línea de Word y de otros programas quedan como saltos. Lo demás, tal cual. */
export const texto = (s: string) => s.replace(/\r\n?|[\u000b\u000c\u0085\u2028\u2029]/g, "\n").replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => (x.length > 1 ? x : "")).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
/** ¿Hay algo que se vea? Un espacio invisible pegado no es un mensaje. */
const seVe = (s: string) => /[^\s\u00ad\u115f\u1160\u200b-\u200f\u202a-\u202e\u2060-\u2069\u2800\u3164\ufe0e\ufe0f\ufeff\uffa0]/.test(s);
const renglon = (s: string) => texto(s).replace(/\s+/g, " ");

// ── La canción ──────────────────────────────────────────────────────────────
const ID = "[\\w-]{4,80}", QUE: Record<string, [RegExp, string]> = {
  "www.youtube.com": [new RegExp(`^/(watch|playlist|(shorts|live)/${ID})$`), "YouTube"], "music.youtube.com": [new RegExp(`^/(watch|playlist|browse/${ID})$`), "YouTube Music"], "youtu.be": [new RegExp(`^/${ID}$`), "YouTube"],
  "open.spotify.com": [/^\/(track|album|playlist|episode|artist)\/[a-zA-Z\d]{10,40}$/, "Spotify"], "spotify.link": [/^\/[a-zA-Z\d]{4,40}$/, "Spotify"],
  "music.apple.com": [/^\/[a-z]{2}\/(album|song|playlist|music-video)\/[\w.%~'()!*,&+-]{1,900}(\/[\w.-]{1,80})?$/, "Apple Music"],
};
const comoUrl = (s: string): URL | null => { try { return new URL(s); } catch { return null; } };
/**
 * El enlace de la canción, escrito siempre igual y sin lo que le agregan para seguirlo. Solo estos sitios, por su nombre exacto, y solo la
 * dirección de una canción: youtube.com/redirect lleva a cualquier parte. Null: no es de ahí. Lo pegado puede traer más texto alrededor.
 */
export function leerCancion(s: string): string | null {
  const x = s.trim(), pega = /https?:\/\/[^\s<>"]+/i.exec(x)?.[0] ?? (/\s/.test(x) ? "" : "https://" + x), u = comoUrl(pega.replace(/[).,;!]+$/, "").replace(/\/embed\/([\w-]+)(\?|$)/, "/watch?v=$1&"));
  if (!u || u.username || u.password || u.port) return null;
  const host = /^((m\.)?youtube|(www\.)?youtube-nocookie)\.com$/.test(u.hostname) ? "www.youtube.com" : u.hostname.replace(/^(geo|embed)\.(?=music\.apple\.com$)/, ""), sitio = Object.hasOwn(QUE, host) ? QUE[host] : null, ruta = u.pathname.replace(/\/+$/, "").replace(/^\/(intl-[a-z-]+|embed|user\/[^/]+(?=\/playlist\/))(?=\/)/i, "");
  if (!sitio || !sitio[0].test(ruta)) return null;
  const q: string[] = [], toma = (k: string, re: RegExp) => { const v = u.searchParams.get(k); if (v && re.test(v)) q.push(`${k}=${v}`); return !!v && re.test(v); };
  if (ruta === "/watch" && !toma("v", /^[\w-]{4,80}$/)) return null;
  if (ruta === "/playlist" && !toma("list", /^[\w-]{4,80}$/)) return null;
  if (/youtu/.test(host) && ruta !== "/playlist") toma("t", /^\d{1,6}s?$/);
  if (host === "music.apple.com") toma("i", /^\d{4,20}$/);
  return `https://${host}${ruta}${q.length ? "?" + q.join("&") : ""}`;
}
export const appDe = (cancion: string) => QUE[comoUrl(cancion)?.hostname ?? ""]?.[1] ?? "";

// ── Las fotos ───────────────────────────────────────────────────────────────
/** El tipo y las medidas que declara una foto, sin abrirla: una de 24 kB puede decir que mide 65.000 por lado. Null: no es JPEG ni WebP. */
export function mirarBytes(b: Uint8Array): { tipo: "image/jpeg" | "image/webp"; w: number; h: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), es = (i: number, s: string) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { tipo: "image/jpeg", h: v.getUint16(i + 5), w: v.getUint16(i + 7) };
      if (m === 0xda || m === 0xd9) return null;
      i += 2 + v.getUint16(i + 2);
    }
    return null;
  }
  if (b.length < 30 || !es(0, "RIFF") || !es(8, "WEBP")) return null;
  const tipo = "image/webp" as const;
  if (es(12, "VP8 ")) return { tipo, w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff };
  if (es(12, "VP8L")) { const n = v.getUint32(21, true); return { tipo, w: (n & 0x3fff) + 1, h: ((n >>> 14) & 0x3fff) + 1 }; }
  return es(12, "VP8X") ? { tipo, w: (v.getUint32(24, true) & 0xffffff) + 1, h: (v.getUint32(26, true) >>> 8) + 1 } : null;
}
export const fotoBuena = (b: Uint8Array) => { const m = mirarBytes(b); return !!m && m.w > 0 && m.h > 0 && m.w <= LEE_LADO && m.h <= LEE_LADO; };
export const comoBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: mirarBytes(b)?.tipo ?? "image/jpeg" });

// ── El enlace ───────────────────────────────────────────────────────────────
let tabla: Uint32Array | null = null;
function suma(b: Uint8Array): string {
  tabla ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  let c = 0xffffffff;
  for (const x of b) c = tabla[(c ^ x) & 255] ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(36);
}
function aLetras(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const aBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Revisa lo escrito y lo deja como va a viajar. Las fotos llegan después. */
export function revisar(d: { para: string; mensaje: string; de: string; cancion: string; estilo: number }): Carta {
  const c: Carta = { para: renglon(d.para), mensaje: texto(d.mensaje), de: renglon(d.de), cancion: "", estilo: d.estilo, fotos: [] };
  if (!seVe(c.mensaje)) fallar("falta_mensaje");
  if (!seVe(c.para)) c.para = "";
  if (!seVe(c.de)) c.de = "";
  if (letras(c.mensaje) > TOPE_MENSAJE) fallar("texto_largo");
  if (letras(c.para) > TOPE_NOMBRE || letras(c.de) > TOPE_NOMBRE) fallar("nombre_largo");
  if (d.cancion.trim()) c.cancion = leerCancion(d.cancion) ?? fallar("cancion_mala");
  return c;
}
export async function escribirEnlace(base: string, c: Carta): Promise<string> {
  const { deflateSync } = await cargar(), json = JSON.stringify({ p: c.para || undefined, m: c.mensaje, d: c.de || undefined, c: c.cancion || undefined, e: c.estilo || undefined, f: c.fotos.length ? c.fotos.map((f) => f.length) : undefined });
  const t = deflateSync(new TextEncoder().encode(json), { level: 9 }), b = new Uint8Array(2 + t.length + c.fotos.reduce((a, f) => a + f.length, 0));
  new DataView(b.buffer).setUint16(0, t.length);
  b.set(t, 2);
  let i = 2 + t.length;
  for (const f of c.fotos) { b.set(f, i); i += f.length; }
  const datos = aLetras(b);
  return `${base}#d1.${datos.length.toString(36)}.${suma(b)}.${datos}k`;
}

/** ¿Lo que hay después del # es una dedicatoria, aunque llegue cortada? Un #faq-… no. */
export const esCarta = (hash: string) => /^#d\d+(\.|$)/.test(hash);
type Leida = { carta: Carta } | { codigo: "enlace_cortado" | "enlace_danado" | "enlace_nuevo" };
const DANADO = { codigo: "enlace_danado" } as const;
/** Nunca lanza, y no pasa el error del navegador a nadie: adentro puede venir un pedazo del mensaje. */
export async function leerEnlace(hash: string): Promise<Leida> {
  const v = /^#d(\d+)(?:\.|$)/.exec(hash)?.[1];
  if (v && v !== "1") return { codigo: "enlace_nuevo" };
  const m = /^#d1\.([\da-z]+)\.([\da-z]+)\.([\w-]*)/.exec(hash);
  if (!m) return { codigo: /^#d1(\.[\da-z]*){0,2}$/.test(hash) ? "enlace_cortado" : "enlace_danado" };
  const n = parseInt(m[1], 36);
  if (!(n > 0 && n <= LEE_LETRAS)) return DANADO;
  if (m[3].length < n) return { codigo: /^#d1\.[\da-z]+\.[\da-z]+\.[\w-]*$/.test(hash) ? "enlace_cortado" : "enlace_danado" };
  const { Inflate } = await cargar();
  try {
    const b = aBytes(m[3].slice(0, n));
    if (suma(b) !== m[2] || b.length < 3) return DANADO;
    const hasta = 2 + new DataView(b.buffer).getUint16(0);
    if (hasta > b.length) return DANADO;
    const trozos: Uint8Array[] = [];
    let van = 0, fin = false;
    const abre = new Inflate((x, f) => { van += x.length; if (van <= LEE_TEXTO) trozos.push(x.slice()); if (f) fin = true; });
    // De a poco: cada byte comprimido puede volverse mil, y se para al pasar el tope.
    for (let i = 2; i < hasta; i += 64) { abre.push(b.subarray(i, Math.min(hasta, i + 64)), i + 64 >= hasta); if (van > LEE_TEXTO) return DANADO; }
    if (!fin) return DANADO;
    const junto = new Uint8Array(van);
    let k = 0;
    for (const x of trozos) { junto.set(x, k); k += x.length; }
    const j = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(junto)) as Record<string, unknown> | null;
    if (!j || typeof j !== "object") return DANADO;
    const { p = "", m: mensaje, d = "", c = "", e = 0, f = [] } = j;
    if (![p, mensaje, d, c].every((x) => typeof x === "string") || !Number.isInteger(e) || !Array.isArray(f) || f.length > TOPE_FOTOS) return DANADO;
    const carta: Carta = { para: renglon(p as string), mensaje: texto(mensaje as string), de: renglon(d as string), cancion: c as string, estilo: (e as number) >= 0 && (e as number) < ESTILOS ? (e as number) : 0, fotos: [] };
    if (!carta.mensaje || letras(carta.mensaje) > TOPE_MENSAJE || letras(carta.para) > TOPE_NOMBRE || letras(carta.de) > TOPE_NOMBRE || (carta.cancion && leerCancion(carta.cancion) !== carta.cancion)) return DANADO;
    let i = hasta;
    for (const t of f) {
      if (!Number.isInteger(t) || t <= 0 || i + t > b.length) return DANADO;
      const foto = b.slice(i, (i += t));
      if (!fotoBuena(foto)) return DANADO;
      carta.fotos.push(foto);
    }
    return i === b.length ? { carta } : DANADO;
  } catch { return DANADO; }
}
