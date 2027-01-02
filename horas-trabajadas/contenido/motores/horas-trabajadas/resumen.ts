// contenido/motores/horas-trabajadas/resumen.ts — Cómo se escriben las horas en el idioma de la página, y el resumen que se copia.
import { formaPlural } from "../../../src/lib/kop/archivos";
import type { Cuenta, DeDia, DeTurno } from "./cuentas";
import type { Caja } from "./textos";

export type TextosResumen = Caja["resumen"];
/** El idioma de la página, y si el reloj de este equipo es de 12 horas: así el resumen dice las horas como se ven al escribirlas. */
export interface Como { t: TextosResumen; lang: string; doce: boolean }

export const pon = (texto: string, v: Record<string, string>) => texto.replace(/\{([A-Z]+)\}/g, (x, k: string) => v[k] ?? x);
const limpia = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
export const relojDeDoce = (): boolean => { try { return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 === true; } catch { return false; } };

/** El nombre de un día, 0 = lunes. El 1 de enero de 2024 fue lunes. */
export const dia = (i: number, lang: string) => new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1 + i));
export const titulo = (i: number, lang: string) => { const s = dia(i, lang); return s.charAt(0).toLocaleUpperCase(lang) + s.slice(1); };
export const lista = (l: number[], lang: string) => new Intl.ListFormat(lang).format(l.map((i) => dia(i, lang)));

/** 1350 → «22:30» o «10:30 p. m.». */
export const hora = (m: number, { lang, doce }: Como) => limpia(new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", hourCycle: doce ? "h12" : "h23", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, 0, m)));
/** 2490 → «41 h 30 min». */
export function horas(min: number, { t, lang }: Como): string {
  const n = new Intl.NumberFormat(lang), A = n.format(Math.floor(min / 60)), B = n.format(min % 60);
  return pon(min % 60 === 0 ? t.soloHoras : min < 60 ? t.soloMinutos : t.horasMinutos, { A, B });
}
/** 2490 → «41,5 horas». Siempre de los minutos totales, hasta dos cifras. */
export function decimal(min: number, { t, lang }: Como): string {
  const h = min / 60;
  return pon(h === 1 ? t.decimal[0] : formaPlural(h, t.decimal[1]), { N: new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(h) });
}
/** Lo de día y lo de noche; null si no se pueden separar. Con `conDecimal`, los dos números de cada uno. */
export function partes(x: { deDia: number | null; deNoche: number | null }, c: Como, conDecimal = false): string | null {
  if (x.deDia === null || x.deNoche === null) return null;
  const di = (m: number) => (conDecimal ? pon(c.t.conDecimal, { A: horas(m, c), B: decimal(m, c) }) : horas(m, c));
  return pon(c.t.partes, { A: di(x.deDia), B: di(x.deNoche) });
}

const elTurno = (t: DeTurno, c: Como) => pon(c.t.turno, { A: hora(t.entra, c), B: hora(t.sale, c) }) + (t.cruza ? ` ${c.t.otroDia}` : "") + (t.descanso ? pon(c.t.descanso, { N: new Intl.NumberFormat(c.lang).format(t.descanso) }) : "");
const elDia = (d: DeDia, i: number, c: Como, separa: boolean) => {
  const p = separa ? partes(d, c) : null;
  return pon(c.t.dia, { DIA: titulo(i, c.lang), TURNOS: d.turnos.filter((t) => t.completo).map((t) => elTurno(t, c)).join("; "), HORAS: horas(d.neto, c) }) + (p ? ` (${p})` : "");
};
/** Una línea por día trabajado y el total. Lo que no sumó también se dice: así nadie lo toma por una semana completa. */
export function resumen(x: Cuenta, c: Como): string {
  if (x.neto === null) return "";
  const separa = x.deDia !== null, p = partes(x, c, true);
  return [
    c.t.titulo, ...x.dias.flatMap((d, i) => (d.completos ? [elDia(d, i, c, separa)] : [])),
    pon(c.t.total, { A: horas(x.neto, c), B: decimal(x.neto, c) }), ...(p ? [p] : []), ...(x.faltan.length ? [pon(c.t.falta, { DIAS: lista(x.faltan, c.lang) })] : []),
  ].join("\n");
}
