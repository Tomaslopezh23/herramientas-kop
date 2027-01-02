// contenido/motores/cuentas-de-precio/combos.ts — Cuántos combos salen con lo que hay (accion «combos»). Las cantidades son enteras.
// Cada producto tiene su número (`id`): dos combos que llevan el mismo gastan de la misma cuenta.
import { centavos, de, leer, mas, menos, por, type CodigoNumero, type Fr } from "./numeros";

export const TOPES = { productos: 20, combos: 6, lleva: 999 };
export interface Cosa { id: number; nombre: string; hay: string; apartados: string; precio: string; costo: string }
export interface Combo { id: number; nombre: string; /** id del producto → cuántos lleva. */ lleva: Record<string, number>; precio: string; ofrece: string }
export interface Combos { cosas: Cosa[]; combos: Combo[]; simbolo: string }
let ultimo = 0;
const nuevoId = () => (ultimo = Math.max(ultimo + 1, Date.now()));
export const cosaNueva = (x: Partial<Cosa> = {}): Cosa => ({ id: nuevoId(), nombre: "", hay: "", apartados: "0", precio: "", costo: "", ...x });
export const comboNuevo = (x: Partial<Combo> = {}): Combo => ({ id: nuevoId(), nombre: "", lleva: {}, precio: "", ofrece: "", ...x });
export const combosNuevos = (): Combos => ({ cosas: [cosaNueva()], combos: [comboNuevo()], simbolo: "" });

export type Falta = CodigoNumero | "vacio";
const entero = (s: string): { n: number | null; no?: Falta } => { const l = leer(s, "entero"); return l.que === "bien" ? { n: Number(l.v.a) } : { n: null, no: l.que === "vacio" ? "vacio" : l.codigo }; };
const plata = (s: string): { v: Fr | null; mal?: CodigoNumero } => { const l = leer(s, "plata"); return l.que === "bien" ? { v: l.v } : { v: null, mal: l.que === "mal" ? l.codigo : undefined }; };
const igual = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();

export interface DeCosa {
  id: number; /** Ni nombre ni cantidad, y ningún combo lo lleva: no cuenta. */ blanca: boolean;
  hay: number | null; apartados: number | null; noHay?: Falta; noApartados?: Falta; malPrecio?: CodigoNumero; malCosto?: CodigoNumero;
  libres: number | null; /** Hay más apartados que existencias: cuántos faltan ya. */ debe: number;
  /** Otro producto se llama igual. */
  repetido: boolean;
  /** Lo que gastan los combos que se van a ofrecer. */
  usa: number; sobra: number | null; falta: number;
}
export interface DeCombo {
  id: number; vacio: boolean; repetido: boolean;
  /** Cuántos salen si solo se vende este. Null: falta un dato de estos productos. */
  solo: number | null; faltaDe: number[]; /** Lo que se acaba primero. */ primero: number[];
  /** Usa algo que también lleva otro combo. */
  comparte: boolean;
  ofrece: number | null; noOfrece?: Falta;
  malPrecio?: CodigoNumero; separado: bigint | null; ahorra: bigint | null; cuesta: bigint | null; gana: bigint | null; conPrecio: boolean; sinPrecio: number[]; sinCosto: number[];
}
export interface CuentaCombos {
  cosas: DeCosa[]; combos: DeCombo[];
  /** Dos o más combos usan lo mismo: los números de cada uno no se suman. */
  comparten: boolean; /** Los productos que comparten. */ comunes: number[];
  /** Se sabe cuántos se van a ofrecer de cada combo y qué queda. */
  completo: boolean; alcanza: boolean;
}

export function contarCombos(s: Combos): CuentaCombos {
  const lleva = (c: Combo, id: number) => c.lleva[id] ?? 0, llevan = (id: number) => s.combos.filter((c) => lleva(c, id) > 0).length;
  const nombres = (l: { nombre: string }[]) => { const m = new Map<string, number>(); l.forEach((x) => { const n = igual(x.nombre); if (n) m.set(n, (m.get(n) ?? 0) + 1); }); return (x: { nombre: string }) => (m.get(igual(x.nombre)) ?? 0) > 1; };
  const repiteCosa = nombres(s.cosas), repiteCombo = nombres(s.combos), plataDe = new Map(s.cosas.map((x) => [x.id, { precio: plata(x.precio), costo: plata(x.costo) }]));
  const cosas = s.cosas.map((x): DeCosa => {
    const h = entero(x.hay), a = entero(x.apartados), p = plataDe.get(x.id)!, libres = h.n === null || a.n === null ? null : Math.max(0, h.n - a.n);
    return { id: x.id, blanca: !x.nombre.trim() && !x.hay.trim() && !llevan(x.id), hay: h.n, apartados: a.n, noHay: h.no, noApartados: a.no, malPrecio: p.precio.mal, malCosto: p.costo.mal, libres, debe: h.n !== null && a.n !== null ? Math.max(0, a.n - h.n) : 0, repetido: repiteCosa(x), usa: 0, sobra: null, falta: 0 };
  });
  const de_ = new Map(cosas.map((x) => [x.id, x])), comunes = s.cosas.filter((x) => llevan(x.id) > 1).map((x) => x.id);
  const combos = s.combos.map((c): DeCombo => {
    const suyas = s.cosas.filter((x) => lleva(c, x.id) > 0).map((x) => x.id), faltaDe = suyas.filter((id) => de_.get(id)!.libres === null), vacio = !suyas.length;
    const salen = (id: number) => Math.floor(de_.get(id)!.libres! / lleva(c, id)), solo = vacio || faltaDe.length ? null : Math.min(...suyas.map(salen)), o = entero(c.ofrece);
    const pr = plata(c.precio), suma = (k: "precio" | "costo") => mas(...suyas.map((id) => por(plataDe.get(id)![k].v!, de(lleva(c, id))))), sin = (k: "precio" | "costo") => suyas.filter((id) => !plataDe.get(id)![k].v);
    const sinPrecio = sin("precio"), sinCosto = sin("costo"), sep = vacio || sinPrecio.length ? null : suma("precio"), cos = vacio || sinCosto.length ? null : suma("costo"), cen = (x: Fr | null) => x && centavos(x);
    return {
      id: c.id, vacio, repetido: repiteCombo(c), solo, faltaDe, primero: solo === null ? [] : suyas.filter((id) => salen(id) === solo), comparte: suyas.some((id) => comunes.includes(id)), ofrece: o.n, noOfrece: o.no,
      malPrecio: pr.mal, conPrecio: !!pr.v, separado: cen(sep), ahorra: pr.v && sep ? cen(menos(sep, pr.v)) : null, cuesta: cen(cos), gana: pr.v && cos ? cen(menos(pr.v, cos)) : null, sinPrecio, sinCosto,
    };
  });
  const comparten = comunes.length > 0, cuentan = combos.filter((c) => !c.vacio);
  const completo = cuentan.length > 0 && cuentan.every((c) => c.solo !== null && (!comparten || c.ofrece !== null));
  if (completo) for (const x of cosas) {
    x.usa = s.combos.reduce((n, c, i) => n + (combos[i].vacio ? 0 : (comparten ? combos[i].ofrece! : combos[i].solo!) * lleva(c, x.id)), 0);
    if (x.libres !== null) { x.sobra = Math.max(0, x.libres - x.usa); x.falta = Math.max(0, x.usa - x.libres); }
  }
  return { cosas, combos, comparten, comunes, completo, alcanza: completo && cosas.every((x) => !x.falta) };
}
/** Cuántos se ofrecen de cada combo (los vacíos no cuentan). */
export const ofrecidos = (k: CuentaCombos) => k.combos.map((c) => (c.vacio || !k.completo ? null : k.comparten ? c.ofrece : c.solo));

/** Uno de cada combo por turnos, en el orden de la lista, hasta que ya no cabe ninguno. Las vueltas completas se dan todas de una vez.
 *  Null si a algún combo le falta un dato. */
export function repartir(s: Combos): (number | null)[] | null {
  const k = contarCombos(s), lleva = s.combos.map((c) => s.cosas.map((x) => c.lleva[x.id] ?? 0)), libres = k.cosas.map((x) => x.libres ?? 0), r = k.combos.map((c) => (c.vacio ? null : 0));
  if (k.combos.every((c) => c.vacio) || k.combos.some((c) => !c.vacio && c.solo === null)) return null;
  const cabe = (i: number) => lleva[i].every((n, j) => n <= libres[j]), agrega = (i: number, n: number) => { r[i]! += n; lleva[i].forEach((x, j) => { libres[j] -= x * n; }); };
  for (;;) {
    const van = k.combos.map((_, i) => i).filter((i) => r[i] !== null && cabe(i));
    if (!van.length) return r;
    const vueltas = Math.min(...libres.map((l, j) => { const n = van.reduce((x, i) => x + lleva[i][j], 0); return n ? Math.floor(l / n) : Infinity; }));
    if (vueltas > 0) van.forEach((i) => agrega(i, vueltas)); else van.forEach((i) => { if (cabe(i)) agrega(i, 1); });
  }
}
/** Los combos que llevan ese producto. */
export const llevanEse = (s: Combos, id: number) => s.combos.filter((c) => (c.lleva[id] ?? 0) > 0);
export const sinCosa = (s: Combos, id: number): Combos => ({ ...s, cosas: s.cosas.filter((x) => x.id !== id), combos: s.combos.map((c) => { const { [id]: _, ...lleva } = c.lleva; void _; return { ...c, lleva }; }) });
export const hayCombos = (s: Combos | null) => !!s && (s.cosas.length > 1 || s.combos.length > 1 || s.cosas.some((x) => x.nombre.trim() || x.hay.trim() || x.precio.trim() || x.costo.trim()) || s.combos.some((c) => c.nombre.trim() || c.precio.trim() || Object.keys(c.lleva).length));
