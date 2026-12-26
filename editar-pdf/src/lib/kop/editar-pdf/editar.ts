// src/lib/kop/editar-pdf/editar.ts — hk8 · Unir, girar y numerar un PDF con pdf-lib, sin volver a comprimir nada.
// Lanza Fallo con su código; el contrato está en ./motor.ts.

import { abrir, cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

/** Une varios, en orden. `alPagina` cuenta los archivos ya puestos. */
export async function unirPdf(files: File[], avance?: (parte: number) => void): Promise<Blob> {
  const { PDFDocument, PDFName, PDFDict, PDFArray } = await cargarPdfLib();
  const r = await PDFDocument.create({ updateMetadata: false });
  let i = 0;
  for (const f of files) {
    const d = await abrir(f);
    for (const p of await r.copyPages(d, d.getPageIndices())) {
      // Los enlaces internos quedarían apuntando a páginas del otro archivo: se quitan. Los enlaces a la web se quedan.
      const a = p.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
      if (a) for (let k = a.size() - 1; k >= 0; k--) {
        const n = a.lookup(k);
        if (!(n instanceof PDFDict) || n.lookup(PDFName.of("Subtype")) !== PDFName.of("Link")) continue;
        const ac = n.lookup(PDFName.of("A"));
        if (n.has(PDFName.of("Dest")) || !(ac instanceof PDFDict) || ac.lookup(PDFName.of("S")) !== PDFName.of("URI")) a.remove(k);
      }
      r.addPage(p);
    }
    avance?.(++i / files.length);
  }
  return guardarPdf(r);
}

/** { todas: 90 } o { 1: 90, 3: 270 }. Se suma al giro que ya tenga cada página. */
export type Giros = Record<number, number> & { todas?: number };
export async function girarPdf(f: File, giros: Giros): Promise<Blob> {
  const { degrees } = await cargarPdfLib(), d = await abrir(f);
  d.getPages().forEach((p, i) => {
    const g = giros[i + 1] ?? giros.todas ?? 0;
    if (g) p.setRotation(degrees((((p.getRotation().angle + g) % 360) + 360) % 360));
  });
  return guardarPdf(d);
}

export type Posicion = `${"abajo" | "arriba"}-${"izquierda" | "centro" | "derecha"}`;
export interface Numeracion { posicion?: Posicion; desdePagina?: number; desdeNumero?: number; descendente?: boolean; tam?: number; margen?: number }
/** El tamaño del número y su distancia al borde, en puntos: la vista previa usa los mismos. */
export const LETRA = 11, MARGEN = 28;

/** El número que le toca a una página (desde 1), o null si queda sin número. Con «de mayor a menor», la última lleva `desdeNumero`. */
export const numeroDe = (pagina: number, paginas: number, { desdePagina = 1, desdeNumero = 1, descendente = false }: Numeracion): number | null =>
  pagina < desdePagina || pagina > paginas ? null : descendente ? desdeNumero + paginas - pagina : desdeNumero + pagina - desdePagina;

/** Sirve también en páginas que ya vienen giradas: el número sale derecho y en la esquina que la persona ve. */
export async function numerarPdf(f: File, o: Numeracion = {}): Promise<Blob> {
  const { posicion = "abajo-centro", tam = LETRA, margen = MARGEN } = o;
  const { StandardFonts, degrees, rgb } = await cargarPdfLib(), d = await abrir(f);
  const fu = await d.embedFont(StandardFonts.Helvetica), ps = d.getPages(), [v, h] = posicion.split("-");
  ps.forEach((p, i) => {
    const k = numeroDe(i + 1, ps.length, o);
    if (k === null) return;
    const t = String(k), tw = fu.widthOfTextAtSize(t, tam);
    const g = (((p.getRotation().angle % 360) + 360) % 360) as 0 | 90 | 180 | 270, c = p.getCropBox(), W = g % 180 ? c.height : c.width, H = g % 180 ? c.width : c.height;
    const vx = h === "izquierda" ? margen : h === "derecha" ? W - margen - tw : (W - tw) / 2, vy = v === "abajo" ? margen : H - margen - tam * 0.72;
    const [x, y] = { 0: [vx, vy], 90: [c.width - vy, vx], 180: [c.width - vx, c.height - vy], 270: [vy, c.height - vx] }[g] ?? [vx, vy];
    p.drawText(t, { x: c.x + x, y: c.y + y, size: tam, font: fu, color: rgb(0.1, 0.1, 0.1), rotate: degrees(g) });
  });
  return guardarPdf(d);
}
