// src/lib/kop/fotos-a-pdf/armar.ts — hk8 · Las fotos, una por página, en un solo PDF.
//
// Una foto JPG entra tal cual: se le quitan el EXIF, el XMP, el IPTC y los comentarios (la ubicación, el nombre), y la imagen
// no se vuelve a comprimir. Una foto acostada del iPhone trae su giro en el EXIF: aquí se gira la página, no la foto.
// Lanza Fallo con su código; el contrato está en ./motor.ts.

import { apuntar } from "../rastro";
import { convertirImagen } from "../convertir-imagen/convertir";
import { fallar } from "../fallo";
import { cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

const letras = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

/** El JPG sin EXIF, XMP, IPTC ni comentarios, con la imagen intacta; y su orientación. Conserva el perfil de color (ICC). */
export function jpgLimpio(b: Uint8Array): { bytes: Uint8Array; orientacion: number } {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), partes = [b.subarray(0, 2)];
  let o = 2, orientacion = 1;
  while (o + 4 <= b.length && b[o] === 0xff) {
    const m = b[o + 1];
    if (m === 0xff) { o++; continue; } // relleno permitido entre segmentos
    if (m === 0xda) break;
    const n = v.getUint16(o + 2), seg = b.subarray(o, o + 2 + n);
    if (m === 0xe1 && letras(seg, 4, 4) === "Exif") {
      try {
        const t = o + 10, le = v.getUint16(t) === 0x4949, d = t + v.getUint32(t + 4, le);
        for (let i = 0, c = v.getUint16(d, le); i < c; i++) if (v.getUint16(d + 2 + i * 12, le) === 0x0112) orientacion = v.getUint16(d + 10 + i * 12, le);
      } catch (e_) { apuntar(e_); /* EXIF roto: se ignora */ }
    }
    const icc = m === 0xe2 && letras(seg, 4, 11) === "ICC_PROFILE";
    if (!(m === 0xfe || (m >= 0xe1 && m <= 0xef && m !== 0xee && !icc))) partes.push(seg);
    o += 2 + n;
  }
  partes.push(b.subarray(o));
  const r = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let q = 0;
  for (const p of partes) { r.set(p, q); q += p.length; }
  return { bytes: r, orientacion: orientacion >= 1 && orientacion <= 8 ? orientacion : 1 };
}

export type Hoja = "carta" | "a4" | "foto";
const HOJAS: Record<"carta" | "a4", [number, number]> = { carta: [612, 792], a4: [595.28, 841.89] };
export interface OpcionesPdf { hoja?: Hoja; margen?: number; /** De HEIC a JPG (el motor de HEIC). */ heicAJpg?: (f: File) => Promise<Blob>; avance?: (parte: number) => void }

export async function fotosAPdf(fotos: File[], { hoja = "carta", margen = 24, heicAJpg, avance }: OpcionesPdf = {}): Promise<Blob> {
  const { PDFDocument, degrees } = await cargarPdfLib();
  const pdf = await PDFDocument.create({ updateMetadata: false });
  let i = 0;
  for (const f of fotos) {
    if (!f.size) fallar("vacio");
    let b = new Uint8Array(await f.arrayBuffer());
    if (letras(b, 4, 4) === "ftyp" && !/avi[fs]/.test(letras(b, 8, 24))) {
      if (!heicAJpg) fallar("no_compatible");
      b = new Uint8Array(await (await heicAJpg!(f)).arrayBuffer());
    }
    const redibujar = async () => pdf.embedJpg(await (await convertirImagen(new File([b as BlobPart], f.name, { type: f.type }), { a: "jpg" })).blob.arrayBuffer());
    let img, o = 1;
    if (b[0] === 0xff && b[1] === 0xd8) {
      const l = jpgLimpio(b);
      o = l.orientacion;
      // Las orientaciones en espejo (2, 4, 5, 7) son rarísimas: se redibujan.
      if ([2, 4, 5, 7].includes(o)) { o = 1; img = await redibujar(); }
      else try { img = await pdf.embedJpg(l.bytes); } catch (e_) { apuntar(e_); img = null; }
    } else if (b[0] === 0x89) { try { img = await pdf.embedPng(b); await img.embed(); } catch (e_) { apuntar(e_); img = null; } }
    else img = await redibujar();
    if (!img) img = await redibujar(); // un JPG o PNG raro que pdf-lib no entiende y el navegador sí
    await img.embed();
    const gira = { 1: 0, 3: 180, 6: 90, 8: 270 }[o] as 0 | 90 | 180 | 270, acostada = gira % 180 !== 0;
    const w = acostada ? img.height : img.width, h = acostada ? img.width : img.height;
    const P: [number, number] = hoja === "foto" ? [(w * 72) / 150, (h * 72) / 150] : [...HOJAS[hoja]], m = hoja === "foto" ? 0 : margen;
    if (hoja !== "foto" && w > h) P.reverse();
    const e = Math.min((P[0] - 2 * m) / w, (P[1] - 2 * m) / h), aw = w * e, ah = h * e, x = (P[0] - aw) / 2, y = (P[1] - ah) / 2;
    const pos = { 0: { x, y }, 90: { x, y: y + ah }, 180: { x: x + aw, y: y + ah }, 270: { x: x + aw, y } }[gira];
    pdf.addPage(P).drawImage(img, { ...pos, width: img.width * e, height: img.height * e, rotate: degrees(-gira) });
    avance?.(++i / fotos.length);
  }
  return guardarPdf(pdf);
}
