// contenido/motores/cuentas-de-atencion/personas.ts — «personas»: cuántas hacen falta, y sus cinco preguntas de abajo. De lo escrito a la respuesta.
import { aMinutos, alDia, cruces, necesita, noCaben, porFranjas, repartir, ventasDelTurno } from "./cuentas";
import { falla, hora, leer, num, par, pon, porciento, respuesta, revisa, techo, tiempo, TOPES, type Como, type Leido, type Regla, type Sale } from "./numeros";

/** Qué se acepta en cada campo. La caja marca el campo con esto mismo. */
export const DE_PERSONAS = {
  chats: { entero: true, min: 1, max: TOPES.chats }, minutos: { sobreCero: true, max: TOPES.minutos }, horas: { sobreCero: true, max: TOPES.horas }, utiles: { min: 1, max: TOPES.utiles },
  cuantos: { entero: true, max: TOPES.chats }, nuevos: { max: TOPES.chats }, gente: { entero: true, max: TOPES.personas }, alguien: { entero: true, min: 1, max: TOPES.personas }, deDiez: { max: 10 }, extra: { max: TOPES.minutos },
} satisfies Record<string, Regla>;
const R = DE_PERSONAS;

export interface Base { chats: string; minutos: string; horas: string; utiles: string }
const utiles = (b: Base, c: Como): [Leido, string] => [leer(b.utiles, R.utiles), c.t.personas.utiles];
const minutos = (b: Base, c: Como): [Leido, string] => [leer(b.minutos, R.minutos), c.t.personas.minutos];
const horas = (b: Base, c: Como): [Leido, string] => [leer(b.horas, R.horas), c.t.personas.horas];
/** «1 chat», «90 chats». */
const chatsDe = (x: number, c: Como) => par(x, c.t.turno.chats, c);
/** «falta 1 hora», «faltan 2 horas»: el verbo va con lo que se dice, no con los minutos de la cuenta. */
const conRato = (min: number, p: string[], c: Como, mas: Record<string, string> = {}) => { const s = rato(min, c); return pon(p[Object.values(c.t.unidades).some(([uno]) => uno === s) ? 0 : 1], { N: s, ...mas }); };
/** «3 h 20 min» sería otra unidad: los minutos de trabajo se dicen con una sola. */
const rato = (min: number, c: Como) => tiempo(min * 60, c);

export function personas(b: Base, c: Como): Sale {
  const p = c.t.personas, l: [Leido, string][] = [[leer(b.chats, R.chats), p.chats], minutos(b, c), horas(b, c)], u = utiles(b, c), no = revisa(l, c) ?? revisa([u], c);
  if (no) return no;
  const [chats, min, h] = l.map(([x]) => x.v!), x = necesita(chats, min, h, u[0].v!), n = (v: number, d = 1) => num(v, c, d);
  const menos = [...new Set([x.n - 1, 1])].filter((k) => k > 0 && k < x.n), caben = x.caben(x.n);
  return respuesta({
    grande: par(x.n, p.necesitas, c),
    cifras: [
      [x.n === 1 ? p.llena : p.llenas, pon(p.delTiempo, { N: porciento(x.llenas, c) })],
      ...menos.map((k): [string, string] => [par(k, p.con, c), par(chats - x.caben(k), p.alcanza, c, 1, { A: n(x.caben(k)), B: n(chats) })]),
      [p.caben, par(caben, p.cabenChats, c)],
    ],
    // Del 90 % en adelante: en días simulados al 98 % quedaban unos 10 de 130 sin terminar (contenido/medidas/personas-para-responder.json).
    ojo: x.llenas >= 0.9 ? [par(x.n + 1, p.casiLlenas, c)] : [],
    cuenta: [pon(p.cuentaTrabajo, { A: chatsDe(chats, c), B: n(min, 2), C: n(x.trabajo) }), pon(p.cuentaUna, { A: n(h, 2), B: n(u[0].v!, 2), C: n(x.deUna) }), pon(p.cuentaFinal, { A: n(x.trabajo), B: n(x.deUna), C: n(x.exacto, 2), D: par(x.n, p.enPersonas, c) })],
    datos: [[p.chats, n(chats)], [p.minutos, n(min, 2)], [p.horas, n(h, 2)], [p.utiles, n(u[0].v!, 2)]],
  });
}
const deBase = (min: number, u: number, c: Como): [string, string][] => [[c.t.personas.minutos, num(min, c, 2)], [c.t.personas.utiles, num(u, c, 2)]];

export interface FranjaEscrita { desde: string; hasta: string; chats: string; personas: string }
export function franjas(l: FranjaEscrita[], b: Base, c: Como): Sale {
  const p = c.t.franjas, nombre = (i: number) => pon(p.franja, { N: i + 1 }), base = revisa([minutos(b, c), utiles(b, c)], c);
  if (base) return base;
  const van = l.map((f, i) => ({ f, i })).filter(({ f }) => f.desde || f.hasta || f.chats.trim() || f.personas.trim());
  if (!van.length) return falla("vacio", pon(c.t.faltan, { DATOS: nombre(0) }));
  const laHora = (s: string): Leido => ({ v: aMinutos(s), mal: aMinutos(s) === null ? "falta" : null, tope: 0 });
  const leidas = van.map(({ f }) => ({ desde: laHora(f.desde), hasta: laHora(f.hasta), chats: leer(f.chats, R.cuantos), personas: leer(f.personas, R.gente) }));
  for (const [k, { i }] of van.entries()) {
    const x = leidas[k], no = revisa([[x.desde, `${nombre(i)}, ${p.desde}`], [x.hasta, `${nombre(i)}, ${p.hasta}`], [x.chats, `${nombre(i)}, ${p.chats}`], [x.personas, `${nombre(i)}, ${p.personas}`]], c);
    if (no) return no;
    if (x.desde.v === x.hasta.v) return falla("numero_malo", pon(p.iguales, { A: nombre(i) }));
  }
  const q = leidas.map((x) => ({ desde: x.desde.v!, hasta: x.hasta.v!, chats: x.chats.v!, personas: x.personas.v! })), rango = (a: number, z: number) => pon(p.rango, { A: hora(a, c), B: hora(z, c) }), cruzan = [...new Set(cruces(q).flat())].sort((a, z) => a - z);
  if (cruzan.length) return falla("horas_cruzadas", pon(p.cruzan, { DATOS: cruzan.map((k) => rango(q[k].desde, q[k].hasta)).join(" · ") }));
  const min = minutos(b, c)[0].v!, u = utiles(b, c)[0].v!, x = porFranjas(q, min, u), solas = x.orden.filter((f) => f.sinNadie).length;
  return respuesta({
    grande: solas ? par(solas, p.sinNadie, c) : x.quedan ? par(x.quedan, p.esperando, c) : x.orden.some((f) => f.esperan) ? p.atrasa : p.bien,
    cifras: solas && x.quedan ? [[p.alFinal, par(x.quedan, p.quedan, c)]] : [],
    filas: x.orden.map((f) => {
      const y = q[f.i];
      return { nombre: rango(y.desde, y.hasta), ojo: f.sinNadie ? p.solos : undefined, lineas: [par(y.chats, p.llegan, c), ...(y.chats ? [par(f.pide, p.pide, c, 1, { A: num(y.personas, c) })] : []), f.esperan ? par(f.esperan, p.cola, c) : p.nada] };
    }),
    cuenta: [pon(p.cuentaHora, { A: num(u, c, 2), B: num(min, c, 2), C: chatsDe(u / min, c) }), p.cuentaPasa],
    ojo: x.huecos.map(([a, z]) => pon(p.hueco, { A: hora(a, c), B: hora(z, c) })),
    datos: [...x.orden.map((f): [string, string] => [rango(q[f.i].desde, q[f.i].hasta), pon(p.dato, { A: chatsDe(q[f.i].chats, c), B: par(q[f.i].personas, c.t.personas.enPersonas, c) })]), ...deBase(min, u, c)],
  });
}

export interface AlDiaEscrito { pendientes: string; nuevos: string; personas: string }
export function ponerseAlDia(d: AlDiaEscrito, b: Base, c: Como): Sale {
  const p = c.t.alDia, l: [Leido, string][] = [[leer(d.pendientes, R.cuantos), p.pendientes], [leer(d.nuevos, R.nuevos), p.nuevos], [leer(d.personas, R.alguien), p.personas]], no = revisa(l, c) ?? revisa([minutos(b, c), utiles(b, c)], c);
  if (no) return no;
  const [pend, nuevos, gente] = l.map(([x]) => x.v!), min = minutos(b, c)[0].v!, u = utiles(b, c)[0].v!, x = alDia(pend, nuevos, gente, min, u), n = (v: number) => num(v, c);
  const t = x.horas === null ? "" : tiempo(x.horas * 3600, c), atras = !pend && x.libre < -1e-9; // hoy no debe nada, pero cada hora se atrasa
  return respuesta({
    grande: x.horas === null ? p.nunca : pend ? pon(p.tardas, { N: t }) : atras ? p.yaPero : p.ya,
    cifras: x.horas === null || atras ? [[p.hacenFalta, par(atras ? techo(x.entra / u) : x.hacenFalta, p.alMenos, c)]] : [],
    cuenta: [pon(p.cuentaPendiente, { A: n(pend), B: num(min, c, 2), C: n(x.trabajo) }), pon(p.cuentaHora, { A: n(x.sale), B: n(x.entra) }), ...(x.horas === null ? [p.cuentaNunca] : pend ? [pon(p.cuentaFinal, { A: n(x.trabajo), B: n(x.sale), C: n(x.entra), D: t })] : [])],
    datos: [[p.pendientes, n(pend)], [p.nuevos, num(nuevos, c, 2)], [p.personas, n(gente)], ...deBase(min, u, c)],
  });
}

export interface TurnoEscrito { personas: string; compran: string; extra: string }
export function turno(d: TurnoEscrito, b: Base, c: Como): Sale {
  const p = c.t.turno, l: [Leido, string][] = [[leer(d.personas, R.alguien), p.personas], [leer(d.compran, R.deDiez), p.compran], [leer(d.extra, R.extra), p.extra]], no = revisa(l, c) ?? revisa([minutos(b, c), horas(b, c), utiles(b, c)], c);
  if (no) return no;
  const [gente, compran, extra] = l.map(([x]) => x.v!), min = minutos(b, c)[0].v!, h = horas(b, c)[0].v!, u = utiles(b, c)[0].v!, x = ventasDelTurno(gente, h, u, min, compran, extra), n = (v: number, dec = 2) => num(v, c, dec);
  return respuesta({
    grande: pon(p.caben, { A: par(x.chats, p.chats, c), B: par(x.ventas, p.ventas, c) }),
    cuenta: [pon(p.cuentaChat, { A: n(min), B: n(compran), C: n(extra), D: n(x.porChat) }), pon(p.cuentaTiempo, { A: par(gente, c.t.personas.enPersonas, c), B: n(h), C: n(u), D: n(x.tiempo, 1) }), pon(p.cuentaFinal, { A: n(x.tiempo, 1), B: n(x.porChat), C: par(x.chats, p.chats, c), D: n(compran) })],
    datos: [[p.personas, n(gente)], [c.t.personas.horas, n(h)], [p.compran, n(compran)], [p.extra, n(extra)], ...deBase(min, u, c)],
  });
}

export interface RepartoEscrito { cuentas: { nombre: string; chats: string }[]; gente: { nombre: string; horas: string }[] }
export function reparto(d: RepartoEscrito, b: Base, c: Como): Sale {
  const p = c.t.reparto, base = revisa([minutos(b, c), utiles(b, c)], c);
  if (base) return base;
  const comoC = (i: number) => d.cuentas[i].nombre.trim() || pon(p.cuenta, { N: i + 1 }), comoP = (i: number) => d.gente[i].nombre.trim() || pon(p.persona, { N: i + 1 });
  // Una fila sin número y sin nombre no estorba; con nombre y sin número, falta un dato.
  const cs = d.cuentas.map((x, i) => ({ i, x: leer(x.chats, R.cuantos), va: !!(x.chats.trim() || x.nombre.trim()) })).filter((x) => x.va), ps = d.gente.map((x, i) => ({ i, x: leer(x.horas, R.horas), va: !!(x.horas.trim() || x.nombre.trim()) })).filter((x) => x.va);
  if (!cs.length || !ps.length) return falla(cs.length || ps.length ? "falta_dato" : "vacio", pon(c.t.faltan, { DATOS: [...(cs.length ? [] : [p.cuentas]), ...(ps.length ? [] : [p.personas])].join(" · ") }));
  const no = revisa([...cs.map(({ i, x }): [Leido, string] => [x, `${comoC(i)}, ${p.chats}`]), ...ps.map(({ i, x }): [Leido, string] => [x, `${comoP(i)}, ${p.horas}`])], c);
  if (no) return no;
  const min = minutos(b, c)[0].v!, u = utiles(b, c)[0].v!, trabajos = cs.map(({ x }) => x.v! * min), tiempos = ps.map(({ x }) => x.v! * u), r = repartir(trabajos, tiempos);
  return respuesta({
    grande: r.falta ? conRato(r.falta, p.noCabe, c) : p.cabe,
    filas: ps.map(({ i }, k) => {
      const suyas = cs.flatMap((_, j) => (r.de[j] === k ? [j] : [])), sobra = r.sobra[k], pasa = sobra < -1e-9;
      return {
        nombre: comoP(i), ojo: pasa ? conRato(-sobra, p.falta, c, { A: noCaben(suyas, trabajos, -sobra).map((j) => comoC(cs[j].i)).join(" · "), C: chatsDe(Math.ceil(-sobra / min - 1e-9), c) }) : undefined,
        lineas: suyas.length ? [pon(p.toca, { A: suyas.map((j) => comoC(cs[j].i)).join(" · ") }), pon(p.usa, { A: rato(r.carga[k], c), B: rato(tiempos[k], c) }), ...(pasa ? [] : [sobra > 1e-9 ? conRato(sobra, p.sobra, c) : p.justo])] : [p.nada, conRato(sobra, p.sobra, c)],
      };
    }),
    cuenta: [pon(p.cuentaUna, { A: num(min, c, 2) }), pon(p.cuentaTiempo, { A: num(u, c, 2) }), p.cuentaComo],
    datos: [...cs.map(({ i, x }): [string, string] => [comoC(i), chatsDe(x.v!, c)]), ...ps.map(({ i, x }): [string, string] => [comoP(i), pon(p.datoPersona, { A: num(x.v!, c, 2) })]), ...deBase(min, u, c)],
  });
}

export interface PublicarEscrito { veces: string; evita: string }
export function publicar(d: PublicarEscrito, b: Base, c: Como): Sale {
  const p = c.t.publicar, l: [Leido, string][] = [[leer(d.veces, R.cuantos), p.veces], [leer(d.evita, R.deDiez), p.evita]], no = revisa(l, c) ?? revisa([minutos(b, c)], c);
  if (no) return no;
  const [veces, evita] = l.map(([x]) => x.v!), min = minutos(b, c)[0].v!, menos = (veces * evita) / 10, chats = leer(b.chats, R.chats).v;
  return respuesta({
    grande: menos ? par(menos, p.menos, c) : p.nada, cifras: menos ? [[p.tiempoMenos, pon(p.alDia, { N: rato(menos * min, c) })]] : [],
    cuenta: [pon(p.cuentaChats, { A: num(veces, c), B: num(evita, c, 2), C: num(menos, c) }), pon(p.cuentaTiempo, { A: num(menos, c), B: num(min, c, 2), C: rato(menos * min, c) })],
    ojo: [p.nota, ...(chats !== null && veces > chats ? [p.muchas] : [])], datos: [[p.veces, num(veces, c)], [p.evita, num(evita, c, 2)], [c.t.personas.minutos, num(min, c, 2)]],
  });
}
