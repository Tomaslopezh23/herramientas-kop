// src/lib/kop/invertir-pdf/invertir.ts — hk10 · Los colores de una página de PDF, al revés, sin convertirla en imagen: el texto se sigue
// copiando. Se pinta encima un cuadro blanco en modo Difference (invierte) y, para que un gris casi negro termine blanco del todo y no
// gaste tinta, otro gris en modo ColorDodge (aclara). Las fotos también salen invertidas.

import { fallar } from "../fallo";
import { cx, nom } from "../fotos";
import { abrir, cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

/** Por debajo de esto, la hoja es oscura. */
export const OSCURA = 0.45;
const puntos = (c: HTMLCanvasElement) => cx(c, { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
/** Qué tan clara es una hoja ya dibujada: 0 negra, 1 blanca. Es la del medio: una portada con una foto no cuenta como fondo negro. */
export function claridad(c: HTMLCanvasElement): number {
  const d = puntos(c), v = new Float32Array(Math.ceil(d.length / 12));
  for (let i = 0, k = 0; i < d.length; i += 12) v[k++] = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
  return v.sort()[v.length >> 1];
}
/** Cuánto subir la luz después de invertir para que un fondo «casi negro» quede blanco. */
export function subida(c: HTMLCanvasElement): number {
  const d = puntos(c), v = new Uint8Array(Math.ceil(d.length / 16));
  for (let i = 0, k = 0; i < d.length; i += 16) v[k++] = Math.max(d[i], d[i + 1], d[i + 2]);
  return Math.min(0.35, Math.round((v.sort()[v.length >> 1] / 255 + 0.01) * 100) / 100);
}

/** paginas: cuáles (desde 0) y cuánto se sube la luz de cada una. `aNegro`: el camino contrario, para leer de noche. */
export async function invertirPdf(f: File, paginas: { i: number; sube?: number }[], aNegro = false): Promise<{ blob: Blob; paginas: number; invertidas: number; nombre: string }> {
  if (!paginas.length) fallar("nada_que_invertir");
  const { PDFName, PDFArray, PDFDict, PDFRawStream } = await cargarPdfLib(), d = await abrir(f), P = d.getPages(), x = d.context, N = (s: string) => PDFName.of(s);
  const modo = (BM: string) => x.register(x.obj({ Type: "ExtGState", BM, ca: 1, CA: 1, SMask: "None" })), inv = modo("Difference"), sub = modo("ColorDodge");
  const trazo = (s: string) => x.register(PDFRawStream.of(x.obj({ Length: s.length }), new TextEncoder().encode(s)));
  for (const { i, sube = 0 } of paginas) {
    const p = P[i];
    if (!p) fallar("rango_malo");
    const b = p.getMediaBox(), n = p.node;
    n.normalize?.();
    const re = n.getInheritableAttribute(N("Resources")), rec = ((re && x.lookup(re, PDFDict)) ?? x.obj({})).clone(x), eg = rec.lookup(N("ExtGState")), g = eg instanceof PDFDict ? eg.clone(x) : x.obj({});
    g.set(N("KopInv"), inv);
    g.set(N("KopSube"), sub);
    rec.set(N("ExtGState"), g);
    n.set(N("Resources"), rec);
    const caja = `${b.x} ${b.y} ${b.width} ${b.height} re f`, c = n.get(N("Contents")), k = c && x.lookup(c), l = PDFArray.withContext(x);
    // Primero un fondo blanco: el papel de una página sin fondo también se tiene que invertir.
    l.push(trazo(`q 1 g ${caja} Q q\n`));
    if (k instanceof PDFArray) k.asArray().forEach((o) => l.push(o)); else if (c) l.push(c);
    l.push(trazo(`\nQ q /KopInv gs 1 g ${caja} Q${sube > 0 ? ` q /KopSube gs ${sube} g ${caja} Q` : ""}\n`));
    n.set(N("Contents"), l);
    n.set(N("Group"), x.obj({ Type: "Group", S: "Transparency", CS: "DeviceRGB", I: true }));
  }
  return { blob: await guardarPdf(d), paginas: P.length, invertidas: paginas.length, nombre: nom(f, aNegro ? "-fondo-negro.pdf" : "-fondo-blanco.pdf") };
}
