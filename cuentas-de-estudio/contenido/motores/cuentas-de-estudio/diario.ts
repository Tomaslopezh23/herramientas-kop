// contenido/motores/cuentas-de-estudio/diario.ts — El diario de lo que muestra Instagram: lo marca la persona, aquí se cuenta y se guarda solo en este navegador.
import { Mala, igualar, limpiar } from "./listas";

export const META = 20, DESDE = 10, TEMAS_MAX = 12, NOMBRE_MAX = 30;
export const YA = ["amigos", "humor", "noticias", "deportes", "comida", "belleza", "compras", "musica", "viajes", "mascotas"] as const;
export type Ya = (typeof YA)[number];
/** Lo que no es de ningún tema de la lista: sin él, habría que marcar algo que no es. */
export const OTRO = "otro";
export const QUIERE = ["mas", "igual", "menos"] as const, ORIGEN = ["sigo", "sugerida", "anuncio"] as const;
export type Quiere = (typeof QUIERE)[number];
export type Origen = (typeof ORIGEN)[number];
export interface Tema { /** Uno de YA, o «p1», «p2»… si lo escribió la persona. */ id: string; /** Solo los que escribió. */ nombre: string; quiere: Quiere }
export interface Marca { t: string; d: Origen }
export interface Dia { /** La del celular, «2027-01-02». Vacía hasta la primera marca. */ fecha: string; temas: Tema[]; marcas: Marca[] }
export type Paso = "temas" | "marcar" | "listo";
export interface Diario { paso: Paso; dia: Dia; /** Los días cerrados, del más viejo al más nuevo. */ dias: Dia[] }
const DIAS = 30;
export const nuevoDiario = (): Diario => ({ paso: "temas", dia: { fecha: "", temas: [], marcas: [] }, dias: [] });
export function hoy(d = new Date()): string { const dos = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; }
export const quiereDe = (dia: Dia, id: string): Quiere => dia.temas.find((x) => x.id === id)?.quiere ?? "igual";

/** Un tema escrito, si cabe y no está ya. `dichos`: cómo se llaman los de la lista corta. */
export function temaNuevo(dia: Dia, escrito: string, dichos: Record<string, string>): Tema | null {
  const nombre = [...limpiar(escrito)].slice(0, NOMBRE_MAX).join("").trim();
  if (!nombre) return null;
  if (dia.temas.length >= TEMAS_MAX) throw new Mala("muchos_temas", { N: TEMAS_MAX });
  if (dia.temas.some((x) => igualar(x.nombre || dichos[x.id]) === igualar(nombre))) throw new Mala("tema_repetido");
  const ya = YA.find((x) => igualar(dichos[x]) === igualar(nombre));
  if (ya) return { id: ya, nombre: "", quiere: "igual" };
  let n = 1;
  while (dia.temas.some((x) => x.id === `p${n}`)) n++;
  return { id: `p${n}`, nombre, quiere: "igual" };
}
export function revisarTemas(dia: Dia) {
  if (!dia.temas.length) throw new Mala("faltan_temas");
  if (dia.temas.every((x) => x.quiere === "igual")) throw new Mala("falta_querer");
}

export interface PedidoDiario { accion: "diario"; dia: Dia; anterior: Dia | null }
interface Cuenta { total: number; mas: number; menos: number; igual: number }
export interface HechoDiario extends Cuenta {
  accion: "diario"; fecha: string; temas: { id: string; nombre: string; quiere: Quiere; n: number }[]; /** Los que quiere más y no salieron. */ nunca: { id: string; nombre: string }[];
  origen: Record<Origen, number>; /** De dónde vino lo que quiere menos. */ origenMenos: Record<Origen, number>; sugerencia: Origen | null;
  antes: (Cuenta & { fecha: string; /** ¿Lo que quiere era distinto ese día? */ otroGusto: boolean; cambioMas: -1 | 0 | 1; cambioMenos: -1 | 0 | 1 }) | null;
}
function contar(d: Dia): Cuenta {
  const c = { total: d.marcas.length, mas: 0, menos: 0, igual: 0 };
  for (const m of d.marcas) c[quiereDe(d, m.t)]++;
  return c;
}
/**
 * ¿Subió o bajó? Solo si la diferencia es difícil de ver por casualidad: desde 7 entre dos días de 20, desde 5 entre dos de 10. Con días de
 * distinto tamaño se comparan las proporciones, y cuanto más corto es un día, más se pide. Si nada cambió, cada renglón dice que sí, cuando mucho,
 * 4,2 de cada 100 veces, con cualquier par de días de 10 a 20 (prueba.mjs lo cuenta exacto). Con 1 en vez de 6/5, dos días de 12 pasan de 6.
 */
function cambio(a: number, de: number, b: number, otro: number): -1 | 0 | 1 {
  const d = a * otro - b * de;
  return 5 * d * d > 6 * de * otro * (de + otro) ? (d > 0 ? 1 : -1) : 0;
}
/** Un tema escrito se reconoce por su nombre: el «p1» de un día puede ser el «p2» del otro. */
const gustos = (d: Dia) => d.temas.filter((x) => x.quiere !== "igual").map((x) => `${igualar(x.nombre) || x.id}:${x.quiere}`).sort().join("|");
export function diario({ dia, anterior }: PedidoDiario): HechoDiario {
  if (dia.marcas.length < DESDE) throw new Mala("faltan_marcas", { N: DESDE });
  const c = contar(dia), n = new Map<string, number>(), cero = () => ({ sigo: 0, sugerida: 0, anuncio: 0 }), origen = cero(), origenMenos = cero();
  for (const m of dia.marcas) { n.set(m.t, (n.get(m.t) ?? 0) + 1); origen[m.d]++; if (quiereDe(dia, m.t) === "menos") origenMenos[m.d]++; }
  const todos = [...dia.temas, { id: OTRO, nombre: "", quiere: "igual" as Quiere }].map((x) => ({ ...x, n: n.get(x.id) ?? 0 }));
  const temas = todos.filter((x) => x.n).sort((a, b) => b.n - a.n);
  if (temas.reduce((s, x) => s + x.n, 0) !== c.total) throw new Error("las marcas no cuadran");
  const sugerencia = c.menos ? (["sugerida", "sigo", "anuncio"] as const).reduce((a, b) => (origenMenos[b] > origenMenos[a] ? b : a)) : null;
  const a = anterior && anterior.marcas.length >= DESDE ? contar(anterior) : null;
  return {
    accion: "diario", fecha: dia.fecha, ...c, temas, nunca: todos.filter((x) => x.quiere === "mas" && !x.n).map(({ id, nombre }) => ({ id, nombre })), origen, origenMenos, sugerencia,
    antes: a && { ...a, fecha: anterior!.fecha, otroGusto: gustos(anterior!) !== gustos(dia), cambioMas: cambio(c.mas, c.total, a.mas, a.total), cambioMenos: cambio(c.menos, c.total, a.menos, a.total) },
  };
}

// ── Lo guardado ─────────────────────────────────────────────────────────────
export const LLAVE = "kop:que-me-muestra-instagram";
const objeto = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>, lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
function leerDia(v: unknown): Dia {
  const d = objeto(v), temas: Tema[] = [];
  for (const x of lista(d.temas).slice(0, TEMAS_MAX).map(objeto)) {
    const id = String(x.id), propio = /^p\d{1,3}$/.test(id), nombre = propio && typeof x.nombre === "string" ? [...limpiar(x.nombre)].slice(0, NOMBRE_MAX).join("") : "";
    if ((propio ? !nombre : !YA.includes(id as Ya)) || temas.some((t) => t.id === id)) continue;
    temas.push({ id, nombre, quiere: QUIERE.includes(x.quiere as Quiere) ? (x.quiere as Quiere) : "igual" });
  }
  const marcas = lista(d.marcas).slice(0, META).map(objeto).filter((m) => (m.t === OTRO || temas.some((t) => t.id === m.t)) && ORIGEN.includes(m.d as Origen)).map((m) => ({ t: m.t as string, d: m.d as Origen }));
  const f = typeof d.fecha === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d.fecha) ? d.fecha : "";
  return { fecha: marcas.length ? f || hoy() : "", temas, marcas };
}
/** Lo que había, revisado: cualquiera pudo cambiarlo. Null si no hay nada que sirva. */
export function leerDiario(): Diario | null {
  try {
    const d = objeto(JSON.parse(localStorage.getItem(LLAVE) ?? "null"));
    if (d.v !== 1) return null;
    const dia = leerDia(d.dia), dias = lista(d.dias).slice(-DIAS).map(leerDia).filter((x) => x.marcas.length >= DESDE), n = dia.marcas.length;
    if (!dia.temas.length && !dias.length) return null;
    const elige = dia.temas.some((x) => x.quiere !== "igual");
    return { paso: !elige ? "temas" : n >= META || (d.paso === "listo" && n >= DESDE) ? "listo" : d.paso === "marcar" || d.paso === "listo" ? "marcar" : "temas", dia, dias };
  } catch { return null; }
}
/** ¿Quedó guardado? Un navegador en privado o sin espacio puede no dejar: entonces no se promete. */
export function guardarDiario(d: Diario): boolean {
  try { const s = JSON.stringify({ v: 1, ...d, dias: d.dias.slice(-DIAS) }); localStorage.setItem(LLAVE, s); return localStorage.getItem(LLAVE) === s; } catch { return false; }
}
export function borrarDiario() { try { localStorage.removeItem(LLAVE); } catch { /* no dejó guardar: no hay nada que borrar */ } }
