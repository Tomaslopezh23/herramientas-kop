// contenido/motores/horas-trabajadas/cuentas.ts — Las cuentas de la semana. Todo en minutos enteros; el decimal se saca al final, de los minutos.
//
// Un turno empieza en el minuto 0 a 1439 de su día y, si sale antes de lo que entró, termina al otro día. Sin fechas: no se ajusta el cambio
// de hora de verano. Sin textos: los problemas son códigos, y sus palabras están en ./textos.ts.

export const TOPES = { turnos: 6, largo: 16 * 60, pausa: 180 };
export const DIAS = 7, DIA = 1440;
export type Parte = "dia" | "noche";
export type Lado = "entrada" | "salida";
export interface Turno {
  id: number;
  /** HH:MM en 24 horas, o «» (así lo entrega input type="time"). */
  entrada: string;
  salida: string;
  /** Como se escribió: los minutos que no se pagan. */
  descanso: string;
  /** Con las horas de la noche separadas, en cuál parte cayó el descanso. */
  parte: Parte | null;
  /** La hora que quedó a medias (sin minutos, o sin a. m. o p. m.). No se guarda. */
  medias?: Partial<Record<Lado, boolean>>;
}
export interface Noche { va: boolean; desde: string; hasta: string }
export interface Semana { dias: Turno[][]; noche: Noche }

let cuenta = 0;
export const turnoNuevo = (x: Partial<Turno> = {}): Turno => ({ entrada: "", salida: "", descanso: "0", parte: null, ...x, id: ++cuenta });
export const semanaNueva = (noche: Noche = { va: false, desde: "", hasta: "" }): Semana => ({ dias: Array.from({ length: DIAS }, () => [turnoNuevo()]), noche });

/** «22:30» → 1350. Lo que no es una hora, null. */
export const aMinutos = (s: string): number | null => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** Los minutos del descanso. Vacío es 0; lo que no son solo cifras («1:30», «30 min»), null: no se adivina. */
export const leerDescanso = (s: string): number | null => { const x = s.trim(); return !x ? 0 : /^\d{1,4}$/.test(x) ? Number(x) : null; };
export const tieneAlgo = (t: Turno) => !!(t.entrada || t.salida || t.medias?.entrada || t.medias?.salida || leerDescanso(t.descanso) !== 0);

export type Problema = "falta_todo" | "falta_entrada" | "falta_salida" | "entrada_a_medias" | "salida_a_medias" | "hora_igual" | "descanso_malo" | "descanso_largo";
export interface DeTurno {
  /** null: cuenta, o está vacío. */
  problema: Problema | null;
  completo: boolean;
  /** Salió al otro día. */
  cruza: boolean;
  /** Más de 16 horas: cuenta, y se pregunta. */
  largo: boolean;
  entra: number;
  sale: number;
  /** De la entrada a la salida, sin descontar nada. */
  bruto: number;
  descanso: number;
  neto: number;
  /** Con el descanso ya descontado. null: no se pueden separar todavía. */
  deDia: number | null;
  deNoche: number | null;
  /** Hay horas de día y de noche, y un descanso: hay que decir de cuál sale. */
  pregunta: boolean;
  /** El descanso no cabe en la parte elegida: cuántos minutos tiene esa parte. */
  noCabe: number | null;
  /** El día (0 a 6) del turno con el que se pisa. */
  pisa: number | null;
}
export interface DeDia { turnos: DeTurno[]; completos: number; neto: number; deDia: number | null; deNoche: number | null }
export interface Cuenta {
  dias: DeDia[];
  completos: number;
  /** null: hay turnos que se pisan. */
  neto: number | null;
  deDia: number | null;
  deNoche: number | null;
  noche: "apagada" | "falta" | "iguales" | "bien";
  /** Los días con algo que no sumó, los que se pisan y los que no dejan separar la noche. */
  faltan: number[];
  sePisan: number[];
  sinSeparar: number[];
}

/** Cuántos minutos del turno [a, b) caen en la noche. Un turno toca hasta tres noches: la que venía, la de ese día y la del siguiente. */
export function minutosDeNoche(a: number, b: number, desde: number, hasta: number): number {
  const dura = (hasta - desde + DIA) % DIA;
  let n = 0;
  for (const k of [-1, 0, 1]) n += Math.max(0, Math.min(b, k * DIA + desde + dura) - Math.max(a, k * DIA + desde));
  return n;
}

const VACIO: DeTurno = { problema: null, completo: false, cruza: false, largo: false, entra: 0, sale: 0, bruto: 0, descanso: 0, neto: 0, deDia: null, deNoche: null, pregunta: false, noCabe: null, pisa: null };
function deTurno(t: Turno, noche: [number, number] | null): DeTurno {
  const mal = (problema: Problema): DeTurno => ({ ...VACIO, problema });
  if (t.medias?.entrada) return mal("entrada_a_medias");
  if (t.medias?.salida) return mal("salida_a_medias");
  const entra = aMinutos(t.entrada), hasta = aMinutos(t.salida);
  if (entra === null && hasta === null) return tieneAlgo(t) ? mal("falta_todo") : VACIO; // solo el descanso: se dice, para que nadie crea que ya se restó
  if (entra === null) return mal("falta_entrada");
  if (hasta === null) return mal("falta_salida");
  if (entra === hasta) return mal("hora_igual");
  const descanso = leerDescanso(t.descanso);
  if (descanso === null) return mal("descanso_malo");
  const cruza = hasta < entra, sale = hasta + (cruza ? DIA : 0), bruto = sale - entra;
  if (descanso >= bruto) return mal("descanso_largo");
  const r: DeTurno = { ...VACIO, completo: true, cruza, largo: bruto > TOPES.largo, entra, sale, bruto, descanso, neto: bruto - descanso };
  if (!noche) return r;
  const n = minutosDeNoche(entra, sale, ...noche), d = bruto - n, pregunta = descanso > 0 && n > 0 && d > 0, parte = pregunta ? t.parte : n > 0 ? "noche" : "dia";
  if (!parte) return { ...r, pregunta };
  const suya = parte === "noche" ? n : d;
  if (descanso > suya) return { ...r, pregunta, noCabe: suya };
  return { ...r, pregunta, deDia: d - (parte === "dia" ? descanso : 0), deNoche: n - (parte === "noche" ? descanso : 0) };
}

/**
 * Marca los que se pisan. Quien parte una noche en dos escribe el segundo pedazo («2:00 a 6:00») en el mismo día del primero («20:00 a 1:00»),
 * aunque ya es la madrugada siguiente: ese se acepta si cabe en cualquiera de los dos lugares. También si el primero terminó antes de las 12
 * («20:00 a 23:00» y «0:30 a 3:00»), con una pausa de hasta TOPES.pausa.
 */
function marcarPisados(dias: DeDia[]) {
  type Puesto = { t: DeTurno; dia: number; a: number; b: number };
  const fijos: Puesto[] = [], dobles: Puesto[] = [];
  dias.forEach(({ turnos }, dia) => turnos.forEach((t, i) => {
    if (!t.completo) return;
    const p = { t, dia, a: dia * DIA + t.entra, b: dia * DIA + t.sale };
    (turnos.slice(0, i).some((x) => x.completo && t.entra >= x.sale - DIA && t.entra < x.entra && (x.cruza || t.entra + DIA - x.sale <= TOPES.pausa)) ? dobles : fijos).push(p);
  }));
  const choca = (p: Puesto, l: Puesto[], mas = 0) => l.filter((x) => p.a + mas < x.b && x.a < p.b + mas);
  const marca = (p: Puesto, con: Puesto[]) => { for (const x of con) { p.t.pisa ??= x.dia; x.t.pisa ??= p.dia; } };
  fijos.forEach((p, i) => marca(p, choca(p, fijos.slice(0, i))));
  for (const p of dobles) {
    const aqui = choca(p, fijos);
    if (aqui.length && !choca(p, fijos, DIA).length) { p.a += DIA; p.b += DIA; } else marca(p, aqui);
    fijos.push(p);
  }
}

const suma = (l: (number | null)[]) => l.reduce<number | null>((a, b) => (a === null || b === null ? null : a + b), 0);
const indices = (l: DeDia[], si: (d: DeDia) => boolean) => l.flatMap((d, i) => (si(d) ? [i] : []));

export function contar({ dias, noche }: Semana): Cuenta {
  const desde = aMinutos(noche.desde), hasta = aMinutos(noche.hasta), estado = !noche.va ? "apagada" : desde === null || hasta === null ? "falta" : desde === hasta ? "iguales" : "bien";
  const corte: [number, number] | null = estado === "bien" ? [desde!, hasta!] : null;
  const l = dias.map((d): DeDia => {
    const turnos = d.map((t) => ({ ...deTurno(t, corte) })), si = turnos.filter((t) => t.completo);
    return { turnos, completos: si.length, neto: si.reduce((a, t) => a + t.neto, 0), deDia: corte ? suma(si.map((t) => t.deDia)) : null, deNoche: corte ? suma(si.map((t) => t.deNoche)) : null };
  });
  marcarPisados(l);
  const sePisan = indices(l, (d) => d.turnos.some((t) => t.pisa !== null)), si = <T,>(x: T) => (sePisan.length ? null : x);
  return {
    dias: l, completos: l.reduce((a, d) => a + d.completos, 0), noche: estado, sePisan,
    neto: si(l.reduce((a, d) => a + d.neto, 0)), deDia: corte ? si(suma(l.map((d) => d.deDia))) : null, deNoche: corte ? si(suma(l.map((d) => d.deNoche))) : null,
    faltan: indices(l, (d) => d.turnos.some((t) => t.problema)), sinSeparar: corte ? indices(l, (d) => d.deDia === null) : [],
  };
}

export type Codigo = "vacio" | "falta_hora" | "hora_igual" | "descanso_malo" | "descanso_largo" | "se_pisan" | "no_se_pudo";
/** Por qué no hay resumen que copiar. null: sí hay. */
export function queImpide(c: Cuenta): Codigo | null {
  if (c.sePisan.length) return "se_pisan";
  if (c.completos) return null;
  const p = c.dias.flatMap((d) => d.turnos).find((t) => t.problema)?.problema;
  return !p ? "vacio" : p === "hora_igual" || p === "descanso_malo" || p === "descanso_largo" ? p : "falta_hora";
}

/** Hasta dónde llega «Repetir en los días de abajo»: el viernes. */
export const diasDeAbajo = (dia: number): number[] => Array.from({ length: Math.max(0, 4 - dia) }, (_, i) => dia + 1 + i);
export const sePuedeRepetir = (d: DeDia, dia: number) => dia < 4 && d.completos > 0 && d.turnos.every((t) => !t.problema);
export function repetir(s: Semana, dia: number): Semana {
  const van = s.dias[dia].filter(tieneAlgo), a = diasDeAbajo(dia);
  return { ...s, dias: s.dias.map((d, i) => (a.includes(i) ? van.map((t) => turnoNuevo({ ...t, medias: undefined })) : d)) };
}
