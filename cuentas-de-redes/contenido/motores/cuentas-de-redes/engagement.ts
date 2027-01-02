// contenido/motores/cuentas-de-redes/engagement.ts — Interacciones ÷ lo elegido × 100. Son interacciones, no personas: una misma persona puede
// dar me gusta y guardar. Comparar: todas las filas con el mismo divisor y con las mismas interacciones; lo que le falte a una no cuenta en ninguna.
import { cifra, copiable, di, estiloPara, falta, Lector, lista, par, type Sale } from "./comun";
import { DE_HISTORIA, FILAS, filaNueva, METRICAS, TIPOS, type DeEngagement, type Divisor, type Fila, type Problema, type Que, type Renglon } from "./datos";
import { B0, B100, compara, escribir, mas, type Fr, type Num } from "./numeros";
import type { Dice } from "./textos";

type Metrica = (typeof METRICAS)[number];
/** ¿La diferencia entre dos pudo ser casualidad del conteo? i: interacciones; b: lo que divide; v: cuánto puede variar ese conteo (`varia`). */
export const zeta = (i1: number, b1: number, i2: number, b2: number, v1 = i1, v2 = i2) => Math.abs(Math.log((i1 + 0.5) / b1 / ((i2 + 0.5) / b2))) / Math.sqrt((v1 + 0.5) / (i1 + 0.5) ** 2 + (v2 + 0.5) / (i2 + 0.5) ** 2);
export const esClara = (...x: Parameters<typeof zeta>) => zeta(...x) >= 2;
/** Quien guarda casi siempre también dio me gusta: 355 interacciones no son 355 personas, y el conteo varía más de lo que parece. Se cuenta el peor
 *  caso, que siempre sean las mismas personas; en un perfil, también las mismas en cada publicación (`veces`). Con una sola interacción, no cambia nada. */
export const varia = (partes: number[], veces = 1) => veces * [...partes].sort((a, b) => b - a).reduce((a, x, k) => a + x * (2 * k + 1), 0);
/** La del medio. Con una cantidad par, la mitad entre las dos del medio. */
export function mediana(l: Fr[]): Fr {
  const o = [...l].sort(compara), k = o.length >> 1;
  if (o.length % 2) return o[k];
  const [n, d] = mas(o[k - 1], o[k]); return [n, d * BigInt(2)];
}
export const divisorDe = (d: DeEngagement): Divisor => (d.modo === "varias" && d.que === "perfiles" ? "seguidores" : d.divisor);

export function engagement(d: DeEngagement, t: Dice, lang: string): Sale { return d.modo === "una" ? una(d, t, lang) : varias(d, t, lang); }

function una(d: DeEngagement, t: Dice, lang: string): Sale {
  const casa = d.historia ? "story" : "post", v = d[casa], claves = d.historia ? DE_HISTORIA : METRICAS, L = new Lector(d.miles), T = t.engagement;
  const nombre = (k: string) => T.metricas[k as Metrica];
  if (![d.divisor, ...claves].some((k) => v[k].trim())) return falta([{ codigo: "vacio", ruta: `${casa}.${d.divisor}` }]);
  const base = L.lee(v[d.divisor], "cuenta", `${casa}.${d.divisor}`, T.divisores[d.divisor], { falta: true, algo: true });
  const leidas = claves.map((k) => ({ k, v: L.lee(v[k], "cuenta", `${casa}.${k}`, nombre(k)) })), hay = leidas.filter((x): x is { k: typeof x.k; v: Num } => !!x.v);
  if (!hay.length && !L.problemas.some((p) => p.codigo !== "falta_dato")) L.mal("sin_interacciones", `${casa}.${claves[0]}`);
  if (L.problemas.length) return falta(L.problemas);
  const e = estiloPara(lang, d.miles, [v[d.divisor], ...claves.map((k) => v[k])]), n = (x: Num) => escribir(x, e), suma = hay.reduce((a, x) => a + x.v.n, B0);
  const r = cifra([suma * B100, base!.n], 2, e), pct = di(t.pct, { N: r.s }), vacias = leidas.filter((x) => !v[x.k].trim()).map((x) => nombre(x.k).toLowerCase());
  const cuenta = [...(hay.length > 1 ? [`${hay.map((x) => n(x.v)).join(" + ")} = ${escribir({ n: suma, d: 0 }, e)}`] : []), `${escribir({ n: suma, d: 0 }, e)} ÷ ${n(base!)} × 100 ${r.igual} ${pct}`];
  const notas: string[] = [];
  if (suma > base!.n) notas.push(d.divisor === "seguidores" ? T.masDeCienSeguidores : d.divisor === "vistas" ? T.masDeCienVistas : T.masDeCien);
  if (vacias.length) notas.push(di(T.sinContar, { QUE: lista(vacias, lang) }));
  notas.push(T.esBueno);
  return { hecho: copiable({ grande: pct, frase: par(r.s === "1" ? 1 : 2, T.hubo[d.divisor], { N: r.s }), cuenta, notas }), problemas: [] };
}

interface Buena { f: Fila; i: number; nombre: string; base: Num; v: Partial<Record<Metrica, Num>> }
interface Medida extends Buena { suma: bigint; tasa: Fr; cuenta: string; pct: string }

function varias(d: DeEngagement, t: Dice, lang: string): Sale {
  const T = t.engagement, perfiles = d.que === "perfiles", div = divisorDe(d), casa = perfiles ? "perfiles" : "filas", filas = d[casa], claves: readonly Metrica[] = perfiles ? ["gusta", "comentarios"] : METRICAS;
  const P = new Lector(d.miles), N = perfiles ? P.lee(d.cuantas, "cuenta", "cuantas", T.cuantas, { falta: true, algo: true }) : { n: BigInt(1), d: 0 };
  const buenas: Buena[] = [], malas: { nombre: string; p: Problema }[] = [];
  filas.forEach((f, i) => {
    if (![f.nombre, f.tipo, f[div], ...claves.map((k) => f[k])].some((x) => x.trim())) return;
    const L = new Lector(d.miles), ruta = (k: string) => `${casa}.${i}.${k}`, nombre = f.nombre.trim() || di(perfiles ? T.perfilN : T.filaN, { N: i + 1 });
    if (d.que === "tipos" && !f.tipo) L.mal("falta_dato", ruta("tipo"), T.titTipo);
    const base = L.lee(f[div], "cuenta", ruta(div), T.divisores[div], { falta: true, algo: true }), v: Buena["v"] = {};
    for (const k of claves) { const x = L.lee(f[k], "cuenta", ruta(k), T.metricas[k]); if (x) v[k] = x; }
    if (!Object.keys(v).length && !L.problemas.length) L.mal("sin_interacciones", ruta(claves[0]));
    if (L.problemas.length) malas.push({ nombre, p: L.problemas[0] }); else buenas.push({ f, i, nombre, base: base!, v });
  });
  if (P.problemas.length) return falta(P.problemas);
  if (!buenas.length && !malas.length) return falta([{ codigo: "vacio", ruta: `${casa}.0.nombre` }]);
  if (buenas.length < 2) return falta(malas.length ? malas.map((m) => m.p) : [{ codigo: "pocas_filas", ruta: `${casa}.${filas.length > 1 ? 1 : 0}.nombre` }]);
  const comunes = claves.filter((k) => buenas.every((b) => b.v[k])), fuera = claves.filter((k) => !comunes.includes(k) && buenas.some((b) => b.v[k]));
  if (!comunes.length) return falta([{ codigo: "sin_comun", ruta: `${casa}.${buenas.find((b) => !b.v[fuera[0]])!.i}.${fuera[0]}` }]);

  const e = estiloPara(lang, d.miles, filas.flatMap((f) => [f[div], ...claves.map((k) => f[k])])), n = (x: Num) => escribir(x, e), pctDe = (x: Fr) => { const c = cifra(x, 2, e); return { ...c, s: di(t.pct, { N: c.s }) }; };
  const medidas: Medida[] = buenas.map((b) => {
    const suma = comunes.reduce((a, k) => a + b.v[k]!.n, B0), tasa: Fr = [suma * B100, b.base.n * N!.n], r = pctDe(tasa), partes = comunes.map((k) => n(b.v[k]!));
    return { ...b, suma, tasa, pct: r.s, cuenta: `${partes.length > 1 ? `(${partes.join(" + ")})` : partes[0]}${perfiles ? ` ÷ ${n(N!)}` : ""} ÷ ${n(b.base)} × 100 ${r.igual} ${r.s}` };
  }).sort((a, b) => compara(b.tasa, a.tasa) || a.i - b.i);
  const notas: string[] = [];
  if (malas.length) notas.push(di(T.noEntraron, { QUE: lista(malas.map((m) => m.nombre), lang) }));
  if (fuera.length) notas.push(di(perfiles ? T.faltaEnPerfil : T.faltaEnAlguna, { QUE: lista(fuera.map((k) => T.metricas[k].toLowerCase()), lang) }));
  if (d.sobran) notas.push(par(d.sobran, T.noCupieron, { T: FILAS }));
  const contadas = di(T.contamos, { QUE: lista(comunes.map((k) => T.metricas[k].toLowerCase()), lang) });
  if (d.que === "tipos") return porTipos(medidas, t, contadas, notas, pctDe);

  const renglones: Renglon[] = medidas.map((m, k) => {
    const s = medidas[k + 1], b = (x: Medida) => Number(x.base.n * N!.n), v = (x: Medida) => varia(comunes.map((c) => Number(x.v[c]!.n)), Number(N!.n)), clara = !!s && compara(m.tasa, s.tasa) !== 0 && esClara(Number(m.suma), b(m), Number(s.suma), b(s), v(m), v(s));
    return { titulo: m.nombre, valor: m.pct, cuenta: m.cuenta, sigue: s && { clara, dice: clara ? T.clara : T.empatadas } };
  });
  const [a, b] = medidas, si = renglones[0].sigue!.clara;
  notas.push(si ? T.claraNota : T.empateNota);
  const h = copiable({ grande: a.pct, frase: di((perfiles ? T.ganaPerfil : T.gana)[si ? 0 : 1], { A: a.nombre, B: b.nombre }), cuenta: [di(T.seDivide[div]) + " " + contadas], notas, lista: renglones },
    renglones.flatMap((r, k) => [`${k + 1}. ${r.titulo}: ${r.cuenta}`, ...(r.sigue ? [`   (${r.sigue.dice})`] : [])]));
  return { hecho: h, problemas: [] };
}

/** La publicación del medio de cada tipo, y si el primero sigue primero al quitar cualquiera, una por una. */
function porTipos(medidas: Medida[], t: Dice, contadas: string, notas: string[], pctDe: (x: Fr) => { s: string }): Sale {
  const T = t.engagement, hay = TIPOS.filter((k) => medidas.some((m) => m.f.tipo === k));
  if (hay.length < 2) return falta([{ codigo: "pocas_filas", ruta: `filas.${medidas.at(-1)!.i}.tipo` }]);
  const orden = (l: Medida[]) => hay.flatMap((k) => { const x = l.filter((m) => m.f.tipo === k); return x.length ? [{ k, n: x.length, m: mediana(x.map((y) => y.tasa)) }] : []; }).sort((a, b) => compara(b.m, a.m));
  const primero = (l: Medida[]) => { const o = orden(l); return o.length > 1 && compara(o[0].m, o[1].m) === 0 ? null : o[0].k; };
  const o = orden(medidas), va = primero(medidas), firme = !!va && medidas.every((m) => primero(medidas.filter((x) => x !== m)) === va), pocas = o.some((x) => x.n < 5);
  const renglones: Renglon[] = o.map((x) => ({ titulo: T.tipos[x.k], valor: pctDe(x.m).s, cuenta: par(x.n, T.deTantas) + (x.n < 5 ? ` · ${T.pocas}` : "") }));
  const frase = di(!firme ? T.tipoNoSabe : pocas ? T.tipoPocas : T.tipoFirme, { A: T.tipos[o[0].k] });
  return { hecho: copiable({ grande: renglones[0].valor, frase, cuenta: [T.medio + " " + contadas], notas: [...notas, T.tipoNota], lista: renglones, detalle: medidas.map((m) => `${T.tipos[m.f.tipo as (typeof TIPOS)[number]]} · ${m.nombre}: ${m.cuenta}`) },
    renglones.map((r, k) => `${k + 1}. ${r.titulo}: ${r.valor} (${r.cuenta})`)), problemas: [] };
}

// ───────── Pegar desde Excel ─────────
/** Las celdas: separadas por tabulador, o por punto y coma si no hay ninguno, o por comas (un CSV abierto como texto). Una celda entre comillas puede traer saltos de línea. */
export function celdas(s: string): string[][] {
  const sep = s.includes("\t") ? "\t" : s.includes(";") || (s.trim().split("\n")[0].match(/,/g)?.length ?? 0) < 2 ? ";" : ",", filas: string[][] = [[]];
  let x = "", dentro = false;
  const t = s.replace(/\r\n?/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) { if (c === '"') { if (t[i + 1] === '"') { x += c; i++; } else dentro = false; } else x += c; }
    else if (c === '"' && !x && t.indexOf('"', i + 1) > 0) dentro = true;
    else if (c === sep || c === "\n") { filas.at(-1)!.push(x.replace(/\s+/g, " ").trim()); x = ""; if (c === "\n") filas.push([]); }
    else x += c;
  }
  filas.at(-1)!.push(x.replace(/\s+/g, " ").trim());
  return filas.filter((f) => f.some(Boolean));
}
/** Columnas de lo que se descarga de Meta que se parecen a otra y no lo son: «Comentario de datos», «Identificador de la publicación», «Hora de publicación». */
const OTRAS = /\bid\b|identificador|comentario de datos|data comment|^hora|^fecha|time$|^date|enlace|link/i, DE_CUENTA = /cuenta|account|usuario|username|perfil|profile/i;
type Columna = "nombre" | "tipo" | Divisor | Metrica;
const TITULOS: [Columna, RegExp][] = [["tipo", /tipo|type|formato|format/i], ["alcance", /alcan|reach|personas/i], ["vistas", /visualiz|view|vistas|reproduc|impres|plays/i], ["seguidores", /seguidor|follower/i], ["comentarios", /coment|comment|respuest|repl/i], ["compartidos", /compart|share/i], ["guardados", /guard|save/i], ["gusta", /me gusta|like|reacci|reaction/i], ["nombre", /nombre|publica|t[ií]tulo|name|title|post|caption|descrip|perfil|profile|cuenta|account|usuario|username/i]];
const CUAL: [string, RegExp][] = [["reel", /reel/i], ["carrusel", /carr|carou|album|álbum/i], ["historia", /histor|stor(y|ies)/i], ["foto", /foto|photo|imag/i], ["video", /v[ií]deo|tiktok|short/i]];
export const columnasDe = (que: Que, div: Divisor): Columna[] => (que === "perfiles" ? ["nombre", "seguidores", "gusta", "comentarios"] : ["nombre", ...(que === "tipos" ? ["tipo" as const] : []), div, ...METRICAS]);
/** Con títulos en la primera fila, cada columna va a su lugar; sin ellos, en el orden de las casillas. */
export function deExcel(s: string, que: Que, div: Divisor): Fila[] {
  const c = celdas(s); if (!c.length) return [];
  let orden: (Columna | null)[] = columnasDe(que, div);
  if (!c[0].slice(1).some((x) => /^\D{0,4}\d/.test(x))) {
    // El nombre de la cuenta es el mismo en todas las publicaciones: solo sirve si no hay otro.
    const otroNombre = que !== "perfiles" && c[0].some((x) => !OTRAS.test(x) && !DE_CUENTA.test(x) && TITULOS.find(([, re]) => re.test(x))?.[0] === "nombre");
    const ya = new Set<Columna>(), m = c[0].map((x) => { const k = OTRAS.test(x) ? null : TITULOS.find(([k, re]) => !ya.has(k) && re.test(x) && !(k === "nombre" && otroNombre && DE_CUENTA.test(x)))?.[0] ?? null; if (k) ya.add(k); return k; });
    if (ya.size > 1) { orden = m; c.shift(); } else if (c.length > 1 && c[0].length > 1) c.shift();
  }
  return c.map((f) => { const x = filaNueva(); f.forEach((v, i) => { const k = orden[i]; if (!k) return; x[k] = k === "tipo" ? CUAL.find(([, re]) => re.test(v))?.[0] ?? "" : v.slice(0, k === "nombre" ? 80 : 200); }); return x; });
}
/** Las pegadas ocupan el lugar de las vacías. */
export function conPegadas(antes: Fila[], nuevas: Fila[]): { filas: Fila[]; sobran: number } {
  const todas = [...antes.filter((f) => Object.entries(f).some(([k, v]) => k !== "id" && v)), ...nuevas], filas = todas.slice(0, FILAS);
  while (filas.length < 2) filas.push(filaNueva());
  return { filas, sobran: todas.length - Math.min(FILAS, todas.length) };
}
