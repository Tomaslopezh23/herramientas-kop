// src/lib/kop/dividir-pdf/dividir.ts — hk10 · Un PDF en partes: por páginas, por rangos, cada tantas o por peso.
//
// Las páginas se copian como están. Un enlace a otra página arrastraría esa página entera (y con ella el documento completo) a cada
// parte: los internos se quitan; los que van a internet se quedan. Lanza Fallo con su código.

import { fallar } from "../fallo";
import { nom } from "../fotos";
import { abrir, cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

type Doc = import("pdf-lib").PDFDocument;
export interface Parte { blob: Blob; de: number; a: number; paginas: number; nombre: string; /** Una hoja que sola pasa del límite. */ pasa?: boolean }

async function sinEnlacesInternos(d: Doc) {
  const { PDFName, PDFDict, PDFArray } = await cargarPdfLib(), N = (s: string) => PDFName.of(s);
  for (const p of d.getPages()) {
    for (const k of ["B", "AA"]) p.node.delete(N(k));
    const an = p.node.lookup(N("Annots"));
    if (!(an instanceof PDFArray)) continue;
    for (let i = an.size() - 1; i >= 0; i--) {
      const o = an.lookup(i);
      if (!(o instanceof PDFDict)) continue;
      const ac = o.lookup(N("A"));
      if (o.has(N("Dest")) || (ac instanceof PDFDict && String(ac.lookup(N("S"))) === "/GoTo")) an.remove(i);
      else for (const k of ["P", "Parent", "Popup"]) o.delete(N(k));
    }
  }
}
async function trozo(d: Doc, idx: number[]): Promise<Blob> {
  const { PDFDocument } = await cargarPdfLib(), n = await PDFDocument.create({ updateMetadata: false });
  (await n.copyPages(d, idx)).forEach((p) => n.addPage(p));
  return guardarPdf(n);
}
const dos = (n: number, t: number) => String(n).padStart(Math.max(2, String(t).length), "0");
const desde = (i: number, n: number) => Array.from({ length: n }, (_, k) => i + k);

/** «1-3, 5, 8-» → las páginas (desde 0) de cada archivo. Cada coma es uno nuevo. Lanza rango_malo. */
export function leerRangos(s: string, total: number): number[][] {
  const g = String(s).split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^(\d+)?\s*(?:([-–—a])\s*(\d+)?)?$/i);
    if (!m || (!m[1] && !m[3])) return fallar("rango_malo");
    const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : total) : a;
    return a < 1 || b > total || a > b ? fallar("rango_malo") : desde(a - 1, b - a + 1);
  });
  return g.length ? g : fallar("rango_malo");
}
/** De a `cada` páginas. */
export const cadaTantas = (total: number, cada: number): number[][] => Array.from({ length: Math.ceil(total / cada) }, (_, i) => desde(i * cada, Math.min(cada, total - i * cada)));

// El documento abierto, para no volver a leerlo en cada parte.
let ultimo: { f: File; d: Promise<Doc> } | null = null;
const abierto = (f: File) => {
  if (ultimo?.f !== f) { const d = abrir(f).then(async (x) => { await sinEnlacesInternos(x); return x; }); ultimo = { f, d }; d.catch(() => { ultimo = null; }); }
  return ultimo!.d;
};
export const soltarDividir = () => { ultimo = null; };

/** Una parte con esas páginas (desde 0). `i` de `n`: su número en el nombre; sin eso, «-paginas». */
export async function sacarPaginas(f: File, idx: number[], i?: number, n = 1): Promise<Parte> {
  const d = await abierto(f), t = d.getPageCount();
  if (!idx.length || idx.some((k) => k < 0 || k >= t)) fallar("rango_malo");
  return { blob: await trozo(d, idx), de: idx[0] + 1, a: idx[idx.length - 1] + 1, paginas: idx.length, nombre: nom(f, i === undefined ? "-paginas.pdf" : `-parte-${dos(i + 1, n)}.pdf`) };
}

/** Partes seguidas de no más de `max` bytes, con las más páginas que quepan. Una hoja que sola se pasa sale sola y con `pasa: true`. */
export async function dividirPorPeso(f: File, max: number, avance?: (p: number) => void): Promise<{ partes: Parte[]; total: number; yaCumplia?: boolean }> {
  if (!(max >= 50_000)) fallar("peso_muy_bajo");
  const d = await abierto(f), t = d.getPageCount();
  if (f.size <= max) return { partes: [{ blob: f, de: 1, a: t, paginas: t, nombre: f.name }], total: t, yaCumplia: true };
  const r: Parte[] = [];
  let i = 0, por = Math.max(1, Math.floor((t * max) / f.size));
  while (i < t) {
    // Se tantea cuántas caben: la primera vez, por el promedio; después, con lo que pesó el intento anterior.
    const quedan = t - i;
    let lo = 0, hi = quedan + 1, ok: Blob | null = null, k = Math.min(quedan, por);
    while (hi - lo > 1) {
      const b = await trozo(d, desde(i, k));
      if (b.size <= max) { lo = k; ok = b; } else hi = k;
      if (hi - lo > 1) k = ok && hi === quedan + 1 ? Math.min(quedan, Math.max(lo + 1, Math.floor((lo * max * 0.97) / ok.size))) : (lo + hi) >> 1;
    }
    const pasa = !lo;
    if (pasa) { ok = await trozo(d, [i]); lo = 1; }
    r.push({ blob: ok!, de: i + 1, a: i + lo, paginas: lo, nombre: "", ...(pasa ? { pasa } : {}) });
    por = lo;
    i += lo;
    avance?.(i / t);
  }
  r.forEach((p, k) => { p.nombre = nom(f, `-parte-${dos(k + 1, r.length)}.pdf`); });
  return { partes: r, total: t };
}
