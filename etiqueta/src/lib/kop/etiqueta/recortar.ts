// src/lib/kop/etiqueta/recortar.ts — hk10 · La guía de envío en hoja carta → una etiqueta por página, a la medida del rollo.
//
// No se convierte en imagen: cada etiqueta lleva el dibujo del PDF recortado, y las barras del código siguen siendo barras.

import { fallar } from "../fallo";
import { cx } from "../fotos";
import { abrir, cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

/** Una parte de la hoja COMO SE VE, en fracciones: izquierda, arriba, derecha, abajo. */
export type Caja = [number, number, number, number];

/** Los bloques con contenido de una hoja ya dibujada (a unos 700 px de ancho): una etiqueta, o las dos o cuatro que vienen juntas. */
export function bloques(c: HTMLCanvasElement, { hueco = 0.035, minimo = 0.05 } = {}): Caja[] {
  const W = c.width, H = c.height, d = cx(c, { willReadFrequently: true }).getImageData(0, 0, W, H).data, T = new Uint8Array(W * H), R: Caja[] = [];
  for (let i = 0; i < W * H; i++) T[i] = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 690 ? 1 : 0;
  const ajusta = ([x0, y0, x1, y1]: Caja): Caja | null => {
    let a = x1, b = y1, u = x0 - 1, v = y0 - 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (T[y * W + x]) { if (x < a) a = x; if (x > u) u = x; if (y < b) b = y; if (y > v) v = y; }
    return u >= a ? [a, b, u, v] : null;
  };
  const vacia = (eje: number, p: number, [x0, y0, x1, y1]: Caja) => {
    if (eje) { for (let x = x0; x <= x1; x++) if (T[p * W + x]) return false; } else for (let y = y0; y <= y1; y++) if (T[y * W + p]) return false;
    return true;
  };
  // Se parte por la franja blanca más ancha, y cada pedazo otra vez, hasta cuatro.
  const corta = (q: Caja, n: number) => {
    const k = ajusta(q);
    if (!k) return;
    const [x0, y0, x1, y1] = k;
    let mejor: { g: number; eje: number; en: number } | null = null;
    if (n < 4) for (const eje of [0, 1]) {
      const [a, z] = eje ? [y0, y1] : [x0, x1];
      let ini: number | null = null;
      for (let p = a; p <= z; p++) {
        if (vacia(eje, p, k)) ini ??= p;
        else if (ini !== null) { const g = (p - ini) / (eje ? H : W); if (g > hueco && (!mejor || g > mejor.g)) mejor = { g, eje, en: (p + ini) >> 1 }; ini = null; }
      }
    }
    if (!mejor) { R.push([x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H]); return; }
    const m = mejor.en;
    if (mejor.eje) { corta([x0, y0, x1, m], n + 1); corta([x0, m + 1, x1, y1], n + 1); } else { corta([x0, y0, m, y1], n + 1); corta([m + 1, y0, x1, y1], n + 1); }
  };
  corta([0, 0, W - 1, H - 1], 0);
  const grandes = R.filter(([a, b, u, v]) => (u - a) * (v - b) >= minimo);
  if (grandes.length || !R.length) return grandes;
  return [R.reduce((s, r): Caja => [Math.min(s[0], r[0]), Math.min(s[1], r[1]), Math.max(s[2], r[2]), Math.max(s[3], r[3])])];
}

export interface Corte { /** Cuál de los PDF. */ de: number; /** Desde 0. */ pagina: number; caja: Caja }
export interface Rollo { /** En milímetros. */ ancho?: number; alto?: number; margen?: number }
const MM = 72 / 25.4;

export async function etiquetas(pdfs: Blob[], cortes: Corte[], { ancho = 101.6, alto = 152.4, margen = 2 }: Rollo = {}, avance?: (p: number) => void): Promise<{ blob: Blob; paginas: number; W: number; H: number }> {
  if (!cortes.length) fallar("hoja_vacia");
  if (!(ancho >= 20 && alto >= 20 && ancho <= 1000 && alto <= 1000)) fallar("opcion_mala");
  const { PDFDocument, degrees } = await cargarPdfLib(), d = await PDFDocument.create({ updateMetadata: false }), W = ancho * MM, H = alto * MM, m = margen * MM;
  let abierto = null as { de: number; s: import("pdf-lib").PDFDocument } | null;
  for (const [i, { de, pagina, caja: [x0, y0, x1, y1] }] of cortes.entries()) {
    if (abierto?.de !== de) abierto = { de, s: await abrir(pdfs[de]) };
    const p = abierto.s.getPage(pagina), b = p.getCropBox(), r = ((p.getRotation().angle % 360) + 360) % 360;
    // De la hoja como se ve a la hoja como está guardada (puede venir girada).
    const k = r === 0 ? [x0, 1 - y1, x1, 1 - y0] : r === 90 ? [y0, x0, y1, x1] : r === 180 ? [1 - x1, y0, 1 - x0, y1] : [1 - y1, 1 - x1, 1 - y0, 1 - x0];
    const e = await d.embedPage(p, { left: b.x + b.width * k[0], bottom: b.y + b.height * k[1], right: b.x + b.width * k[2], top: b.y + b.height * k[3] }), q = d.addPage([W, H]);
    // Acostada sobre un rollo parado (o al revés), se gira; las casi cuadradas se dejan.
    const vw = r % 180 ? e.height : e.width, vh = r % 180 ? e.width : e.height, giro = vw > vh !== W > H && Math.abs(vw / vh - 1) > 0.08, t = (360 - r + (giro ? 90 : 0)) % 360;
    const fw = t % 180 ? e.height : e.width, fh = t % 180 ? e.width : e.height, z = Math.min((W - 2 * m) / fw, (H - 2 * m) / fh), X = (W - fw * z) / 2, Y = (H - fh * z) / 2;
    q.drawPage(e, { xScale: z, yScale: z, rotate: degrees(t), x: X + (t === 90 || t === 180 ? fw * z : 0), y: Y + (t === 180 || t === 270 ? fh * z : 0) });
    avance?.((i + 1) / cortes.length);
  }
  return { blob: await guardarPdf(d), paginas: cortes.length, W, H };
}
