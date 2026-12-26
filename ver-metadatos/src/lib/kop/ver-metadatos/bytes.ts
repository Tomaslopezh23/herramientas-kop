// src/lib/kop/ver-metadatos/bytes.ts — hk6 · Leer bytes, y qué clase de archivo es.

export const asc = (b: Uint8Array, o: number, n: number): string => { let s = ""; for (let i = o; i < o + n && i < b.length; i++) s += String.fromCharCode(b[i]); return s; };
export const be16 = (b: Uint8Array, o: number): number => (b[o] << 8) | b[o + 1];
export const be32 = (b: Uint8Array, o: number): number => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
export const le32 = (b: Uint8Array, o: number): number => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
export const unir = (ps: Uint8Array[]): Uint8Array => { const r = new Uint8Array(ps.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of ps) { r.set(p, o); o += p.length; } return r; };
export const latin = (b: Uint8Array): string => new TextDecoder("latin1").decode(b);
export const utf8 = (b: Uint8Array): string => new TextDecoder("utf-8").decode(b);
export const limpio = (v: unknown): string => String(v ?? "").replace(/[\u0000-\u001f\u007f\ufffe\uffff]+/g, " ").trim().slice(0, 300);

/** Dónde empieza `texto` (ASCII) desde `desde`, o -1. Sin pasar el archivo entero a texto. */
export function buscar(b: Uint8Array, texto: string, desde = 0): number {
  const t = [...texto].map((c) => c.charCodeAt(0));
  for (let i = b.indexOf(t[0], desde); i >= 0; i = b.indexOf(t[0], i + 1)) {
    let k = 1;
    while (k < t.length && b[i + k] === t[k]) k++;
    if (k === t.length) return i;
  }
  return -1;
}

export type Tipo = "jpg" | "png" | "webp" | "gif" | "heif" | "video" | "pdf" | "zip" | "office_viejo" | "otro";

export function detectar(b: Uint8Array): Tipo {
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b[0] === 0x89 && asc(b, 1, 3) === "PNG") return "png";
  if (asc(b, 0, 4) === "GIF8") return "gif";
  if (asc(b, 0, 4) === "RIFF" && asc(b, 8, 4) === "WEBP") return "webp";
  if (asc(b, 0, 2) === "PK") return "zip";
  if (be32(b, 0) === 0xd0cf11e0) return "office_viejo";
  if (latin(b.subarray(0, 1024)).includes("%PDF-")) return "pdf";
  const caja = asc(b, 4, 4);
  if (caja === "ftyp") return /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif|avis)$/.test(asc(b, 8, 4)) ? "heif" : "video";
  return /^(moov|mdat|wide)$/.test(caja) ? "video" : "otro"; // un .mov viejo no trae ftyp
}

export interface Caja { t: string; d: Uint8Array }
/** Las cajas de un MP4, un HEIC o un JUMBF, una tras otra. */
export function cajas(b: Uint8Array, ini = 0, fin = b.length): Caja[] {
  const r: Caja[] = [];
  for (let o = ini; o + 8 <= fin;) {
    let n = be32(b, o), h = 8;
    if (n === 1) { n = be32(b, o + 8) * 4294967296 + be32(b, o + 12); h = 16; }
    if (n === 0) n = fin - o;
    if (n < h || o + n > fin) break;
    r.push({ t: asc(b, o + 4, 4), d: b.subarray(o + h, o + n) });
    o += n;
  }
  return r;
}
/** La primera caja de ese tipo, por un camino: hija(b, "moov", "udta"). */
export function hija(b: Uint8Array, ...camino: string[]): Uint8Array | null {
  let d: Uint8Array | null = b;
  for (const t of camino) { d = d && (cajas(d).find((c) => c.t === t)?.d ?? null); if (!d) return null; }
  return d;
}

const TOPE_CAJA = 48e6;
/** Un video no se carga entero: solo sus cajas de datos, sin la imagen ni el sonido (mdat). */
export async function sinVideo(archivo: Blob): Promise<Uint8Array> {
  const partes: Uint8Array[] = [];
  const leer = async (a: number, z: number) => new Uint8Array(await archivo.slice(a, z).arrayBuffer());
  for (let o = 0; o + 8 <= archivo.size;) {
    const c = await leer(o, o + 16);
    let n = be32(c, 0);
    if (n === 1) n = be32(c, 8) * 4294967296 + be32(c, 12);
    if (n === 0) n = archivo.size - o;
    if (n < 8) break;
    if (!/^(mdat|free|skip|wide)$/.test(asc(c, 4, 4)) && o + n <= archivo.size && n <= TOPE_CAJA) partes.push(await leer(o, o + n));
    o += n;
  }
  return unir(partes);
}
