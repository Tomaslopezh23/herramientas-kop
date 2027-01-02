// contenido/motores/tarjeta-de-evento/fechas.ts — Fechas y horas: escritas como se dicen, y la misma hora en otro país.
//
// Una fecha es «2027-03-20» y una hora «19:00», tal como salen del calendario. Nunca pasan por la hora del dispositivo: las cuentas de
// días se hacen en UTC y las de países con Intl y su zona IANA, que sabe qué diferencia hay ESE día. Nada de restas fijas.
import type { Palabras } from "./textos";

export type Reloj = "12" | "24";
const DIA = 86_400_000;
const dos = (n: number) => String(n).padStart(2, "0");

/** Cambia {A}, {B}… de una sola vez: lo que escribe la persona puede traer llaves. */
export const pon = (t: string, v: Record<string, string>) => t.replace(/\{([A-Z]+)\}/g, (x, k: string) => v[k] ?? x);

/** Los milisegundos de esa fecha y hora como si fueran UTC; null si no existe (30 de febrero, o un año a medio escribir). */
export function aUtc(f: string, h = "00:00"): number | null {
  const a = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f), b = /^(\d\d):(\d\d)$/.exec(h);
  if (!a || !b || +a[1] < 1900 || +a[1] > 2200 || +b[1] > 23 || +b[2] > 59) return null;
  const t = Date.UTC(+a[1], +a[2] - 1, +a[3], +b[1], +b[2]);
  return new Date(t).getUTCDate() === +a[3] && new Date(t).getUTCMonth() === +a[2] - 1 ? t : null;
}
export const deUtc = (t: number) => { const d = new Date(t); return { fecha: `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`, hora: `${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())}` }; };
export const masDias = (f: string, n: number) => deUtc(aUtc(f)! + n * DIA).fecha;
/** La fecha de hoy en el calendario de la persona. */
export const hoyDe = (ahora: number) => { const d = new Date(ahora); return { fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, hora: `${dos(d.getHours())}:${dos(d.getMinutes())}` }; };

/** El país del navegador si habla el idioma de la página: decide el reloj, la hoja y el primer país. */
export function regionDe(lang: string, idiomas: readonly string[]): string | null {
  for (const l of idiomas) { try { const x = new Intl.Locale(l); if (x.language === lang.split("-")[0] && x.region && /^[A-Z]{2}$/.test(x.region)) return x.region; } catch { /* uno mal escrito */ } }
  return null;
}
/** En español de América se invita con a. m. y p. m.; en lo demás, lo que diga Intl. */
export function relojDe(lang: string, region: string | null): Reloj {
  if (lang.startsWith("es") && region !== "ES") return "12";
  try { return new Intl.DateTimeFormat(region ? `${lang.split("-")[0]}-${region}` : lang, { hour: "numeric" }).resolvedOptions().hour12 ? "12" : "24"; } catch { return "24"; }
}
const CON_CARTA = ["US", "CA", "MX", "CO", "CL", "VE", "PH", "GT", "SV", "HN", "NI", "CR", "PA", "DO", "PR"];
export const hojaDe = (lang: string, region: string | null): "carta" | "a4" => (region ? CON_CARTA.includes(region) : /^(es|en)\b/.test(lang)) ? "carta" : "a4";

/** Escribe fechas y horas en el idioma de la página. */
export function escritor(lang: string, reloj: Reloj, p: Palabras, ahora: number) {
  const hechos = new Map<string, Intl.DateTimeFormat>();
  const f = (o: Intl.DateTimeFormatOptions) => { const k = JSON.stringify(o); let x = hechos.get(k); if (!x) hechos.set(k, (x = new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }))); return x; };
  const es = lang.startsWith("es"), ano = hoyDe(ahora).fecha.slice(0, 4);
  // «sábado, 20 de marzo» → «sábado 20 de marzo», como se dice en una invitación.
  const corre = (s: string) => (es ? s.replace(/^(\p{L}+), /u, "$1 ") : s);
  const dia = (x: string) => corre(f({ weekday: "long", day: "numeric", month: "long", ...(x.slice(0, 4) !== ano ? { year: "numeric" } : {}) }).format(aUtc(x)!));
  const semana = (x: string) => f({ weekday: "long" }).format(aUtc(x)!);
  /** «sábado 20»; con el mes si no es el mismo de `ref`. En inglés va siempre: sin él, Intl escribe «20 Saturday». */
  const corto = (x: string, ref: string) => corre(f({ weekday: "long", day: "numeric", ...(lang.startsWith("en") || x.slice(0, 7) !== ref.slice(0, 7) ? { month: "long" } : {}) }).format(aUtc(x)!));
  const cifras = (h: string) => f(reloj === "12" ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(aUtc("2000-01-01", h)!).replace(/\s/g, "\u00a0");
  const medianoche = (x: string, fin = false) => pon(fin ? p.medianocheFin : p.medianoche, { A: semana(masDias(x, -1)), B: semana(x) });
  /** La hora de ese día. Las 12:00 a. m. son la medianoche con que EMPIEZA el día: se dice entre cuáles dos. */
  const hora = (x: string, h: string) => (h === "00:00" ? medianoche(x) : h === "12:00" && reloj === "12" ? p.mediodia : cifras(h));
  /** «sábado 20 de marzo, de 7:00 p. m. a 2:00 a. m. del domingo». */
  const cuando = (x: string, ini?: string, fin?: string) => {
    if (!ini) return dia(x);
    if (!fin) return `${dia(x)}, ${hora(x, ini)}`;
    const otro = fin <= ini, d = otro ? masDias(x, 1) : x;
    return `${dia(x)}, ${pon(p.deA, { A: hora(x, ini), B: fin === "00:00" ? medianoche(d, true) : otro ? pon(p.finOtroDia, { A: hora(d, fin), B: semana(d) }) : hora(d, fin) })}`;
  };
  return { dia, semana, corto, cifras, hora, cuando };
}
export type Escritor = ReturnType<typeof escritor>;

// ── Zonas horarias ──────────────────────────────────────────────────────────
const relojes = new Map<string, Intl.DateTimeFormat | null>();
function relojEn(zona: string) {
  let x = relojes.get(zona);
  if (x === undefined) {
    try { x = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch { x = null; }
    relojes.set(zona, x);
  }
  return x;
}
/** ¿Este dispositivo conoce esa zona? Uno viejo puede no tener las nuevas. */
export const conoce = (zona: string) => !!relojEn(zona);
/** Qué hora marca el reloj de allá en ese instante, en milisegundos como si fuera UTC. */
function pared(zona: string, t: number): number {
  const p = Object.fromEntries(relojEn(zona)!.formatToParts(t).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}
export const alla = (zona: string, t: number) => deUtc(pared(zona, t));
/** Los instantes en que el reloj de esa zona marca esa fecha y hora: uno; ninguno si la saltaron; dos si se repite. */
export function instantes(zona: string, fecha: string, hora: string): number[] {
  const u = aUtc(fecha, hora);
  if (u === null) return [];
  const difs = new Set([-DIA, 0, DIA].map((d) => pared(zona, u + d) - (u + d)));
  return [...difs].map((d) => u - d).filter((t) => pared(zona, t) === u).sort((a, b) => a - b);
}
/**
 * Reglas que cambiaron hace poco: si este dispositivo trae las de antes, sus horas de ese lugar están mal. Un día de prueba y la hora que
 * debe dar contra UTC. Las de 2026 salen de data.iana.org/time-zones/tzdb/NEWS (2026b a 2026f): media Canadá, Cuba y Marruecos dejaron
 * de cambiar el reloj, y un navegador de antes de esas versiones los muestra con una hora de diferencia en invierno.
 */
const ENERO = Date.UTC(2027, 0, 15), JULIO = Date.UTC(2026, 6, 1);
const TESTIGOS: Record<string, [zona: string, dia: number, horas: number]> = {
  MX: ["America/Mexico_City", JULIO, -6], PY: ["America/Asuncion", JULIO, -3], KZ: ["Asia/Almaty", JULIO, 5], CU: ["America/Havana", ENERO, -4], MA: ["Africa/Casablanca", ENERO, 0], EH: ["Africa/El_Aaiun", ENERO, 0],
  "CA/vancouver": ["America/Vancouver", ENERO, -7], "CA/calgary": ["America/Edmonton", ENERO, -6], "CA/winnipeg": ["America/Winnipeg", ENERO, -5],
};
/** Los países de esos lugares cuya regla está vieja en este dispositivo. */
export const reglasViejas = (l: { p: string; c: string }[]): string[] => l.filter(({ p, c }) => { const x = TESTIGOS[p] ?? TESTIGOS[`${p}/${c}`]; return x && conoce(x[0]) && pared(x[0], x[1]) - x[1] !== x[2] * 3_600_000; }).map((x) => x.p);
