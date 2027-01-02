// contenido/motores/cuentas-de-estudio/repartir.ts — Reparte una lista en grupos parejos y al azar, con un código que repite el mismo reparto.
//
// CONGELADO: desde `semilla` hasta `repartirCon`, nada puede cambiar después de publicado, ni un número: los códigos que la gente guardó
// dejarían de servir. Tampoco `igualar` ni `limpiar` (./listas.ts), que entran en la huella. ./prueba.mjs tiene tres repartos escritos letra por letra que lo vigilan.
import { Mala, conTope, igualar, renglones } from "./listas";

/** Sin 0, O, 1, I ni L, que se confunden. */
const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", AZAR = 6, HUELLA = 3;
export interface PedidoRepartir {
  accion: "repartir"; lista: string; /** El tipo de cada renglón, en el mismo orden. Vacío: sin tipos. */ tipos: string;
  por: "grupos" | "maximo"; n: number; /** Los nombres repetidos: ¿son dos personas o una? Null: no lo ha dicho. */ repetidos: "dos" | "una" | null;
  /** Vacío: uno nuevo. */ codigo: string;
}
export interface Alguien { nombre: string; tipo: string }
export interface HechoRepartir { accion: "repartir"; codigo: string; total: number; grupos: Alguien[][]; conTipos: boolean }
interface Uno extends Alguien { /** Con qué se compara su tipo. */ k: string }

// ── Congelado ───────────────────────────────────────────────────────────────
function semilla(s: string): [number, number, number, number] {
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    a = b ^ Math.imul(a ^ k, 597399067);
    b = c ^ Math.imul(b ^ k, 2869860233);
    c = d ^ Math.imul(c ^ k, 951274213);
    d = a ^ Math.imul(d ^ k, 2716044179);
  }
  return [a >>> 0, b >>> 0, c >>> 0, d >>> 0];
}
/** sfc32: números de 32 bits que salen siempre iguales de las mismas letras. */
function generador(letras: string): () => number {
  let [a, b, c, d] = semilla(letras);
  const sigue = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 20; i++) sigue();
  return sigue;
}
/** De 0 a n − 1, todos igual de posibles: los números que sobran se descartan. */
function hasta(n: number, azar: () => number): number {
  const tope = 4294967296 - (4294967296 % n);
  for (;;) { const x = azar(); if (x < tope) return x % n; }
}
/** Fisher-Yates. */
function barajar<T>(l: T[], azar: () => number): T[] {
  for (let i = l.length - 1; i > 0; i--) { const j = hasta(i + 1, azar); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
const antes = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Por código de letra, no por idioma: así todos los navegadores lo ordenan igual. */
const ordenar = (l: Uno[]) => [...l].sort((a, b) => antes(a.k, b.k) || antes(a.nombre, b.nombre));
/** También entran las seis letras: con una mal escrita saldría otro reparto, y se diría que es el mismo. */
function huella(letras: string, l: Uno[], grupos: number): string {
  const [a] = semilla(`1|${letras}|${grupos}|${ordenar(l).map((x) => `${x.k}\u0001${x.nombre}`).join("\u0002")}`);
  let n = a % LETRAS.length ** HUELLA, s = "";
  for (let i = 0; i < HUELLA; i++) { s += LETRAS[n % LETRAS.length]; n = Math.floor(n / LETRAS.length); }
  return s;
}
/** Se mezcla dentro de cada tipo y se reparte seguido, sin volver al primer grupo al cambiar de tipo: el total y cada tipo quedan parejos. */
function repartirCon(letras: string, l: Uno[], grupos: number): Uno[][] {
  const azar = generador(letras), turno = barajar(Array.from({ length: grupos }, (_, i) => i), azar), sale: Uno[][] = turno.map(() => []), todos = ordenar(l);
  let va = 0;
  for (let i = 0; i < todos.length; ) {
    let j = i;
    while (j < todos.length && todos[j].k === todos[i].k) j++;
    for (const x of barajar(todos.slice(i, j), azar)) sale[turno[va++ % grupos]].push(x);
    i = j;
  }
  return sale;
}
// ── Hasta aquí ──────────────────────────────────────────────────────────────

function letrasNuevas(): string {
  const uno = new Uint8Array(1);
  let s = "";
  while (s.length < AZAR) { crypto.getRandomValues(uno); if (uno[0] < 248) s += LETRAS[uno[0] % 31]; }
  return s;
}
const escrito = (s: string) => s.match(/.{3}/g)!.join("-");
function leerCodigo(s: string): string {
  const c = s.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (c.length !== AZAR + HUELLA || [...c].some((x) => !LETRAS.includes(x))) throw new Mala("codigo_malo");
  return c;
}
/** Cada renglón con su tipo. Los vacíos se quitan, pero nunca corren los tipos. */
function juntar(p: PedidoRepartir): Uno[] {
  const r = renglones(p.lista), l = r.filter(Boolean), tr = renglones(p.tipos), t = tr.filter(Boolean);
  if (!l.length) throw new Mala("vacio");
  conTope(l.length);
  const uno = (nombre: string, tipo: string) => ({ nombre, tipo, k: igualar(tipo) });
  if (!t.length) return l.map((x) => uno(x, ""));
  if (tr.length === t.length && t.length === l.length) return l.map((x, i) => uno(x, t[i]));
  if (r.length !== tr.length) throw new Mala("faltan_tipos", { A: l.length, B: t.length });
  const mal = r.findIndex((x, i) => !x !== !tr[i]);
  if (mal >= 0) throw new Mala("tipo_vacio", { N: mal + 1 });
  return r.flatMap((x, i) => (x ? [uno(x, tr[i])] : []));
}
function unir(l: Uno[]): { sinRepetir: Uno[]; repetidos: string[] } {
  const ya = new Map<string, Uno>(), repetidos = new Set<string>();
  // Se queda siempre la misma forma de escribirlo, en cualquier orden que venga la lista.
  for (const x of ordenar(l)) { const k = igualar(x.nombre); if (ya.has(k)) repetidos.add(ya.get(k)!.nombre); else ya.set(k, x); }
  return { sinRepetir: [...ya.values()], repetidos: [...repetidos] };
}
export interface Previa { personas: number; repetidos: string[]; /** 0: todavía no se puede. */ grupos: number; /** Cuántos grupos quedan de ese tamaño. */ tamanos: { gente: number; grupos: number }[]; /** Grupos de una sola persona. */ solos: number }
const cuantosGrupos = (personas: number, p: PedidoRepartir) => (p.por === "grupos" ? p.n : Math.ceil(personas / p.n));
/** Cómo va a quedar, antes de repartir. */
export function previa(p: PedidoRepartir): Previa | null {
  let l: Uno[];
  try { l = juntar({ ...p, tipos: "" }); } catch (e) { if (e instanceof Mala) return null; throw e; }
  const { sinRepetir, repetidos } = unir(l), personas = p.repetidos === "una" ? sinRepetir.length : l.length, g = cuantosGrupos(personas, p), va = g >= 2 && g <= personas;
  const menos = va ? Math.floor(personas / g) : 0, mas = va ? personas % g : 0;
  return { personas, repetidos, grupos: va ? g : 0, tamanos: [{ gente: menos + 1, grupos: mas }, { gente: menos, grupos: va ? g - mas : 0 }].filter((x) => x.grupos), solos: menos === 1 ? g - mas : 0 };
}
export function repartir(p: PedidoRepartir): HechoRepartir {
  let l = juntar(p);
  const { sinRepetir, repetidos } = unir(l);
  if (repetidos.length && !p.repetidos) throw new Mala("repetidos");
  if (p.repetidos === "una") l = sinRepetir;
  const g = cuantosGrupos(l.length, p);
  if (!Number.isInteger(p.n) || g > l.length) throw new Mala("grupos_de_mas", { A: l.length, B: g || 0 });
  if (g < 2) throw new Mala("un_grupo", { N: l.length });
  const dado = p.codigo.trim() ? leerCodigo(p.codigo) : "", letras = dado.slice(0, AZAR) || letrasNuevas(), firma = huella(letras, l, g);
  if (dado && dado.slice(AZAR) !== firma) throw new Mala("codigo_otro");
  const grupos = repartirCon(letras, l, g);
  // Se vuelve a contar: nadie falta, nadie sobra, nadie está en dos grupos, y los tamaños son parejos.
  const quedan = new Map<Uno, number>(l.map((x) => [x, 1]));
  for (const x of grupos.flat()) { if (!quedan.delete(x)) throw new Error("alguien sobra"); }
  const t = grupos.map((x) => x.length);
  if (quedan.size || Math.max(...t) - Math.min(...t) > 1) throw new Error("alguien falta");
  return { accion: "repartir", codigo: escrito(letras + firma), total: l.length, grupos: grupos.map((x) => x.map(({ nombre, tipo }) => ({ nombre, tipo }))), conTipos: l.some((x) => x.k) };
}
