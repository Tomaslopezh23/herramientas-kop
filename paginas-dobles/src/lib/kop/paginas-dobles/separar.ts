// src/lib/kop/paginas-dobles/separar.ts — hk10 · Las hojas dobles de un libro escaneado, en dos páginas.
//
// No se toca la imagen: las dos mitades comparten el contenido y cada una muestra su parte (cambia el recuadro de la página). Por eso
// no pierde calidad ni crece, y por eso la otra mitad queda escondida, no borrada.

import { fallar } from "../fallo";
import { cx, nom } from "../fotos";
import { abrir, cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

/** ¿Es doble? Lo es si va acostada. */
export const esDoble = (p: { ancho: number; alto: number }) => p.ancho > p.alto * 1.15;

/** Dónde está el doblez, de 0 a 1 del ancho. Busca cerca del centro la columna con menos detalle (o la sombra del lomo). */
export function doblez(c: HTMLCanvasElement): number {
  const W = c.width, H = c.height, d = cx(c, { willReadFrequently: true }).getImageData(0, 0, W, H).data, n: { x: number; tinta: number; luz: number }[] = [];
  const l = (q: number) => d[q * 4] + d[q * 4 + 1] + d[q * 4 + 2];
  for (let x = Math.floor(W * 0.4); x < Math.ceil(W * 0.6); x++) {
    let tinta = 0, s = 0;
    for (let y = 2; y < H; y += 2) { const i = y * W + x; if (Math.abs(l(i) - l(i - W * 2)) > 90) tinta++; s += l(i); }
    n.push({ x, tinta: tinta / (H / 2), luz: s / (H / 2) / 765 });
  }
  const mL = n.reduce((m, q) => Math.max(m, q.luz), 0);
  let mejor = Infinity, en = W / 2;
  for (const q of n) { const v = q.tinta * 3 + Math.abs(q.x / W - 0.5) * 1.2 - (mL - q.luz) * 0.8; if (v < mejor) { mejor = v; en = q.x; } }
  return en / W;
}

/** cortes[i]: de 0 a 1 del ancho COMO SE VE, o null (esa página queda como está). `derechaPrimero`: manga, árabe, hebreo. */
export async function separarDobles(f: Blob & { name?: string }, { cortes, derechaPrimero = false }: { cortes: (number | null)[]; derechaPrimero?: boolean }): Promise<{ blob: Blob; paginas: number; separadas: number; nombre: string }> {
  const { PDFPage, PDFName } = await cargarPdfLib(), d = await abrir(f), P = d.getPages(), N = (s: string) => PDFName.of(s);
  let separadas = 0;
  for (let i = P.length - 1; i >= 0; i--) {
    const q = cortes[i];
    if (q == null) continue;
    const p = P[i], b = p.getCropBox(), r = ((p.getRotation().angle % 360) + 360) % 360;
    p.node.normalize?.();
    for (const k of ["Resources", "Rotate"]) { const v = p.node.getInheritableAttribute(N(k)); if (v) p.node.set(N(k), v); }
    // La página puede venir girada: «izquierda» es la izquierda de quien la lee.
    const caja = (izq: boolean): [number, number, number, number] => {
      const u = izq ? 0 : q, v = izq ? q : 1;
      if (r === 0) return [b.x + b.width * u, b.y, b.width * (v - u), b.height];
      if (r === 180) return [b.x + b.width * (1 - v), b.y, b.width * (v - u), b.height];
      if (r === 90) return [b.x, b.y + b.height * u, b.width, b.height * (v - u)];
      return [b.x, b.y + b.height * (1 - v), b.width, b.height * (v - u)];
    };
    const hoja = p.node.clone(d.context), n = PDFPage.of(hoja, d.context.register(hoja), d);
    hoja.delete(N("Annots"));
    d.insertPage(i + 1, n);
    for (const [pg, izq] of [[p, !derechaPrimero], [n, derechaPrimero]] as const) {
      const c = caja(izq);
      for (const k of ["TrimBox", "BleedBox", "ArtBox"]) pg.node.delete(N(k));
      pg.setMediaBox(...c);
      pg.setCropBox(...c);
    }
    separadas++;
  }
  if (!separadas) fallar("nada_que_separar");
  return { blob: await guardarPdf(d), paginas: d.getPageCount(), separadas, nombre: nom(f, "-separado.pdf") };
}
