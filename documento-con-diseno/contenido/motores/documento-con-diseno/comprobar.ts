// contenido/motores/documento-con-diseno/comprobar.ts — Dos revisiones. La del plan: está todo lo escrito, letra por letra, nada se sale del
// margen ni se pisa, y ninguna letra baja del mínimo. La del archivo: se vuelve a abrir, mide lo que debe, y donde va cada texto hay tinta.
import { cx, lz, suelta } from "../../../src/lib/kop/fotos";
import { abrirImagen } from "../../../src/lib/kop/lienzo";
import { abrir, cargarPdfLib } from "../../../src/lib/kop/pdf/pdf-lib";
import type { Hoja, Plan } from "./componer";
import { MARGEN } from "./letras";

const sinEspacios = (s: string) => s.replace(/\s+/g, "");
/** Lo que esté mal del plan; vacío si está bien. */
export function revisarPlan(plan: Plan): string[] {
  const mal: string[] = [], orilla = plan.tipo === "jpg" ? 60 : Math.min(MARGEN, ...plan.caras.map((c) => c.m));
  plan.docs.forEach((doc, i) => {
    const dicho: Record<string, string> = {};
    plan.caras.filter((c) => c.doc === i).forEach((c) => c.textos.forEach((t) => { if (t.k) dicho[t.k] = (dicho[t.k] ?? "") + t.s; }));
    for (const k of new Set([...Object.keys(doc), ...Object.keys(dicho)])) if (sinEspacios(doc[k] ?? "") !== sinEspacios(dicho[k] ?? "")) mal.push(`falta o cambia ${i}:${k}`);
  });
  plan.caras.forEach((c, i) => {
    const l = [...c.textos.map((t) => ({ x: t.x, y: t.y - t.t * 0.8, w: t.w, h: t.t })), ...c.fotos];
    c.textos.forEach((t) => { if (t.t < plan.minimo - 0.01) mal.push(`letra de ${t.t} en la cara ${i}`); });
    l.forEach((a, j) => {
      if (a.x < orilla - 0.5 || a.y < orilla - 0.5 || a.x + a.w > c.w - orilla + 0.5 || a.y + a.h > c.h - orilla + 0.5) mal.push(`se sale en la cara ${i}`);
      for (let k = j + 1; k < l.length; k++) { const b = l[k]; if (a.x + 0.3 < b.x + b.w && b.x + 0.3 < a.x + a.w && a.y + 0.3 < b.y + b.h && b.y + 0.3 < a.y + a.h) { mal.push(`se pisan en la cara ${i}`); break; } }
    });
    if (!c.textos.length) mal.push(`cara ${i} vacía`);
  });
  // Lo que va en el papel queda a 1 cm del borde, o más. Las tarjetas se cortan: su margen se mide en la hoja.
  if (plan.tipo === "pdf") plan.hojas.forEach((h, i) => h.puestos.forEach(({ c, x, y }) => c.textos.forEach((t) => { if (x + t.x < MARGEN - 0.5 || x + t.x + t.w > plan.w - MARGEN + 0.5 || y + t.y - t.t * 0.8 < MARGEN - 0.5 || y + t.y + t.t * 0.2 > plan.h - MARGEN + 0.5) mal.push(`fuera de lo que imprime, hoja ${i}`); })));
  return [...new Set(mal)];
}

const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function trozo(tipo: string, datos: Uint8Array): Uint8Array<ArrayBuffer> {
  const r = new Uint8Array(datos.length + 12), v = new DataView(r.buffer);
  v.setUint32(0, datos.length);
  for (let i = 0; i < 4; i++) r[4 + i] = tipo.charCodeAt(i);
  r.set(datos, 8);
  let c = 0xffffffff;
  for (let i = 4; i < r.length - 4; i++) c = TABLA[(c ^ r[i]) & 255] ^ (c >>> 8);
  v.setUint32(r.length - 4, (c ^ 0xffffffff) >>> 0);
  return r;
}
/** Otra vez PNG, para que el navegador lo abra. */
function png(w: number, h: number, canales: number, datos: Uint8Array): Blob {
  const c = new Uint8Array(13), v = new DataView(c.buffer);
  v.setUint32(0, w); v.setUint32(4, h);
  c[8] = 8; c[9] = canales === 1 ? 0 : 2;
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", c), trozo("IDAT", datos), trozo("IEND", new Uint8Array(0))], { type: "image/png" });
}
/** Abre la imagen de una página y busca tinta donde va cada texto. Las fotos, también. */
async function conTinta(b: Blob, plan: Plan, hoja: Hoja): Promise<boolean> {
  const u = URL.createObjectURL(b), k = plan.tipo === "jpg" ? 0.5 : 1;
  let c: HTMLCanvasElement | null = null;
  try {
    const img = await abrirImagen(u);
    if (img.naturalWidth !== Math.round(plan.w * plan.e) || img.naturalHeight !== Math.round(plan.h * plan.e)) return false;
    c = lz(plan.w * k, plan.h * k);
    const x = cx(c, { willReadFrequently: true, alpha: false }), W = c.width, H = c.height;
    x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, fondo = Math.min(d[0], d[1], d[2]);
    const hay = (X: number, Y: number, w: number, h: number) => {
      for (let j = Math.max(0, Math.floor(Y)); j < Math.min(H, Math.ceil(Y + h)); j++) for (let i = Math.max(0, Math.floor(X)); i < Math.min(W, Math.ceil(X + w)); i++) { const q = (j * W + i) * 4; if (Math.min(d[q], d[q + 1], d[q + 2]) < fondo - 24) return true; }
      return false;
    };
    return hoja.puestos.every(({ c: cara, x: dx, y: dy }) => cara.textos.every((t) => !/[\p{L}\p{N}]/u.test(t.s) || hay((dx + t.x) * k, (dy + t.y - t.t * 0.8) * k, t.w * k, t.t * k)));
  } catch { return false; } finally { suelta(c); URL.revokeObjectURL(u); }
}
/** Vuelve a abrir lo que salió. */
export async function revisarArchivos(archivos: Blob[], plan: Plan): Promise<boolean> {
  if (plan.tipo === "jpg") {
    if (archivos.length !== plan.hojas.length) return false;
    for (const [i, h] of plan.hojas.entries()) if (!(await conTinta(archivos[i], plan, h))) return false;
    return true;
  }
  try {
    const { PDFName, PDFDict, PDFRawStream, PDFNumber } = await cargarPdfLib(), d = await abrir(archivos[0]);
    if (archivos.length !== 1 || d.getPageCount() !== plan.hojas.length) return false;
    for (const [i, h] of plan.hojas.entries()) {
      const p = d.getPage(i), { width, height } = p.getSize();
      if (Math.abs(width - plan.w) > 0.02 || Math.abs(height - plan.h) > 0.02) return false;
      const s = p.node.Resources()?.lookup(PDFName.of("XObject"), PDFDict).lookup(PDFName.of("Hoja"));
      if (!(s instanceof PDFRawStream)) return false;
      const n = (k: string) => s.dict.lookup(PDFName.of(k), PDFNumber).asNumber(), jpg = s.dict.lookup(PDFName.of("Filter")) === PDFName.of("DCTDecode"), gris = s.dict.lookup(PDFName.of("ColorSpace")) === PDFName.of("DeviceGray");
      if (!(await conTinta(jpg ? new Blob([s.contents as BlobPart], { type: "image/jpeg" }) : png(n("Width"), n("Height"), gris ? 1 : 3, s.contents), plan, h))) return false;
    }
    return true;
  } catch { return false; }
}
