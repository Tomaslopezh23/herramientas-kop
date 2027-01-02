// contenido/motores/codigos-en-hoja/hoja.ts — Dónde va cada recuadro en el papel (la manera de src/lib/kop/imprimir-a-medida/hoja.ts: en puntos y
// la misma cuenta para la vista y el PDF), la vista de una página y el PDF. Los códigos van como figuras; las letras, como imagen.
import { lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { fallar } from "../../../src/lib/kop/fallo";
import { cargarPdfLib, guardarPdf } from "../../../src/lib/kop/pdf/pdf-lib";
import { anchoDe, CM, type Pieza, type Texto } from "./pieza";
import { pintarPieza, pintarTexto } from "./pintar";

export type Papel = "carta" | "a4";
export const PAPELES: Record<Papel, [number, number]> = { carta: [612, 792], a4: [595.28, 841.89] };
export const MARGEN = 1 * CM;
/** Lo que ocupa abajo la línea de 5 cm para comprobar la impresora. */
const REGLA = 16;
export interface Plan {
  W: number; H: number;
  /** El recuadro. */
  w: number; h: number;
  columnas: number; filas: number; porHoja: number;
  /** Un cartel ocupa su hoja: no lleva líneas de corte ni la de 5 cm. */
  cartel: boolean;
  /** De qué código es cada recuadro, en orden. */
  puestos: number[]; hojas: number;
}
export const espacio = (papel: Papel) => ({ w: PAPELES[papel][0] - 2 * MARGEN, h: PAPELES[papel][1] - 2 * MARGEN - REGLA });
export const caben = (papel: Papel, w: number, h: number) => { const e = espacio(papel); return { columnas: Math.floor((e.w + 0.01) / w), filas: Math.floor((e.h + 0.01) / h) }; };
/** `copias` null: las que llenen una hoja. Lanza no_cabe. */
export function planear(papel: Papel, w: number, h: number, distintos: number, copias: number | null, cartel = false): Plan {
  const [W, H] = PAPELES[papel], c = cartel ? { columnas: 1, filas: 1 } : caben(papel, w, h), porHoja = c.columnas * c.filas;
  if (!porHoja) fallar("no_cabe");
  const puestos = Array.from({ length: distintos * (copias ?? porHoja) }, (_, i) => Math.floor(i / (copias ?? porHoja)));
  return { W, H, w, h, ...c, porHoja, cartel, puestos, hojas: Math.ceil(puestos.length / porHoja) };
}
/** La esquina de arriba a la izquierda de un recuadro en su hoja. */
export function lugar(p: Plan, i: number): { hoja: number; x: number; y: number } {
  const k = i % p.porHoja;
  return { hoja: Math.floor(i / p.porHoja), x: (p.W - p.w * p.columnas) / 2 + (k % p.columnas) * p.w, y: MARGEN + Math.floor(k / p.columnas) * p.h };
}
/** La línea de 5 cm y lo que dice. */
const reglaEn = (p: Plan, dice: string): Texto => { const t = { tam: 8, peso: 400, color: "#555555" }, x = MARGEN + 5 * CM + 7; return { ...t, caja: [x, p.H - MARGEN - 11, Math.min(p.W - MARGEN - x, anchoDe(dice, t) + 2), 12], lineas: [dice] }; };
const rayas = (p: Plan): [number, number, number, number][] => { const y = p.H - MARGEN - 5; return [[MARGEN, y, MARGEN + 5 * CM, y], ...Array.from({ length: 6 }, (_, k): [number, number, number, number] => [MARGEN + k * CM, y - 3.5, MARGEN + k * CM, y + 3.5])]; };

/** Pinta una hoja (desde 0). `k`: píxeles por punto. */
export function pintarHoja(x: CanvasRenderingContext2D, p: Plan, hoja: number, pieza: (i: number) => Pieza, k: number, regla: string) {
  x.fillStyle = "#fff";
  x.fillRect(0, 0, p.W * k, p.H * k);
  for (let i = hoja * p.porHoja; i < Math.min(p.puestos.length, (hoja + 1) * p.porHoja); i++) {
    const l = lugar(p, i);
    pintarPieza(x, pieza(p.puestos[i]), l.x * k, l.y * k, k, { nitido: false });
    if (!p.cartel) { x.strokeStyle = "#b3b3b3"; x.lineWidth = Math.max(0.6, 0.4 * k); x.strokeRect(l.x * k, l.y * k, p.w * k, p.h * k); }
  }
  if (p.cartel) return;
  x.strokeStyle = "#555";
  x.lineWidth = Math.max(0.6, 0.6 * k);
  x.beginPath();
  for (const [a, b, c, d] of rayas(p)) { x.moveTo(a * k, b * k); x.lineTo(c * k, d * k); }
  x.stroke();
  pintarTexto(x, reglaEn(p, regla), 0, 0, k);
}

// ── El PDF ──────────────────────────────────────────────────────────────────
/** Las letras se pintan a 300 puntos por pulgada. */
export const PUNTOS = 300 / 72;
/** Las letras en un lienzo: con ellas se arma el PDF y se comprueba después. Quien lo pide, lo suelta. */
export function lienzoDe(t: Texto): HTMLCanvasElement {
  const c = lienzo(Math.ceil(t.caja[2] * PUNTOS), Math.ceil((t.caja[3] + t.tam * 0.25) * PUNTOS)), x = c.getContext("2d", { willReadFrequently: true }) ?? fallar("no_se_pudo");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  pintarTexto(x, t, -t.caja[0] * PUNTOS, -t.caja[1] * PUNTOS, PUNTOS);
  return c;
}
/** Lo que mide ese lienzo en el papel. */
export const medidaLienzo = (c: HTMLCanvasElement) => ({ w: c.width / PUNTOS, h: c.height / PUNTOS });

export async function enPdf(p: Plan, pieza: (i: number) => Pieza, regla: string, avance?: (parte: number) => void): Promise<Blob> {
  const L = await cargarPdfLib(), d = await L.PDFDocument.create({ updateMetadata: false }), color = (c: string) => L.setStrokingRgbColor(parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255);
  type Ref = ReturnType<typeof d.context.register>;
  interface Imagen { ref: Ref; w: number; h: number }
  /** Sin color pesa la tercera parte; un emoji o un título de color sí lo llevan. */
  const imagen = (t: Texto): Imagen => {
    const c = lienzoDe(t);
    try {
      const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height), n = c.width * c.height;
      let gris = true;
      for (let i = 0; i < n * 4 && gris; i += 4) gris = Math.abs(data[i] - data[i + 1]) < 4 && Math.abs(data[i] - data[i + 2]) < 4;
      const b = new Uint8Array(gris ? n : n * 3);
      for (let i = 0, j = 0; i < n * 4; i += 4) { b[j++] = data[i]; if (!gris) { b[j++] = data[i + 1]; b[j++] = data[i + 2]; } }
      return { ref: d.context.register(d.context.flateStream(b, { Type: "XObject", Subtype: "Image", Width: c.width, Height: c.height, ColorSpace: gris ? "DeviceGray" : "DeviceRGB", BitsPerComponent: 8 })), ...medidaLienzo(c) };
    } finally { soltarLienzo(c); }
  };
  const laRegla = p.cartel ? null : reglaEn(p, regla), imRegla = laRegla && imagen(laRegla);
  // Las copias van seguidas: basta con recordar el último.
  let va = -1, z: Pieza, ims: Imagen[] = [];
  for (let hoja = 0; hoja < p.hojas; hoja++) {
    const pag = d.addPage([p.W, p.H]), y = (v: number) => p.H - v, ops: ReturnType<typeof L.rectangle>[] = [], pon = (im: Imagen, x: number, arriba: number) => ops.push(L.pushGraphicsState(), L.concatTransformationMatrix(im.w, 0, 0, im.h, x, y(arriba + im.h)), L.drawObject(pag.node.newXObject("L", im.ref)), L.popGraphicsState());
    const ultimo = Math.min(p.puestos.length, (hoja + 1) * p.porHoja);
    for (let i = hoja * p.porHoja; i < ultimo; i++) {
      if (p.puestos[i] !== va) { va = p.puestos[i]; z = pieza(va); ims = z.textos.map(imagen); }
      const l = lugar(p, i);
      z!.textos.forEach((t, j) => pon(ims[j], l.x + t.caja[0], l.y + t.caja[1]));
      for (const m of z!.marcos) ops.push(color(m.color), L.setLineWidth(m.grueso), L.rectangle(l.x + m.caja[0], y(l.y + m.caja[1] + m.caja[3]), m.caja[2], m.caja[3]), L.stroke());
      ops.push(L.setFillingGrayscaleColor(0), ...z!.negros.map(([a, b, w, h]) => L.rectangle(l.x + a, y(l.y + b + h), w, h)), L.fill());
      if (!p.cartel) ops.push(L.setStrokingGrayscaleColor(0.7), L.setLineWidth(0.4), L.rectangle(l.x, y(l.y + p.h), p.w, p.h), L.stroke());
    }
    if (laRegla) {
      pon(imRegla!, laRegla.caja[0], laRegla.caja[1]);
      ops.push(L.setStrokingGrayscaleColor(0.33), L.setLineWidth(0.6));
      for (const [a, b, c, e] of rayas(p)) ops.push(L.moveTo(a, y(b)), L.lineTo(c, y(e)));
      ops.push(L.stroke());
    }
    pag.pushOperators(...ops);
    avance?.(ultimo / p.puestos.length);
    await new Promise((ok) => setTimeout(ok)); // que la pantalla respire
  }
  return guardarPdf(d);
}
