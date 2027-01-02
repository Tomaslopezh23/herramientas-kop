// contenido/motores/cuentas-de-atencion/otras.ts — «chats-que-venden», «sin-el-pico», «respuesta-guardada» y «dudas-por-mil»: de lo escrito a la respuesta.
import { antesYDespues, comparar, cuantosSalen, guardada, margen, otroAlto, SEMANAS, sinPico, type Ventas } from "./cuentas";
import { aEntero, entrePorcientos, falla, latinas, leer, num, par, pon, porciento, respuesta, revisa, tiempo, TOPES, type Como, type Leido, type Regla, type Sale } from "./numeros";

export const DE_OTRAS = {
  escribieron: { entero: true, min: 1, max: TOPES.porDia }, cuantas: { entero: true, max: TOPES.porDia }, alDia: { entero: true, max: TOPES.porDia },
  veces: { entero: true, min: 1, max: TOPES.chats }, enteros: { entero: true, max: TOPES.minutos }, segundos: { entero: true, max: TOPES.segundos }, preparar: { max: TOPES.minutos },
  preguntas: { entero: true, max: TOPES.preguntas }, vieron: { entero: true, min: 1, max: TOPES.alcance },
} satisfies Record<string, Regla>;
const R = DE_OTRAS;

// ── Chats que terminan en venta ──
export interface VentaEscrita { nombre: string; escribieron: string; compraron: string; abiertas: string }
function leerVenta(d: VentaEscrita, c: Como, antes = ""): { v: Ventas } | { no: Sale } {
  const p = c.t.ventas, l: [Leido, string][] = [[leer(d.escribieron, R.escribieron), antes + p.escribieron], [leer(d.compraron, R.cuantas), antes + p.compraron], [leer(d.abiertas, R.cuantas), antes + p.abiertas]], no = revisa(l, c);
  if (no) return { no };
  const [escribieron, compraron, abiertas] = l.map(([x]) => x.v!), n = (x: number) => num(x, c);
  if (compraron > escribieron) return { no: falla("no_cuadra", antes + pon(p.pasan, { A: n(compraron), B: n(escribieron) })) };
  if (compraron + abiertas > escribieron) return { no: falla("no_cuadra", antes + pon(p.pasanAbiertas, { A: n(compraron), B: n(abiertas), C: n(compraron + abiertas), D: n(escribieron) })) };
  return { v: { escribieron, compraron, abiertas } };
}
const elMargen = (v: Ventas): [number, number] => [margen(v.compraron, v.escribieron)[0], margen(v.compraron + v.abiertas, v.escribieron)[1]];

export function ventas(d: VentaEscrita, c: Como): Sale {
  const p = c.t.ventas, x = leerVenta(d, c);
  if ("no" in x) return x.no;
  const { v } = x, n = (y: number) => num(y, c), parte = v.compraron / v.escribieron, [bajo, alto] = elMargen(v), hoy = margen(v.compraron, v.escribieron), sabe = hoy[1] - hoy[0] <= 0.5, pocos = hoy[1] - hoy[0] > 0.1;
  // Menos de 1 de cada 100 se dice de cada 1.000 (o más): «0,15 de cada 100 chats» no se entiende.
  let de = 100; while (parte > 0 && parte * de < 1) de *= 10;
  const cada = Math.min(Number((parte * de).toFixed(1)), parte < 1 ? de - 0.1 : de), rango = entrePorcientos(bajo, alto, c);
  return respuesta({
    sabe, grande: !sabe ? p.noSeSabe : !v.compraron ? p.ninguna : parte === 1 ? p.todas : par(cada, p.deCada, c, 1, { B: n(de) }),
    cifras: [...(v.abiertas ? [[p.minimo, porciento(parte, c, 1)], [p.maximo, porciento((v.compraron + v.abiertas) / v.escribieron, c, 1)]] as [string, string][] : []), ...(pocos ? [] : [[p.real, pon(p.entre, rango)]] as [string, string][])],
    ojo: [...(pocos ? [pon(p.pocos, rango)] : []), ...(v.abiertas ? [p.notaAbiertas] : [])],
    cuenta: [pon(p.cuentaUna, { A: n(v.compraron), B: n(v.escribieron), C: porciento(parte, c, 1) }), ...(v.abiertas ? [pon(p.cuentaMaxima, { A: n(v.compraron), B: n(v.abiertas), C: n(v.escribieron), D: porciento((v.compraron + v.abiertas) / v.escribieron, c, 1) })] : [])],
    datos: [[p.escribieron, n(v.escribieron)], [p.compraron, n(v.compraron)], [p.abiertas, n(v.abiertas)]],
  });
}

const conAlgo = (d: VentaEscrita) => !!(d.escribieron.trim() || d.compraron.trim() || d.nombre.trim());
export function campanas(l: VentaEscrita[], c: Como): Sale {
  const p = c.t.ventas, van = l.map((d, i) => ({ d, nombre: d.nombre.trim() || pon(p.campana, { N: i + 1 }) })).filter(({ d }) => conAlgo(d)), n = (y: number) => num(y, c);
  if (!van.length) return falla("vacio", pon(c.t.faltan, { DATOS: p.escribieron }));
  const v: Ventas[] = [];
  for (const { d, nombre } of van) { const x = leerVenta(d, c, `${nombre}: `); if ("no" in x) return x.no; v.push(x.v); }
  if (v.length < 2) return falla("falta_dato", pon(c.t.faltan, { DATOS: pon(p.campana, { N: 2 }) }));
  const x = comparar(v), primera = van[x.orden[0]].nombre, menos = x.orden.filter((_, k) => x.leGana[k]).map((i) => van[i].nombre);
  return respuesta({
    sabe: x.clara, grande: x.clara ? pon(p.gana, { A: primera }) : p.noSabeCual,
    filas: x.orden.map((i) => {
      const y = v[i], [bajo, alto] = elMargen(y);
      return { nombre: van[i].nombre, lineas: [pon(p.resumen, { A: porciento(y.compraron / y.escribieron, c, 1), B: n(y.compraron), C: n(y.escribieron) }), ...(y.abiertas ? [pon(p.hastaAbiertas, { A: porciento((y.compraron + y.abiertas) / y.escribieron, c, 1) })] : []), pon(p.margen, entrePorcientos(bajo, alto, c))] };
    }),
    ojo: [...(!x.clara && menos.length ? [pon(p.ganaA, { A: primera, DATOS: menos.join(" · ") })] : []), p.notaComparar], cuenta: [p.cuentaComparar],
    datos: x.orden.map((i): [string, string] => [van[i].nombre, pon(p.dato, { A: n(v[i].escribieron), B: n(v[i].compraron), C: n(v[i].abiertas) })]),
  });
}

// ── El promedio sin el pico ──
export interface PicoEscrito { cada: "dia" | "semana"; numeros: string[]; /** Las casillas que sacó la persona. null: solo la más alta. */ fuera: number[] | null; hoy: string }
const casilla = (i: number, d: PicoEscrito, c: Como) => pon(d.cada === "dia" ? c.t.pico.casillaDia : c.t.pico.casillaSemana, { N: i + 1 });
/** Los números que sí están escritos, con su casilla. null: alguno está mal. */
const escritos = (d: PicoEscrito) => d.numeros.map((s, i) => ({ i, x: leer(s, R.alDia) })).filter(({ x }) => x.mal !== "falta");
/** Las casillas que están por fuera ahora mismo. */
export function salenAhora(d: PicoEscrito): number[] {
  const l = escritos(d);
  if (l.length < TOPES.minimoDias || l.some(({ x }) => x.mal)) return [];
  return d.fuera ? d.fuera.filter((i) => l.some((y) => y.i === i)) : [l[sinPico(l.map(({ x }) => x.v!), null).salen[0]].i];
}
/** Saca o devuelve una casilla; null si ya no se puede sacar otra. */
export function tocar(d: PicoEscrito, i: number): number[] | null {
  const van = salenAhora(d), q = van.includes(i) ? van.filter((y) => y !== i) : [...van, i].sort((a, b) => a - b);
  return q.length > cuantosSalen(escritos(d).length) ? null : q;
}
export function pico(d: PicoEscrito, c: Como): Sale {
  const p = c.t.pico, l = escritos(d), no = revisa(l.filter(({ x }) => x.mal).map(({ i, x }): [Leido, string] => [x, casilla(i, d, c)]), c), n = (y: number) => num(y, c), nombre = (k: number) => pon(p.dato, { A: casilla(l[k].i, d, c), B: n(l[k].x.v!) });
  if (no) return no;
  if (l.length < TOPES.minimoDias) return falla(l.length ? "pocos_datos" : "vacio", pon(p.pocos, { N: TOPES.minimoDias }));
  const hoy = leer(d.hoy, R.alDia);
  if (hoy.mal && hoy.mal !== "falta") return revisa([[hoy, d.cada === "dia" ? p.hoyDia : p.hoySemana]], c)!;
  const v = l.map(({ x }) => x.v!), fuera = d.fuera && l.flatMap(({ i }, k) => (d.fuera!.includes(i) ? [k] : []));
  if (fuera && fuera.length > cuantosSalen(v.length)) return falla("pocos_datos", p.muchos);
  const x = sinPico(v, fuera), soloAlto = x.salen.length === 1 && v[x.salen[0]] === Math.max(...v), flojo = soloAlto && !x.esPico, ninguno = !x.salen.length, normal = d.cada === "dia" ? p.normalDia : p.normalSemana, otro = flojo || ninguno || x.empate || x.salen.length >= cuantosSalen(v.length) ? null : otroAlto(v, x.salen);
  // Sin un pico de verdad, lo normal es todo: también el más alto.
  const [min, max] = flojo ? [Math.min(...v), Math.max(...v)] : [x.min, x.max], dejan = x.dejan, dos = (a: string, b: string): [string, string][] => [[a, b]];
  return respuesta({
    grande: flojo ? p.noSeSale : pon(normal, { N: n(x.media) }),
    cifras: [
      ...(ninguno ? [] : dos(p.conTodo, n(x.todo))), ...(flojo ? dos(p.sinMas, n(x.media)) : []), ...(flojo || ninguno ? [] : dos(p.movieron, pon(p.rango, { A: n(min), B: n(max) }))),
      ...(flojo || ninguno || x.deMas <= 0 ? [] : dos(p.deMas, n(x.deMas))),
      ...(hoy.v === null ? [] : dos(pon(d.cada === "dia" ? p.hoy : p.hoyS, { N: n(hoy.v) }), hoy.v > max ? p.encima : hoy.v < min ? p.debajo : p.dentro)),
    ],
    ojo: [...(flojo ? [pon(p.quedate, { N: n(x.todo) })] : []), ...(x.empate && !flojo ? [p.empate] : []), ...(otro === null ? [] : [pon(p.otroAlto, { DATOS: nombre(otro) })])],
    cuenta: [
      ...(ninguno ? [] : [pon(p.cuentaSalen, { DATOS: x.salen.map(nombre).join(" · ") }), dejan.length > 12 ? pon(p.cuentaSumaLarga, { A: n(dejan.length), B: n(x.suma) }) : pon(p.cuentaSuma, { A: dejan.map(n).join(" + "), B: n(x.suma) }), pon(p.cuentaDivide, { A: n(x.suma), B: n(dejan.length), C: n(x.media) })]),
      pon(p.cuentaTodo, { A: n(v.reduce((a, b) => a + b, 0)), B: n(v.length), C: n(x.todo) }),
    ],
    datos: l.map(({ i }, k): [string, string] => [casilla(i, d, c), n(v[k])]),
  });
}

/**
 * Lo pegado, un número por renglón. Si hay texto antes («lunes 14», «12/03 45»), vale el último. Un solo renglón con varios números (una fila
 * de Excel) se lee de corrido. Lo que no es un entero pasa como está, para que la casilla lo marque.
 * «1 200» solo en su renglón es mil doscientos, a menos que lo de adelante vaya contando («1 200», «2 150», «3 180»): ahí es el día.
 */
export function leerLista(texto: string): { numeros: string[]; saltados: number; recortados: boolean } {
  const TROZO = /\d(?:[\d.,'’\u00a0\u202f\u2009]*\d)?/g, FECHA = /\d{1,4}([/-])\d{1,2}(?:\1\d{1,4})?(?!\d)|\d{1,2}:\d{2}(?::\d{2})?/g;
  const ultimo = (r: string): string | null => { const s = r.replace(FECHA, " ").match(TROZO)?.at(-1); if (!s) return null; const e = aEntero(s); return typeof e === "number" ? String(e) : s; };
  let l = latinas(texto).split(/\r\n?|\n/).filter((r) => r.trim());
  const MILES = /^\s*([1-9]\d{0,2})(?: \d{3})+\s*$/, adelante = l.flatMap((r) => { const m = MILES.exec(r); return m ? [Number(m[1])] : []; });
  if (adelante.length && l.every((r) => MILES.test(r) || /^\s*\d+\s*$/.test(r)) && (adelante.length < l.length || adelante.some((x, i) => i > 0 && x <= adelante[i - 1] && x !== 1) || adelante.every((x) => x === 1))) l = l.map((r) => r.replace(/ /g, ""));
  // Cuatro o más con la misma raya en medio no son una fecha: «14/11/16/12», «14|11|16|12». Y «100,200,300,400» no es un número de doce cifras.
  if (l.length === 1 && /^\s*\d+(?:\s*([|/-])\s*\d+)(?:\s*\1\s*\d+){2,}\s*$/.test(l[0])) l = l[0].split(/[|/-]/);
  else if (l.length === 1) { const t = l[0].replace(FECHA, " "), q = (/[\t;]/.test(t) ? t.split(/[\t;]/) : /,\s/.test(t) ? t.split(/,\s+/) : t.split(/ +/)).filter((r) => /\d/.test(r)); if (q.length > 2) l = q; else if (/^\s*\d+(,\d+){3,},?\s*$/.test(t)) l = t.split(",").filter((r) => r.trim()); }
  const todos = l.map(ultimo), si = todos.filter((x): x is string => x !== null);
  return { numeros: si.slice(0, TOPES.dias), saltados: todos.length - si.length, recortados: si.length > TOPES.dias };
}

// ── Respuesta guardada ──
export interface GuardadaEscrita { veces: string; minutos: string; segundos: string; usar: string; preparar: string }
export function respuestaGuardada(d: GuardadaEscrita, c: Como): Sale {
  const p = c.t.guardada, min = leer(d.minutos, R.enteros), seg = leer(d.segundos, R.segundos), solo = (x: Leido, y: Leido) => (x.mal === "falta" && y.mal !== "falta" ? { ...x, v: 0, mal: null } : x);
  // Lo que se tarda son dos casillas: con una basta.
  const m = solo(min, seg), s = solo(seg, min), l: [Leido, string][] = [[leer(d.veces, R.veces), p.veces], [m, m.mal === "falta" ? p.escribir : `${p.escribir}, ${p.minutos}`], ...(s.mal === "falta" ? [] : [[s, `${p.escribir}, ${p.segundos}`] as [Leido, string]]), [leer(d.usar, R.segundos), p.usar], [leer(d.preparar, R.preparar), p.preparar]], no = revisa(l, c);
  if (no) return no;
  const escribir = m.v! * 60 + s.v!, veces = l[0][0].v!, usar = l.at(-2)![0].v!, preparar = l.at(-1)![0].v! * 60, t = (x: number) => tiempo(x, c), n = (x: number) => num(x, c), enSeg = (x: number) => par(x, c.t.unidades.segundos, c);
  if (!escribir) return falla("numero_malo", p.tiempoCero);
  const x = guardada(veces, escribir, usar, preparar), datos: [string, string][] = [[p.veces, n(veces)], [p.escribir, t(escribir)], [p.usar, n(usar)], [p.preparar, num(preparar / 60, c, 2)]];
  if (!x) return respuesta({ grande: p.noConviene, ojo: [p.tarda], datos });
  const cuenta = [pon(p.cuentaCada, { A: enSeg(escribir), B: enSeg(usar), C: enSeg(x.ahorra) }), par(preparar / x.ahorra, p.cuentaDesde, c, 1, { A: enSeg(preparar), B: enSeg(x.ahorra) }), pon(p.cuentaSemana, { A: n(veces), B: enSeg(x.ahorra), C: t(x.semana) })];
  if (!x.recupera) return respuesta({ grande: p.noRecupera, ojo: [pon(p.faltaria, { A: n(x.desde), B: n(veces * SEMANAS) })], cuenta, datos });
  return respuesta({
    grande: pon(p.ahorras, { N: t(x.semana) }), cifras: [[p.desde, pon(p.desdeVez, { N: n(x.desde) })], [p.llegas, par(x.semanas, p.enSemanas, c)], [p.anio, t(x.anio)]],
    cuenta: [...cuenta, pon(p.cuentaAnio, { A: t(x.semana), B: t(preparar), C: t(x.anio) })], datos,
  });
}

// ── Preguntas por cada mil ──
export interface LadoEscrito { preguntas: string; personas: string }
export interface DudasEscritas { antes: LadoEscrito; despues: LadoEscrito }
export function dudas(d: DudasEscritas, c: Como): Sale {
  const p = c.t.dudas, lado = (x: LadoEscrito, nombre: string): [Leido, string][] => [[leer(x.preguntas, R.preguntas), `${nombre}, ${p.preguntas}`], [leer(x.personas, R.vieron), `${nombre}, ${p.personas}`]];
  const hay2 = !!(d.despues.preguntas.trim() || d.despues.personas.trim()), la = lado(d.antes, p.antes), ld = lado(d.despues, p.despues), no = revisa(hay2 ? [...la, ...ld] : la, c);
  if (no) return no;
  const n = (x: number, dec = 1) => num(x, c, dec), de = (l: [Leido, string][]) => ({ preguntas: l[0][0].v!, personas: l[1][0].v! }), a = de(la), q = de(ld), mil = (x: number) => n(x, x < 1 ? 2 : 1);
  const datosDe = (l: [Leido, string][]) => l.map(([x, k]): [string, string] => [k, n(x.v!)]), suya = (x: typeof a) => pon(p.cuentaUna, { A: n(x.preguntas), B: n(x.personas), C: mil((x.preguntas / x.personas) * 1000) });
  const revisar = [...(a.preguntas > a.personas ? [pon(p.revisa, { A: p.antes })] : []), ...(hay2 && q.preguntas > q.personas ? [pon(p.revisa, { A: p.despues })] : [])];
  if (!hay2) { const r = (a.preguntas / a.personas) * 1000; return respuesta({ grande: par(r, p.porMil, c, r < 1 ? 2 : 1), ojo: revisar, cuenta: [suya(a)], datos: datosDe(la) }); }
  const x = antesYDespues(a, q), ninguna = !a.preguntas && !q.preguntas, sabe = x.clara;
  // Más del doble no se dice en porcentaje: «se multiplicaron por 4».
  const cambio = x.cambio === null ? null : x.cambio > 1 ? pon(p.multiplico, { N: n(x.cambio + 1) }) : pon(x.cambio < 0 ? p.bajaron : p.subieron, { N: porciento(Math.abs(x.cambio), c) });
  return respuesta({
    sabe, grande: x.igual && !ninguna ? pon(p.iguales, { N: mil(x.antes) }) : !sabe || !cambio ? (sabe ? par(x.despues, p.porMil, c, x.despues < 1 ? 2 : 1) : p.noSeSabe) : cambio,
    cifras: [[p.antesMil, mil(x.antes)], [p.despuesMil, mil(x.despues)], ...(a.preguntas ? [[p.sinCambio, par(q.preguntas, p.llegaron, c, 1, { A: n(x.habrian) })]] as [string, string][] : [])],
    ojo: [ninguna ? p.ninguna : x.igual ? "" : sabe ? p.clara : p.casualidad, !a.preguntas && !ninguna ? p.sinAntes : "", ...revisar].filter(Boolean),
    cuenta: [pon(p.cuentaLado, { A: p.antes, B: suya(a) }), pon(p.cuentaLado, { A: p.despues, B: suya(q) }), ...(a.preguntas ? [pon(p.cuentaHabrian, { A: n(q.personas), B: mil(x.antes), C: n(x.habrian) })] : [])], datos: [...datosDe(la), ...datosDe(ld)],
  });
}
