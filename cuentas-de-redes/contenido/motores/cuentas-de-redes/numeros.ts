// contenido/motores/cuentas-de-redes/numeros.ts — Leer un número como lo escribe la gente y volver a escribirlo, sin decimales flotantes: un
// número es un entero (BigInt) y cuántas de sus cifras van después de la coma. La misma manera de documento-de-negocio/numeros.ts (un motor
// no puede depender de otro); lo propio está al final: qué es cada casilla (`leerComo`) y las fracciones exactas.
//
// «1.500» es mil quinientos en Colombia y uno con cinco en México: si puede ser de dos maneras, se dice (`dudoso`) y la persona elige.
export interface Num { n: bigint; d: number }
/** El signo que separa los miles. */
export type Miles = "" | "." | ",";
export type Leido =
  | { que: "vacio" } | { que: "mal" } | { que: "largo" }
  | { que: "dudoso"; miles: Num; decimal: Num; /** Con qué signo está escrito. */ signo: "." | "," }
  | { que: "bien"; v: Num; /** Se podía leer de otra manera: cuál, y cómo escribirla sin dudas. */ otra?: { v: Num; texto: string } };

/** Los enteros grandes que se usan (el sitio no deja escribirlos como 0n). */
export const B0 = BigInt(0), B1 = BigInt(1), B2 = BigInt(2), B10 = BigInt(10), B100 = BigInt(100), B1000 = BigInt(1000);
export const CERO: Num = { n: B0, d: 0 };
/** Cifras antes y después de la coma: más que esto casi siempre es un teléfono o un error al pegar. */
export const ENTEROS = 12, DECIMALES = 6;
export const diez = (d: number) => B10 ** BigInt(d);
/** Parte entre parte, redondeado una sola vez: la mitad, hacia arriba. Solo para números de cero en adelante. */
export const redondo = (a: bigint, b: bigint) => (a * B2 + b) / (b * B2);
/** El número en unidades de 1/10^d, redondeado. */
export const enUnidades = (x: Num, d: number) => (x.d <= d ? x.n * diez(d - x.d) : redondo(x.n, diez(x.d - d)));
/** Sin ceros de sobra después de la coma: 45000,00 es 45000. */
export function corto(n: bigint, d: number): Num { while (d > 0 && n % B10 === B0) { n /= B10; d--; } return { n, d }; }
export const num = (entera: string, parte = ""): Num => corto(BigInt((entera || "0") + parte), parte.length);

/** Lo que no se ve y llega pegado de otra parte. */
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g, ESPACIO = /[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]+/g;
/** Los signos de moneda que se escriben con letras. */
const LETRAS = "US|RD|C|R|S\\/\\.?|Bs\\.?|Q|L|kr\\.?|Kč|zł|Ft|USD|EUR|GBP|COP|MXN|ARS|CLP|PEN|BRL|UYU|PYG|BOB|CRC|GTQ|HNL|NIO|PAB|DOP|CUP|VES|CAD|AUD|NZD|CHF|JPY|CNY|INR|PHP|IDR|TRY|PLN|CZK|HUF|RON|SEK|NOK|DKK|VND|KRW|ZAR|NGN|KES|MAD|AED|SAR|ILS|UAH|RUB";
const ANTES = new RegExp(`^(?:${LETRAS})\\s*(?=[\\d.,])`), DESPUES = new RegExp(`\\s*(?:${LETRAS})$`);

export function leer(s: string, miles: Miles = ""): Leido {
  let t = s.replace(INVISIBLE, "").replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0)).replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10))
    .replace(/٫/g, ",").replace(/٬/g, "'").replace(ESPACIO, " ").trim();
  if (!t) return { que: "vacio" };
  t = t.replace(/\p{Sc}/gu, " ").trim();
  t = t.replace(ANTES, "").replace(DESPUES, "").trim();
  if (!/^[\d.,' ’´`]+$/.test(t) || !/\d/.test(t)) return { que: "mal" };
  // Espacios y apóstrofos solo separan miles: «1 500 000», «1'500.000».
  let junto = false;
  if (/[ '’´`]/.test(t)) {
    if (!/^\d{1,3}(?:[ '’´`.,]\d{3})*(?:[.,]\d*)?$/.test(t)) return { que: "mal" };
    const m = t.search(/[.,]/), u = Math.max(t.lastIndexOf(" "), ...["'", "’", "´", "`"].map((c) => t.lastIndexOf(c)));
    if (m >= 0 && m < u) return { que: "mal" };
    t = t.replace(/[ '’´`]/g, ""); junto = true;
  }
  const p = t.split(".").length - 1, c = t.split(",").length - 1, bien = (v: Num): Leido => (v.d > DECIMALES || String(v.n / diez(v.d)).length > ENTEROS ? { que: "largo" } : { que: "bien", v });
  const grupos = (x: string, signo: string) => { const g = x.split(signo); return /^\d{1,3}$/.test(g[0]) && g.slice(1).every((y, i) => (i === g.length - 2 ? /^\d{3}$/ : /^\d{2,3}$/).test(y)) ? g.join("") : null; };
  if (!p && !c) return bien(num(t));
  if (p && c) {
    const d = t.lastIndexOf(".") > t.lastIndexOf(",") ? "." : ",", m = d === "." ? "," : ".";
    if (t.split(d).length !== 2) return { que: "mal" };
    const [e, f] = t.split(d), g = e.includes(m) ? grupos(e, m) : null;
    return g === null || f.includes(m) ? { que: "mal" } : bien(num(g, f));
  }
  const signo = p ? "." : ",";
  if (p + c > 1) { const g = grupos(t, signo); return g === null ? { que: "mal" } : bien(num(g)); }
  const [e, f] = t.split(signo);
  if (f.length === 3 && e && !/^0/.test(e) && (junto || e.length <= 3)) {
    const a = num(e + f), b = num(e, f);
    if (String(a.n).length > ENTEROS) return { que: "largo" };
    if (!miles) return { que: "dudoso", miles: a, decimal: b, signo };
    return miles === signo ? { que: "bien", v: a, otra: { v: b, texto: e + signo + (f.replace(/0+$/, "").length === 3 ? f + "0" : f.replace(/0+$/, "") || "0") } } : { que: "bien", v: b, otra: { v: a, texto: e + f } };
  }
  return bien(num(e, f));
}

/** Lo mismo, para números de redes: «12,5 K», «3 mil», «1.2M», «4,5 %» y, si se puede, con menos. */
export function leerCantidad(s: string, miles: Miles, o: { signo?: boolean; porcentaje?: boolean } = {}): Leido & { porcentaje?: boolean } {
  let t = s.replace(INVISIBLE, "").trim(), menos = false, por = 0;
  if (o.signo) { const m = t.match(/^([-−–+])\s*/); if (m) { menos = m[1] !== "+"; t = t.slice(m[0].length); } }
  const pc = !!o.porcentaje && /%$/.test(t);
  if (pc) t = t.slice(0, -1);
  else { const m = t.match(/\s*(k|mil|thousand|m|mill\.?|millón|millones|million)$/i); if (m && m.index) { por = /^(k|mil|thousand)$/i.test(m[1]) ? 3 : 6; t = t.slice(0, m.index); } }
  const r = leer(t, miles), x = (v: Num): Num => corto(v.n * diez(por) * (menos ? -B1 : B1), v.d), pasa = (v: Num) => String(v.n / diez(v.d)).length + por > ENTEROS + 3;
  if ((r.que === "bien" && pasa(r.v)) || (r.que === "dudoso" && pasa(r.miles))) return { que: "largo" };
  if (r.que === "dudoso") return { ...r, miles: x(r.miles), decimal: x(r.decimal), porcentaje: pc };
  if (r.que === "bien") return { que: "bien", v: x(r.v), porcentaje: pc, otra: r.otra && { v: x(r.otra.v), texto: (menos ? "-" : "") + r.otra.texto + s.trim().slice(s.trim().length - (s.trim().match(/\s*(?:%|[a-zó.]+)$/i)?.[0].length ?? 0)) } };
  return r;
}

// ───────── Escribir ─────────
export interface Estilo { miles: string; coma: string }
/** Cómo se escriben los números en ese idioma y país; si la persona ya dijo cuál signo separa los miles, manda eso. */
export function estiloDe(local: string, miles: Miles): Estilo {
  let m = ",", c = ".";
  try { const p = new Intl.NumberFormat(local, { useGrouping: true, minimumFractionDigits: 1 }).formatToParts(1234567.5); m = p.find((x) => x.type === "group")?.value ?? m; c = p.find((x) => x.type === "decimal")?.value ?? c; } catch { /* un idioma raro: 1,234.5 */ }
  if (!/^[.,'’]$/.test(m)) m = "\u00a0";
  if (c !== "." && c !== ",") c = ".";
  return miles && (c === miles || m === "." || m === ",") ? { miles, coma: miles === "." ? "," : "." } : { miles: m, coma: c };
}
/** `min`: cuántas cifras después de la coma salen siempre. */
export function escribir(v: Num, e: Estilo, min = 0): string {
  const menos = v.n < B0, n = menos ? -v.n : v.n, d = Math.max(v.d, min), s = String(n * diez(d - v.d)).padStart(d + 1, "0"), entera = s.slice(0, s.length - d);
  return (menos ? "-" : "") + entera.replace(/\B(?=(\d{3})+$)/g, e.miles) + (d ? e.coma + s.slice(s.length - d) : "");
}
// ───────── La moneda ─────────
/** Las que más se usan donde están estas páginas: salen primero. */
export const MONEDAS = ["USD", "EUR", "COP", "MXN", "ARS", "CLP", "PEN", "BRL", "GBP", "BOB", "CRC", "DOP", "GTQ", "HNL", "NIO", "PAB", "PYG", "UYU", "VES", "CAD", "AUD"];
const PAIS: Record<string, string> = { USD: "US", EUR: "ES", COP: "CO", MXN: "MX", ARS: "AR", CLP: "CL", PEN: "PE", BRL: "BR", GBP: "GB", BOB: "BO", CRC: "CR", DOP: "DO", GTQ: "GT", HNL: "HN", NIO: "NI", PAB: "PA", PYG: "PY", UYU: "UY", VES: "VE", CAD: "CA", AUD: "AU" };
const ZONAS: Record<string, string> = { Bogota: "COP", Mexico_City: "MXN", Monterrey: "MXN", Tijuana: "MXN", Merida: "MXN", Cancun: "MXN", Lima: "PEN", Santiago: "CLP", Buenos_Aires: "ARS", Cordoba: "ARS", Montevideo: "UYU", Asuncion: "PYG", La_Paz: "BOB", Caracas: "VES", Costa_Rica: "CRC", Guatemala: "GTQ", Tegucigalpa: "HNL", Managua: "NIO", Santo_Domingo: "DOP", Sao_Paulo: "BRL", Madrid: "EUR", Canary: "EUR", Paris: "EUR", Berlin: "EUR", Rome: "EUR", Lisbon: "EUR", London: "GBP", Toronto: "CAD", Vancouver: "CAD", Sydney: "AUD", Melbourne: "AUD" };
/** En estas nadie escribe centavos, aunque la norma diga que existen. */
const ENTERAS = ["COP", "CLP", "PYG", "CRC"];
/** Por dónde está el reloj del dispositivo; si no se sabe, por el idioma del navegador. Solo es el valor con que empieza. */
export function monedaProbable(): string {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").at(-1) ?? "";
    if (ZONAS[z]) return ZONAS[z];
    const r = new Intl.Locale(navigator.language).region;
    return Object.keys(PAIS).find((m) => PAIS[m] === r) ?? "USD";
  } catch { return "USD"; }
}
export function monedas(lang: string): { codigo: string; nombre: string }[] {
  const todas = (Intl as { supportedValuesOf?: (x: string) => string[] }).supportedValuesOf?.("currency") ?? [], n = (() => { try { return new Intl.DisplayNames([lang], { type: "currency" }); } catch { return null; } })();
  return [...new Set([...MONEDAS, ...todas])].map((codigo) => ({ codigo, nombre: n?.of(codigo) ?? codigo }));
}
export interface Moneda { codigo: string; dec: number; signo: string; antes: boolean; hueco: string; estilo: Estilo }
export function monedaDe(codigo: string, lang: string, miles: Miles): Moneda {
  const local = `${lang.split("-")[0]}-${PAIS[codigo] ?? ""}`.replace(/-$/, "");
  let signo = codigo, antes = true, hueco = "\u00a0", dec = 2;
  try {
    const p = new Intl.NumberFormat(local, { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol" }), x = p.formatToParts(1), i = x.findIndex((y) => y.type === "currency"), j = x.findIndex((y) => y.type === "integer");
    dec = p.resolvedOptions().maximumFractionDigits ?? 2; signo = x[i].value; antes = i < j; hueco = x.some((y, k) => y.type === "literal" && /\s/.test(y.value) && k > Math.min(i, j) && k < Math.max(i, j + 3)) ? "\u00a0" : "";
  } catch { /* una moneda que este navegador no conoce: su código */ }
  if (/[A-Za-z]$/.test(signo) && antes) hueco = "\u00a0";
  return { codigo, dec: ENTERAS.includes(codigo) ? 0 : dec, signo, antes, hueco, estilo: estiloDe(local, miles) };
}
export const plata = (v: Num, m: Moneda, min: number) => { const s = escribir(v, m.estilo, min); return m.antes ? m.signo + m.hueco + s : s + m.hueco + m.signo; };

// ───────── Qué es cada casilla ─────────
/** `cuenta`: personas, visualizaciones, me gusta (siempre enteros). `numero`: horas, meses, porcentajes. */
export type Como = "cuenta" | "plata" | "numero";
export type Casilla = Leido & { /** «12,5 mil»: la red ya lo había redondeado. */ redondeado?: boolean; /** Una persona no se parte en dos. */ entero?: boolean };
/** Una moneda sin centavos no tiene dudas: «1.500» pesos son mil quinientos. */
export function leerComo(v: string, como: Como, miles: Miles, sinCentavos = false): Casilla {
  if (como === "numero") return leer(v.replace(/\s*%\s*$/, ""), miles);
  if (como === "plata") {
    const r = leerCantidad(v, sinCentavos ? "" : miles);
    return sinCentavos && r.que === "dudoso" ? { que: "bien", v: r.miles } : r;
  }
  // Las de varias publicaciones se pueden sumar ahí mismo: «120 + 95 + 1.200».
  if (v.includes("+")) {
    let suma = B0, redondeado = false;
    for (const x of v.split("+")) { const r = leerComo(x, "cuenta", miles); if (r.que !== "bien") return r.que === "vacio" ? { que: "mal" } : r; suma += r.v.n; redondeado ||= !!r.redondeado; }
    return { que: "bien", v: { n: suma, d: 0 }, redondeado };
  }
  const corta = /\p{L}\.?\s*$/u.test(v), r = leerCantidad(v, corta ? miles : "");
  if (corta) return r.que === "bien" ? { que: "bien", v: { n: enUnidades(r.v, 0), d: 0 }, redondeado: true } : r;
  if (r.que === "dudoso") return { que: "bien", v: r.miles };
  return r.que === "bien" && r.v.d ? { que: "mal", entero: true } : r;
}
/** El signo que separa los miles en lo que ya se escribió: así el resultado sale escrito igual. */
export function signoDe(vs: { v: string; entero: boolean }[]): Miles {
  for (const { v, entero } of vs) {
    const m = v.match(/^\D*\d{1,3}([.,])\d{3}((?:\1\d{3})*)([.,]\d+)?(?!\d)/);
    if (m && !/\p{L}\s*$/u.test(v) && (entero || m[2] || (m[3] && m[3][0] !== m[1]))) return m[1] as Miles;
  }
  return "";
}

// ───────── Fracciones exactas ─────────
export type Fr = readonly [bigint, bigint];
export const fr = (x: Num): Fr => [x.n, diez(x.d)];
export const por = (a: Fr, b: Fr): Fr => [a[0] * b[0], a[1] * b[1]];
export const entre = (a: Fr, b: Fr): Fr => [a[0] * b[1], a[1] * b[0]];
export const mas = (a: Fr, b: Fr): Fr => [a[0] * b[1] + b[0] * a[1], a[1] * b[1]];
export const compara = (a: Fr, b: Fr) => { const x = a[0] * b[1] - b[0] * a[1]; return x > B0 ? 1 : x < B0 ? -1 : 0; };
export const aNumero = (a: Fr) => { const e = a[0] / a[1]; return Number(e) + Number(((a[0] - e * a[1]) * diez(12)) / a[1]) / 1e12; };
/** Con `dec` cifras después de la coma (más, si es tan chico que saldría 0), y si quedó exacto. */
export function cifras(a: Fr, dec: number): { v: Num; exacto: boolean } {
  let d = dec;
  while (a[0] > B0 && d < 12 && a[0] * diez(d) < a[1] * (d === dec ? B1 : B10)) d++;
  const n = redondo(a[0] * diez(d), a[1]);
  return { v: corto(n, d), exacto: n * a[1] === a[0] * diez(d) };
}
