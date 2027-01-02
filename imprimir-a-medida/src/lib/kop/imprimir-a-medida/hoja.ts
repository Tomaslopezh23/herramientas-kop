// src/lib/kop/imprimir-a-medida/hoja.ts — hk10 · Imágenes a su medida en una hoja, y una imagen grande en varias hojas.
//
// La medida va en el PDF (en puntos: 72 por pulgada), no en los píxeles. `acomodar` y `planCartel` deciden dónde va cada cosa: con
// ellas se dibujan la vista y el PDF, así lo que se ve es lo que se imprime. Lanza Fallo con su código.

import { apuntar } from "../rastro";
import { fallar } from "../fallo";
import { abrir, blobDe, cx, lz, nom, suelta, type Foto } from "../fotos";
import { jpgLimpio } from "../fotos-a-pdf/armar";
import { TOPE, aBlob } from "../lienzo";
import { cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

export const CM = 72 / 2.54;
export type Hoja = "carta" | "a4" | "oficio" | "10x15";
/** En puntos. */
export const HOJAS: Record<Hoja, [number, number]> = { carta: [612, 792], a4: [595.28, 841.89], oficio: [612, 936], "10x15": [288, 432] };
/** El margen de cada papel, en cm: en el de fotos no hay de dónde perder. */
export const margenDe = (h: Hoja) => (h === "10x15" ? 0.3 : 0.7);
const ESPACIO = 0.2;
/** Lo que ocupa abajo la línea de 5 cm para comprobar la impresora. En el papel de fotos no va. */
const pieDe = (h: Hoja) => (h === "10x15" ? 0 : 20);

/** Cuántas caben en una hoja, y si conviene acostarlas. En cm. */
export function caben(w: number, h: number, { hoja = "carta", margen = margenDe(hoja), espacio = ESPACIO }: { hoja?: Hoja; margen?: number; espacio?: number } = {}) {
  const [W, H] = HOJAS[hoja].map((v) => v / CM);
  const n = (a: number, b: number) => Math.max(0, Math.floor((W - 2 * margen + espacio + 1e-6) / (a + espacio))) * Math.max(0, Math.floor((H - 2 * margen + espacio + 1e-6) / (b + espacio)));
  const p = n(w, h), g = n(h, w);
  return { paradas: p, acostadas: g, mejor: Math.max(p, g), acostar: g > p };
}

export interface Acomodo { hoja?: Hoja; margen?: number; espacio?: number; /** Acostarlas siempre que así quepan más, aunque sean pocas: para fotos de varias personas en la misma hoja. */ apretar?: boolean }
export interface Medida { /** cm */ w: number; h: number; copias: number }
export interface Puesto { i: number; /** En puntos, desde abajo a la izquierda. */ x: number; y: number; w: number; h: number; acostada: boolean }
/** Dónde va cada copia. Se acuesta si así caben más y hacen falta, o si parada no cabe. Lanza no_cabe, cantidad u opcion_mala. */
export function acomodar(piezas: Medida[], { hoja = "carta", margen = margenDe(hoja), espacio = ESPACIO, apretar = false }: Acomodo = {}): { W: number; H: number; hojas: Puesto[][] } {
  const [W, H] = HOJAS[hoja], m = margen * CM, g = espacio * CM, abajo = Math.max(m, pieDe(hoja)), hojas: Puesto[][] = [];
  let x = m, y = H - m, fila = 0;
  const nueva = () => { hojas.push([]); x = m; y = H - m; fila = 0; };
  nueva();
  piezas.forEach((z, i) => {
    const w = z.w * CM, h = z.h * CM, c = caben(z.w, z.h, { hoja, margen, espacio }), acostada = c.acostar && (apretar || z.copias > c.paradas), fw = acostada ? h : w, fh = acostada ? w : h;
    if (!(w > 5 && h > 5)) fallar("opcion_mala");
    if (fw > W - 2 * m + 0.5 || fh > H - m - abajo + 0.5) fallar("no_cabe");
    for (let k = 0; k < z.copias; k++) {
      if (x + fw > W - m + 0.5) { x = m; y -= fila + g; fila = 0; }
      if (y - fh < abajo - 0.5) nueva();
      hojas[hojas.length - 1].push({ i, x, y: y - fh, w: fw, h: fh, acostada });
      x += fw + g;
      fila = Math.max(fila, fh);
      if (hojas.length > 100) fallar("muchas_hojas");
    }
  });
  return { W, H, hojas };
}
/** Cuántas copias de la pieza `i` llenan la hoja sin pasar a otra. */
export function paraLlenar(piezas: Medida[], i: number, o: Acomodo): number {
  let n = 1;
  for (let k = 2; k <= 400; k++) { let caben1 = false; try { caben1 = acomodar(piezas.map((p, j) => (j === i ? { ...p, copias: k } : p)), o).hojas.length === 1; } catch (e_) { apuntar(e_); /* no cabe */ } if (caben1) n = k; else if (k > n + 40) break; }
  return n;
}

/** Puntos por pulgada con que queda una foto a esa medida. */
export function puntosPorPulgada(foto: { w: number; h: number }, w: number, h: number, ajuste: "llenar" | "completa"): number {
  const e = Math[ajuste === "llenar" ? "max" : "min"](w / foto.w, h / foto.h); // cm por píxel
  return Math.round(2.54 / e);
}

type Doc = import("pdf-lib").PDFDocument;
/** La foto dentro del PDF. El JPG entra tal cual (sin sus datos) si está derecho y no hay que recortarlo; lo demás se vuelve a pintar.
 *  Un JPG con giro en sus datos saldría acostado: el PDF no mira ese giro. */
async function incrustar(d: Doc, f: File, recorte?: { /** cm */ w: number; h: number; fx?: number; fy?: number }) {
  if (!recorte) {
    const b = new Uint8Array(await (await blobDe(f)).arrayBuffer());
    if (b[0] === 0xff && b[1] === 0xd8) { const l = jpgLimpio(b); if (l.orientacion === 1) try { return await d.embedJpg(l.bytes); } catch (e_) { apuntar(e_); /* se pinta */ } }
  }
  const a: Foto = await abrir(f), r = recorte ? recorte.w / recorte.h : a.w / a.h;
  let sw = a.w, sh = a.h;
  if (recorte) { if (a.w / a.h > r) sw = a.h * r; else sh = a.w / r; }
  // Más de 600 puntos por pulgada no se ven y sí pesan.
  const e = Math.min(1, Math.sqrt(TOPE / (sw * sh)) * 0.999, recorte ? (recorte.w / 2.54) * 600 / sw : 1), c = lz(Math.max(1, sw * e), Math.max(1, sh * e)), x = cx(c);
  try {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(a.img, (a.w - sw) * (recorte?.fx ?? 0.5), (a.h - sh) * (recorte?.fy ?? 0.5), sw, sh, 0, 0, c.width, c.height);
    return await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.95)).arrayBuffer());
  } finally { suelta(c); }
}

export interface Pieza extends Medida { f: File; fx?: number; fy?: number }
export interface OpcionesHoja { hoja?: Hoja; /** «llenar» recorta lo que sobra; «completa» deja blanco. */ ajuste?: "llenar" | "completa"; apretar?: boolean }
export interface Impreso { blob: Blob; nombre: string; paginas: number; /** En puntos. */ W: number; H: number }

export async function hojaAMedida(piezas: Pieza[], { hoja = "carta", ajuste = "llenar", apretar }: OpcionesHoja = {}, avance?: (p: number) => void): Promise<Impreso> {
  const { W, H, hojas } = acomodar(piezas, { hoja, apretar }), { PDFDocument, rgb, degrees } = await cargarPdfLib(), d = await PDFDocument.create({ updateMetadata: false }), m = margenDe(hoja) * CM;
  // Una foto a la vez: nunca hay dos grandes abiertas.
  const ims: Awaited<ReturnType<typeof incrustar>>[] = [];
  for (const [i, z] of piezas.entries()) { const im = await incrustar(d, z.f, ajuste === "llenar" ? z : undefined); await im.embed(); ims.push(im); avance?.((i + 1) / piezas.length); }
  for (const puestos of hojas) {
    const p = d.addPage([W, H]);
    if (pieDe(hoja)) {
      p.drawLine({ start: { x: m, y: 12 }, end: { x: m + 5 * CM, y: 12 }, thickness: 0.8 });
      for (let k = 0; k <= 5; k++) p.drawLine({ start: { x: m + k * CM, y: 9 }, end: { x: m + k * CM, y: 15 }, thickness: 0.6 });
      p.drawText("5 cm", { x: m + 5 * CM + 5, y: 9, size: 7 });
    }
    for (const q of puestos) {
      const im = ims[q.i], w = q.acostada ? q.h : q.w, h = q.acostada ? q.w : q.h, e = ajuste === "llenar" ? 0 : Math.min(w / im.width, h / im.height), iw = e ? im.width * e : w, ih = e ? im.height * e : h, ox = (w - iw) / 2, oy = (h - ih) / 2;
      if (q.acostada) p.drawImage(im, { x: q.x + q.w - oy, y: q.y + ox, width: iw, height: ih, rotate: degrees(90) });
      else p.drawImage(im, { x: q.x + ox, y: q.y + oy, width: iw, height: ih });
      p.drawRectangle({ x: q.x, y: q.y, width: q.w, height: q.h, borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 0.4 });
    }
  }
  return { blob: await guardarPdf(d), paginas: hojas.length, W, H, nombre: nom(piezas[0].f, "-para-imprimir.pdf") };
}

export interface OpcionesCartel { hoja?: Hoja; horizontal?: boolean; /** Uno de los dos. */ anchoCm?: number; columnas?: number }
const BORDE = 1, TRASLAPE = 1;
/** Cómo quedaría un cartel, en cm: por ancho total o por número de hojas a lo ancho. */
export function planCartel(w: number, h: number, { hoja = "carta", horizontal = false, anchoCm, columnas = 1 }: OpcionesCartel = {}) {
  let [W, H] = HOJAS[hoja].map((v) => v / CM);
  if (horizontal) [W, H] = [H, W];
  const uw = W - 2 * BORDE, uh = H - 2 * BORDE, total = anchoCm ?? columnas * uw - (columnas - 1) * TRASLAPE, alto = (total * h) / w;
  const n = (L: number, u: number) => (L <= u + 1e-6 ? 1 : Math.ceil((L - TRASLAPE - 1e-6) / (u - TRASLAPE))), c = n(total, uw), f = n(alto, uh);
  return { ancho: total, alto, columnas: c, filas: f, W, H, uw, uh, hojas: c * f, puntos: Math.round(w / (total / 2.54)) };
}
/** «A1», «B3»: la fila con letra y la columna con número. */
export const marcaDe = (f: number, c: number) => `${f >= 26 ? String.fromCharCode(64 + Math.floor(f / 26)) : ""}${String.fromCharCode(65 + (f % 26))}${c + 1}`;

export async function cartel(foto: File, o: OpcionesCartel = {}): Promise<Impreso> {
  const { PDFDocument, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = await cargarPdfLib(), d = await PDFDocument.create({ updateMetadata: false }), im = await incrustar(d, foto), q = planCartel(im.width, im.height, o);
  if (!(q.ancho > 1)) fallar("opcion_mala");
  if (q.hojas > 100) fallar("muchas_hojas");
  const B = BORDE * CM, uw = q.uw * CM, uh = q.uh * CM, t = TRASLAPE * CM, IW = q.ancho * CM, IH = q.alto * CM, W = q.W * CM, H = q.H * CM, color = rgb(0.55, 0.55, 0.55), top = H - B, e = 10;
  for (let f = 0; f < q.filas; f++) for (let c = 0; c < q.columnas; c++) {
    const p = d.addPage([W, H]), ox = c * (uw - t), oy = f * (uh - t), vw = Math.min(uw, IW - ox), vh = Math.min(uh, IH - oy);
    p.pushOperators(pushGraphicsState(), rectangle(B, top - vh, vw, vh), clip(), endPath());
    p.drawImage(im, { x: B - ox, y: top + oy - IH, width: IW, height: IH });
    p.pushOperators(popGraphicsState());
    const L = (x1: number, y1: number, x2: number, y2: number) => p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.5, color });
    for (const X of [B, B + vw]) for (const Y of [top, top - vh]) { L(X + (X === B ? -e : 3), Y, X + (X === B ? -3 : e), Y); L(X, Y + (Y === top ? 3 : -e), X, Y + (Y === top ? e : -3)); }
    // Por dónde se corta lo que se repite en la hoja vecina.
    if (c < q.columnas - 1) L(B + uw - t, top + 3, B + uw - t, top + e);
    if (f < q.filas - 1) L(B - e, top - uh + t, B - 3, top - uh + t);
    p.drawText(marcaDe(f, c), { x: B, y: B - 14 > 4 ? B - 14 : 4, size: 8, color });
  }
  return { blob: await guardarPdf(d), paginas: q.hojas, W, H, nombre: nom(foto, "-cartel.pdf") };
}
