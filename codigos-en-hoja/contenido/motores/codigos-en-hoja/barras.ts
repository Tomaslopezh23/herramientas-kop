// contenido/motores/codigos-en-hoja/barras.ts — Los códigos de barras: de un número o una referencia a sus barras (EAN-13, EAN-8, UPC-A y
// Code 128), y el lector que las vuelve a leer del papel. Ninguna librería del sitio los hace. Lo revisa otro lector (ZXing) en ./prueba.mjs.

export type Simbologia = "ean13" | "ean8" | "upca" | "code128";

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((s) => [...s].map((c) => (c === "0" ? "1" : "0")).join(""));
const G = R.map((s) => [...s].reverse().join(""));
/** El primer número del EAN-13 no tiene barras: se sabe por cuáles de los seis siguientes van en G. */
const PRIMERO = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
/** Anchos de barra y espacio de cada valor; del 103 al 105, los comienzos A, B y C. */
const C128 = ("212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 "
  + "311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 "
  + "211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 "
  + "142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 "
  + "113141 114131 311141 411131 211412 211214 211232").split(" ");
const FIN = "2331112", EN_B = 100, EN_C = 99, INICIO_B = 104, INICIO_C = 105;

/** El último número de un EAN o un UPC, calculado con los demás. */
export function control(sin: string): number {
  let s = 0;
  for (let i = 0; i < sin.length; i++) s += Number(sin[sin.length - 1 - i]) * (i % 2 ? 1 : 3);
  return (10 - (s % 10)) % 10;
}
export const cuadra = (todo: string) => control(todo.slice(0, -1)) === Number(todo.at(-1));

/** El camino más corto entre la tabla de letras (B) y la de números de a dos (C). */
function valores128(t: string): number[] {
  const n = t.length, B = new Array<number>(n + 1).fill(0), C = new Array<number>(n + 1).fill(0), dos = (i: number) => /^\d\d$/.test(t.slice(i, i + 2));
  // B[i], C[i]: cuánto cuesta lo que falta desde i, estando en esa tabla.
  for (let i = n - 1; i >= 0; i--) {
    const b = 1 + B[i + 1], c = dos(i) ? 1 + C[i + 2] : Infinity;
    B[i] = Math.min(b, c + 1);
    C[i] = Math.min(c, b + 1);
  }
  let enC = C[0] < B[0], i = 0;
  const v = [enC ? INICIO_C : INICIO_B];
  while (i < n) {
    const b = 1 + B[i + 1], c = dos(i) ? 1 + C[i + 2] : Infinity;
    if (enC && c > b + 1) { v.push(EN_B); enC = false; } else if (!enC && c + 1 < b) { v.push(EN_C); enC = true; }
    if (enC) { v.push(Number(t.slice(i, i + 2))); i += 2; } else { v.push(t.charCodeAt(i) - 32); i++; }
  }
  return v;
}
const aBits = (anchos: string) => [...anchos].map((a, i) => (i % 2 ? "0" : "1").repeat(Number(a))).join("");

export interface Barras {
  simbologia: Simbologia;
  /** «1» es barra. Sin el blanco de los lados. */
  bits: string;
  /** El blanco de cada lado, en barras finas. */
  izquierda: number; derecha: number;
  /** Las que bajan más que las otras: desde, hasta. */
  largas: [number, number][];
  /** Los números de abajo: cuál y en qué barra va su centro. En Code 128 no hay: el texto va centrado. */
  cifras: [string, number][];
}
/** `valor` ya revisado: completo, con su último número. */
export function barrasDe(simbologia: Simbologia, valor: string): Barras {
  if (simbologia === "code128") {
    const v = valores128(valor), suma = v.reduce((s, x, i) => s + x * (i || 1), 0) % 103;
    return { simbologia, bits: [...v, suma].map((x) => aBits(C128[x])).join("") + aBits(FIN), izquierda: 10, derecha: 10, largas: [], cifras: [] };
  }
  const d = [...valor].map(Number);
  if (simbologia === "ean8") {
    return {
      simbologia, bits: "101" + d.slice(0, 4).map((x) => L[x]).join("") + "01010" + d.slice(4).map((x) => R[x]).join("") + "101", izquierda: 7, derecha: 7, largas: [[0, 3], [32, 35], [64, 67]],
      cifras: d.map((x, i) => [String(x), (i < 4 ? 3 : 8) + i * 7 + 3.5]),
    };
  }
  const upc = simbologia === "upca", t = upc ? [0, ...d] : d, modo = PRIMERO[t[0]];
  const bits = "101" + t.slice(1, 7).map((x, i) => (modo[i] === "L" ? L : G)[x]).join("") + "01010" + t.slice(7).map((x) => R[x]).join("") + "101", lugar = (i: number) => (i < 7 ? 3 : 8) + (i - 1) * 7 + 3.5;
  return upc
    ? { simbologia, bits, izquierda: 9, derecha: 9, largas: [[0, 10], [45, 50], [85, 95]], cifras: d.map((x, i) => [String(x), i === 0 ? -5 : i === 11 ? 100 : lugar(i + 1)]) }
    : { simbologia, bits, izquierda: 11, derecha: 7, largas: [[0, 3], [45, 50], [92, 95]], cifras: t.map((x, i) => [String(x), i ? lugar(i) : -6]) };
}

export interface Lectura { simbologia: Simbologia; valor: string; /** Cuánto mide la barra más fina, en píxeles. */ modulo: number; /** Dónde empieza y dónde acaba. */ desde: number; hasta: number }
/** Lee una fila de grises (0 negro, 255 blanco), como el láser de un lector. */
export function leerFila(v: ArrayLike<number>): Lectura | null {
  let min = 255, max = 0;
  for (let i = 0; i < v.length; i++) { if (v[i] < min) min = v[i]; if (v[i] > max) max = v[i]; }
  if (max - min < 100 || v[0] < max - 60 || v[v.length - 1] < max - 60) return null;
  const medio = (min + max) / 2, b: number[] = [];
  for (let i = 1; i < v.length; i++) if (v[i - 1] > medio !== v[i] > medio) b.push(i - 0.5 + (v[i - 1] - medio) / (v[i - 1] - v[i]));
  const n = b.length - 1; // barras y espacios
  if (n < 19) return null;
  const desde = b[0], hasta = b[n], intenta = (modulos: number) => {
    const m = (hasta - desde) / modulos, w: number[] = [];
    for (let i = 0; i < n; i++) { const x = (b[i + 1] - b[i]) / m, r = Math.round(x); if (r < 1 || r > 4 || Math.abs(x - r) > 0.4) return null; w.push(r); }
    return w.reduce((s, x) => s + x, 0) === modulos ? { m, w: w.join("") } : null;
  };
  const sale = (simbologia: Simbologia, valor: string, modulo: number): Lectura => ({ simbologia, valor, modulo, desde, hasta });
  if (n === 59 || n === 43) {
    const lado = n === 59 ? 6 : 4, x = intenta(11 + lado * 14), w = x?.w;
    if (w && w.startsWith("111") && w.endsWith("111") && w.slice(3 + lado * 4, 8 + lado * 4) === "11111") {
      let modo = "", s = "";
      for (let k = 0; k < lado * 2; k++) {
        const i = 3 + k * 4 + (k < lado ? 0 : 5), t = w.slice(i, i + 4), q = [...t].map((a, j) => ((j % 2 === 0) === (k >= lado) ? "1" : "0").repeat(Number(a))).join("");
        let c = (k < lado ? L : R).indexOf(q);
        if (k < lado) { const g = G.indexOf(q); modo += c < 0 ? "G" : "L"; if (c < 0) c = g; }
        if (c < 0) return null;
        s += c;
      }
      if (lado === 4) return modo === "LLLL" && cuadra(s) ? sale("ean8", s, x!.m) : null;
      const p = PRIMERO.indexOf(modo);
      return p >= 0 && cuadra(p + s) ? (p ? sale("ean13", p + s, x!.m) : sale("upca", s, x!.m)) : null;
    }
  }
  if ((n - 7) % 6) return null;
  const k = (n - 7) / 6, x = intenta(k * 11 + 13);
  if (!x || !x.w.endsWith(FIN)) return null;
  const u = Array.from({ length: k }, (_, i) => C128.indexOf(x.w.slice(i * 6, i * 6 + 6))), suma = u.pop()!;
  if (u.some((a) => a < 0) || u.reduce((s, a, i) => s + a * (i || 1), 0) % 103 !== suma) return null;
  let enC = u[0] === INICIO_C, s = "";
  if (!enC && u[0] !== INICIO_B) return null;
  for (const a of u.slice(1)) {
    if (enC) { if (a === EN_B) enC = false; else if (a < 100) s += String(a).padStart(2, "0"); else return null; }
    else if (a === EN_C) enC = true; else if (a < 95) s += String.fromCharCode(a + 32); else return null;
  }
  return sale("code128", s, x.m);
}
