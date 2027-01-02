// contenido/motores/documento-con-diseno/componer.ts — De lo escrito a las caras, y de las caras a las hojas. Todo en puntos (1/72 de
// pulgada); la historia, en píxeles. Lo que no cabe: primero baja la letra hasta su mínimo (MINIMOS) y después pasa a otra cara. El
// boletín es de una sola hoja: si no cabe, lo dice (sobrante()). Nada sale del borde ni se corta: lo revisa comprobar.ts con `docs`.
import { fallar } from "../../../src/lib/kop/fallo";
import { lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { rellenar } from "../../../src/lib/kop/archivos";
import { cifras, corrido, enOrden, hayAlgo, limpio, renglones, TOPES, type Accion, type Boletin, type Menu, type PorAccion, type Receta, type Reencuentro } from "./datos";
import { ALTO, altoDe, colocar, esRtl, MARGEN, mejor, paginar, parrafo, Pluma, poner, titulo, type Cara, type Familia, type Fila, type Raya } from "./letras";

export type NombreHoja = "carta" | "a4";
export type NombreColor = "negro" | "violeta" | "azul" | "verde" | "rojo" | "cafe";
export type Salida = "hoja" | "media" | "bolsillo" | "tarjeta" | "historia";
export interface EstiloHoja { hoja: NombreHoja; color: NombreColor; letra: Familia; grande: boolean; /** Menú: hoja, media o bolsillo. Receta: tarjeta, hoja o historia. */ sale: Salida }
/** Los letreros que pone la hoja, en el idioma de la página. */
export interface Letreros { ingredientes: string; preparacion: string; porciones: string; tiempo: string; nota: string; fechas: string; cuenta: string; llevar: string; llamar: string; para: string; recoge: string; hora: string; donde: string; suTelefono: string }
export interface Opciones<A extends Accion = Accion> { accion: A; datos: PorAccion[A]; estilo: EstiloHoja; letreros: Letreros; /** Los nombres de los archivos, sin la extensión. */ nombre: string }

export const HOJAS: Record<NombreHoja, [number, number]> = { carta: [612, 792], a4: [595.28, 841.89] };
/** La letra, el fondo de la historia. Oscuros todos: se leen impresos en gris. */
export const COLORES: Record<NombreColor, [string, string]> = { negro: ["#1b1b1f", "#f5f5f4"], violeta: ["#5b21b6", "#f6f2fe"], azul: ["#1e3a8a", "#eff4ff"], verde: ["#14532d", "#eef8f1"], rojo: ["#991b1b", "#fdf2f1"], cafe: ["#5b3413", "#fbf5ec"] };
/** La letra más chica y la más grande del texto, en puntos (la historia, en píxeles): [normal, grande]. Nada se imprime por debajo de la primera. */
export const MINIMOS = { menu: { hoja: [11, 14], media: [11, 13], bolsillo: [9, 11] }, receta: { tarjeta: [9, 11], hoja: [16, 18], historia: [36, 44] }, boletin: [16, 16], reencuentro: [16, 20] } as const;
const MAXIMOS = { menu: { hoja: [18, 22], media: [15, 18], bolsillo: [13, 15] }, receta: { tarjeta: [13, 15], hoja: [20, 24], historia: [52, 60] }, boletin: [16, 18], reencuentro: [18, 22] } as const;
/** La historia: lo que se deja libre arriba y abajo, donde van los botones. Guía nuestra. */
export const LIBRE = { arriba: 0.14, abajo: 0.2 };
const CM = 72 / 2.54;
export const TARJETA = [15 * CM, 10 * CM] as const;

export interface Puesto { c: Cara; x: number; y: number }
export interface Hoja { puestos: Puesto[]; cortes: Raya[] }
export type Aviso = { c: "sin_precio"; n: number } | { c: "sede_vacia" | "telefono_corto"; v: string } | { c: "muchas_caras"; n: number } | { c: "letra_bajo"; n: number };
export interface Plan {
  tipo: "pdf" | "jpg"; w: number; h: number; /** Píxeles por unidad. */ e: number; estilo: EstiloHoja; hojas: Hoja[]; caras: Cara[];
  /** Lo que tiene que decir cada sede o invitado, por campo: contra esto se compara lo dibujado. */ docs: Record<string, string>[];
  /** La letra del texto más chica que salió, y la menor permitida. */ tam: number; minimo: number;
  /** Caras por documento (la sede o el invitado que más lleva). */ porDoc: number; /** Por cuál lado se voltea; null si va por una cara. */ voltear: "largo" | "corto" | null;
  copias: number; conFoto: boolean; avisos: Aviso[];
}
/** Las medidas de una foto ya abierta. */
export type Medidas = (f: File) => { w: number; h: number };

/** Uno por medición: se suelta al terminar. */
function conPluma<T>(e: number, f: Familia, usar: (P: Pluma) => T): T {
  const c = lienzo(4, 4);
  try { return usar(new Pluma(c.getContext("2d") ?? fallar("no_se_pudo"), e, f)); } finally { soltarLienzo(c); }
}
const pasos = (a: number, b: number, salto = 1) => { const r: number[] = []; for (let t = a; t <= b + 0.001; t += salto) r.push(t); return r; };
const par = <T,>(l: readonly [T, T], grande: boolean) => l[grande ? 1 : 0];
const raya = (w: number, h: number, c: Raya["c"], antes = 0): Fila => ({ h, antes, pinta: (k, x, y) => k.rayas.push({ x, y, w, h, c }) });
const rayita = (w: number, antes: number): Fila => ({ h: 2, antes, pinta: (k, x, y) => k.rayas.push({ x: x + (w - 44) / 2, y, w: 44, h: 2, c: "color" }) });
/** El título de una parte, con su línea. */
const encabezado = (P: Pluma, k: string, s: string, w: number, t: number, antes: number): Fila[] => [
  ...parrafo(P, k, s, w, { t: t * 1.25, p: 700, c: "color", antes, aire: true, junto: true }), { ...raya(w, Math.max(0.8, t * 0.045), "color", t * 0.1), junto: true }, { h: t * 0.35, junto: true },
];
const LARGO = () => fallar("texto_largo");

// ── Menú ────────────────────────────────────────────────────────────────────
interface UnMenu { doc: Record<string, string>; arriba: [string, string][]; abajo: [string, string][]; secciones: { k: string; nombre: string; platos: { k: string; nombre: string; precio: string; detalle: string }[] }[] }
function losMenus(d: Menu, avisos: Aviso[]): UnMenu[] {
  const sedes = d.sedes.filter((s) => hayAlgo({ ...s, sin: [] })), una = (s?: Menu["sedes"][number]): UnMenu => {
    const doc: Record<string, string> = {}, va = (k: string, v: string, varias = false) => { const x = varias ? limpio(v) : corrido(v); if (x) doc[k] = x; return x; };
    const con = (l: [string, string, boolean?][]) => l.map(([k, v, n]) => [k, va(k, v, n)] as [string, string]).filter(([, v]) => v);
    return {
      doc,
      arriba: con([["nombre", d.nombre], ...(s ? [["sede", s.nombre], ["direccion", s.direccion]] as [string, string][] : [])]),
      secciones: d.secciones.map((q) => ({ q, platos: q.platos.filter((p) => corrido(p.nombre) && !s?.sin.includes(p.id)) })).filter((x) => x.platos.length).map(({ q, platos }) => ({
        k: `s${q.id}`, nombre: va(`s${q.id}`, q.nombre),
        platos: platos.map((p) => ({ k: `p${p.id}`, nombre: va(`p${p.id}`, p.nombre), precio: va(`p${p.id}.precio`, s?.precios[p.id]?.trim() ? s.precios[p.id] : p.precio), detalle: va(`p${p.id}.detalle`, p.detalle) })),
      })),
      abajo: con([...(s ? [["horario", s.horario], ["telefono", s.telefono]] as [string, string][] : []), ["pie", d.pie, true]]),
    };
  };
  const platos = d.secciones.flatMap((s) => s.platos);
  // Una sección con nombre y sin platos no sale: se dice.
  d.secciones.filter((s) => corrido(s.nombre) && !s.platos.some((p) => corrido(p.nombre))).forEach((s) => avisos.push({ c: "sede_vacia", v: corrido(s.nombre) }));
  if (platos.some((p) => !corrido(p.nombre) && (corrido(p.precio) || corrido(p.detalle)))) fallar("falta_plato");
  if (!platos.some((p) => corrido(p.nombre))) fallar("vacio");
  if (platos.length > TOPES.platos) fallar("muchos_platos");
  if (sedes.some((s) => !corrido(s.nombre))) fallar("falta_sede");
  if (!sedes.length) { const n = platos.filter((p) => corrido(p.nombre) && !corrido(p.precio)).length; if (n) avisos.push({ c: "sin_precio", n }); return [una()]; }
  const l = sedes.slice(0, TOPES.sedes).map((s) => ({ s, m: una(s) })), con = l.filter((x) => x.m.secciones.length);
  l.filter((x) => !x.m.secciones.length).forEach((x) => avisos.push({ c: "sede_vacia", v: corrido(x.s.nombre) }));
  if (!con.length) fallar("sin_platos");
  const sin = new Set(con.flatMap((x) => x.m.secciones.flatMap((q) => q.platos.filter((p) => !p.precio).map((p) => p.k)))).size;
  if (sin) avisos.push({ c: "sin_precio", n: sin });
  return con.map((x) => x.m);
}
function plato(P: Pluma, p: UnMenu["secciones"][number]["platos"][number], w: number, t: number, tDetalle: number, antes: number): Fila[] {
  const aire = t * 0.7, pw = p.precio ? P.ancho(p.precio, t, 700) : 0, al = pw > 0 && pw <= w * 0.5, wn = al ? w - pw - aire * 2 : w;
  const L = P.partir(p.nombre, t, 600, wn), r: Fila[] = L.map((s, i) => ({
    h: t * ALTO, junto: true, ...(i ? {} : { antes }),
    pinta: (c, x, y) => {
      poner(P, c, p.k, s, x, y, wn, { t, p: 600, rtl: esRtl(p.nombre) });
      if (!al || i < L.length - 1) return;
      const fin = c.textos[c.textos.length - 1], a = Math.max(x, fin.x + fin.w) + t * 0.35, b = x + w - pw - t * 0.35;
      if (b - a > t) c.rayas.push({ x: a, y: y + t * ((ALTO - 1) / 2 + 0.78), w: b - a, h: t * 0.08, c: "linea", puntos: true });
      poner(P, c, p.k + ".precio", p.precio, x, y, w, { t, p: 700, al: "der" });
    },
  }));
  if (pw && !al) r.push(...parrafo(P, p.k + ".precio", p.precio, w, { t, p: 700, al: "der", junto: true }));
  if (p.detalle) r.push(...parrafo(P, p.k + ".detalle", p.detalle, w, { t: tDetalle, c: "gris" }));
  r[r.length - 1] = { ...r[r.length - 1], junto: false };
  return r;
}
function carasMenu(P: Pluma, u: UnMenu, doc: number, sale: "hoja" | "media" | "bolsillo", [W, H]: readonly [number, number], grande: boolean) {
  const min = par(MINIMOS.menu[sale], grande), max = par(MAXIMOS.menu[sale], grande), w = sale === "hoja" ? W : sale === "media" ? H / 2 : W / 2, h = sale === "hoja" ? H : sale === "media" ? W : H / 2;
  const l = sale === "hoja" ? 42 : 30, b = sale === "hoja" ? 40 : 30, tope = { hoja: 36, media: 26, bolsillo: 21 }[sale];
  const con = (cols: number, t: number) => {
    const todo = w - l * 2, entre = 30, ancho = cols > 1 ? (todo - entre) / 2 : Math.min(todo, 430), cabW = cols > 1 ? todo : ancho, td = Math.max(min, Math.round(t * 0.86 * 2) / 2);
    const cab = u.arriba.flatMap(([k, s], i): Fila[] => (k === "direccion" ? parrafo(P, k, s, cabW, { t: td, c: "gris", al: "centro", antes: 2, junto: true }) : titulo(P, k, s, cabW, i ? Math.max(t * 1.3, tope * 0.6) : tope, t * 1.2, { c: i ? "tinta" : "color", al: "centro", p: i ? 700 : 800 })));
    if (cab.length) cab.push(rayita(cabW, t * 0.5));
    const pie = u.abajo.flatMap(([k, s]) => parrafo(P, k, s, cabW, { t: td, al: "centro" }));
    if (pie.length) pie.unshift({ ...raya(cabW, 0.8, "linea") }, { h: 5 });
    const filas = u.secciones.flatMap((s, i) => [...(s.nombre ? encabezado(P, s.k, s.nombre, ancho, t, i ? t * 1.1 : 0) : []), ...s.platos.flatMap((p, j) => plato(P, p, ancho, t, td, j ? t * 0.38 : s.nombre ? 0 : t * 1.1))]);
    const caras = paginar({ w, h, m: { t: b, b, l }, doc, cab, pie, grupos: [filas], cols, anchoCol: ancho, entre, aire: t * 1.6, baja: 60 }) ?? LARGO();
    return { caras, n: caras.length, t };
  };
  const una = mejor(pasos(min, max), (t) => con(1, t));
  if (sale !== "hoja") return una;
  const dos = mejor(pasos(min, max - 2), (t) => con(2, t));
  return dos.n < una.n || (dos.n === una.n && dos.t > una.t + 1) ? dos : una;
}

// ── Receta ──────────────────────────────────────────────────────────────────
/** La foto entera, lo más grande que quepa en ese lugar: nunca recortada. */
const enLugar = (m: { w: number; h: number }, w: number, h: number) => { const e = Math.min(w / m.w, h / m.h); return { w: m.w * e, h: m.h * e }; };
function carasReceta(P: Pluma, d: Receta, sale: "tarjeta" | "hoja" | "historia", [W, H]: readonly [number, number], grande: boolean, L: Letreros, medidas: Medidas) {
  const ing = renglones(d.ingredientes), pas = renglones(d.pasos, true), doc: Record<string, string> = {}, va = (k: string, v: string) => { if (v) doc[k] = v; return v; };
  if (!ing.length && !pas.length) fallar("vacio");
  const tit = va("titulo", corrido(d.titulo)), nota = va("nota", limpio(d.nota)), datos = ([["porciones", d.porciones, L.porciones], ["tiempo", d.tiempo, L.tiempo]] as const).map(([k, v, n]) => [k, corrido(v) && va(k, `${n}: ${corrido(v)}`)] as const).filter(([, v]) => v);
  ing.forEach((x, i) => va(`i${i}`, x.s));
  pas.forEach((x, i) => va(`n${i}`, x.s));
  const min = par(MINIMOS.receta[sale], grande), max = par(MAXIMOS.receta[sale], grande), [w, h] = sale === "tarjeta" ? TARJETA : sale === "historia" ? [1080, 1920] : [W, H];
  const m = sale === "tarjeta" ? { t: 17, b: 15, l: 20 } : sale === "historia" ? { t: Math.round(1920 * LIBRE.arriba), b: Math.round(1920 * LIBRE.abajo), l: 84 } : { t: 40, b: 40, l: 46 };
  const todo = w - m.l * 2, tope = { tarjeta: 21, hoja: 36, historia: 92 }[sale];
  const con = (t: number) => {
    const cab: Fila[] = [], punto = t * 0.24, dx = t * 1.05;
    if (tit) cab.push(...titulo(P, "titulo", tit, todo, tope, t * 1.2, { c: "color" }));
    if (datos.length) {
      const junto = datos.map(([, v]) => v), anchos = junto.map((v) => P.ancho(v, t, 600)), caben = anchos.reduce((a, b) => a + b, 0) + (junto.length - 1) * t * 1.6 <= todo;
      if (caben) cab.push({ h: t * ALTO, antes: t * 0.1, pinta: (c, x, y) => { let q = x; datos.forEach(([k, v], i) => { poner(P, c, k, v, q, y, anchos[i], { t, p: 600, c: "gris" }); q += anchos[i] + t * 1.6; }); } });
      else datos.forEach(([k, v]) => cab.push(...parrafo(P, k, v, todo, { t, p: 600, c: "gris" })));
    }
    if (cab.length) cab.push(raya(todo, sale === "historia" ? 3 : 1, "color", t * 0.3));
    const cabSig = tit ? [...parrafo(P, "", P.partir(tit, t, 700, todo)[0], todo, { t, p: 700, c: "color" }), raya(todo, sale === "historia" ? 2 : 0.8, "linea", t * 0.15)] : [];
    const libre = h - m.t - m.b - altoDe(cab) - 34, dosCol = sale === "tarjeta" && !d.foto && ing.length > 6, entre = 22;
    // La foto va al lado de los ingredientes (o de los pasos, si no hay). En la historia, arriba y centrada.
    let wl = todo, foto: Fila[] = [], alta = 0;
    if (d.foto && libre > 0) {
      const f = d.foto, q = medidas(f), arriba = sale === "historia", z = enLugar(q, todo * (arriba ? 1 : 0.4), Math.min(libre, arriba ? 560 : sale === "hoja" ? 250 : 1e9));
      if (arriba) foto = [{ h: z.h, pinta: (c, x, y) => c.fotos.push({ f, x: x + (todo - z.w) / 2, y, ...z }) }];
      else { wl = todo - z.w - t * 1.2; alta = z.h; foto = [{ h: 0, junto: true, pinta: (c, x, y) => c.fotos.push({ f, x: x + todo - z.w, y, ...z }) }]; }
    }
    const lado = (l: Fila[]): Fila[] => { const a = altoDe(l); return alta > a ? [...l, { h: alta - a }] : l; };
    const sub = (k: string, s: string, ww: number) => parrafo(P, k, s, ww, { t, p: 700, antes: t * 0.5, junto: true });
    const wi = dosCol ? (todo - entre) / 2 : wl, A: Fila[] = ing.length ? [...encabezado(P, "", L.ingredientes, wi, t, t), ...ing.flatMap((x, i) => {
      if (x.sub) return sub(`i${i}`, x.s, wi);
      const l = parrafo(P, `i${i}`, x.s, wi, { t, dx, antes: t * 0.14 }), pinta = l[0].pinta;
      l[0].pinta = (c, X, y) => { c.rayas.push({ x: X + t * 0.22, y: y + t * (ALTO / 2) - punto / 2 + t * 0.06, w: punto, h: punto, c: "color", redonda: true }); pinta?.(c, X, y); };
      return l;
    })] : [];
    let n = 0;
    const wp = ing.length ? todo : wl, cuantos = pas.filter((x) => !x.sub).length, num = P.ancho(`${cuantos}.`, t, 700) + t * 0.45, B: Fila[] = pas.length ? [...encabezado(P, "", L.preparacion, wp, t, t * 1.1), ...pas.flatMap((x, i) => {
      if (x.sub) return sub(`n${i}`, x.s, wp);
      const s = `${++n}.`, l = parrafo(P, `n${i}`, x.s, wp, { t, dx: num, antes: t * 0.34 }), pinta = l[0].pinta;
      l[0].pinta = (c, X, y) => { poner(P, c, "", s, X, y, num, { t, p: 700, c: "color" }); pinta?.(c, X, y); };
      return l;
    })] : [];
    const N: Fila[] = nota ? [...parrafo(P, "", L.nota, todo, { t, p: 700, c: "color", antes: t * 0.9, junto: true }), ...parrafo(P, "nota", nota, todo, { t })] : [];
    // Al lado de la foto, el primer título empieza a su misma altura.
    const primero = (ing.length ? A : B)[0];
    if (alta) { primero.antes = 0; primero.aire = false; }
    const a = ing.length ? lado(A) : A, b = ing.length ? B : lado(B);
    const grupos = sale === "tarjeta" && ing.length && pas.length ? [[...foto, ...a], [...b, ...N]] : [[...foto, ...a, ...b, ...N]];
    const uno = (g: Fila[][], cols: number, arr: Fila[], ww: number) => paginar({ w, h, m, doc: 0, cab: arr, cabSig, grupos: g, cols, anchoCol: ww, entre, sep: sale === "historia" ? 34 : 14, aire: t * 1.2, baja: sale === "historia" ? 200 : 0 }) ?? LARGO();
    const caras = dosCol ? [...uno([pas.length ? grupos[0] : [...A]], 2, cab, wi), ...(pas.length ? uno([grupos[1]], 1, cabSig, todo) : N.length ? uno([N], 1, cabSig, todo) : [])] : uno(grupos, 1, cab, todo);
    return { caras, n: caras.length, t };
  };
  return { ...mejor(pasos(min, max, sale === "historia" ? 2 : 1), con), doc };
}

// ── Boletín ─────────────────────────────────────────────────────────────────
function caraBoletin(P: Pluma, d: Boletin, [w, h]: readonly [number, number], t: number, altoFoto: number, L: Letreros, medidas: Medidas) {
  const m = { t: 34, b: 32, l: 38 }, todo = w - m.l * 2, doc: Record<string, string> = {}, va = (k: string, v: string) => { if (v) doc[k] = v; return v; };
  const nombre = va("nombre", corrido(d.nombre)), fecha = va("fecha", corrido(d.fecha)), cab: Fila[] = [];
  if (nombre) cab.push(...titulo(P, "nombre", nombre, todo, 38, t * 1.25, { c: "color", al: "centro" }));
  if (fecha) cab.push(...parrafo(P, "fecha", fecha, todo, { t, p: 600, al: "centro" }));
  if (cab.length) cab.push(raya(todo, 2, "color", 4));
  const filas: Fila[] = [];
  d.noticias.filter((x) => hayAlgo(x)).forEach((x, i) => {
    const tit = va(`t${i}`, corrido(x.titulo)), texto = va(`x${i}`, limpio(x.texto)), quien = corrido(x.quien) && va(`q${i}`, rellenar(L.cuenta, { NOMBRE: corrido(x.quien) }));
    const z = x.foto ? enLugar(medidas(x.foto), todo * 0.44, altoFoto) : null, angosto = z ? todo - z.w - 14 : todo, l: Fila[] = [];
    // Al lado de la foto el renglón es corto; debajo, otra vez entero.
    let y = 0;
    const suma = (k: string, s: string, tt: number, p: number, c: "tinta" | "gris") => { const y0 = y, g = parrafo(P, k, s, todo, { t: tt, p, c, anchoDe: (j) => (z && y0 + j * tt * ALTO < z.h + 9 ? angosto : todo) }); g.forEach((f) => { f.junto = true; }); l.push(...g); y += altoDe(g); };
    if (tit) suma(`t${i}`, tit, t * 1.25, 700, "tinta");
    if (texto) suma(`x${i}`, texto, t, 400, "tinta");
    if (quien) suma(`q${i}`, quien, t, 600, "gris");
    if (z && y < z.h + 3) l.push({ h: z.h + 3 - y });
    if (!l.length) return;
    const pinta = l[0].pinta;
    l[0] = { ...l[0], antes: t * 0.8, aire: true, pinta: (c, X, Y) => { if (z && x.foto) c.fotos.push({ f: x.foto, x: X + todo - z.w, y: Y + 3, ...z }); pinta?.(c, X, Y); } };
    l[l.length - 1] = { ...l[l.length - 1], junto: false };
    filas.push(...l);
  });
  const fechas = d.fechas.filter((x) => hayAlgo(x)).map((x, i) => ({ i, dia: va(`d${i}`, corrido(x.dia)), que: va(`f${i}`, corrido(x.que)) }));
  if (fechas.length) {
    filas.push(...encabezado(P, "", L.fechas, todo, t, t * 0.9));
    const col = Math.min(todo * 0.42, Math.max(...fechas.map((x) => P.ancho(x.dia, t, 700)))), dx = col ? col + t * 0.8 : 0;
    fechas.forEach((x) => filas.push(...enDos(parrafo(P, `d${x.i}`, x.dia, col || 1, { t, p: 700, c: "color" }), parrafo(P, `f${x.i}`, x.que, todo, { t, dx }), t, t * 0.1)));
  }
  const saludo = va("saludo", limpio(d.saludo));
  if (saludo) filas.push(...parrafo(P, "saludo", saludo, todo, { t, p: 600, c: "color", al: "centro", antes: t * 0.8, aire: true }));
  if (!filas.length) fallar("vacio");
  const caras = paginar({ w, h, m, doc: 0, cab, grupos: [filas], anchoCol: todo, aire: 26, baja: 30 }) ?? LARGO();
  return { caras, doc };
}
/** Dos columnas en la misma franja (la hora y lo que hay). */
function enDos(a: Fila[], b: Fila[], t: number, antes: number, extra: Partial<Fila> = {}): Fila[] {
  const n = Math.max(a.length, b.length), r: Fila[] = [];
  for (let i = 0; i < n; i++) r.push({ h: Math.max(a[i]?.h ?? 0, b[i]?.h ?? 0), antes: Math.max(i ? 0 : antes, b[i]?.antes ?? 0), ...(i ? {} : extra), junto: i < n - 1 && (n <= 7 || !!b[i]?.junto || !!a[i]?.junto), pinta: (c, x, y) => { a[i]?.pinta?.(c, x, y); b[i]?.pinta?.(c, x, y); } });
  return r.length ? r : [{ h: t * 0.2 }];
}
const ALTOS = [250, 210, 175, 145, 120, 95, 75];
function boletin(P: Pluma, d: Boletin, hoja: readonly [number, number], grande: boolean, L: Letreros, medidas: Medidas) {
  const fotos = d.noticias.some((x) => x.foto);
  for (let t: number = par(MAXIMOS.boletin, grande); t >= MINIMOS.boletin[0]; t--) for (const a of fotos ? ALTOS : [0]) { const r = caraBoletin(P, d, hoja, t, a, L, medidas); if (r.caras.length === 1) return { ...r, t }; }
  return null;
}
/** Cuántas palabras le sobran al boletín con la letra de 16 y las fotos chicas, y si sin fotos cabría. Solo después de «no_cabe». */
export function sobrante(o: Opciones<"boletin">, medidas: Medidas): { palabras: number; /** Ni sin texto: sobran noticias o fechas. */ ni: boolean; sinFotos: boolean } {
  return conPluma(300 / 72, o.estilo.letra, (P) => {
    const hoja = HOJAS[o.estilo.hoja], cabe = (d: Boletin) => { try { return caraBoletin(P, d, hoja, MINIMOS.boletin[0], ALTOS[ALTOS.length - 1], o.letreros, medidas).caras.length === 1; } catch (e) { return (e as Error).message === "vacio"; /* solo había texto: sin él no queda nada que no quepa */ } };
    const d = o.datos, l = d.noticias.map((x) => limpio(x.texto).split(/\s+/).filter(Boolean)), total = l.reduce((a, x) => a + x.length, 0);
    // Se le quita siempre a la más larga: así se acorta de verdad.
    const sin = (k: number): Boletin => { const n = l.map((x) => x.length); for (let i = 0; i < k; i++) n[n.indexOf(Math.max(...n))]--; return { ...d, noticias: d.noticias.map((x, i) => ({ ...x, texto: l[i].slice(0, n[i]).join(" ") })) }; };
    const fotos = d.noticias.some((x) => x.foto), sinFotos = fotos && cabe({ ...d, noticias: d.noticias.map((x) => ({ ...x, foto: null })) });
    if (!total || !cabe(sin(total))) return { palabras: 0, ni: true, sinFotos };
    let a = 0, b = total;
    while (b - a > 1) { const q = (a + b) >> 1; if (cabe(sin(q))) b = q; else a = q; }
    return { palabras: b, ni: false, sinFotos };
  });
}

// ── Reencuentro ─────────────────────────────────────────────────────────────
function carasReencuentro(P: Pluma, d: Reencuentro, inv: Reencuentro["invitados"][number] | null, doc: number, [w, h]: readonly [number, number], grande: boolean, L: Letreros) {
  const docu: Record<string, string> = {}, va = (k: string, v: string) => { if (v) docu[k] = v; return v; }, m = { t: 36, b: 34, l: 40 }, todo = w - m.l * 2;
  const nombre = va("nombre", corrido(d.nombre)), quien = inv ? va("quien", rellenar(L.para, { NOMBRE: corrido(inv.nombre) })) : "";
  const suyo = inv ? ([["recoge", inv.recoge, L.recoge], ["hora", inv.hora, L.hora], ["donde", inv.donde, L.donde], ["tel", inv.telefono, L.suTelefono]] as const).map(([k, v, n]) => ({ k, n, v: va("inv." + k, corrido(v)) })).filter((x) => x.v) : [];
  const personas = d.personas.filter((p) => hayAlgo(p)).map((p, i) => ({ i, nombre: va(`a${i}`, corrido(p.nombre)), tel: va(`a${i}.tel`, corrido(p.telefono)) }));
  const dias = d.dias.map((q, i) => ({ i, dia: corrido(q.dia), horas: enOrden(q.horas.filter((x) => hayAlgo(x))) })).filter((q) => q.dia || q.horas.length).map((q) => ({ ...q, dia: va(`d${q.i}`, q.dia), horas: q.horas.map((x, j) => ({ k: `d${q.i}.${j}`, hora: va(`d${q.i}.${j}.hora`, corrido(x.hora)), que: va(`d${q.i}.${j}.que`, corrido(x.que)), lugar: va(`d${q.i}.${j}.lugar`, corrido(x.lugar)), llegar: va(`d${q.i}.${j}.llegar`, limpio(x.llegar)) })) }));
  const llevar = renglones(d.llevar);
  llevar.forEach((x, i) => va(`l${i}`, x.s));
  if (!dias.length && !personas.length && !llevar.length) fallar("vacio");
  const min = par(MINIMOS.reencuentro, grande), max = par(MAXIMOS.reencuentro, grande);
  const con = (t: number) => {
    /** El teléfono, grande y entero en un renglón. */
    const tel = (k: string, s: string, ww: number, x0: number, al: "izq" | "der"): Fila => { let q = t * 1.35; while (q > min && P.ancho(s, q, 800) > ww) q -= 0.5; q = Math.max(q, min); if (P.ancho(s, q, 800) > ww) LARGO(); return { h: q * ALTO, pinta: (c, x, y) => poner(P, c, k, s, x + x0, y, ww, { t: q, p: 800, al }) }; };
    const cab: Fila[] = nombre ? [...titulo(P, "nombre", nombre, todo, quien ? 26 : 34, t * 1.15, { c: "color" })] : [];
    if (quien) cab.push(...titulo(P, "quien", quien, todo, 32, t * 1.15, { c: "tinta" }));
    if (cab.length) cab.push(raya(todo, 2, "color", 3));
    const chico = [quien, nombre].filter(Boolean).join(" · "), cabSig = chico ? [...parrafo(P, "", P.partir(chico, t, 700, todo)[0], todo, { t, p: 700, c: "color" }), raya(todo, 0.8, "linea", 2)] : [];
    const f: Fila[] = [];
    if (suyo.length) {
      const col = Math.min(todo * 0.4, Math.max(...suyo.map((x) => P.ancho(x.n, t, 400)))), dx = col + t * 0.8;
      suyo.forEach((x) => f.push(...enDos(parrafo(P, "", x.n, col, { t, c: "gris" }), x.k === "tel" ? [tel("inv.tel", x.v, todo - dx, dx, "izq")] : parrafo(P, "inv." + x.k, x.v, todo, { t: t * 1.1, p: 700, dx }), t, t * 0.1)));
    }
    if (personas.length) {
      f.push(...encabezado(P, "", L.llamar, todo, t, t * 0.9));
      personas.forEach((p) => {
        const a = p.nombre ? P.ancho(p.nombre, t, 600) : 0, at = p.tel ? P.ancho(p.tel, t * 1.35, 800) : 0;
        if (a && at && a + at + t <= todo) { const q = tel(`a${p.i}.tel`, p.tel, at + 1, todo - at - 1, "der"); f.push({ h: q.h, antes: t * 0.1, pinta: (c, x, y) => { poner(P, c, `a${p.i}`, p.nombre, x, y + t * 0.24, a, { t, p: 600 }); q.pinta?.(c, x, y); } }); return; }
        if (p.nombre) f.push(...parrafo(P, `a${p.i}`, p.nombre, todo, { t, p: 600, antes: t * 0.2, junto: !!p.tel }));
        if (p.tel) f.push(tel(`a${p.i}.tel`, p.tel, todo, 0, "izq"));
      });
    }
    dias.forEach((q) => {
      if (q.dia) f.push(...encabezado(P, `d${q.i}`, q.dia, todo, t, t * 0.9));
      const col = Math.min(todo * 0.3, Math.max(0, ...q.horas.map((x) => P.ancho(x.hora, t, 700)))), dx = col ? col + t * 0.8 : 0;
      q.horas.forEach((x, j) => {
        const b = [...(x.que ? parrafo(P, x.k + ".que", x.que, todo, { t, p: 700, dx, junto: !!(x.lugar || x.llegar) }) : []), ...(x.lugar ? parrafo(P, x.k + ".lugar", x.lugar, todo, { t, dx, junto: !!x.llegar }) : []), ...(x.llegar ? parrafo(P, x.k + ".llegar", x.llegar, todo, { t, dx, c: "gris" }) : [])];
        f.push(...enDos(x.hora ? parrafo(P, x.k + ".hora", x.hora, col, { t, p: 700, c: "color" }) : [], b, t, j || !q.dia ? t * 0.5 : 0));
      });
    });
    if (llevar.length) {
      f.push(...encabezado(P, "", L.llevar, todo, t, t * 0.9));
      llevar.forEach((x, i) => { const l = parrafo(P, `l${i}`, x.s, todo, { t, dx: x.sub ? 0 : t, p: x.sub ? 700 : 400, antes: t * 0.05, junto: x.sub }), pinta = l[0].pinta; if (!x.sub) l[0].pinta = (c, X, y) => { c.rayas.push({ x: X + t * 0.2, y: y + t * 0.58, w: t * 0.24, h: t * 0.24, c: "color", redonda: true }); pinta?.(c, X, y); }; f.push(...l); });
    }
    const caras = paginar({ w, h, m, doc, cab, cabSig, grupos: [f], anchoCol: todo, aire: t, baja: 20 }) ?? LARGO();
    return { caras, n: caras.length, t };
  };
  return { ...mejor(pasos(min, max), con), doc: docu };
}

// ── Las hojas ───────────────────────────────────────────────────────────────
/** El dorso de una hoja que queda libre entre dos sedes o invitados: solo su nombre, para poder imprimir todo junto por las dos caras. */
function dorso(P: Pluma, de: Cara, s: string, t: number): Cara {
  const c: Cara = { ...de, textos: [], rayas: [], fotos: [] }, w = c.w - 80, l = titulo(P, "", s, w, 30, t, { c: "color", al: "centro" });
  colocar(c, l, 40, (c.h - altoDe(l)) / 2);
  return c;
}
/** La raya va centrada en el corte: así la de atrás cae sobre la de adelante. */
const corte = (x: number, y: number, w: number, h: number): Raya => ({ x: w < h ? x - w / 2 : x, y: h < w ? y - h / 2 : y, w, h, c: "linea" });
/** Cuatro de bolsillo, dos medias hojas o dos tarjetas: siempre la misma cara repetida, para que cualquier frente sirva con cualquier revés. */
function imponer(caras: Cara[], sale: Salida, [W, H]: readonly [number, number]): { w: number; h: number; hojas: Hoja[]; copias: number } {
  const g = 0.6, L = 13, M = MARGEN;
  if (sale === "bolsillo") {
    const cortes = [corte(W / 2, M, g, L), corte(W / 2, H - M - L, g, L), corte(M, H / 2, L, g), corte(W - M - L, H / 2, L, g), corte(W / 2, H / 2 - L / 2, g, L), corte(W / 2 - L / 2, H / 2, L, g)];
    return { w: W, h: H, copias: 4, hojas: caras.map((c) => ({ puestos: [[0, 0], [W / 2, 0], [0, H / 2], [W / 2, H / 2]].map(([x, y]) => ({ c, x, y })), cortes })) };
  }
  if (sale === "media") return { w: H, h: W, copias: 2, hojas: caras.map((c) => ({ puestos: [{ c, x: 0, y: 0 }, { c, x: H / 2, y: 0 }], cortes: [corte(H / 2, M, g, L), corte(H / 2, W - M - L, g, L)] })) };
  if (sale === "tarjeta") {
    // Una debajo de la otra y centradas a lo ancho: al voltear la hoja por el lado largo, cada revés cae detrás de su frente.
    const [w, h] = TARJETA, x = (W - w) / 2, sep = 30, y0 = (H - h * 2 - sep) / 2, ys = [y0, y0 + h + sep];
    const cortes = ys.flatMap((y) => [y, y + h].flatMap((yy) => [corte(x - 4 - L, yy, L, g), corte(x + w + 4, yy, L, g)]).concat([x, x + w].flatMap((xx) => [corte(xx, y - 3 - 10, g, 10), corte(xx, y + h + 3, g, 10)])));
    return { w: W, h: H, copias: 2, hojas: caras.map((c) => ({ puestos: ys.map((y) => ({ c, x, y })), cortes })) };
  }
  return { w: caras[0].w, h: caras[0].h, copias: 1, hojas: caras.map((c) => ({ puestos: [{ c, x: 0, y: 0 }], cortes: [] })) };
}

/** Todo lo que se va a dibujar. Lanza un código si falta algo o no cabe. */
export function componer(o: Opciones, medidas: Medidas): Plan {
  const { estilo } = o, hoja = HOJAS[estilo.hoja] ?? fallar("opcion_mala"), historia = o.accion === "receta" && estilo.sale === "historia", e = historia ? 1 : 300 / 72, avisos: Aviso[] = [];
  return conPluma(e, estilo.letra, (P) => {
    let grupos: { caras: Cara[]; t: number; doc: Record<string, string>; nombre: string }[], minimo: number, sale: Salida = "hoja";
    if (o.accion === "menu") {
      const d = o.datos as Menu, s = (sale = estilo.sale === "media" || estilo.sale === "bolsillo" ? estilo.sale : "hoja") as "hoja" | "media" | "bolsillo";
      minimo = par(MINIMOS.menu[s], estilo.grande);
      grupos = losMenus(d, avisos).map((u, i) => { const r = carasMenu(P, u, i, s, hoja, estilo.grande); return { ...r, doc: u.doc, nombre: [u.doc.nombre, u.doc.sede].filter(Boolean).join(" · ") }; });
    } else if (o.accion === "receta") {
      const s = (sale = estilo.sale === "hoja" || estilo.sale === "historia" ? estilo.sale : "tarjeta") as "tarjeta" | "hoja" | "historia";
      minimo = par(MINIMOS.receta[s], estilo.grande);
      grupos = [{ ...carasReceta(P, o.datos as Receta, s, hoja, estilo.grande, o.letreros, medidas), nombre: "" }];
    } else if (o.accion === "boletin") {
      minimo = MINIMOS.boletin[0];
      const r = boletin(P, o.datos as Boletin, hoja, estilo.grande, o.letreros, medidas) ?? fallar("no_cabe");
      if (estilo.grande && r.t < MAXIMOS.boletin[1]) avisos.push({ c: "letra_bajo", n: r.t });
      grupos = [{ ...r, nombre: "" }];
    } else {
      const d = o.datos as Reencuentro, inv = d.invitados.filter((x) => hayAlgo(x)).slice(0, TOPES.invitados);
      minimo = par(MINIMOS.reencuentro, estilo.grande);
      if (inv.some((x) => !corrido(x.nombre))) fallar("falta_invitado");
      grupos = (inv.length ? inv : [null]).map((x, i) => { const r = carasReencuentro(P, d, x, i, hoja, estilo.grande, o.letreros); return { ...r, nombre: [r.doc.quien, r.doc.nombre].filter(Boolean).join(" · ") }; });
      [...d.personas, ...inv].forEach((x) => { const n = cifras(x.telefono); if (n > 3 && n < 7) avisos.push({ c: "telefono_corto", v: corrido(x.nombre) || corrido(x.telefono) }); });
    }
    const porDoc = Math.max(...grupos.map((g) => g.caras.length)), tam = Math.min(...grupos.map((g) => g.t));
    const caras = grupos.flatMap((g) => (grupos.length > 1 && porDoc > 1 && g.caras.length % 2 && g.nombre ? [...g.caras, dorso(P, g.caras[0], g.nombre, minimo)] : g.caras));
    if (caras.length > TOPES.hojas) fallar("muchas_hojas");
    if (porDoc > 2 && (sale === "media" || sale === "bolsillo" || sale === "tarjeta") && !historia) avisos.push({ c: "muchas_caras", n: porDoc });
    if (historia && caras.length > 1) caras.forEach((c, i) => poner(P, c, "", `${i + 1}/${caras.length}`, c.m, 1920 * LIBRE.arriba - minimo * 1.6, 1080 - c.m * 2, { t: minimo, p: 700, c: "gris", al: "der" }));
    const r = imponer(caras, historia ? "historia" : sale, hoja);
    return { tipo: historia ? "jpg" : "pdf", w: r.w, h: r.h, e, estilo, hojas: r.hojas, caras, docs: grupos.map((g) => g.doc), tam, minimo, porDoc, voltear: porDoc > 1 && !historia ? (sale === "media" ? "corto" : "largo") : null, copias: r.copias, conFoto: caras.some((c) => c.fotos.length), avisos };
  });
}
