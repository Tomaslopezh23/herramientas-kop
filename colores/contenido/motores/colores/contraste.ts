// contenido/motores/colores/contraste.ts — ¿Se lee esta letra sobre este fondo? La cuenta del W3C (WCAG 2.2, 1.4.3) y, si no alcanza, el color
// más parecido que sí. https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html. Sin navegador: solo números.
import { deLab, hexDe, labDe, lejos, LINEAL, numeroDe, partes, type Lab } from "./color";

/** Letra normal; y grande: desde 24 px, o 18,5 px en negrita. */
export const MINIMOS = { normal: 4.5, grande: 3 } as const;
export type Tamano = keyof typeof MINIMOS;

const luz = (hex: string) => { const [r, g, b] = partes(numeroDe(hex)); return 0.2126 * LINEAL[r] + 0.7152 * LINEAL[g] + 0.0722 * LINEAL[b]; };
/** De 1 (iguales) a 21 (negro y blanco). Sin redondear. */
export function contraste(a: string, b: string): number { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** El número para mostrar: cortado hacia abajo, para que nunca diga «4,5» y «no alcanza» a la vez. */
export const cortado = (v: number, decimales = 1) => Math.floor(v * 10 ** decimales + 1e-9) / 10 ** decimales;

/** El color más parecido a `cambia` que se lee con `fijo`: el mismo tono, más claro o más oscuro. Se comprueba sobre el HEX que se copia. */
export function parecido(cambia: string, fijo: string, minimo: number): string {
  if (contraste(cambia, fijo) >= minimo) return cambia;
  const de = labDe(numeroDe(cambia)), salidas: string[] = [];
  for (const va of [1, -1]) for (let i = 1; i <= 1000; i++) {
    const L = de[0] + va * i * 0.001, fin = L <= 0 || L >= 1, hex = fin ? (va > 0 ? "#FFFFFF" : "#000000") : hexDe(conLuz(L, de));
    if (contraste(hex, fijo) >= minimo) { salidas.push(hex); break; }
    if (fin) break;
  }
  // Frente a cualquier color, el negro o el blanco llega al menos a 4,58: siempre hay una.
  return salidas.sort((p, q) => lejos(labDe(numeroDe(p)), de) - lejos(labDe(numeroDe(q)), de))[0];
}
/** El mismo tono con otra luz, tan vivo como la pantalla lo deje. */
function conLuz(L: number, [, a, b]: Lab): number {
  const todo = deLab([L, a, b]);
  if (todo !== null) return todo;
  let si = 0, no = 1;
  for (let i = 0; i < 12; i++) { const k = (si + no) / 2; if (deLab([L, a * k, b * k]) === null) no = k; else si = k; }
  return deLab([L, a * si, b * si]) ?? Math.round(Math.max(0, Math.min(1, L)) * 255) * 0x010101;
}

export type Leido = { hex: string; /** Puede ser el comienzo de otro más largo: mientras se escribe, se espera un momento. */ corto: boolean } | { mal: "vacio" | "color_malo" | "con_transparencia" };
/** «#1A2B3C», «1A2B3C», «#abc», «26, 43, 60» o «rgb(26, 43, 60)»; también con el letrero que traen otros programas: «HEX: #1A2B3C», «color: #1A2B3C;». */
export function leerColor(s: string): Leido {
  const t = s.normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff"'«»“”`]/g, "").trim().replace(/[;,.]+$/, "").replace(/^(?:(?:background-)?color|hex|rgb)\s*[:=]\s*|^hex\s+|^0x/i, "").trim();
  if (!t) return { mal: "vacio" };
  const h = /^#?\s*([0-9a-f]+)$/i.exec(t)?.[1].toUpperCase();
  if (h && [3, 4, 6, 8].includes(h.length)) {
    const l = h.length < 6 ? [...h].map((c) => c + c).join("") : h;
    return l.length === 8 && !l.endsWith("FF") ? { mal: "con_transparencia" } : { hex: "#" + l.slice(0, 6), corto: h.length < 6 };
  }
  const f = /^(rgba?)?\s*\(?\s*(\d{1,3})\s*[,;\s]\s*(\d{1,3})\s*[,;\s]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)?$/i.exec(t);
  if (!f) return { mal: "color_malo" };
  const c = [f[2], f[3], f[4]].map(Number);
  if (c.some((v) => v > 255)) return { mal: "color_malo" };
  if (f[5] !== undefined && Number(f[5]) < (f[6] ? 100 : 1)) return { mal: "con_transparencia" };
  return { hex: hexDe((c[0] << 16) | (c[1] << 8) | c[2]), corto: f[4].length < 3 && !t.endsWith(")") };
}
