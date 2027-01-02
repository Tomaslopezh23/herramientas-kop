// contenido/motores/tarjeta-de-venta/dibujo.ts — Acomodar textos en una imagen y pintarla. Primero se acomoda todo (qué renglón va dónde y de
// qué tamaño) y después se pinta: la vista previa y el archivo salen de lo mismo. Nunca se corta un texto ni baja de MINIMO: pasa a otra imagen.
import { fallar } from "../../../src/lib/kop/fallo";
import { letras } from "./leer";

type X = CanvasRenderingContext2D;
export type Tema = "claro" | "oscuro" | "color";
export type Tamano = "publicacion" | "historia";
export const ANCHO = 1080, ALTO: Record<Tamano, number> = { publicacion: 1350, historia: 1920 };
/** La letra más pequeña que se dibuja, en una imagen de 1.080 de ancho. */
export const MINIMO = 32;
/** En una historia, lo que tapa Instagram arriba y abajo. */
export const TAPA = { arriba: 250, abajo: 340 } as const;
const MARGEN = 72, LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', RENGLON = 1.26;
type Color = "tinta" | "sec" | "fuerte" | "sobre" | "panelTinta" | "panelSec";
/** Los colores de la imagen que sale, no los de la página. */
const TEMAS: Record<Tema, Record<Color | "fondo" | "panel" | "linea", string>> = {
  claro: { fondo: "#ffffff", tinta: "#1b1b1f", sec: "#57575f", fuerte: "#1b1b1f", sobre: "#ffffff", panel: "#f1f1f3", panelTinta: "#1b1b1f", panelSec: "#57575f", linea: "#d9d9de" },
  oscuro: { fondo: "#17171b", tinta: "#ffffff", sec: "#b9b9c3", fuerte: "#ffffff", sobre: "#17171b", panel: "#2a2a31", panelTinta: "#ffffff", panelSec: "#c3c3cd", linea: "#45454f" },
  color: { fondo: "#c2410c", tinta: "#ffffff", sec: "#ffe9d9", fuerte: "#fff4e8", sobre: "#7c2d12", panel: "#fff4e8", panelTinta: "#3a2415", panelSec: "#6b4a35", linea: "#e08a5f" },
};
export interface Letra { t: string; tam: number; min?: number; peso?: number; color?: Color; tachado?: boolean; /** Espacio antes, dentro de su bloque. */ antes?: number }
export interface Bloque { izq: Letra[]; /** A la derecha, en la misma fila. */ der?: Letra[]; antes?: number; /** pastilla: del ancho del texto · panel: del ancho de la imagen. */ placa?: "pastilla" | "panel"; centro?: boolean; /** El alto que ocupa la foto: un bloque sin texto. */ foto?: number }
interface Renglon { t: string; x: number; y: number; tam: number; peso: number; color: Color; al: CanvasTextAlign; rtl: boolean; raya: number }
interface Placa { x: number; y: number; w: number; h: number; r: number; color: "fuerte" | "panel" }
export interface Lamina { w: number; h: number; tema: Tema; renglones: Renglon[]; placas: Placa[]; foto: { x: number; y: number; w: number; h: number } | null; /** La letra más chica. */ menor: number; /** Lo que tenía que quedar escrito y lo que quedó, sin espacios: tienen que ser iguales. */ pedido: string; escrito: string; /** Para quien no ve la imagen. */ alt: string }
interface Puesto { alto: number; renglones: Renglon[]; placas: Placa[]; foto: Lamina["foto"] }

const junto = (s: string) => s.replace(/\s+/g, "");
const esRtl = (s: string) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdfd\ufe70-\ufefc]/u.test(s);
const fuente = (x: X, peso: number, tam: number) => { x.font = `${peso} ${tam}px ${LETRA}`; };
let anchos = new Map<string, number>();
function mide(x: X, peso: number, tam: number, s: string) {
  const k = `${peso} ${tam} ${s}`;
  let v = anchos.get(k);
  if (v === undefined) { if (anchos.size > 20000) anchos = new Map(); fuente(x, peso, tam); v = x.measureText(s).width; anchos.set(k, v); }
  return v;
}
/** Parte en renglones que caben. Una palabra más ancha que la caja se parte entre letras completas. */
function renglones(x: X, t: string, peso: number, tam: number, ancho: number): string[] {
  const r: string[] = [], esp = mide(x, peso, tam, " ");
  for (const parrafo of t.split("\n")) {
    let l = "", w = 0;
    for (const p of parrafo.split(/\s+/).filter(Boolean)) {
      const pw = mide(x, peso, tam, p);
      if (l && w + esp + pw <= ancho) { l += " " + p; w += esp + pw; continue; }
      if (l) { r.push(l); l = ""; w = 0; }
      if (pw <= ancho) { l = p; w = pw; continue; }
      for (const c of letras(p)) { if (l && mide(x, peso, tam, l + c) > ancho) { r.push(l); l = ""; } l += c; }
      w = mide(x, peso, tam, l);
    }
    if (l) r.push(l);
  }
  return r;
}

/** Acomoda los bloques uno debajo de otro, desde y = 0. `k`: 1, al tamaño pedido; 0, al mínimo de cada uno. */
function colocar(x: X, bloques: Bloque[], k: number, W: number): Puesto {
  const s: Puesto = { alto: 0, renglones: [], placas: [], foto: null };
  let y = 0;
  const columna = (ls: Letra[], x0: number, w: number, desde: number, al: "i" | "c" | "d", panel: boolean) => {
    let yy = desde, mas = 0;
    ls.forEach((l, i) => {
      const min = Math.max(MINIMO, l.min ?? MINIMO), tam = Math.max(min, Math.round(min + (l.tam - min) * k)), peso = l.peso ?? 600, lh = tam * RENGLON;
      if (i) yy += l.antes ?? 6;
      for (const t of renglones(x, l.t, peso, tam, w)) {
        const rtl = esRtl(t), an = mide(x, peso, tam, t), lado = al === "c" ? "center" : (al === "d") !== rtl ? "right" : "left";
        mas = Math.max(mas, an);
        s.renglones.push({ t, x: lado === "center" ? x0 + w / 2 : lado === "right" ? x0 + w : x0, y: yy + lh * 0.5, tam, peso, color: l.color ?? (panel ? "panelTinta" : "tinta"), al: lado, rtl, raya: l.tachado ? an : 0 });
        yy += lh;
      }
    });
    return { fin: yy, mas };
  };
  bloques.forEach((b, i) => {
    if (i) y += Math.round((b.antes ?? 28) * (0.55 + 0.45 * k));
    if (b.foto) { s.foto = { x: 0, y, w: W, h: b.foto }; y += b.foto; return; }
    const px = b.placa === "pastilla" ? 34 : b.placa ? 36 : 0, py = b.placa === "pastilla" ? 12 : b.placa ? Math.round(18 + 10 * k) : 0, w = W - px * 2, desde = y + py, primero = s.renglones.length;
    const der = b.der?.length ? Math.min(w * 0.46, Math.max(...b.der.map((l) => { const min = Math.max(MINIMO, l.min ?? MINIMO); return mide(x, l.peso ?? 600, Math.max(min, Math.round(min + (l.tam - min) * k)), l.t) + 2; }))) : 0;
    const a = columna(b.izq, px, der ? w - der - 28 : w, desde, b.centro ? "c" : "i", b.placa === "panel"), mitad = s.renglones.length;
    const d = der ? columna(b.der!, px + w - der, der, desde, "d", b.placa === "panel") : null, fin = Math.max(a.fin, d?.fin ?? 0) + py;
    // La columna más baja queda a la mitad de la otra.
    if (d) { const corre = (a.fin - d.fin) / 2; (corre > 0 ? s.renglones.slice(mitad) : s.renglones.slice(primero, mitad)).forEach((r) => { r.y += Math.abs(corre); }); }
    if (b.placa === "pastilla") { const pw = Math.min(W, a.mas + px * 2), x0 = b.centro ? (W - pw) / 2 : s.renglones[primero]?.al === "right" ? W - pw : 0; s.placas.push({ x: x0, y, w: pw, h: fin - y, r: Math.min(40, (fin - y) / 2), color: "fuerte" }); }
    if (b.placa === "panel") s.placas.push({ x: 0, y, w: W, h: fin - y, r: 28, color: "panel" });
    y = fin;
  });
  s.alto = y;
  return s;
}
/** Lo más grande que quepa. null: ni al mínimo. */
function encajar(x: X, bloques: Bloque[], alto: number, W: number): Puesto | null {
  for (const k of [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.16, 0]) { const p = colocar(x, bloques, k, W); if (p.alto <= alto) return p; }
  return null;
}
/** Los cortes buenos de un texto: después de cada frase o de cada salto de línea. */
function frases(t: string): string[] {
  const r: string[] = [];
  let desde = 0;
  for (const m of t.matchAll(/[.!?…؟]+["»”’)]*\s+|[。！？]["»”’)]*|\n+/g)) { const fin = m.index! + m[0].length; r.push(t.slice(desde, fin)); desde = fin; }
  if (desde < t.length) r.push(t.slice(desde));
  return r;
}
/** Reparte los bloques en las imágenes que hagan falta. Un texto largo se parte entre frases; si una frase sola no cabe, entre palabras. */
export function repartir(x: X, bloques: Bloque[], alto: number, W = ANCHO - MARGEN * 2): Bloque[][] {
  if (encajar(x, bloques, alto, W)) return [bloques];
  const paginas: Bloque[][] = [[]], cola = [...bloques], cabe = (l: Bloque[]) => colocar(x, l, 0, W).alto <= alto;
  while (cola.length) {
    const b = cola.shift()!, va = paginas[paginas.length - 1];
    if (cabe([...va, b])) { va.push(b); continue; }
    const suyo = b.izq[0], con = (t: string): Bloque => ({ ...b, izq: [{ ...suyo, t }] });
    if (b.izq.length === 1 && !b.der) {
      const corta = (ps: string[], une: string) => { let n = 0; while (n < ps.length && cabe([...va, con(ps.slice(0, n + 1).join(une).trim())])) n++; return n; };
      let ps = frases(suyo.t), une = "", n = corta(ps, une);
      if (!n && !va.length) { ps = suyo.t.split(/[^\S\n]+/); une = " "; n = corta(ps, une); if (!n) { ps = letras(suyo.t); une = ""; n = corta(ps, une); } }
      if (n) { va.push(con(ps.slice(0, n).join(une).trim())); const queda = ps.slice(n).join(une).trim(); if (queda) { cola.unshift(con(queda)); paginas.push([]); } continue; }
    }
    if (!va.length) fallar("texto_largo");
    paginas.push([]);
    cola.unshift(b);
  }
  return paginas.filter((p) => p.length);
}

export interface Marco { tamano: Tamano; tema: Tema; /** Arriba: el número de la imagen. */ arriba?: string; /** Abajo: el nombre del negocio. */ pie?: string }
const marcoDe = (x: X, m: Marco) => {
  const W = ANCHO - MARGEN * 2, H = ALTO[m.tamano], y0 = m.tamano === "historia" ? TAPA.arriba + 20 : MARGEN, y1 = H - (m.tamano === "historia" ? TAPA.abajo + 20 : MARGEN);
  const arriba = m.arriba ? colocar(x, [{ izq: [{ t: m.arriba, tam: 36, color: "sec", peso: 600 }] }], 1, W) : null, pie = m.pie ? colocar(x, [{ izq: [{ t: m.pie, tam: 40, peso: 700 }], centro: true }], 1, W) : null;
  return { W, H, y0, y1, arriba, pie, desde: y0 + (arriba ? arriba.alto + 28 : 0), hasta: y1 - (pie ? pie.alto + 52 : 0) };
};
/** El alto que queda para el contenido. */
export const altoUtil = (x: X, m: Marco) => { const r = marcoDe(x, m); return r.hasta - r.desde; };
/** ¿Cabe todo en una sola? */
export const cabeEn = (x: X, bloques: Bloque[], m: Marco) => !!encajar(x, bloques, altoUtil(x, m), ANCHO - MARGEN * 2);

export function lamina(x: X, bloques: Bloque[], m: Marco): Lamina {
  const r = marcoDe(x, m), c = encajar(x, bloques, r.hasta - r.desde, r.W) ?? fallar("texto_largo"), y = r.desde + (r.hasta - r.desde - c.alto) / 2, renglones: Renglon[] = [], placas: Placa[] = [];
  const pon = (p: Puesto | null, dy: number) => { p?.renglones.forEach((l) => renglones.push({ ...l, x: l.x + MARGEN, y: l.y + dy })); p?.placas.forEach((l) => placas.push({ ...l, x: l.x + MARGEN, y: l.y + dy })); };
  pon(r.arriba, r.y0); pon(c, y); pon(r.pie, r.y1 - (r.pie?.alto ?? 0));
  const todo = [m.arriba ?? "", ...bloques.flatMap((b) => [...b.izq, ...(b.der ?? [])].map((l) => l.t)), m.pie ?? ""];
  return { w: ANCHO, h: r.H, tema: m.tema, renglones, placas, foto: c.foto && { ...c.foto, x: c.foto.x + MARGEN, y: c.foto.y + y }, menor: Math.min(...renglones.map((l) => l.tam)), pedido: junto(todo.join("")), escrito: junto(renglones.map((l) => l.t).join("")), alt: todo.filter(Boolean).join(". ") };
}

/** Pinta una imagen ya acomodada. `foto` dibuja la de la persona en su lugar. */
export function pintar(x: X, l: Lamina, foto?: (x: X, r: { x: number; y: number; w: number; h: number }) => void) {
  const c = TEMAS[l.tema];
  x.fillStyle = c.fondo;
  x.fillRect(0, 0, l.w, l.h);
  if (l.foto) { const f = l.foto; x.save(); x.beginPath(); x.roundRect(f.x, f.y, f.w, f.h, 28); x.clip(); x.fillStyle = c.panel; x.fillRect(f.x, f.y, f.w, f.h); foto?.(x, f); x.restore(); }
  for (const p of l.placas) { x.fillStyle = c[p.color]; x.beginPath(); x.roundRect(p.x, p.y, p.w, p.h, p.r); x.fill(); }
  x.textBaseline = "middle";
  for (const r of l.renglones) {
    fuente(x, r.peso, r.tam);
    x.fillStyle = c[r.color];
    x.textAlign = r.al;
    x.direction = r.rtl ? "rtl" : "ltr";
    x.fillText(r.t, r.x, r.y + r.tam * 0.03);
    if (r.raya) { const x0 = r.al === "center" ? r.x - r.raya / 2 : r.al === "right" ? r.x - r.raya : r.x; x.fillRect(x0 - 6, r.y - r.tam * 0.04, r.raya + 12, Math.max(4, r.tam * 0.08)); }
  }
}
