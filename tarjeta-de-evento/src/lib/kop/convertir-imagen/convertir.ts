// src/lib/kop/convertir-imagen/convertir.ts — hk8 · De una imagen a JPG o PNG, en el navegador.
//
// Lo abre el propio navegador (WebP, AVIF, PNG, SVG…) y sale con las mismas medidas. Tres cosas que no se ven a simple vista:
//   - un .jfif ES un JPG con otro nombre: no se toca un solo byte;
//   - el navegador pinta una imagen cortada como si estuviera bien: se compara el tamaño que el archivo dice tener;
//   - un SVG se dibuja directo a la medida final, y dentro de <img> no puede ejecutar código ni traer nada de internet.
// Lanza Fallo con su código; quien lo envuelve en el contrato es ./motor.ts.

import { apuntar } from "../rastro";
import { Fallo, fallar } from "../fallo";
import { TOPE, aBlob, abrirImagen, lienzo, pinta, soltarLienzo } from "../lienzo";

export interface OpcionesImagen { a?: "jpg" | "png"; calidad?: number; /** El ancho de un SVG; el alto se ajusta solo. */ anchoSvg?: number; /** Si ya es JPG, sale tal cual (JFIF). */ exacta?: boolean; /** Solo comprobar que está entera y abre. */ soloMirar?: boolean }
export interface Salida { blob: Blob; w: number; h: number; identico?: boolean }

const letras = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
const esSvg = (f: File) => /svg/i.test(f.type) || /\.svg$/i.test(f.name);

/** ¿El archivo está entero? Compara lo que dice medir con lo que mide. */
async function entero(f: File, ini: Uint8Array): Promise<boolean> {
  const v = (b: Uint8Array, le: boolean, i = 0) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(i, le);
  if (letras(ini, 0, 4) === "RIFF") return v(ini, true, 4) + 8 <= f.size;
  if (ini[0] === 0x89) return /IEND/.test(await f.slice(-64).text());
  if (letras(ini, 4, 4) === "ftyp") {
    for (let o = 0; o + 8 <= f.size;) {
      const n = v(new Uint8Array(await f.slice(o, o + 8).arrayBuffer()), false);
      if (n === 0 || n === 1) break; // hasta el final, o de 64 bits
      if (n < 8 || o + n > f.size) return false;
      o += n;
    }
  }
  // Un JPG termina en FF D9; algunas cámaras dejan algo detrás.
  if (ini[0] === 0xff && ini[1] === 0xd8) {
    const fin = new Uint8Array(await f.slice(-65536).arrayBuffer());
    for (let i = fin.length - 2; i >= 0; i--) if (fin[i] === 0xff && fin[i + 1] === 0xd9) return true;
    return false;
  }
  return true;
}

/** ¿Por los primeros bytes o por el nombre es una imagen que el navegador debería abrir? Si no, no está dañada: es otra cosa. */
const conocida = (f: File, b: Uint8Array) =>
  letras(b, 8, 4) === "WEBP" || b[0] === 0x89 || (b[0] === 0xff && b[1] === 0xd8) || letras(b, 0, 3) === "GIF" || letras(b, 0, 2) === "BM"
  || (letras(b, 4, 4) === "ftyp" && /avi[fs]/.test(letras(b, 8, 24))) || /\.(webp|avif|png|jpe?g|jfif|jpe|jif|gif|bmp)$/i.test(f.name);

/** Las medidas de un SVG y su dirección, ya con el tamaño final puesto. */
export async function prepararSvg(file: File, ancho: number): Promise<{ url: string; w: number; h: number }> {
  const doc = new DOMParser().parseFromString(await file.text(), "image/svg+xml"), s = doc.documentElement;
  if (doc.querySelector("parsererror") || s.localName !== "svg") fallar("danado");
  const vb = (s.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  const caja = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  const n = (x: string) => { const v = s.getAttribute(x); return v && !/%$/.test(v.trim()) ? parseFloat(v) || 0 : 0; };
  let W = n("width") || (caja ? vb[2] : 0) || 300, H = n("height") || (caja ? vb[3] : 0) || 150;
  if (caja && !(n("width") && n("height"))) { if (n("width")) H = (W * vb[3]) / vb[2]; else if (n("height")) W = (H * vb[2]) / vb[3]; }
  if (!caja) s.setAttribute("viewBox", `0 0 ${W} ${H}`);
  // Más de lo que aguanta un iPhone no se pide: sale del ancho más grande que sí.
  const a = Math.min(ancho, Math.floor(Math.sqrt((TOPE * W) / H))), w = Math.max(1, Math.round(a)), h = Math.max(1, Math.floor((a * H) / W + 0.5));
  s.setAttribute("width", String(w)); s.setAttribute("height", String(h));
  return { url: URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" })), w, h };
}

export async function convertirImagen(file: File, { a = "jpg", calidad = 0.92, anchoSvg = 2000, exacta = false, soloMirar = false }: OpcionesImagen = {}): Promise<Salida> {
  if (!file.size) fallar("vacio");
  const ini = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const esJpg = ini[0] === 0xff && ini[1] === 0xd8 && ini[2] === 0xff;
  const jfif = /\.(jfif|jpe|jif)$/i.test(file.name);
  if (jfif && a === "jpg" && !esJpg) fallar("no_es_jpg");
  if (!esSvg(file) && !(await entero(file, ini))) fallar("danado");
  const tal = esJpg && a === "jpg" && (jfif || exacta);

  let url = "", w = 0, h = 0;
  if (esSvg(file)) ({ url, w, h } = await prepararSvg(file, anchoSvg));
  else url = URL.createObjectURL(file);
  let c: HTMLCanvasElement | null = null;
  try {
    let img: HTMLImageElement;
    try { img = await abrirImagen(url); } catch (e_) { apuntar(e_);
      throw new Fallo(/avif/i.test(file.type + file.name) || /avi[fs]/.test(letras(ini, 8, 24)) ? "avif_no_compatible" : esSvg(file) || conocida(file, ini) ? "danado" : "no_compatible");
    }
    w ||= img.naturalWidth; h ||= img.naturalHeight;
    if (!w || !h) fallar("danado");
    if (soloMirar) return { blob: file, w, h };
    if (tal) return { blob: new Blob([file], { type: "image/jpeg" }), w, h, identico: true };
    if (w * h > TOPE * 4) fallar("imagen_grande");
    c = lienzo(w, h);
    const x = c.getContext("2d");
    if (!x || (w * h > TOPE && !pinta(x, w, h))) throw new Fallo("imagen_grande");
    if (a === "jpg") { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); }
    x.drawImage(img, 0, 0, w, h);
    return { blob: await aBlob(c, a === "jpg" ? "image/jpeg" : "image/png", calidad), w, h };
  } finally {
    URL.revokeObjectURL(url);
    if (c) soltarLienzo(c);
  }
}
