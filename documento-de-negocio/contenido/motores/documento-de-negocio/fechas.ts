// contenido/motores/documento-de-negocio/fechas.ts — Un día es «2027-01-31», sin hora: así en ningún país sale el día anterior.
const dos = (n: number) => String(n).padStart(2, "0");
/** Hoy, en el reloj de la persona. */
export const hoy = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const utc = (dia: string) => { const m = dia.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const aDia = (d: Date) => d.toISOString().slice(0, 10);
export const esDia = (dia: string) => { const d = utc(dia); return !!d && !Number.isNaN(+d) && aDia(d) === dia && d.getUTCFullYear() >= 1900; };
export const mas = (dia: string, n: number) => { const d = utc(dia)!; d.setUTCDate(d.getUTCDate() + n); return aDia(d); };
export const larga = (dia: string, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utc(dia)!);
export const corta = (dia: string, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(utc(dia)!);
/** «enero de 2027», de «2027-01». */
export const delMes = (mes: string, lang: string) => new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(utc(mes + "-01")!);
export const meses = (lang: string) => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, i, 15))));
/** El mes que acaba de pasar: es el que se informa. */
export const mesPasado = (d = new Date()) => { const x = new Date(Date.UTC(d.getFullYear(), d.getMonth() - 1, 1)); return aDia(x).slice(0, 7); };
