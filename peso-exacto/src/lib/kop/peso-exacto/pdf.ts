// src/lib/kop/peso-exacto/pdf.ts — hk9 · Un PDF por debajo de un peso.
//
//   1. Lo vuelve a guardar: a veces con eso basta.
//   2. Aligera sus fotos JPG poco a poco. El texto sigue siendo texto.
//   3. Solo si la persona lo acepta (`aplanar`), cada hoja queda como imagen.
// Si no llega, `via: "no_llega"` con lo mejor que se logró: no es un éxito y no lleva sello.
// No se tocan las fotos que el navegador no sabe volver a escribir igual: CMYK, de paleta, con Decode, las que son máscara de otra
// y las que llevan un color transparente.

import { apuntar } from "../rastro";
import { fallar } from "../fallo";
import { cx, lz, nom, suelta } from "../fotos";
import { aBlob, abrirImagen } from "../lienzo";
import { abrir, cargarPdfLib } from "../pdf/pdf-lib";
import { dibujar, medidas } from "../pdf/pdfjs";

export type Via = "igual" | "guardado" | "fotos" | "imagen" | "no_llega";
export interface PdfLigero { blob: Blob; via: Via; paginas: number; nombre: string; falta?: number; yaCumplia?: boolean }
export interface OpcionesPdf { aplanar?: boolean; avance?: (p: number) => void }

export { traeFirma } from "../pdf/firma";
/** El JPG sin EXIF (un PDF ignora el giro del EXIF, y un <img> no) y cuántos canales trae. */
function jpgLimpio(b: Uint8Array): { limpio: Uint8Array; canales: number } {
  const partes: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2, canales = 0;
  while (i + 4 < b.length && b[i] === 0xff) {
    const m = b[i + 1], n = (b[i + 2] << 8) | b[i + 3];
    if (m === 0xda) break;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) canales = b[i + 9];
    if (m !== 0xe1) partes.push(b.subarray(i, i + 2 + n));
    i += 2 + n;
  }
  partes.push(b.subarray(i));
  const limpio = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let k = 0;
  for (const p of partes) { limpio.set(p, k); k += p.length; }
  return { limpio, canales };
}

const PASOS: [number, number][] = [[2600, 0.85], [2200, 0.8], [1900, 0.75], [1600, 0.7], [1350, 0.62], [1100, 0.55], [800, 0.45], [600, 0.4]];
const EN_IMAGEN: [number, number][] = [[150, 0.7], [120, 0.6], [96, 0.5], [72, 0.45]];

export async function pdfAPeso(f: File, max: number, { aplanar = false, avance }: OpcionesPdf = {}): Promise<PdfLigero> {
  const { PDFDocument, PDFName, PDFRawStream, PDFNumber, PDFArray, PDFDict, PDFRef, decodePDFRawStream } = await cargarPdfLib();
  type Doc = import("pdf-lib").PDFDocument;
  type Cruda = import("pdf-lib").PDFRawStream;
  if (!f.size) fallar("vacio");
  if (!(max >= 20000)) fallar("peso_muy_bajo");
  const N = (s: string) => PDFName.of(s), nombre = nom(f, "-ligero.pdf"), sal = async (d: Doc) => new Blob([(await d.save({ useObjectStreams: true })) as BlobPart], { type: "application/pdf" });
  let d = await abrir(f);
  const paginas = d.getPageCount();
  if (f.size <= max) return { blob: f, via: "igual", yaCumplia: true, paginas, nombre: f.name };
  let b = await sal(d), mejor = b;
  if (b.size <= max) return { blob: b, via: "guardado", paginas, nombre };

  for (let k = 0; k < PASOS.length; k++) {
    const [lado, q] = PASOS[k];
    d = await abrir(f);
    const objetos = d.context.enumerateIndirectObjects(), fotos = objetos.filter(([, o]) => o instanceof PDFRawStream && o.dict.get(N("Subtype")) === N("Image"));
    const mascaras = new Set(fotos.flatMap(([, o]) => ["SMask", "Mask"].map((m) => (o as Cruda).dict.get(N(m))).filter((r) => r instanceof PDFRef).map(String)));
    let cambio = 0, sirven = 0;
    for (const [i, [ref, obj]] of fotos.entries()) {
      avance?.((k + i / fotos.length) / (PASOS.length + 1));
      const o = obj as Cruda, filtro = o.dict.lookup(N("Filter")), filtros = filtro instanceof PDFArray ? filtro.asArray() : [filtro];
      if (filtros.at(-1) !== N("DCTDecode") || mascaras.has(String(ref)) || o.dict.has(N("Decode")) || o.dict.lookup(N("ImageMask"))?.toString() === "true" || o.dict.lookup(N("Mask")) instanceof PDFArray) continue;
      const cs = o.dict.lookup(N("ColorSpace")), perfil = cs instanceof PDFArray && cs.lookup(0) === N("ICCBased") ? cs.lookup(1) : null, n = perfil && "dict" in perfil && perfil.dict instanceof PDFDict ? perfil.dict.lookup(N("N"))?.toString() : null;
      if (/CMYK|Indexed|Separation|DeviceN|Lab/.test(cs?.toString() ?? "") || n === "4") continue;
      // Hay programas que envuelven el JPG en texto (ASCII85) o lo vuelven a comprimir: se desenvuelve antes de mirarlo.
      let crudo = o.getContents();
      if (filtros.length > 1) { const env = o.dict.clone(d.context); env.set(N("Filter"), d.context.obj(filtros.slice(0, -1))); env.delete(N("DecodeParms")); try { crudo = decodePDFRawStream(PDFRawStream.of(env, crudo)).decode(); } catch (e_) { apuntar(e_); continue; } }
      const { limpio, canales } = jpgLimpio(crudo);
      if (canales !== 1 && canales !== 3) continue;
      sirven++;
      let c: HTMLCanvasElement | null = null;
      const u = URL.createObjectURL(new Blob([limpio as BlobPart], { type: "image/jpeg" }));
      try {
        const a = await abrirImagen(u), iw = a.naturalWidth, ih = a.naturalHeight, e = Math.min(1, lado / Math.max(iw, ih));
        c = lz(Math.max(1, iw * e), Math.max(1, ih * e));
        cx(c).drawImage(a, 0, 0, c.width, c.height);
        const nb = new Uint8Array(await (await aBlob(c, "image/jpeg", q)).arrayBuffer());
        if (nb.length >= o.getContents().length * 0.95) continue;
        const nd = o.dict.clone(d.context);
        for (const [kk, v] of [["Width", PDFNumber.of(c.width)], ["Height", PDFNumber.of(c.height)], ["Filter", N("DCTDecode")], ["ColorSpace", N("DeviceRGB")], ["BitsPerComponent", PDFNumber.of(8)], ["Length", PDFNumber.of(nb.length)]] as const) nd.set(N(kk), v);
        nd.delete(N("DecodeParms"));
        d.context.assign(ref, PDFRawStream.of(nd, nb));
        cambio++;
      } catch (e_) { apuntar(e_); continue; } finally { URL.revokeObjectURL(u); suelta(c); }
    }
    if (!sirven) break; // no hay ninguna foto que se pueda aligerar
    if (!cambio) continue;
    b = await sal(d);
    if (b.size < mejor.size) mejor = b;
    if (b.size <= max) return { blob: b, via: "fotos", paginas, nombre };
    // Cada paso baja cerca de una cuarta parte: si falta más del doble, el siguiente no alcanza y se salta.
    if (b.size > max * 2.2 && k + 2 < PASOS.length) k++;
  }
  if (!aplanar) return { blob: mejor, via: "no_llega", paginas, falta: mejor.size - max, nombre };

  const hojas = await medidas(f);
  for (const [dpi, q] of EN_IMAGEN) {
    const n = await PDFDocument.create();
    let va = 0;
    for (const [i, h] of hojas.entries()) {
      const r = await dibujar(f, i + 1, { escala: dpi / 72, calidad: q });
      n.addPage([h.ancho, h.alto]).drawImage(await n.embedJpg(await r!.blob.arrayBuffer()), { x: 0, y: 0, width: h.ancho, height: h.alto });
      va += r!.blob.size;
      avance?.((i + 1) / hojas.length);
      if (va > max && dpi > 72) break; // ya se pasó: no vale la pena seguir a esta calidad
    }
    if (n.getPageCount() < hojas.length) continue;
    b = await sal(n);
    if (b.size < mejor.size) mejor = b;
    if (b.size <= max) return { blob: b, via: "imagen", paginas, nombre };
  }
  return { blob: mejor, via: "no_llega", paginas, falta: mejor.size - max, nombre };
}
