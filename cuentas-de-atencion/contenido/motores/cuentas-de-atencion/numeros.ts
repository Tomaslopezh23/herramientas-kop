// contenido/motores/cuentas-de-atencion/numeros.ts — Leer lo que se escribe y escribir lo que se muestra. Las cuentas usan toda la precisión: aquí
// se redondea, solo al mostrar. Un campo vacío no es cero: es un dato que falta.
import { formaPlural } from "../../../src/lib/kop/archivos";
import type { Caja } from "./textos";

/** Los topes de todas las herramientas de este motor. */
export const TOPES = {
  chats: 100000, minutos: 1440, horas: 24, utiles: 60, personas: 1000, porDia: 100000000, alcance: 10000000000, preguntas: 1000000,
  franjas: 8, cuentas: 8, reparten: 4, campanas: 6, dias: 60, minimoDias: 4, quedan: 3, segundos: 3600, nombre: 40,
};

export type Mal = "falta" | "no_numero" | "entero" | "menor" | "mayor" | "cero";
/** `sobreCero`: 0 no se acepta, aunque un decimal menor que 1 sí. */
export interface Regla { entero?: boolean; min?: number; max: number; sobreCero?: boolean }
export interface Leido { v: number | null; mal: Mal | null; tope: number }

/** Las cifras de otros alfabetos, como 0-9, y sin las marcas invisibles que trae lo copiado de WhatsApp. */
export const latinas = (s: string) => s.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\p{Nd}/gu, (d) => { const c = d.codePointAt(0)!; let i = 0; while (i < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - i - 1))) i++; return c < 58 ? d : String(i); }).replace(/٫/g, ".").replace(/٬/g, ",").replace(/−/g, "-");
/** «1.200», «1,200», «1 200» y «14,0» son enteros. «45,5» no. Lo que no es un número, null. */
export function aEntero(s: string): number | null | "decimal" {
  if (/^\d+$/.test(s)) return Number(s);
  if (/^[1-9]\d{0,2}([.,'’ \u00a0\u202f\u2009])\d{3}(?:\1\d{3})*$/.test(s)) return Number(s.replace(/\D/g, ""));
  const d = /^(\d+)[.,](\d+)$/.exec(s);
  return !d ? null : /^0+$/.test(d[2]) ? Number(d[1]) : "decimal";
}
export function leer(crudo: string, r: Regla): Leido {
  const s = latinas(crudo).trim(), mal = (m: Mal, tope = 0): Leido => ({ v: null, mal: m, tope }), min = r.min ?? 0;
  if (!s) return mal("falta");
  if (/^-\s*\d/.test(s)) return r.sobreCero ? mal("cero") : mal("menor", min);
  let v: number;
  if (r.entero) {
    const e = aEntero(s);
    if (e === null) return mal("no_numero");
    if (e === "decimal") return mal("entero");
    v = e;
  } else {
    if (!/^(?:\d+[.,]?\d*|[.,]\d+)$/.test(s)) return mal("no_numero");
    // «1.200» es mil doscientos también aquí, si cabe: nadie escribe un decimal terminado en 0. «1.333», de una calculadora, sí es 1,333.
    const miles = r.max >= 1000 && /^[1-9]\d{0,2}[.,]\d\d0$/.test(s);
    v = miles ? Number(s.replace(/[.,]/, "")) : Number(s.replace(",", "."));
  }
  if (r.sobreCero && !(v > 0)) return mal("cero");
  if (v < min) return mal("menor", min);
  if (v > r.max) return mal("mayor", r.max);
  return { v, mal: null, tope: 0 };
}

/** Hacia arriba y hacia abajo, sin que 2,0000000001 de la máquina se vuelva 3. */
const pizca = (x: number) => 1e-9 + Math.abs(x) * 1e-13;
export const techo = (x: number) => Math.ceil(x - pizca(x)) + 0;
export const piso = (x: number) => Math.floor(x + pizca(x)) + 0;

// ── Escribir ──
export type Par = string[];
/** Los textos de la caja, el idioma de la página y si el reloj de este equipo es de 12 horas. */
export interface Como { t: Caja; lang: string; doce: boolean }
export const pon = (texto: string, v: Record<string, string | number>) => texto.replace(/\{([A-Z]+)\}/g, (x, k: string) => (k in v ? String(v[k]) : x));
const limpia = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
/** 1200 → «1.200»; 1.349 → «1,35». Si al redondear parece un entero y no lo es, o se vuelve 0, lleva más cifras. */
export function num(x: number, c: Como, dec = 1): string {
  let d = dec;
  while (d < 6 && Math.abs(x - Math.round(x)) > 1e-7 && Number.isInteger(Number(x.toFixed(d)))) d++;
  return limpia(new Intl.NumberFormat(c.lang, { maximumFractionDigits: d, useGrouping: true }).format(x + 0));
}
/** 0.156 → «16 %». Nunca dice 0 % ni 100 % si no lo es. */
export function porciento(x: number, c: Como, dec = 0): string {
  const v = x * 100; let d = dec;
  while (d < 7 && v > 1e-9 && v < 100 - 1e-9 && [0, 100].includes(Number(v.toFixed(d)))) d++;
  return limpia(new Intl.NumberFormat(c.lang, { style: "percent", maximumFractionDigits: d }).format(x));
}
/** «entre 5 % y 5 %» no dice nada: si al redondear quedan iguales y no lo son, llevan más cifras. */
export function entrePorcientos(a: number, b: number, c: Como): { A: string; B: string } {
  let d = 0, A = porciento(a, c), B = porciento(b, c);
  while (A === B && d < 4 && b - a > 1e-9) { d++; A = porciento(a, c, d); B = porciento(b, c, d); }
  return { A, B };
}
/** [uno, varios] con {N} ya escrito como va. */
export const par = (n: number, p: Par, c: Como, dec = 1, mas: Record<string, string> = {}) => pon(n === 1 ? p[0] : formaPlural(n, p[1]), { N: num(n, c, dec), ...mas });
/** 1500 s → «25 minutos»; 77700 s → «21,6 horas». */
export function tiempo(seg: number, c: Como): string {
  const u = c.t.unidades, uno = (x: number) => Number(x.toFixed(1));
  if (seg < 60 && Math.round(seg) < 60) return par(Math.round(seg), u.segundos, c, 0);
  return uno(seg / 60) < 60 ? par(uno(seg / 60), u.minutos, c) : par(uno(seg / 3600), u.horas, c);
}
export const lista = (l: string[], c: Como) => new Intl.ListFormat(c.lang).format(l);
export const relojDeDoce = (): boolean => { try { return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 === true; } catch { return false; } };
/** 1350 → «22:30» o «10:30 p. m.». */
export const hora = (m: number, { lang, doce }: Como) => limpia(new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", hourCycle: doce ? "h12" : "h23", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, 0, m % 1440)));

// ── La respuesta: la pantalla y lo que se copia salen de aquí, las dos ──
export type Codigo = "vacio" | "falta_dato" | "numero_malo" | "no_cuadra" | "pocos_datos" | "horas_cruzadas" | "no_se_pudo";
export interface Fila { nombre: string; lineas: string[]; ojo?: string }
export interface Respuesta {
  /** La frase grande. */
  grande: string;
  /** false: los datos no alcanzan para afirmarlo, y la frase lo dice. */
  sabe: boolean;
  cifras: [que: string, cuanto: string][];
  filas: Fila[];
  /** La cuenta, con los números de la persona. */
  cuenta: string[];
  /** Lo que hay que saber de ESTOS datos. */
  ojo: string[];
  datos: [que: string, cuanto: string][];
}
export interface Falla { codigo: Codigo; dice: string }
export type Sale = { bien: true; r: Respuesta } | { bien: false; no: Falla };
export const respuesta = (x: Partial<Respuesta> & { grande: string }): Sale => ({ bien: true, r: { sabe: true, cifras: [], filas: [], cuenta: [], ojo: [], datos: [], ...x } });
export const falla = (codigo: Codigo, dice: string): Sale => ({ bien: false, no: { codigo, dice } });

/** Por qué no sirve un dato, en palabras. */
export const queTiene = (l: Leido, c: Como) => (l.mal ? pon(c.t.males[l.mal], { N: num(l.tope, c) }) : "");
/** Si a la lista le falta algo o algo está mal, la falla que lo dice; si no, null. */
export function revisa(l: [Leido, string][], c: Como): Sale | null {
  const malo = l.find(([x]) => x.mal && x.mal !== "falta"), faltan = l.filter(([x]) => x.mal === "falta");
  if (malo) return falla("numero_malo", `${malo[1]}: ${queTiene(malo[0], c)}`);
  if (faltan.length) return falla(faltan.length === l.length ? "vacio" : "falta_dato", pon(c.t.faltan, { DATOS: faltan.map(([, n]) => n).join(" · ") }));
  return null;
}

/** Lo que se copia: la frase, la cuenta y los datos usados. `sigue`: los datos que todavía son del ejemplo. */
export function enTexto(r: Respuesta, c: Como, sigue: string[] = []): string {
  const k = c.t.copia, dos = (l: [string, string][]) => l.map(([a, b]) => pon(k.linea, { A: a, B: b }));
  const filas = r.filas.map((f) => pon(k.linea, { A: f.nombre, B: [...f.lineas, ...(f.ojo ? [f.ojo] : [])].join(" ") }));
  return [[r.grande, ...dos(r.cifras), ...r.ojo], filas, [k.cuenta, ...r.cuenta], [k.datos, ...dos(r.datos), ...(sigue.length ? [pon(k.ejemplo, { DATOS: sigue.join(" · ") })] : [])]]
    .filter((g, i) => g.length > (i > 1 ? 1 : 0)).map((g) => g.join("\n")).join("\n\n");
}
