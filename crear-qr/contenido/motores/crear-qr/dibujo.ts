// contenido/motores/crear-qr/dibujo.ts — El código en cuadritos, su PNG, su SVG y la lectura que comprueba que dicen lo mismo.
import { fallar } from "../../../src/lib/kop/fallo";
import { aBlob, abrirImagen, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";

/** Lo más que se acepta, en bytes (una tilde son 2; un emoji, 4). Medido el 2027-01-01: desde unos 1.000, OpenCV ya falla con varios, y en papel es peor. */
export const TOPE_BYTES = 1000;
/** Desde 61 cuadritos por lado (versión 11) se avisa que es mucho texto. */
export const MUCHO = 61;
export interface Cuadros { n: number; negro: (f: number, c: number) => boolean }

export const cargarQr = () => import("qrcode-generator").then((m) => m.default);
const cargarLector = () => import("jsqr").then((m) => m.default);
export const precargar = async () => { await Promise.all([cargarQr(), cargarLector()]); };
const bytesDe = (s: string) => new TextEncoder().encode(s);

export async function cuadrosDe(texto: string): Promise<Cuadros> {
  if (bytesDe(texto).length > TOPE_BYTES) fallar("texto_largo");
  const qr = await cargarQr(), hace = (nivel: "L" | "M" | "Q" | "H") => {
    const q = qr(0, nivel), antes = qr.stringToBytes;
    // La librería escribe solo la mitad de cada letra que no sea del inglés: se le dan los bytes de UTF-8.
    qr.stringToBytes = (s: string) => [...bytesDe(s)];
    try { q.addData(texto, "Byte"); q.make(); } finally { qr.stringToBytes = antes; }
    return q;
  };
  let q = hace("M");
  const n = q.getModuleCount();
  // Si aguanta más rayones sin crecer, mejor.
  for (const nivel of ["Q", "H"] as const) { const x = hace(nivel); if (x.getModuleCount() > n) break; q = x; }
  return { n, negro: (f, c) => q.isDark(f, c) };
}

export interface Estilo { color: string; fondo: string; tamano: number; margen: number; pie: string }
const LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
interface Plano { w: number; h: number; px: number; off: number; letra: number; ancho: number; y: number; pie: string }

/** Las medidas: el ancho es el pedido, y cada cuadrito mide píxeles enteros para que el borde quede nítido. */
function plano(n: number, e: Estilo): Plano {
  const lados = n + e.margen * 2, w = Math.max(e.tamano, lados * 4), px = Math.floor(w / lados), off = Math.floor((w - n * px) / 2), pie = e.pie.replace(/\s+/g, " ").trim();
  if (!pie) return { w, h: w, px, off, letra: 0, ancho: 0, y: 0, pie };
  const c = lienzo(1, 1), x = c.getContext("2d")!, cabe = w - Math.max(off, w * 0.05) * 2;
  let letra = Math.round(w * 0.085);
  x.font = `600 ${letra}px ${LETRA}`;
  const mide = x.measureText(pie).width;
  if (mide > cabe) letra = Math.max(1, Math.floor((letra * cabe) / mide));
  x.font = `600 ${letra}px ${LETRA}`;
  const ancho = Math.min(cabe, x.measureText(pie).width), y = off + n * px + Math.max(off, px * 4) * 0.5 + Math.max(off, letra) * 0.5;
  soltarLienzo(c);
  return { w, h: Math.round(y + letra * 1.1 + Math.max(off * 0.7, letra * 0.6)), px, off, letra, ancho, y: Math.round(y + letra * 0.85), pie };
}
/** Los cuadritos seguidos de una fila, de una vez. */
function tramos(q: Cuadros, f: (fila: number, desde: number, cuantos: number) => void) {
  for (let i = 0; i < q.n; i++) for (let j = 0; j < q.n; j++) { const d = j; while (j < q.n && q.negro(i, j)) j++; if (j > d) f(i, d, j - d); }
}

export async function enPng(q: Cuadros, e: Estilo): Promise<{ blob: Blob; w: number; h: number }> {
  const p = plano(q.n, e), c = lienzo(p.w, p.h);
  try {
    const x = c.getContext("2d") ?? fallar("no_se_pudo");
    x.fillStyle = e.fondo;
    x.fillRect(0, 0, p.w, p.h);
    x.fillStyle = e.color;
    tramos(q, (f, d, k) => x.fillRect(p.off + d * p.px, p.off + f * p.px, k * p.px, p.px));
    if (p.pie) { x.font = `600 ${p.letra}px ${LETRA}`; x.textAlign = "center"; x.fillText(p.pie, p.w / 2, p.y, p.ancho + 1); }
    return { blob: await aBlob(c, "image/png"), w: p.w, h: p.h };
  } finally { soltarLienzo(c); }
}

const xml = (s: string) => s.replace(/[\u0000-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function enSvg(q: Cuadros, e: Estilo): Blob {
  const p = plano(q.n, e);
  let d = "";
  tramos(q, (f, c, k) => { d += `M${p.off + c * p.px} ${p.off + f * p.px}h${k * p.px}v${p.px}h-${k * p.px}z`; });
  const pie = p.pie ? `<text x="${p.w / 2}" y="${p.y}" fill="${e.color}" font-family="${xml(LETRA).replace(/&quot;/g, "'")}" font-size="${p.letra}" font-weight="600" text-anchor="middle" textLength="${Math.round(p.ancho)}" lengthAdjust="spacingAndGlyphs">${xml(p.pie)}</text>` : "";
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}"><path fill="${e.fondo}" d="M0 0h${p.w}v${p.h}H0z"/><path fill="${e.color}" shape-rendering="crispEdges" d="${d}"/>${pie}</svg>`], { type: "image/svg+xml" });
}

/** Abre la imagen que salió y la lee como lo haría un celular. ¿Dice, byte por byte, lo mismo? */
export async function dice(b: Blob, texto: string, n: number): Promise<{ bien: boolean; w: number; h: number }> {
  const leer = await cargarLector(), url = URL.createObjectURL(b), va = bytesDe(texto);
  try {
    const img = await abrirImagen(url), w = img.naturalWidth, h = img.naturalHeight;
    for (const k of [6, 4, 8, 3, 5]) {
      const a = Math.min(w, (n + 8) * k), c = lienzo(a, Math.round((h * a) / w));
      try {
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(img, 0, 0, c.width, c.height);
        const r = leer(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" });
        if (r && r.binaryData.length === va.length && va.every((v, i) => v === r.binaryData[i])) return { bien: true, w, h };
      } finally { soltarLienzo(c); }
    }
    return { bien: false, w, h };
  } catch { return { bien: false, w: 0, h: 0 }; } finally { URL.revokeObjectURL(url); }
}

const luz = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Cuánto se distinguen dos colores (de 1 a 21) y si el código quedó más claro que su fondo. */
export function contraste(color: string, fondo: string): { razon: number; alReves: boolean } {
  const a = luz(color), b = luz(fondo);
  return { razon: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), alReves: a > b };
}
