// contenido/motores/documento-con-diseno/pintar.ts — Del plan al archivo. La vista previa y la hoja salen del mismo dibujo. Una página a la
// vez a 300 puntos por pulgada, y se suelta antes de la siguiente. El PNG entra al PDF tal cual, sin abrirlo: doce hojas caben en un celular.
import { zlibSync } from "fflate";
import { fallar } from "../../../src/lib/kop/fallo";
import { abrirReducida, cx, lz, miniDe, suelta } from "../../../src/lib/kop/fotos";
import { aBlob, pinta as funciona } from "../../../src/lib/kop/lienzo";
import { cargarPdfLib, guardarPdf } from "../../../src/lib/kop/pdf/pdf-lib";
import { COLORES, type Hoja, type Plan } from "./componer";
import { fuente, type Raya } from "./letras";

type X = CanvasRenderingContext2D;
type Imagen = { img: CanvasImageSource; w: number; h: number };
const TINTAS = { tinta: "#1b1b1f", gris: "#4a4a52", linea: "#a3a3ad" };

function rayar(x: X, r: Raya, color: string) {
  x.fillStyle = r.c === "color" ? color : TINTAS[r.c];
  if (r.puntos) { const d = r.h, paso = d * 3.4; for (let q = r.x + ((r.w - d) % paso); q <= r.x + r.w - d; q += paso) { x.beginPath(); x.arc(q + d / 2, r.y, d / 2, 0, 7); x.fill(); } return; }
  if (r.redonda) { x.beginPath(); x.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, 7); x.fill(); return; }
  x.fillRect(r.x, r.y, r.w, r.h);
}
/** Dibuja una hoja en las medidas del plan; `x` ya trae la escala. Las letras se ponen al tamaño de la hoja final: se reparten igual en chico. */
export function pintarHoja(x: X, plan: Plan, hoja: Hoja, foto: (f: File) => Imagen | null) {
  const [color, claro] = COLORES[plan.estilo.color] ?? COLORES.negro, e = plan.e;
  x.fillStyle = plan.tipo === "jpg" ? claro : "#ffffff"; // en papel, fondo blanco: gasta poca tinta
  x.fillRect(0, 0, plan.w, plan.h);
  hoja.cortes.forEach((r) => rayar(x, r, color));
  for (const { c, x: dx, y: dy } of hoja.puestos) {
    x.save();
    x.translate(dx, dy);
    c.rayas.forEach((r) => rayar(x, r, color));
    for (const f of c.fotos) { const a = foto(f.f); if (a) { x.fillStyle = "#ffffff"; x.fillRect(f.x, f.y, f.w, f.h); x.drawImage(a.img, f.x, f.y, f.w, f.h); } }
    x.scale(1 / e, 1 / e);
    x.textBaseline = "alphabetic";
    x.textAlign = "left";
    for (const t of c.textos) { x.font = fuente(t.t, t.p, e, plan.estilo.letra); x.fillStyle = t.c === "color" ? color : TINTAS[t.c]; x.direction = t.rtl ? "rtl" : "ltr"; x.fillText(t.s, t.x * e, t.y * e); }
    x.restore();
  }
}
/** Abre la copia chica de cada foto: de ahí salen sus medidas y la vista previa. */
export const abrirFotos = async (fotos: (File | null)[]) => { for (const f of fotos) if (f) { if (!f.size) fallar("danado"); await miniDe(f); } }; // una foto de 0 bytes no es «no hay nada escrito»

async function dibujar<T>(plan: Plan, hoja: Hoja, usar: (c: HTMLCanvasElement) => Promise<T>): Promise<T> {
  const fotos = new Map<File, Imagen & { img: HTMLCanvasElement }>(), W = Math.round(plan.w * plan.e), H = Math.round(plan.h * plan.e);
  let c: HTMLCanvasElement | null = null;
  try {
    for (const { c: cara } of hoja.puestos) for (const f of cara.fotos) if (!fotos.has(f.f)) fotos.set(f.f, await abrirReducida(f.f, Math.max(8, Math.ceil(Math.max(f.w, f.h) * plan.e))));
    c = lz(W, H);
    const x = cx(c, { alpha: false });
    if (!funciona(x, W, H)) fallar("imagen_grande");
    x.scale(W / plan.w, H / plan.h);
    pintarHoja(x, plan, hoja, (f) => fotos.get(f) ?? null);
    return await usar(c);
  } finally { suelta(c, ...[...fotos.values()].map((f) => f.img)); }
}

// ── El PNG, sin abrirlo ─────────────────────────────────────────────────────
interface Crudo { w: number; h: number; datos: Uint8Array; /** 1, gris; 3, color. */ canales: number }
const FIRMA = [137, 80, 78, 71, 13, 10, 26, 10];
/** Lo comprimido de un PNG sirve tal cual dentro de un PDF si es de 8 bits, sin transparencia, sin paleta y sin entrelazar. */
export function crudoDePng(b: Uint8Array): Crudo | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (FIRMA.some((x, i) => b[i] !== x)) return null;
  const w = v.getUint32(16), h = v.getUint32(20), canales = { 0: 1, 2: 3 }[b[25]];
  if (b[24] !== 8 || !canales || b[28]) return null;
  const partes: Uint8Array[] = [];
  for (let p = 8; p + 12 <= b.length;) { const n = v.getUint32(p), tipo = String.fromCharCode(...b.subarray(p + 4, p + 8)); if (tipo === "IDAT") partes.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const datos = new Uint8Array(partes.reduce((a, x) => a + x.length, 0));
  let q = 0;
  for (const x of partes) { datos.set(x, q); q += x.length; }
  return q ? { w, h, datos, canales } : null;
}
/** Donde el navegador solo hace PNG con transparencia (Safari): los mismos píxeles, sin ella. */
export function crudoDeLienzo(c: HTMLCanvasElement): Crudo {
  const x = c.getContext("2d")!, w = c.width, h = c.height, fila = w * 3 + 1, r = new Uint8Array(fila * h);
  for (let y = 0; y < h; y += 128) {
    const n = Math.min(128, h - y), d = x.getImageData(0, y, w, n).data;
    for (let j = 0; j < n; j++) for (let i = 0, a = j * w * 4, q = (y + j) * fila + 1; i < w; i++, a += 4) { r[q++] = d[a]; r[q++] = d[a + 1]; r[q++] = d[a + 2]; }
  }
  return { w, h, datos: zlibSync(r, { level: 4 }), canales: 3 };
}
async function crudo(c: HTMLCanvasElement): Promise<Crudo> {
  return crudoDePng(new Uint8Array(await (await aBlob(c, "image/png")).arrayBuffer())) ?? crudoDeLienzo(c);
}

/** Los archivos: un PDF, o una imagen por cada parte de la historia. */
export async function hacer(plan: Plan, titulo: string, avance?: (p: number) => void): Promise<Blob[]> {
  const n = plan.hojas.length;
  if (plan.tipo === "jpg") {
    const r: Blob[] = [];
    for (const [i, h] of plan.hojas.entries()) { r.push(await dibujar(plan, h, (c) => aBlob(c, "image/jpeg", 0.93))); avance?.((i + 1) / n); }
    return r;
  }
  const L = await cargarPdfLib(), d = await L.PDFDocument.create();
  if (titulo) d.setTitle(titulo);
  for (const [i, h] of plan.hojas.entries()) {
    const p = d.addPage([plan.w, plan.h]), foto = h.puestos.some((q) => q.c.fotos.length);
    await dibujar(plan, h, async (c) => {
      let ref;
      if (foto) { const im = await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.93)).arrayBuffer()); await im.embed(); ref = im.ref; } else {
        const z = await crudo(c);
        ref = d.context.register(d.context.stream(z.datos, { Type: "XObject", Subtype: "Image", Width: z.w, Height: z.h, ColorSpace: z.canales === 1 ? "DeviceGray" : "DeviceRGB", BitsPerComponent: 8, Filter: "FlateDecode", DecodeParms: { Predictor: 15, Colors: z.canales, BitsPerComponent: 8, Columns: z.w } }));
      }
      p.node.setXObject(L.PDFName.of("Hoja"), ref);
      p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(plan.w, 0, 0, plan.h, 0, 0), L.drawObject("Hoja"), L.popGraphicsState());
    });
    avance?.((i + 1) / n);
  }
  return [await guardarPdf(d)];
}
