// contenido/motores/codigos-en-hoja/pieza.ts — Un recuadro: dónde va cada barra o cuadrito, cada letra y cada línea, en puntos y desde arriba a la
// izquierda. Con las mismas medidas se pinta la vista, la imagen suelta, el SVG y el PDF: lo que se ve es lo que se imprime.
import { fallar } from "../../../src/lib/kop/fallo";
import { FUENTE } from "../../../src/lib/kop/fotos";
import { lienzo } from "../../../src/lib/kop/lienzo";
import { barrasDe, type Simbologia } from "./barras";

export const CM = 72 / 2.54, MM = CM / 10;
export type Rect = [x: number, y: number, w: number, h: number];
export interface Texto {
  caja: Rect; tam: number; peso: number; color: string; serif?: boolean;
  /** Renglones centrados… */
  lineas?: string[];
  /** … o letras sueltas, cada una en su lugar (los números de un EAN). */
  sueltas?: [letra: string, centro: number][];
}
export interface Pieza {
  w: number; h: number;
  /** Lo que dice el código. */
  dice: string; simbologia: "qr" | Simbologia;
  /** El código con su blanco. */
  zona: Rect;
  /** Lo que mide un cuadrito o la barra más fina. */
  modulo: number;
  /** Cuadritos por lado o barras a lo ancho, con su blanco. */
  modulos: number;
  negros: Rect[]; textos: Texto[];
  marcos: { caja: Rect; grueso: number; color: string }[];
}

// ── Las letras ──────────────────────────────────────────────────────────────
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
export const letraDe = (t: Pick<Texto, "peso" | "serif">, px: number) => `${t.peso} ${px}px ${t.serif ? SERIF : FUENTE}`;
export const RENGLON = 1.2;
let regla: CanvasRenderingContext2D | null = null;
const medidor = () => (regla ??= lienzo(1, 1).getContext("2d") ?? fallar("no_se_pudo"));
const signos = (s: string) => ("Segmenter" in Intl ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment) : Array.from(s));
function partir(x: CanvasRenderingContext2D, s: string, ancho: number): string[] {
  const R: string[] = []; let l = "";
  for (const p of s.split(" ").filter(Boolean)) {
    const con = l ? `${l} ${p}` : p;
    if (x.measureText(con).width <= ancho) { l = con; continue; }
    if (l) R.push(l);
    l = p;
    // Una palabra más larga que el recuadro: se parte, no se corta.
    if (x.measureText(p).width > ancho) { l = ""; for (const c of signos(p)) { if (l && x.measureText(l + c).width > ancho) { R.push(l); l = ""; } l += c; } }
  }
  if (l) R.push(l);
  return R;
}
/** El texto más grande que cabe en su caja: a su tamaño en dos renglones, o más chico. Null si ni con la letra mínima. */
export function textoEn(s: string, caja: Rect, o: { max: number; min: number; peso: number; color: string; serif?: boolean }): Texto | null {
  const x = medidor(), w = caja[2] - 1;
  for (let tam = o.max; tam >= o.min - 1e-6; tam -= o.max > 20 ? 1 : 0.5) {
    x.font = letraDe(o, tam * 10); // a diez veces, para que el redondeo de la letra no cuente
    const lineas = partir(x, s, w * 10);
    if (lineas.length * tam * RENGLON <= caja[3] + 0.5) return { caja, tam, peso: o.peso, color: o.color, serif: o.serif, lineas };
  }
  return null;
}
export const anchoDe = (s: string, t: Pick<Texto, "peso" | "serif" | "tam">) => { const x = medidor(); x.font = letraDe(t, t.tam * 10); return x.measureText(s).width / 10; };
const NEGRO = "#111111";

// ── Los cuadritos ───────────────────────────────────────────────────────────
/** Lo más que se acepta, en bytes: el tope de crear-qr. */
export const TOPE_BYTES = 1000;
/** Lo mínimo que mide un cuadrito en papel, en milímetros: la recomendación nuestra de crear-qr, no una norma. */
export const CUADRITO = 0.5;
export const bytesDe = (s: string) => new TextEncoder().encode(s);
/** Cuántos bytes caben en cada versión, con corrección M. Lo revisa ./prueba.mjs contra la librería. */
const CABEN = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666, 711, 779, 857, 911, 997, 1059];
/** Cuadritos por lado para tantos bytes, sin hacer el código. */
export const ladoDe = (bytes: number) => { const v = CABEN.findIndex((n) => bytes <= n); return v < 0 ? Infinity : 21 + v * 4; };
type Qr = Awaited<ReturnType<typeof bajarQr>>;
const bajarQr = () => import("qrcode-generator").then((m) => m.default);
let fabrica: Qr | null = null;
export const cargarQr = async () => { fabrica ??= await bajarQr(); };
const hechos = new Map<string, { n: number; tramos: [f: number, c: number, k: number][] }>();
/** Los cuadritos negros, los seguidos de una fila juntos. Hay que haber llamado antes a cargarQr. */
export function cuadrosDe(texto: string) {
  const ya = hechos.get(texto);
  if (ya) return ya;
  const qr = fabrica ?? fallar("carga"), b = bytesDe(texto);
  if (b.length > TOPE_BYTES) fallar("texto_largo");
  const hace = (nivel: "M" | "Q" | "H") => {
    const q = qr(0, nivel), antes = qr.stringToBytes;
    qr.stringToBytes = () => [...b]; // la librería escribe solo la mitad de cada letra que no sea del inglés
    try { q.addData(texto, "Byte"); q.make(); } finally { qr.stringToBytes = antes; }
    return q;
  };
  let q = hace("M");
  const n = q.getModuleCount(), tramos: [number, number, number][] = [];
  // Si aguanta más rayones sin crecer, mejor.
  for (const nivel of ["Q", "H"] as const) { const x = hace(nivel); if (x.getModuleCount() > n) break; q = x; }
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) { const d = c; while (c < n && q.isDark(f, c)) c++; if (c > d) tramos.push([f, d, c - d]); }
  const r = { n, tramos };
  if (hechos.size > 600) hechos.clear();
  hechos.set(texto, r);
  return r;
}
function ponerQr(texto: string, x: number, y: number, lado: number): Pick<Pieza, "zona" | "modulo" | "modulos" | "negros"> {
  const q = cuadrosDe(texto), modulos = q.n + 8, m = lado / modulos;
  return { zona: [x, y, lado, lado], modulo: m, modulos, negros: q.tramos.map(([f, c, k]) => [x + (4 + c) * m, y + (4 + f) * m, k * m, m]) };
}

// ── accion «lista» ──────────────────────────────────────────────────────────
export type TamanoQr = 3 | 5 | 8;
export const TAMANOS: TamanoQr[] = [3, 5, 8];
/** El alto del nombre (cm) y su letra, por tamaño. */
const NOMBRE: Record<TamanoQr, [alto: number, letra: number]> = { 3: [0.85, 9], 5: [1.1, 11.5], 8: [1.5, 16] };
/** La línea de corte va por fuera del blanco. */
const AIRE = 0.05 * CM;
const MINIMA = 5;
/** El tamaño más chico en que cabe un código de tantos bytes, o null. */
export const tamanoPara = (bytes: number) => TAMANOS.find((cm) => (cm * 10) / (ladoDe(bytes) + 8) >= CUADRITO) ?? null;
export const medidaQr = (cm: TamanoQr) => ({ w: cm * CM + 2 * AIRE, h: cm * CM + 2 * AIRE + NOMBRE[cm][0] * CM });
export const nombreQr = (nombre: string, cm: TamanoQr) => {
  const { w } = medidaQr(cm), [alto, letra] = NOMBRE[cm];
  return textoEn(nombre, [3, cm * CM + AIRE, w - 6, alto * CM - 2], { max: letra, min: MINIMA, peso: 600, color: NEGRO });
};
export function piezaQr(dice: string, nombre: string, cm: TamanoQr): Pieza {
  return { ...medidaQr(cm), dice, simbologia: "qr", ...ponerQr(dice, AIRE, AIRE, cm * CM), textos: [nombreQr(nombre, cm) ?? fallar("nombre_largo")], marcos: [] };
}

// ── accion «barras» ─────────────────────────────────────────────────────────
export type TamanoBarras = "normal" | "pequeno";
/** Milímetros. La barra más fina y el alto: los de GS1 para el punto de venta (el recomendado y el mínimo). En Code 128 el alto es decisión nuestra. */
const BARRA: Record<TamanoBarras, { fina: number; alto: number; alto8: number; alto128: number }> = { normal: { fina: 0.33, alto: 22.85, alto8: 18.23, alto128: 15 }, pequeno: { fina: 0.264, alto: 18.28, alto8: 14.58, alto128: 12 } };
const ANGOSTO = 30 * MM;
export function piezaBarras(simbologia: Simbologia, dice: string, nombre: string, tamano: TamanoBarras): Pieza {
  const b = barrasDe(simbologia, dice), m = BARRA[tamano], X = m.fina * MM, modulos = b.izquierda + b.bits.length + b.derecha, ancho = modulos * X;
  const alto = (simbologia === "code128" ? m.alto128 : simbologia === "ean8" ? m.alto8 : m.alto) * MM, w = Math.max(ancho + 2 * AIRE, ANGOSTO), x = (w - ancho) / 2, y = 2 * MM, x0 = x + b.izquierda * X, negros: Rect[] = [];
  for (let i = 0; i < b.bits.length; i++) {
    const d = i, larga = b.largas.some(([a, z]) => i >= a && i < z);
    while (b.bits[i] === "1") i++;
    if (i > d) negros.push([x0 + d * X, y, (i - d) * X, alto + (larga ? 5 * X : 0)]);
  }
  const abajo = y + alto, tam = 10.5 * X, altoCifras = tam * RENGLON, textos: Texto[] = [];
  if (b.cifras.length) textos.push({ caja: [x, abajo + 0.6 * X, ancho, altoCifras], tam, peso: 400, color: NEGRO, sueltas: b.cifras.map(([c, en]) => [c, (b.izquierda + en) * X]) });
  else textos.push(textoEn(dice, [AIRE, abajo + X, w - 2 * AIRE, 11], { max: 9, min: MINIMA, peso: 400, color: NEGRO }) ?? fallar("codigo_largo"));
  let h = abajo + (b.cifras.length ? 0.6 * X + altoCifras : X + 11) + 1.5 * MM;
  if (nombre) { const t = textoEn(nombre, [3, h - 1 * MM, w - 6, 20], { max: 8, min: MINIMA, peso: 600, color: NEGRO }) ?? fallar("nombre_largo"); textos.push(t); h += t.lineas!.length * t.tam * RENGLON + 1 * MM; }
  return { w, h, dice, simbologia, zona: [x, y, ancho, alto], modulo: X, modulos, negros, textos, marcos: [] };
}
/** La misma pieza en un recuadro más grande: todos los de una hoja miden igual. */
export function enRecuadro(p: Pieza, w: number, h: number): Pieza {
  const dx = (w - p.w) / 2, mueve = ([x, y, a, b]: Rect): Rect => [x + dx, y, a, b];
  return { ...p, w, h, zona: mueve(p.zona), negros: p.negros.map(mueve), textos: p.textos.map((t) => ({ ...t, caja: mueve(t.caja) })) };
}

// ── accion «fotos» ──────────────────────────────────────────────────────────
export interface DeFotos { titulo: string; nombres: string; fecha: string; instruccion: string; color: string }
/** La tarjeta: el título, los nombres, la fecha, el código y qué hacer. Lo que se deja vacío no ocupa lugar. */
export function piezaFotos(dice: string, d: DeFotos, w: number, h: number): Pieza {
  const b = w * 0.035, ancho = w * 0.8, x = (w - ancho) / 2, hueco = h * 0.02, una = (s: string) => s.replace(/\s+/g, " ").trim();
  const bloque = (s: string, alto: number, letra: number, color: string, mas: { peso: number; serif?: boolean }) => (una(s) ? textoEn(una(s), [x, 0, ancho, h * alto], { max: w * letra, min: 6, color, ...mas }) ?? fallar("nombre_largo") : null);
  const T = [bloque(d.titulo, 0.16, 0.088, d.color, { peso: 700, serif: true }), bloque(d.nombres, 0.085, 0.06, NEGRO, { peso: 600, serif: true }), bloque(d.fecha, 0.05, 0.042, "#333333", { peso: 400 })], pie = bloque(d.instruccion, 0.12, 0.042, NEGRO, { peso: 400 });
  const de = (t: Texto | null) => (t ? t.lineas!.length * t.tam * RENGLON + hueco : 0), ocupan = T.reduce((s, t) => s + de(t), de(pie)), libre = h - 2 * (b + h * 0.035) - ocupan, lado = Math.min(w * 0.68, libre);
  if (lado / MM / (cuadrosDe(dice).n + 8) < CUADRITO) fallar("codigo_denso");
  let y = (h - ocupan - lado) / 2;
  const pon = (t: Texto) => { const alto = t.lineas!.length * t.tam * RENGLON; textos.push({ ...t, caja: [x, y, ancho, alto] }); y += alto + hueco; }, textos: Texto[] = [];
  for (const t of T) if (t) pon(t);
  const q = ponerQr(dice, (w - lado) / 2, y, lado);
  y += lado + (pie ? hueco : 0);
  if (pie) pon(pie);
  return { w, h, dice, simbologia: "qr", ...q, textos, marcos: [{ caja: [b, b, w - 2 * b, h - 2 * b], grueso: w * 0.006, color: d.color }, { caja: [b * 1.45, b * 1.45, w - 2.9 * b, h - 2.9 * b], grueso: w * 0.002, color: d.color }] };
}
