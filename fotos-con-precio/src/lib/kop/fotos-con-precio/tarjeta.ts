// src/lib/kop/fotos-con-precio/tarjeta.ts — hk9 · La publicación y la historia de un producto, y el catálogo en PDF.

import { fallar } from "../fallo";
import { FUENTE, aImagen, caber, cx, enChico, limpiaNombre, liso, llenar, lz, medida, nom, suelta, textoEnCaja, type Foco, type Foto, type Letra } from "../fotos";
import { aBlob } from "../lienzo";
import { cargarPdfLib, guardarPdf } from "../pdf/pdf-lib";

type X = CanvasRenderingContext2D;
export type Tema = "claro" | "oscuro" | "color";
/** [fondo, letra, etiqueta del precio, letra del precio] */
const TEMAS: Record<Tema, [string, string, string, string]> = { claro: ["#ffffff", "#1b1b1f", "#1b1b1f", "#ffffff"], oscuro: ["#17171b", "#ffffff", "#ffffff", "#17171b"], color: ["#fff4e8", "#3a2415", "#d9480f", "#ffffff"] };
export interface DatosTarjeta { nombre?: string; precio?: string; detalle?: string; antes?: string; prop?: string; tema?: Tema; pie?: string }

/** Dibuja la tarjeta y devuelve el tamaño del precio (null si no lleva). */
export function pintarTarjeta(x: X, a: Foto & Foco, { nombre = "", precio = "", detalle = "", antes = "", prop = "4:5", tema = "claro", pie = "" }: DatosTarjeta): number | null {
  const [W, H] = medida(prop), [f, t, pf, pt] = TEMAS[tema] ?? TEMAS.claro, historia = prop === "9:16", top = historia ? 250 : 0, fin = historia ? 340 : 0;
  const banda = Math.round((H - top - fin) * 0.24), fh = H - top - fin - banda, y = top + fh, izq = 48, pw = precio ? 430 : 0, tw = W - izq * 2 - pw - (pw ? 24 : 0);
  liso(x, W, H, f);
  llenar(x, a, 0, top, W, fh, a.fx, a.fy);
  if (nombre.trim()) textoEnCaja(x, nombre, izq - 20, y + 20, tw + 20, detalle ? banda * 0.55 : banda - 40, { color: t, max: 64, min: 22, al: "left" });
  if (detalle.trim()) textoEnCaja(x, detalle, izq - 20, y + 20 + banda * 0.55, tw + 20, banda * 0.45 - 40, { color: t, max: 36, min: 18, peso: 400, al: "left" });
  let tam: number | null = null;
  if (precio.trim()) {
    const ph = antes ? banda * 0.55 : banda * 0.62, px = W - izq - pw, py = y + (banda - ph) / 2 + (antes ? 26 : 0);
    x.fillStyle = pf; x.beginPath(); x.roundRect(px, py, pw, ph, 28); x.fill();
    let s = 110;
    for (; s > 24; s -= 2) { x.font = `800 ${s}px ${FUENTE}`; if (x.measureText(precio).width <= pw - 48 && s <= ph * 0.72) break; }
    if (x.measureText(precio).width > pw - 24) fallar("texto_largo");
    x.fillStyle = pt; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(precio, px + pw / 2, py + ph / 2 + s * 0.04);
    tam = s;
    if (antes.trim()) {
      let k = 38;
      for (; k > 20; k -= 2) { x.font = `500 ${k}px ${FUENTE}`; if (x.measureText(antes).width <= pw) break; }
      const yy = py - 28, q = x.measureText(antes).width;
      if (q > pw) fallar("texto_largo");
      x.fillStyle = t; x.fillText(antes, px + pw / 2, yy); x.fillRect(px + pw / 2 - q / 2 - 4, yy - 2, q + 8, 4);
    }
    x.textAlign = "left";
  }
  if (pie.trim() && historia) textoEnCaja(x, pie, 80, H - fin + 40, W - 160, 120, { color: t, max: 48, peso: 600 });
  return tam;
}
/** En la cuadrícula del celular la tarjeta mide unos 130 px: debajo de 8 px el precio no se lee. */
export const seLee = (tam: number | null) => tam === null || (tam * 130) / 1080 >= 8;
export async function tarjetaPrecio(a: Foto & Foco, d: DatosTarjeta) {
  const [W, H] = medida(d.prop ?? "4:5");
  let tam: number | null = null, chica = "";
  const r = await aImagen(W, H, (x, c) => { tam = pintarTarjeta(x, a, d); chica = enChico(c, 135, (135 * H) / W); }, "image/jpeg", 0.94);
  const fin = ({ "9:16": "historia", "4:5": "publicacion" } as Record<string, string>)[d.prop ?? "4:5"] ?? "tarjeta";
  return { ...r, nombre: `${limpiaNombre(d.nombre ?? "") || nom(a.f, "")}-${fin}.jpg`, chica, precioSeLee: seLee(tam) };
}

// ── Catálogo ────────────────────────────────────────────────────────────────
export interface EnCatalogo { /** Se abre cuando le toca su lugar: nunca todas a la vez. */ foto: () => Promise<Foto> | Foto; nombre?: string; precio?: string; detalle?: string; antes?: string }
export interface OpcionesCatalogo { titulo?: string; contacto?: string; columnas?: 1 | 2 | 3; hoja?: "carta" | "a4" }
type Doc = import("pdf-lib").PDFDocument;
/** Texto como imagen: así el PDF aguanta cualquier alfabeto y los emojis sin incrustar fuentes. */
async function textoPng(d: Doc, t: string, wpt: number, hpt: number, { max = 14, ...o }: Letra, tachado = false) {
  const k = 4, c = lz(wpt * k, hpt * k);
  try {
    const x = cx(c), r = textoEnCaja(x, t, 0, 0, c.width, c.height, { min: 5 * k, ...o, max: max * k });
    if (tachado) { const q = x.measureText(t).width; x.fillRect((c.width - q) / 2 - 8, r.y0 + r.tam * 0.5, q + 16, k); }
    return await d.embedPng(await (await aBlob(c, "image/png")).arrayBuffer());
  } finally { suelta(c); }
}
export const FILAS = { 1: 2, 2: 3, 3: 4 } as const;
export async function catalogo(items: EnCatalogo[], { titulo = "", contacto = "", columnas = 2, hoja = "carta" }: OpcionesCatalogo = {}, avance?: (p: number) => void) {
  const { PDFDocument } = await cargarPdfLib();
  if (!items.length) fallar("vacio");
  const d = await PDFDocument.create(), [W, H] = hoja === "a4" ? [595.28, 841.89] : [612, 792], m = 36, cab = titulo.trim() ? 52 : 0, g = 14, fil = FILAS[columnas] ?? fallar("opcion_mala");
  const detalles = items.some((x) => x.detalle?.trim()), pie = detalles ? 62 : 46, cw = (W - 2 * m - g * (columnas - 1)) / columnas, ch = (H - 2 * m - cab - 22 - g * (fil - 1)) / fil, porHoja = columnas * fil;
  d.setTitle(titulo.trim() || "Catálogo");
  let p = d.addPage([W, H]);
  for (const [i, it] of items.entries()) {
    const k = i % porHoja;
    if (!k) {
      if (i) p = d.addPage([W, H]);
      if (cab) p.drawImage(await textoPng(d, titulo, W - 2 * m, 40, { color: "#1b1b1f", max: 26 }), { x: m, y: H - m - 40, width: W - 2 * m, height: 40 });
      if (contacto.trim()) p.drawImage(await textoPng(d, contacto, W - 2 * m, 18, { color: "#555", max: 10, peso: 500 }), { x: m, y: m - 14, width: W - 2 * m, height: 18 });
    }
    const X0 = m + (k % columnas) * (cw + g), Y = H - m - cab - Math.floor(k / columnas) * (ch + g), fh = ch - pie, e = 3, c = lz(cw * e, fh * e);
    try {
      const x = cx(c);
      liso(x, c.width, c.height, "#f4f4f5");
      caber(x, await it.foto(), 0, 0, c.width, c.height);
      p.drawImage(await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.88)).arrayBuffer()), { x: X0, y: Y - fh, width: cw, height: fh });
    } finally { suelta(c); }
    if (it.nombre?.trim()) p.drawImage(await textoPng(d, it.nombre, cw, 24, { color: "#1b1b1f", max: 12, peso: 600 }), { x: X0, y: Y - fh - 25, width: cw, height: 24 });
    const con = it.antes?.trim() && it.precio?.trim() ? cw / 2 : cw;
    if (con < cw) p.drawImage(await textoPng(d, it.antes!, con, 20, { color: "#777", max: 11, peso: 500 }, true), { x: X0, y: Y - fh - 46, width: con, height: 20 });
    if (it.precio?.trim()) p.drawImage(await textoPng(d, it.precio, con, 20, { color: "#1b1b1f", max: 15 }), { x: X0 + cw - con, y: Y - fh - 46, width: con, height: 20 });
    if (it.detalle?.trim()) p.drawImage(await textoPng(d, it.detalle, cw, 16, { color: "#555", max: 9, peso: 400 }), { x: X0, y: Y - fh - 62, width: cw, height: 16 });
    avance?.((i + 1) / items.length);
  }
  return { blob: await guardarPdf(d), paginas: d.getPageCount(), nombre: "catalogo.pdf" };
}
