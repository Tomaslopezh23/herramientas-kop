// src/lib/kop/pdf/pdfjs.ts — hk8 · Abrir y dibujar un PDF con pdf.js (Mozilla), en el navegador.
//
// Lo usan PDF a JPG (cada página a 200 puntos por pulgada) y, para mostrar las páginas, girar y numerar. Se usa la versión
// «legacy» del paquete: la otra pide navegadores de este año y dejaría por fuera iPhones que siguen en uso.
// pdf.js necesita archivos sueltos (su trabajador, los lectores de JPEG 2000 y JBIG2 de los escaneos, las letras que un PDF no
// trae adentro): están en public/kop/pdfjs-<versión>/ (scripts/kop-pdfjs.mjs) y salen de este mismo sitio, nunca de otro.
// Un solo PDF abierto a la vez por archivo; soltarPdfs() los cierra todos.

import type { PDFDocumentProxy, PDFDocumentLoadingTask } from "pdfjs-dist";
import { fallar } from "../fallo";
import { TOPE, aBlob, lienzo, pinta, soltarLienzo } from "../lienzo";

export const VERSION_PDFJS = "6.5.438";
/** La prueba suelta la sirve de otro lado; en el sitio siempre es esta. */
export const recursos = { base: `/kop/pdfjs-${VERSION_PDFJS}/` };

type Pdfjs = typeof import("pdfjs-dist");
let pdfjs: Promise<Pdfjs> | null = null;
const cargar = () => (pdfjs ||= import("pdfjs-dist/legacy/build/pdf.min.mjs").then((m) => {
  const js = m as unknown as Pdfjs;
  js.GlobalWorkerOptions.workerSrc = recursos.base + "pdf.worker.min.mjs";
  return js;
}).catch((e) => { pdfjs = null; throw e; }));

/** Lo que hace falta para abrir casi cualquier PDF sin internet. Los alfabetos asiáticos sin letra propia se piden cuando aparecen. */
const SIN_INTERNET = ["pdf.worker.min.mjs", "wasm/openjpeg.wasm", "wasm/jbig2.wasm", "wasm/qcms_bg.wasm",
  ...["FoxitDingbats.pfb", "FoxitFixed.pfb", "FoxitFixedBold.pfb", "FoxitSerif.pfb", "FoxitSerifBold.pfb", "FoxitSerifItalic.pfb", "FoxitSymbol.pfb",
    "LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "LiberationSans-Italic.ttf"].map((f) => "standard_fonts/" + f)];
export async function precargarPdfjs() {
  await cargar();
  await Promise.all(SIN_INTERNET.map((f) => fetch(recursos.base + f).then((r) => r.arrayBuffer()).catch(() => undefined)));
}

export interface Abierto { doc: PDFDocumentProxy; tarea: PDFDocumentLoadingTask }
const abiertos = new Map<File, Promise<Abierto>>();

/** Abre un PDF (una vez: después se usa el mismo). Lanza vacio, con_contrasena o pdf_ilegible. */
export function abrirPdf(f: File): Promise<Abierto> {
  const ya = abiertos.get(f);
  if (ya) return ya;
  const p = (async () => {
    if (!f.size) fallar("vacio");
    const js = await cargar();
    const tarea = js.getDocument({
      data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, enableXfa: false, verbosity: 0,
      wasmUrl: recursos.base + "wasm/", standardFontDataUrl: recursos.base + "standard_fonts/", cMapUrl: recursos.base + "cmaps/", iccUrl: recursos.base + "iccs/",
    } as Parameters<Pdfjs["getDocument"]>[0]);
    // Sin esto, pdf.js espera para siempre la contraseña de un PDF cerrado.
    (tarea as { onPassword: unknown }).onPassword = () => { tarea.destroy(); };
    try { return { doc: await tarea.promise, tarea }; } catch (e) {
      void tarea.destroy();
      return fallar(/password|destroyed/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`) ? "con_contrasena" : "pdf_ilegible");
    }
  })();
  abiertos.set(f, p);
  p.catch(() => abiertos.delete(f));
  return p;
}
export function soltarPdf(f: File) { abiertos.get(f)?.then((a) => a.tarea.destroy()).catch(() => undefined); abiertos.delete(f); }
export function soltarPdfs() {
  for (const p of abiertos.values()) p.then((a) => a.tarea.destroy()).catch(() => undefined);
  abiertos.clear();
}

/** Las medidas de cada página en puntos, como se ven (con el giro que ya traen). */
export async function medidas(f: File): Promise<{ ancho: number; alto: number }[]> {
  const { doc } = await abrirPdf(f), r = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), v = p.getViewport({ scale: 1 });
    r.push({ ancho: v.width, alto: v.height });
    p.cleanup();
  }
  return r;
}

// Una página a la vez, venga de donde venga: dos lienzos grandes juntos no caben en un celular.
let cola: Promise<unknown> = Promise.resolve();
const enFila = <T,>(f: () => Promise<T>): Promise<T> => { const p = cola.then(f, f); cola = p.catch(() => undefined); return p; };

interface AlDibujar { escala?: number; ancho?: number; vigente?: () => boolean }
/** hk10 · Dibuja una página (desde 1) y le entrega el lienzo a `usar`; al salir lo suelta. `escala`: 1 es un píxel por punto; `ancho` la calcula sola. */
export const enLienzo = <T,>(f: File, n: number, o: AlDibujar, usar: (c: HTMLCanvasElement) => T | Promise<T>): Promise<T | null> => enFila(async () => {
  if (o.vigente && !o.vigente()) return null;
  const { doc } = await abrirPdf(f), p = await doc.getPage(n);
  const uno = p.getViewport({ scale: 1 });
  let e = o.ancho ? o.ancho / uno.width : (o.escala ?? 1);
  if (uno.width * uno.height * e * e > TOPE) e = Math.sqrt(TOPE / (uno.width * uno.height)) * 0.999;
  const v = p.getViewport({ scale: e }), c = lienzo(Math.max(1, Math.round(v.width)), Math.max(1, Math.round(v.height)));
  try {
    const x = c.getContext("2d");
    if (!x || (c.width * c.height > TOPE / 2 && !pinta(x, c.width, c.height))) return fallar("imagen_grande");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    await p.render({ canvasContext: x, canvas: c, viewport: v }).promise;
    return await usar(c);
  } finally { soltarLienzo(c); p.cleanup(); }
});
/** Una página como JPG. */
export const dibujar = (f: File, n: number, o: AlDibujar & { calidad?: number }): Promise<{ blob: Blob; w: number; h: number } | null> =>
  enLienzo(f, n, o, async (c) => ({ blob: await aBlob(c, "image/jpeg", o.calidad ?? 0.9), w: c.width, h: c.height }));
