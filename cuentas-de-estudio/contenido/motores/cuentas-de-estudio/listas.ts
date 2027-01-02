// contenido/motores/cuentas-de-estudio/listas.ts — Cómo se lee lo que se pega (una lista, o una tabla de Excel) y cómo se escribe para pegarlo de vuelta.

/** Lo que cabe en cada lista. */
export const TOPE = 5000;
/** Un «no» con sus números: la caja los pone en la frase. */
export class Mala extends Error {
  constructor(readonly codigo: string, readonly datos: Record<string, number> = {}) { super(codigo); this.name = "Mala"; }
}
const ORILLAS = /^[\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]+|[\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]+$/g;
/** (Congelada, como `igualar`: los códigos de ./repartir.ts dependen de ellas.) Lo que se escribió, sin los espacios (ni las marcas invisibles) de los lados y en un solo renglón. */
export const limpiar = (s: string) => s.normalize("NFC").replace(/[\t\n\v\f\r]+/g, " ").replace(ORILLAS, "");
/** Para saber si dos cosas son la misma: sin mayúsculas, sin tildes y sin espacios dobles. La ñ no es una n, ni la ç una c. */
export const igualar = (s: string) => limpiar(s).toLowerCase().replace(/i\u0307/g, "i").replace(/[\u200B\u200E\u200F\u2060\uFEFF\uFE0F]/g, "").replace(/[‘’]/g, "'")
  .replace(/ñ/g, "\u0001").normalize("NFD").replace(/[\u0300-\u0303\u0308]/g, "").normalize("NFC").replace(/\u0001/g, "ñ").replace(/\s+/g, " ");
const enLineas = (texto: string) => texto.replace(/^\uFEFF/, "").replace(/\r\n?|[\u2028\u2029]/g, "\n");
/** Cada renglón, también los vacíos del medio; los del final, no. */
export function renglones(texto: string): string[] {
  const l = enLineas(texto).split("\n").map(limpiar);
  while (l.length && !l[l.length - 1]) l.pop();
  return l;
}
export const sinVacios = (texto: string) => renglones(texto).filter(Boolean);
export function conTope(n: number) { if (n > TOPE) throw new Mala("demasiados", { N: n, A: TOPE }); }

/** Las celdas de lo que se copió de Excel. Una celda con renglones adentro llega entre comillas. */
function celdas(s: string, sep: string, comillas: boolean): string[][] {
  const filas: string[][] = [], n = s.length;
  let fila: string[] = [], i = 0;
  for (;;) {
    let v: string | null = null;
    if (comillas && s[i] === '"') {
      let j = i + 1;
      const hasta = Math.min(n, i + 33_000);
      while (j < hasta && (s[j] !== '"' || s[j + 1] === '"')) j += s[j] === '"' ? 2 : 1;
      if (s[j] === '"' && j < hasta && (j + 1 === n || s[j + 1] === sep || s[j + 1] === "\n")) {
        const dentro = s.slice(i + 1, j);
        // Una celda no lleva tabulaciones: si las hay, era una comilla suelta que se iba a tragar renglones.
        if (sep === ";" || !dentro.includes("\t")) { v = sep === ";" || /\n|""/.test(dentro) ? dentro.replace(/""/g, '"') : `"${dentro}"`; i = j + 1; }
      }
    }
    if (v === null) { let j = i; while (j < n && s[j] !== sep && s[j] !== "\n") j++; v = s.slice(i, j); i = j; }
    fila.push(limpiar(v));
    if (i >= n) { filas.push(fila); return filas; }
    if (s[i] === "\n") { filas.push(fila); fila = []; }
    i++;
  }
}
export interface Fila { /** Qué renglón es de lo pegado, desde 1. */ n: number; c: string[] }
function cuadrar(todas: string[][]): { ancho: number; filas: Fila[]; malas: Fila[] } {
  const filas = todas.map((c, i) => ({ n: i + 1, c })).filter((f) => f.c.some(Boolean)), veces = new Map<number, number>();
  for (const f of filas) veces.set(f.c.length, (veces.get(f.c.length) ?? 0) + 1);
  const usual = [...veces].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
  // Las columnas vacías del final sobran; la tercera no: puede ser una persona que no respondió nada.
  let ancho = usual;
  while (ancho > 3 && filas.every((f) => !f.c[ancho - 1])) ancho--;
  const listas = filas.map((f) => (f.c.length > ancho && f.c.slice(ancho).every((x) => !x) ? { n: f.n, c: f.c.slice(0, ancho) } : f));
  return { ancho, filas: listas, malas: listas.filter((f) => f.c.length !== ancho) };
}
/** Una tabla de dos o tres columnas. Separan la tabulación y, si no hay ninguna, el punto y coma. La coma no. */
export function leerTabla(texto: string): { ancho: 2 | 3; filas: Fila[] } {
  const s = enLineas(texto);
  if (!limpiar(s)) throw new Mala("vacio");
  const sep = s.includes("\t") ? "\t" : ";";
  let t = cuadrar(celdas(s, sep, true));
  // Una comilla suelta puede tragarse renglones: si sin mirarlas todo cuadra, no eran de Excel.
  if (t.malas.length && s.includes('"')) { const otra = cuadrar(celdas(s, sep, false)); if (!otra.malas.length) t = otra; }
  if (!t.filas.length) throw new Mala("vacio");
  if (t.malas.length) throw new Mala("columnas_distintas", { N: t.malas[0].n, A: t.malas[0].c.length, B: t.ancho });
  if (t.ancho < 2) throw new Mala("una_columna");
  if (t.ancho > 3) throw new Mala("muchas_columnas", { N: t.ancho });
  return { ancho: t.ancho as 2 | 3, filas: t.filas };
}

/** Una celda lista para pegar en Excel: sin la @ de adelante, y lo que parece una fórmula, como texto. */
export function celda(v: string | number): string {
  let s = limpiar(String(v)).replace(/^@+\s*/, "");
  if (/^[=+-]/.test(s) && !/^-\d+([.,]\d+)?$/.test(s)) s = "'" + s; // (Un número negativo se queda número.)
  return s.startsWith('"') ? `"${s.replace(/"/g, '""')}"` : s;
}
export const enFilas = (filas: (string | number)[][]) => filas.map((f) => f.map(celda).join("\t")).join("\n");
