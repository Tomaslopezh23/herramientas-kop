// contenido/motores/cuentas-de-estudio/publico.ts — Quién se repite entre varias listas de personas y en qué orden suman más gente nueva.
import { Mala, conTope, limpiar, sinVacios } from "./listas";

export const GRUPOS = { min: 2, max: 6 };
/** Un nombre más largo que esto parece un comentario. */
const LARGO = 40;
export interface PedidoPublico { accion: "publico"; grupos: { nombre: string; lista: string }[] }
export interface HechoPublico {
  accion: "publico"; nombres: string[]; /** Cuántas personas tiene cada grupo. */ cuantas: number[]; /** Los que se dejaron sin nadie. */ vacios: string[];
  distintas: number; repetidas: { persona: string; en: number[] }[]; /** Cuántas están solo en cada grupo. */ solo: number[];
  pares: { a: number; b: number; n: number }[]; orden: { grupo: number; suma: number; van: number }[];
}
const sinArroba = (s: string) => limpiar(s.replace(/^@+/, ""));
const igual = (s: string) => s.toLowerCase().replace(/\s+/g, " ");
/** Varios nombres en un renglón, o varias columnas de Excel: «ana 12» y «ana 5» contarían como dos personas. */
function juntos(lista: string): string | null {
  const l = lista.split(/[\r\n]+/).map((x) => x.trim()).filter(Boolean);
  const x = l.find((x) => x.includes("\t") || /[,;].*[,;]/.test(x)) ?? (l.length === 1 && /[,;]/.test(l[0]) ? l[0] : null);
  return x && limpiar(x);
}
/** Las personas de una lista, sin repetir, y el primer renglón que parece un comentario o que trae más de un dato. */
export function personas(lista: string): { gente: Map<string, string>; renglones: number; comentario: string | null; juntos: string | null } {
  const l = sinVacios(lista).map(sinArroba).filter(Boolean), gente = new Map<string, string>();
  for (const x of l) if (!gente.has(igual(x))) gente.set(igual(x), x);
  return { gente, renglones: l.length, comentario: l.find((x) => [...x].length > LARGO) ?? null, juntos: juntos(lista) };
}
export function publico(p: PedidoPublico): HechoPublico {
  const todos = p.grupos.slice(0, GRUPOS.max).map((g) => ({ nombre: limpiar(g.nombre), ...personas(g.lista) }));
  todos.forEach((g) => conTope(g.renglones));
  const van = todos.filter((g) => g.gente.size);
  if (!van.length) throw new Mala("vacio");
  if (van.length < GRUPOS.min) throw new Mala("un_solo_grupo");
  const donde = new Map<string, { persona: string; en: number[] }>();
  van.forEach((g, i) => g.gente.forEach((persona, k) => { const ya = donde.get(k); if (ya) ya.en.push(i); else donde.set(k, { persona, en: [i] }); }));
  const solo = van.map(() => 0), pares: HechoPublico["pares"] = [], repetidas: HechoPublico["repetidas"] = [];
  donde.forEach((x) => { if (x.en.length > 1) repetidas.push(x); else solo[x.en[0]]++; });
  repetidas.sort((a, b) => b.en.length - a.en.length);
  for (let a = 0; a < van.length; a++) for (let b = a + 1; b < van.length; b++) pares.push({ a, b, n: [...van[a].gente.keys()].filter((k) => van[b].gente.has(k)).length });
  // Primero el más grande; después, el que más gente nueva agrega. En un empate, el que se escribió primero.
  const orden: HechoPublico["orden"] = [], ya = new Set<string>(), faltan = van.map((_, i) => i);
  while (faltan.length) {
    let mejor = faltan[0], suma = -1;
    for (const i of faltan) { let n = 0; van[i].gente.forEach((_, k) => { if (!ya.has(k)) n++; }); if (n > suma) { suma = n; mejor = i; } }
    van[mejor].gente.forEach((_, k) => ya.add(k));
    faltan.splice(faltan.indexOf(mejor), 1);
    orden.push({ grupo: mejor, suma, van: ya.size });
  }
  if (solo.reduce((a, b) => a + b, 0) + repetidas.length !== donde.size || ya.size !== donde.size) throw new Error("las cuentas no cuadran");
  return { accion: "publico", nombres: van.map((g) => g.nombre), cuantas: van.map((g) => g.gente.size), vacios: todos.filter((g) => !g.gente.size).map((g) => g.nombre), distintas: donde.size, repetidas, solo, pares, orden };
}
