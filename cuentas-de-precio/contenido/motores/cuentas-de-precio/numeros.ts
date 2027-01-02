// contenido/motores/cuentas-de-precio/numeros.ts — Leer un número como lo escribe la gente, hacer la cuenta y volver a escribirlo.
// La manera de leer viene de ../documento-de-negocio/numeros.ts. Aquí un número es una fracción de dos enteros grandes: no hay decimales
// flotantes, la cuenta se hace con todo y se redondea solo al mostrar.

/** a ÷ b, con b mayor que cero y sin divisores comunes. */
export interface Fr { a: bigint; b: bigint }
const B0 = BigInt(0), B1 = BigInt(1), B2 = BigInt(2), B10 = BigInt(10), CENT = BigInt(100);
const diez = (d: number) => B10 ** BigInt(d), abs = (x: bigint) => (x < B0 ? -x : x);
function fr(a: bigint, b: bigint): Fr {
  if (b < B0) { a = -a; b = -b; }
  let x = abs(a), y = b;
  while (y) [x, y] = [y, x % y];
  return x > B1 ? { a: a / x, b: b / x } : { a, b };
}
export const de = (n: number | bigint, entre = 1): Fr => fr(BigInt(n), BigInt(entre));
export const CERO = de(0), UNO = de(1);
export const mas = (...l: Fr[]): Fr => l.reduce((x, y) => fr(x.a * y.b + y.a * x.b, x.b * y.b), CERO);
export const menos = (x: Fr, y: Fr): Fr => fr(x.a * y.b - y.a * x.b, x.b * y.b);
export const por = (x: Fr, y: Fr): Fr => fr(x.a * y.a, x.b * y.b);
/** `y` no puede ser cero. */
export const entre = (x: Fr, y: Fr): Fr => fr(x.a * y.b, x.b * y.a);
/** Menor que cero, cero o mayor que cero, como `x − y`. */
export const cmp = (x: Fr, y: Fr): number => { const d = x.a * y.b - y.a * x.b; return d < B0 ? -1 : d > B0 ? 1 : 0; };
export const signo = (x: Fr): number => cmp(x, CERO);
/** Un porcentaje escrito (19) como parte de 1 (0,19). */
export const parte = (x: Fr): Fr => fr(x.a, x.b * CENT);

export type Redondeo = "cerca" | "arriba" | "abajo";
/** El número en unidades de 1/10^d. «cerca»: la mitad se aleja del cero. */
export function unidades(x: Fr, d: number, modo: Redondeo = "cerca"): bigint {
  const n = x.a * diez(d), q = n / x.b, r = n % x.b; // q se acerca al cero
  if (modo === "abajo") return r < B0 ? q - B1 : q;
  if (modo === "arriba") return r > B0 ? q + B1 : q;
  return abs(r) * B2 >= x.b ? q + (n < B0 ? -B1 : B1) : q;
}
export const centavos = (x: Fr, modo?: Redondeo): bigint => unidades(x, 2, modo);
export const deCentavos = (c: bigint): Fr => fr(c, CENT);

// ───────── Leer ─────────
export type Como = "plata" | "porcentaje" | "entero";
export type CodigoNumero = "numero_malo" | "numero_largo" | "porcentaje_malo" | "no_es_entero";
export type Leido =
  | { que: "vacio" } | { que: "mal"; codigo: CodigoNumero }
  | { que: "bien"; v: Fr; /** Un solo signo con tres cifras después: se tomó como de miles, y se dice. */ deMiles?: boolean; /** Escrito con algún signo o con más de tres cifras: vale la pena mostrar cómo se leyó. */ muestra: boolean };
/** Cifras antes y después de la coma: más que esto casi siempre es un teléfono o un error al pegar. */
const ENTEROS = 12, DECIMALES = 6, CANTIDAD = 9;
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g, ESPACIO = /[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]+/g;
const LETRAS = "US|MX|RD|C|Rs\\.?|R|S\\/\\.?|Bs\\.?|Q|L|kr\\.?|Kč|zł|Ft|USD|EUR|GBP|COP|MXN|ARS|CLP|PEN|BRL|UYU|PYG|BOB|CRC|GTQ|HNL|NIO|PAB|DOP|CUP|VES|CAD|AUD|NZD|CHF|JPY|CNY|INR|PHP|IDR|TRY|PLN|CZK|HUF|RON|SEK|NOK|DKK|VND|KRW|ZAR|NGN|KES|MAD|AED|SAR|ILS|UAH|RUB";
const ANTES = new RegExp(`^(?:${LETRAS})\\s*(?=[\\d.,])`), DESPUES = new RegExp(`\\s*(?:${LETRAS})$`);
/** Las cifras de otros alfabetos (árabes, hindis…) como 0-9. Las «letras bonitas» de las redes (𝟧𝟢𝟢) y las anchas las da NFKC: van pegadas
 *  unas a otras y contando hacia atrás no se sabe dónde empieza cada juego. */
const cifras = (s: string) => s.replace(/\p{Nd}/gu, (x) => { const d = x.normalize("NFKC"), c = d.codePointAt(0)!; if (c < 58) return d; let i = 0; while (i < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - i - 1))) i++; return String(i); });
/** Sin lo que no es número: signos de moneda, espacios raros, letras que no se ven. */
const pelar = (s: string) => cifras(s.replace(INVISIBLE, "")).replace(/٫/g, ",").replace(/٬/g, "'").replace(/٪/g, "%").replace(/[．，％]/g, (x) => x.normalize("NFKC")).replace(/\p{Sc}/gu, " ").replace(ESPACIO, " ").trim().replace(ANTES, "").replace(DESPUES, "").trim();
/** «1.250» → «1250», si los grupos son de miles (o de la India, siempre con coma: 1,00,000). «1.25.000» es un error al escribir. */
function grupos(x: string, s: string): string | null {
  const g = x.split(s);
  return /^\d{1,3}$/.test(g[0]) && g.slice(1).every((y, i) => (i === g.length - 2 ? /^\d{3}$/ : s === "," ? /^\d{2,3}$/ : /^\d{3}$/).test(y)) ? g.join("") : null;
}
/** La parte entera, la decimal y qué signo era cuál. */
function separar(t: string, como: Como): { e: string; f: string; miles?: string; coma?: string; deMiles?: boolean } | null {
  if (!/^[\d.,' ’´`]+$/.test(t) || !/\d/.test(t)) return null;
  let junto = false;
  // Espacios y apóstrofos solo separan miles: «1 500 000», «1'500.000».
  if (/[ '’´`]/.test(t)) {
    if (!/^\d{1,3}(?:[ '’´`.,]\d{3})*(?:[.,]\d*)?$/.test(t)) return null;
    const m = t.search(/[.,]/), u = Math.max(...[" ", "'", "’", "´", "`"].map((c) => t.lastIndexOf(c)));
    if (m >= 0 && m < u) return null;
    t = t.replace(/[ '’´`]/g, ""); junto = true;
  }
  const p = t.split(".").length - 1, c = t.split(",").length - 1;
  if (!p && !c) return { e: t, f: "" };
  if (p && c) {
    const d = t.lastIndexOf(".") > t.lastIndexOf(",") ? "." : ",", m = d === "." ? "," : ".";
    if (t.split(d).length !== 2) return null;
    const [e, f] = t.split(d), g = grupos(e, m);
    return g === null ? null : { e: g, f, miles: m, coma: d };
  }
  const s = p ? "." : ",";
  if (p + c > 1) { const g = grupos(t, s); return g === null ? null : { e: g, f: "", miles: s }; }
  const [e, f] = t.split(s);
  if (como !== "porcentaje" && f.length === 3 && (junto || e.length <= 3) && /^[1-9]/.test(e)) return { e: e + f, f: "", miles: s, deMiles: !junto };
  return { e, f, coma: f ? s : undefined };
}
export function leer(s: string, como: Como): Leido {
  let t = pelar(s);
  if (como === "porcentaje") t = t.replace(/\s*%$/, "").replace(/^%\s*/, "");
  if (!t) return s.replace(INVISIBLE, "").trim() ? { que: "mal", codigo: "numero_malo" } : { que: "vacio" };
  const x = separar(t, como);
  if (!x) return { que: "mal", codigo: "numero_malo" };
  const e = x.e.replace(/^0+(?=\d)/, ""), f = x.f.replace(/0+$/, "");
  if (como === "entero" && f) return { que: "mal", codigo: "no_es_entero" };
  if (e.length > (como === "entero" ? CANTIDAD : ENTEROS) || f.length > DECIMALES) return { que: "mal", codigo: "numero_largo" };
  const v = fr(BigInt((e || "0") + f), diez(f.length));
  // Un porcentaje de más de 1.000 es un valor escrito en la casilla que no era.
  if (como === "porcentaje" && cmp(v, de(1000)) > 0) return { que: "mal", codigo: "porcentaje_malo" };
  return { que: "bien", v, deMiles: x.deMiles, muestra: !/^\d{1,3}$/.test(t) };
}

// ───────── Escribir ─────────
export interface Estilo { miles: string; coma: string }
/** Los signos que usó la persona en sus valores («80,000» → la coma separa los miles); si no se sabe, los del idioma y el país. */
export function estiloDe(escritos: string[], local: string): Estilo {
  for (const s of escritos) {
    const x = separar(pelar(s), "plata");
    if (x?.miles === "." || x?.coma === ",") return { miles: ".", coma: "," };
    if (x?.miles === "," || x?.coma === ".") return { miles: ",", coma: "." };
  }
  let miles = ",", coma = ".";
  try { const p = new Intl.NumberFormat(local, { useGrouping: true, minimumFractionDigits: 1 }).formatToParts(1234567.5); miles = p.find((x) => x.type === "group")?.value ?? miles; coma = p.find((x) => x.type === "decimal")?.value ?? coma; } catch { /* un idioma que el navegador no conoce: 1,234.5 */ }
  if (!/^[.,'’]$/.test(miles)) miles = "\u00a0";
  if (coma !== "." && coma !== ",") coma = ".";
  return { miles, coma };
}
/** Unidades de 1/10^d como texto. `fijos`: cuántas cifras quedan siempre después de la coma, si hay alguna. */
function escribir(u: bigint, d: number, e: Estilo, fijos: number): string {
  const s = String(abs(u)).padStart(d + 1, "0"), corte = s.length - d, f = s.slice(corte).replace(/0+$/, "");
  return (u < B0 ? "−" : "") + s.slice(0, corte).replace(/\B(?=(\d{3})+$)/g, e.miles) + (f ? e.coma + f.padEnd(fijos, "0") : "");
}
/** «50.526,32», «12,50», «80.000». */
export const dinero = (c: bigint, e: Estilo) => escribir(c, 2, e, 2);
/** Un número como está, hasta con `d` decimales. */
export const numero = (x: Fr, e: Estilo, d = DECIMALES) => escribir(unidades(x, d), d, e, 0);
export const cantidad = (n: number | bigint, e: Estilo) => escribir(BigInt(n), 0, e, 0);

/** El signo de la moneda como lo escribió la persona, sin nada que se confunda con el número. */
export const limpiarSimbolo = (s: string) => s.replace(INVISIBLE, "").replace(/[\p{Nd},%+\-−{}]/gu, "").replace(ESPACIO, " ").trim().slice(0, 5);
export function conSimbolo(s: string, simbolo: string, lang: string): string {
  const x = limpiarSimbolo(simbolo);
  if (!x) return s;
  if (x === "€" && !/^en/.test(lang)) return `${s}\u00a0€`;
  const m = s.startsWith("−") ? "−" : "";
  return m + x + (/[\p{L}.]$/u.test(x) ? "\u00a0" : "") + s.slice(m.length);
}

// ───────── Los renglones ─────────
/** Redondea cada renglón a centavos para que sumen justo el total que se muestra. Lo que sobra va al más grande de los que se redondearon:
 *  uno que la persona escribió tal cual no se le cambia. */
export function cuadrar(l: Fr[], total: bigint): bigint[] {
  const c = l.map((x) => centavos(x)), falta = total - c.reduce((x, y) => x + y, B0);
  if (falta === B0 || !l.length) return c;
  const redondeados = l.map((x, i) => i).filter((i) => cmp(l[i], deCentavos(c[i])) !== 0), en = redondeados.length ? redondeados : l.map((_, i) => i);
  c[en.reduce((m, i) => (abs(c[i]) > abs(c[m]) ? i : m), en[0])] += falta;
  return c;
}

/** Cambia {A}, {NOMBRE}… de una sola pasada: lo que escribió la persona nunca se toma como una variable. */
export const pon = (t: string, v: Record<string, string>) => t.replace(/\{([A-Z_]+)\}/g, (x, k: string) => (Object.hasOwn(v, k) ? v[k] : x));
/** [uno, varios] con {N}. */
export const par = (n: number | bigint, l: readonly string[], e: Estilo) => pon(l[BigInt(n) === B1 ? 0 : 1], { N: cantidad(n, e) });
/** Un ejemplo de ./textos.ts («80000», «0.30») escrito con los signos de la persona. */
export const escribeEjemplo = (s: string, e: Estilo) => { const [a, f] = s.split("."); return a.replace(/\B(?=(\d{3})+$)/g, e.miles) + (f ? e.coma + f : ""); };
