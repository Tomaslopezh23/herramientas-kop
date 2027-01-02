// contenido/motores/tarjeta-de-evento/tarjetas.ts — De lo que la persona escribió a lo que lleva la tarjeta, y a su texto para pegar.
//
// La imagen (./dibujo.ts) y el texto copiado salen de los mismos bloques: por eso dicen lo mismo. Lo vacío no crea ningún bloque.
// Aquí no se dibuja nada: se puede correr con los datos a medias (`falta` dice qué campo falta).
import { alla, aUtc, escritor, hoyDe, instantes, masDias, pon, reglasViejas, type Escritor, type Reloj } from "./fechas";
import { MAX_PAISES, nombrePais, zonaDe, type Lugar } from "./paises";
import { enLineas, leerDecimal, leerJugadores, leerRitmo, pide, salidas, tiempo, type Jugador, type Plan } from "./ritmo";
import type { Palabras } from "./textos";

export type Accion = "invitacion" | "paises" | "aviso" | "partido" | "salidas";
export interface Invitacion { que: string; quien: string; fecha: string; hora: string; fin: string; lugar: string; direccion: string; cuanto: string; gratis: boolean; confirmaA: string; confirmaEn: string; confirmaHasta: string; nota: string }
export interface Paises { evento: string; fecha: string; hora: string; origen: Lugar; destinos: Lugar[]; juntar: boolean }
export type Cosa = "fecha" | "hora" | "lugar" | "precio" | "otro";
export interface Cambio { que: Cosa; nombre: string; antes: string; ahora: string }
export interface Aviso {
  clase: "nuevo" | "cambio"; titulo: string; texto: string; desde: string; desdeHora: string; hasta: string; hastaHora: string; sinFin: boolean; avisa: string; pregunta: string; fechaAviso: string; revisa: string;
  situacion: "cambio" | "cancelado" | "aplazado"; cambios: Cambio[]; era: string; motivo: string; igual: boolean;
}
export type Pieza = "previa" | "alineacion" | "resultado";
export interface Partido {
  pieza: Pieza; a: string; b: string; competencia: string; fecha: string; hora: string; cancha: string;
  equipo: "a" | "b"; jugadores: string; suplentes: string; vista: "lista" | "cancha"; formacion: string; golesA: string; golesB: string; anotoA: string; anotoB: string; penalesA: string; penalesB: string;
}
export interface Grupo { nombre: string; ritmo: string }
export interface Salidas { actividad: "correr" | "caminar" | "bici"; unidad: "km" | "mi"; distancia: string; punto: string; fecha: string; manera: Plan["manera"]; ancla: Plan["ancla"]; hora: string; cada: string; empieza: Plan["empieza"]; grupos: Grupo[] }
export type Datos = { accion: "invitacion"; d: Invitacion } | { accion: "paises"; d: Paises } | { accion: "aviso"; d: Aviso } | { accion: "partido"; d: Partido } | { accion: "salidas"; d: Salidas };

export type CodigoDato = "vacio" | "falta_dato" | "fecha_mala" | "hora_no_existe" | "fechas_cruzadas" | "ritmo_malo" | "ritmo_dudoso" | "distancia_mala" | "marcador_malo" | "formacion_mala" | "minutos_malos";
export interface Falta { codigo: CodigoDato; campo: string }
/** Algo para revisar, que no frena. */
export interface Ojo { c: string; v?: Record<string, string> }
export interface Fila { campo: string; n?: string; izq: string; izqSub?: string; der?: string; derSub?: string }
export type Bloque =
  | { t: "sobre" | "titulo" | "sub" | "parrafo" | "nota"; campo: string; s: string }
  | { t: "dato"; campo: string; palabra: string; s: string }
  | { t: "cambio"; campo: string; palabra: string; pAntes: string; antes: string; pAhora: string; ahora: string }
  | { t: "lista"; campo: string; palabra?: string; cabeza?: [string, string]; filas: Fila[] }
  | { t: "marcador"; a: string; b: string; medio: string; goles?: [string, string] }
  | { t: "cancha"; campo: string; lineas: Jugador[][] };
export interface Tarjeta { bloques: Bloque[]; falta: Falta[]; ojos: Ojo[] }
export interface Contexto { lang: string; reloj: Reloj; p: Palabras; ahora: number }

const WEB = /(?:https?:\/\/|www\.)\S|(?:^|[\s(])[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|co|es|mx|ar|cl|pe|br|uk|io|me|app|page|link|ly|gl|info|edu|gov)(?:\/|[\s),.;]|$)/im;
const junta = (l: string[], con: string) => l.filter(Boolean).join(con);
const esCifra = (s: string) => /^\d{1,3}$/.test(s);

export function armar(x: Datos, c: Contexto): Tarjeta {
  const r: Tarjeta = { bloques: [], falta: [], ojos: [] }, e = escritor(c.lang, c.reloj, c.p, c.ahora);
  // Una fecha a medio escribir se dice y no sale.
  const fecha = (f: string, campo: string) => { if (f && (aUtc(f) === null || f < "1970" || f >= "2100")) { r.falta.push({ codigo: "fecha_mala", campo }); return ""; } return f; };
  const falta = (campo: string, codigo: CodigoDato = "falta_dato") => void r.falta.push({ codigo, campo });
  ({ invitacion, paises, aviso, partido, salidas: lasSalidas })[x.accion](limpio(x.d) as never, r, c, e, fecha, falta);
  if (WEB.test(textos(x.d).join("\n"))) r.ojos.push({ c: "web" });
  return r;
}
/** Todo lo que se escribió, en una lista. */
const textos = (d: unknown): string[] => (typeof d === "string" ? [d] : d && typeof d === "object" ? Object.values(d).flatMap(textos) : []);
/** Lo que no se ve: un teléfono copiado de un chat trae marcas de dirección, y un campo con solo eso parecía lleno. */
const INVISIBLES = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u00ad\u200b\u2060\u202a-\u202e\u2066-\u2069\ufeff]/g;
/** Sin espacios de sobra; los renglones se respetan, las líneas vacías no. */
function limpio<T>(d: T): T {
  if (typeof d === "string") return d.replace(INVISIBLES, "").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n") as T;
  if (Array.isArray(d)) return d.map(limpio) as T;
  return d && typeof d === "object" ? (Object.fromEntries(Object.entries(d).map(([k, v]) => [k, limpio(v)])) as T) : d;
}
type F = (f: string, campo: string) => string;
type N = (campo: string, codigo?: CodigoDato) => void;
const paso = (f: string, h: string, ahora: number) => { const y = hoyDe(ahora); return !!f && (f < y.fecha || (f === y.fecha && !!h && h < y.hora)); };

function invitacion(d: Invitacion, r: Tarjeta, { p, ahora }: Contexto, e: Escritor, fecha: F, falta: N) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), h = fecha(d.confirmaHasta, "confirmaHasta"), cuanto = d.gratis ? p.gratis : d.cuanto;
  if (!d.que && !d.lugar && !d.direccion && !d.quien) return falta("que", "vacio");
  if (d.quien) b.push({ t: "sobre", campo: "quien", s: pon(p.invita, { A: d.quien }) });
  if (d.que) b.push({ t: "titulo", campo: "que", s: d.que }); else falta("que");
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.cuando(f, d.hora, d.hora && d.fin) }); else if (!d.fecha) falta("fecha");
  if (d.lugar || d.direccion) b.push({ t: "dato", campo: d.direccion.length > d.lugar.length ? "direccion" : "lugar", palabra: p.donde, s: junta([d.lugar, d.direccion], "\n") }); else falta("lugar");
  if (cuanto) b.push({ t: "dato", campo: "cuanto", palabra: p.cuanto, s: cuanto });
  const confirma = junta([junta([d.confirmaA, d.confirmaEn], ", "), h && pon(p.hasta, { A: e.dia(h) })], "\n");
  if (confirma) b.push({ t: "dato", campo: d.confirmaA.length > d.confirmaEn.length ? "confirmaA" : "confirmaEn", palabra: d.confirmaA || d.confirmaEn ? p.confirma : p.confirmaSolo, s: confirma });
  if (d.nota) b.push({ t: "dato", campo: "nota", palabra: p.nota, s: d.nota });
  if (paso(f, d.hora, ahora)) r.ojos.push({ c: "ya_paso" });
  if (!d.hora) r.ojos.push({ c: d.fin ? "fin_sin_hora" : "sin_hora" });
  if (d.hora && d.fin && d.fin === d.hora) r.ojos.push({ c: "misma_hora" });
  if (!cuanto) r.ojos.push({ c: "sin_cuanto" });
  if (!d.confirmaA && !d.confirmaEn) r.ojos.push({ c: "sin_confirmar" });
  if (f && h && h > f) r.ojos.push({ c: "confirma_tarde" });
}

/** Una hora de allá, con la fecha que cae. */
export interface Alla { lugar: Lugar; nombre: string; fecha: string; hora: string }
function paises(d: Paises, r: Tarjeta, { p, lang, ahora }: Contexto, e: Escritor, fecha: F, falta: N) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), z = zonaDe(d.origen), nombre = (l: Lugar) => { const n = nombrePais(l.p, lang), c = (p.ciudades as Record<string, string>)[l.c]; return c ? pon(p.lugarCiudad, { A: n, B: c }) : n; };
  if (!d.evento && !d.fecha && !d.hora && !d.destinos.length) return falta("fecha", "vacio");
  b.push({ t: "titulo", campo: "evento", s: d.evento || p.horaEvento });
  if (f) b.push({ t: "sub", campo: "fecha", s: e.dia(f) }); else if (!d.fecha) falta("fecha");
  if (!d.hora) falta("hora");
  if (!d.destinos.length) falta("destinos");
  if (!f || !d.hora || !z) return;
  const [t, otra] = instantes(z, f, d.hora);
  if (t === undefined) return falta("hora", "hora_no_existe");
  const todos = [d.origen, ...d.destinos.slice(0, MAX_PAISES)].map((lugar): Alla => ({ lugar, nombre: nombre(lugar), ...alla(zonaDe(lugar)!, t) }));
  const grupos: Alla[][] = [];
  for (const x of todos) { const g = d.juntar && grupos.find(([y]) => y.hora === x.hora && y.fecha === x.fecha); if (g) g.push(x); else grupos.push([x]); }
  b.push({ t: "lista", campo: "destinos", filas: grupos.map((g) => {
    const [x] = g, otro = x.fecha !== f, cero = x.hora === "00:00";
    // En otra fecha va el día escrito. La medianoche dice entre cuáles dos días cae.
    return { campo: "destinos", izq: g.map((y) => y.nombre).join(" · "), der: e.cifras(x.hora), ...(cero ? { derSub: otro ? `${e.corto(x.fecha, f)}, ${e.hora(x.fecha, x.hora)}` : e.hora(x.fecha, x.hora) } : otro ? { derSub: e.corto(x.fecha, f) } : {}) };
  }) });
  if (otra !== undefined) r.ojos.push({ c: "hora_doble", v: { A: nombre(d.origen) } });
  const dobles = todos.slice(1).filter((x) => instantes(zonaDe(x.lugar)!, x.fecha, x.hora).length > 1); if (dobles.length) r.ojos.push({ c: "hora_doble_alla", v: { A: dobles.map((x) => x.nombre).join(", ") } });
  const viejas = reglasViejas([d.origen, ...d.destinos]); if (viejas.length) r.ojos.push({ c: "reglas_viejas", v: { A: [...new Set(viejas)].map((x) => nombrePais(x, lang)).join(", ") } });
  if (t < ahora) r.ojos.push({ c: "ya_paso" }); else if (t - ahora > 183 * 86_400_000) r.ojos.push({ c: "muy_lejos" });
}
/** Lo que comprueba cada renglón: de vuelta a la hora de origen da el mismo instante. */
export function cuadran(d: Paises): boolean {
  const [t] = instantes(zonaDe(d.origen)!, d.fecha, d.hora);
  return t !== undefined && d.destinos.every((l) => { const z = zonaDe(l)!, x = alla(z, t); return instantes(z, x.fecha, x.hora).includes(t); });
}

function aviso(d: Aviso, r: Tarjeta, { p, ahora }: Contexto, e: Escritor, fecha: F, falta: N) {
  const b = r.bloques, cambio = d.clase === "cambio", quedan = d.cambios.filter((x) => x.antes || x.ahora);
  if (!d.titulo && !(cambio ? quedan.length || d.motivo : d.texto)) return falta("titulo", "vacio");
  const titulo = () => { if (d.titulo) b.push({ t: "titulo", campo: "titulo", s: d.titulo }); else falta("titulo"); };
  if (!cambio) {
    titulo();
    if (d.texto) b.push({ t: "parrafo", campo: "texto", s: d.texto });
    const ini = fecha(d.desde, "desde"), fin = d.sinFin ? "" : fecha(d.hasta, "hasta"), hi = ini && d.desdeHora, hf = (fin || ini) && !d.sinFin ? d.hastaHora : "", fecha2 = fin || (hf ? ini : ""), unDia = !!ini && fecha2 === ini;
    // Una hora sin su día no se puede escribir: se pide el día, no se pierde la hora.
    if (d.desdeHora && !d.desde) falta("desde"); else if (d.hastaHora && !d.sinFin && !d.desde && !d.hasta) falta("hasta");
    /** Termina esa noche: a las 12:00 a. m. o de madrugada, ya es el día siguiente. */
    const noche = unDia && !!hf && (hf === "00:00" || (!!hi && !fin && hf <= hi));
    const con = (f: string, h: string) => (h ? `${e.dia(f)}, ${e.hora(f, h)}` : e.dia(f));
    if (ini && fecha2 && (fecha2 < ini || (fin === ini && hi && hf && hf <= hi && !noche))) falta("hasta", "fechas_cruzadas");
    else {
      const s = unDia ? pon(p.unDia, { A: hi && hf ? e.cuando(ini, hi, hf) : hf ? `${e.dia(ini)}, ${pon(p.hastaHora, { A: e.hora(noche ? masDias(ini, 1) : ini, hf) })}` : con(ini, hi) })
        : ini && fecha2 ? pon(p.desdeHasta, { A: con(ini, hi), B: con(fecha2, hf) }) : ini ? pon(d.sinFin ? p.desdeNuevo : p.desde, { A: con(ini, hi) }) : fecha2 ? pon(p.hastaEl, { A: con(fecha2, hf) }) : d.sinFin ? p.nuevoAviso : "";
      if (s) b.push({ t: "dato", campo: "desde", palabra: p.aplica, s });
      if (fecha2 && paso(noche ? masDias(fecha2, 1) : fecha2, hf, ahora)) r.ojos.push({ c: "ya_paso" });
    }
    if (!ini && !fecha2 && !d.sinFin) r.ojos.push({ c: "sin_vigencia" });
    if (d.sinFin && !d.revisa) r.ojos.push({ c: "sin_revisar" });
  } else {
    const suelto = quedan.length === 1 && quedan[0].que !== "otro" ? p.cambioDe[quedan[0].que] : p.cambios;
    b.push({ t: "sobre", campo: "situacion", s: d.situacion === "cambio" ? suelto : d.situacion === "cancelado" ? p.cancelado : p.aplazado });
    titulo();
    if (d.situacion === "cambio") {
      const dice = (x: Cambio, v: string, campo: string) => { if (!v) return ""; if (x.que === "fecha") { const f = fecha(v, campo); return f && e.dia(f); } return x.que === "hora" ? (v === "00:00" ? p.ceroHoras : e.hora("2000-01-01", v)) : v; };
      d.cambios.slice(0, 4).forEach((x, i) => {
        if (!x.antes && !x.ahora) return;
        const campo = `cambio${i}`, antes = dice(x, x.antes, campo), ahoraEs = dice(x, x.ahora, campo);
        if (!x.ahora) return falta(campo);
        if (!ahoraEs) return;
        b.push({ t: "cambio", campo, palabra: x.que === "otro" ? x.nombre : p.cosa[x.que], pAntes: p.antes, antes, pAhora: p.ahora, ahora: ahoraEs });
        if (!antes) r.ojos.push({ c: "sin_antes" }); else if (antes === ahoraEs) r.ojos.push({ c: "igual_que_antes" });
        if (x.que === "fecha" && paso(x.ahora, "", ahora)) r.ojos.push({ c: "ya_paso" });
      });
      if (!quedan.length) falta("cambio0");
    } else {
      const era = fecha(d.era, "era");
      if (era) b.push({ t: "cambio", campo: "era", palabra: p.cosa.fecha, pAntes: p.antes, antes: e.dia(era), pAhora: p.ahora, ahora: d.situacion === "cancelado" ? p.yaNo : p.sinFecha });
      else b.push({ t: "parrafo", campo: "situacion", s: d.situacion === "cancelado" ? p.yaNo : p.sinFecha });
      if (!d.era) r.ojos.push({ c: "sin_era" });
    }
    if (d.motivo) b.push({ t: "dato", campo: "motivo", palabra: p.motivo, s: d.motivo });
    if (d.igual && d.situacion === "cambio") b.push({ t: "parrafo", campo: "igual", s: p.igual });
  }
  if (d.avisa) b.push({ t: "dato", campo: "avisa", palabra: p.avisa, s: d.avisa });
  if (d.pregunta) b.push({ t: "dato", campo: "pregunta", palabra: p.pregunta, s: d.pregunta });
  const del = fecha(d.fechaAviso, "fechaAviso"), rev = cambio ? "" : fecha(d.revisa, "revisa");
  if (del) b.push({ t: "dato", campo: "fechaAviso", palabra: p.avisoDel, s: e.dia(del) }); else if (!d.fechaAviso) r.ojos.push({ c: "sin_fecha_aviso" });
  if (rev) b.push({ t: "dato", campo: "revisa", palabra: p.revisa, s: e.dia(rev) });
  if (rev && del && rev < del) r.ojos.push({ c: "revisa_antes" });
}

function partido(d: Partido, r: Tarjeta, { p, ahora }: Contexto, e: Escritor, fecha: F, falta: N) {
  const b = r.bloques, f = fecha(d.fecha, "fecha");
  if (!d.a && !d.b && !(d.pieza === "alineacion" && d.jugadores)) return falta("a", "vacio");
  if (d.hora && !d.fecha && d.pieza !== "resultado") falta("fecha"); // la hora sola no saldría
  b.push({ t: "sobre", campo: "competencia", s: junta([p.piezas[d.pieza], d.competencia], " · ") });
  if (d.pieza === "alineacion") {
    const nuestro = d[d.equipo], rival = d[d.equipo === "a" ? "b" : "a"], j = leerJugadores(d.jugadores), sup = leerJugadores(d.suplentes), dice = (x: Jugador) => junta([x.n, x.nombre], " ");
    if (nuestro) b.push({ t: "titulo", campo: d.equipo, s: nuestro }); else falta(d.equipo);
    const detalle = junta([rival && pon(p.contra, { A: rival }), d.vista === "cancha" ? d.formacion : ""], " · "); if (detalle) b.push({ t: "sub", campo: d.equipo === "a" ? "b" : "a", s: detalle });
    const cu = junta([f && e.cuando(f, d.hora), d.cancha], "\n"); if (cu) b.push({ t: "sub", campo: "cancha", s: cu });
    if (!j.length) falta("jugadores");
    else if (d.vista === "cancha") { if (d.formacion && pide(d.formacion) === j.length) b.push({ t: "cancha", campo: "jugadores", lineas: enLineas(j, d.formacion) }); else falta("formacion", "formacion_mala"); }
    else b.push({ t: "lista", campo: "jugadores", filas: j.map((x) => ({ campo: "jugadores", n: x.n, izq: x.nombre || x.n, ...(x.nombre ? {} : { n: "" }) })) });
    if (sup.length) b.push({ t: "dato", campo: "suplentes", palabra: p.suplentes, s: sup.map(dice).join(", ") });
    return;
  }
  for (const k of ["a", "b"] as const) if (!d[k]) falta(k);
  if (!d.a || !d.b) return;
  const fin = d.pieza === "resultado", g = [d.golesA, d.golesB] as [string, string];
  if (fin) { g.forEach((x, i) => { if (!x) falta(i ? "golesB" : "golesA"); else if (!esCifra(x)) falta(i ? "golesB" : "golesA", "marcador_malo"); }); }
  const bien = fin && g.every(esCifra), numeros = g.map((x) => String(Number(x))) as [string, string];
  b.push({ t: "marcador", a: d.a, b: d.b, medio: p.vs, ...(bien ? { goles: numeros } : {}) });
  if (fin) {
    // Penales, solo con empate.
    if (bien && numeros[0] === numeros[1] && (d.penalesA || d.penalesB)) {
      if (!esCifra(d.penalesA) || !esCifra(d.penalesB) || Number(d.penalesA) === Number(d.penalesB)) falta("penalesA", "marcador_malo");
      else b.push({ t: "dato", campo: "penales", palabra: p.penales, s: `${d.a} ${Number(d.penalesA)}, ${d.b} ${Number(d.penalesB)}` });
    }
    for (const [campo, equipo, quien] of [["anotoA", d.a, d.anotoA], ["anotoB", d.b, d.anotoB]] as const) if (quien) b.push({ t: "dato", campo, palabra: pon(p.anoto, { A: equipo }), s: quien.split("\n").join(", ") });
  }
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.cuando(f, fin ? "" : d.hora) });
  if (d.cancha) b.push({ t: "dato", campo: "cancha", palabra: p.donde, s: d.cancha });
  if (!fin) { if (!f) r.ojos.push({ c: "sin_fecha" }); else if (paso(f, d.hora, ahora)) r.ojos.push({ c: "ya_paso" }); if (!d.hora) r.ojos.push({ c: "sin_hora" }); if (!d.cancha) r.ojos.push({ c: "sin_cancha" }); }
}

/** De 2 a 8 grupos. */
export const MAX_GRUPOS = 8;
const MAX = { correr: [0.1, 500], caminar: [0.1, 500], bici: [0.1, 1000] } as const;
function lasSalidas(d: Salidas, r: Tarjeta, { p, lang, ahora }: Contexto, e: Escritor, fecha: F, falta: N) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), bici = d.actividad === "bici", dist = leerDecimal(d.distancia, MAX[d.actividad][0], MAX[d.actividad][1]), gr = d.grupos.slice(0, MAX_GRUPOS).filter((g) => g.nombre || g.ritmo);
  if (!d.distancia && !gr.some((g) => g.ritmo) && !d.punto) return falta("distancia", "vacio");
  const num = (n: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 3 }).format(n);
  b.push({ t: "titulo", campo: "distancia", s: dist ? pon(p.salida[d.actividad], { A: pon(p.distancia[d.unidad], { N: num(dist) }).replace(" ", "\u00a0") }) : p.actividad[d.actividad] });
  if (!d.distancia) falta("distancia"); else if (!dist) falta("distancia", "distancia_mala");
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.dia(f) });
  if (d.punto) b.push({ t: "dato", campo: "punto", palabra: p.encuentro, s: d.punto });
  let bien = !!dist;
  const v = gr.map((g) => {
    const i = d.grupos.indexOf(g), campo = `ritmo${i}`;
    if (!g.ritmo) { falta(campo); bien = false; return 0; }
    if (bici) { const n = leerDecimal(g.ritmo, 3, 90); if (n === null) { falta(campo, "ritmo_malo"); bien = false; } return n ?? 1; }
    const x = leerRitmo(g.ritmo);
    if (x && "s" in x) return x.s;
    falta(campo, x ? "ritmo_dudoso" : "ritmo_malo"); bien = false; return 1;
  });
  if (gr.length < 2) { if (!d.grupos.some((g, i) => !g.ritmo && r.falta.some((q) => q.campo === `ritmo${i}`))) falta(`ritmo${Math.max(0, d.grupos.findIndex((g) => !g.ritmo))}`); bien = false; }
  if (!d.hora) { falta("hora"); bien = false; }
  const cada = Number(d.cada);
  if (d.manera === "cada" && !(/^\d{1,3}$/.test(d.cada) && cada >= 1 && cada <= 120)) { falta("cada", "minutos_malos"); bien = false; }
  if (!bien) return;
  const h0 = +d.hora.slice(0, 2) * 60 + +d.hora.slice(3), t = v.map((x) => tiempo(dist!, x, bici)), q = salidas(t, { manera: d.manera, ancla: d.ancla, hora: h0, cada, empieza: d.empieza });
  const base = f || "2000-01-02", dia = (m: number) => Math.floor(m / 1440), hora = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
  /** El día solo si no es el de la salida; sin fecha, «el día anterior». */
  const otro = (m: number) => { const n = dia(m); return !n ? "" : f ? e.corto(new Date(aUtc(base)! + n * 86_400_000).toISOString().slice(0, 10), f) : n === -1 ? p.anterior : n === 1 ? p.siguiente : pon(n < 0 ? p.diasAntes : p.diasDespues, { N: num(Math.abs(n)) }); };
  const ritmo = (x: number) => (bici ? pon(p.velocidad[d.unidad], { N: num(x) }) : pon(p.ritmo[d.unidad], { N: `${Math.floor(Math.round(x) / 60)}:${String(Math.round(x) % 60).padStart(2, "0")}` }));
  const filas = gr.map((g, i) => ({ sale: q[i].sale, fila: { campo: `ritmo${d.grupos.indexOf(g)}`, izq: g.nombre || pon(p.grupoN, { N: num(d.grupos.indexOf(g) + 1) }), izqSub: `${ritmo(v[i])}, ${pon(p.llega, { A: junta([e.cifras(hora(q[i].llega)), otro(q[i].llega)], ", ") })}`, der: e.cifras(hora(q[i].sale)), ...(otro(q[i].sale) ? { derSub: otro(q[i].sale) } : {}) } }));
  b.push({ t: "lista", campo: "grupos", cabeza: [p.elGrupo, p.sale], filas: filas.sort((x, y) => x.sale - y.sale).map((x) => x.fila) }, { t: "nota", campo: "aprox", s: p.aprox });
  if (q.some((x) => x.sale < 0)) r.ojos.push({ c: "sale_antes" });
  if (!f) r.ojos.push({ c: "sin_fecha" }); else if (paso(f, d.hora, ahora)) r.ojos.push({ c: "ya_paso" });
  if (!d.punto) r.ojos.push({ c: "sin_punto" });
}

/** Lo mismo que la tarjeta, en texto sencillo: cada bloque, en el mismo orden. */
export function enTexto(bloques: Bloque[]): string {
  const l = bloques.map((b): string => {
    switch (b.t) {
      case "dato": return `${b.palabra}: ${b.s}`;
      case "cambio": return junta([b.palabra, b.antes && `${b.pAntes}: ${b.antes}`, `${b.pAhora}: ${b.ahora}`], "\n");
      case "marcador": return b.goles ? `${b.a} ${b.goles[0]} - ${b.goles[1]} ${b.b}` : `${b.a} ${b.medio} ${b.b}`;
      case "cancha": return b.lineas.map((x) => x.map((j) => junta([j.n, j.nombre], " ")).join(", ")).join("\n");
      case "lista": return b.filas.map((f) => `${junta([f.n ?? "", f.izq], " ")}${f.der ? `: ${b.cabeza ? `${b.cabeza[1].toLocaleLowerCase()} ` : ""}${f.der}` : ""}${f.derSub ? ` (${f.derSub})` : ""}${f.izqSub ? `, ${f.izqSub}` : ""}`).join("\n");
      default: return b.s;
    }
  });
  return l.join("\n\n").replace(/\u00a0/g, " ");
}
