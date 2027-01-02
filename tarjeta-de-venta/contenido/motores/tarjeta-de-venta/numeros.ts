// contenido/motores/tarjeta-de-venta/numeros.ts — Precios, cantidades y medidas: cómo se leen y cuál sale más barato. Se calcula con todos
// los decimales; solo se redondea al mostrar.
export type Unidad = "g" | "kg" | "lb" | "oz" | "ml" | "l" | "floz" | "gal" | "u" | "m";
export type Por = Exclude<Unidad, "g" | "ml"> | "g100" | "ml100";
type Clase = "peso" | "volumen" | "unidades" | "largo";
/** Cuánto vale cada una en gramos, mililitros, unidades o metros. */
export const MEDIDAS: Record<Unidad, [Clase, number]> = {
  g: ["peso", 1], kg: ["peso", 1000], lb: ["peso", 453.592], oz: ["peso", 28.3495],
  ml: ["volumen", 1], l: ["volumen", 1000], floz: ["volumen", 29.5735], gal: ["volumen", 3785.408], u: ["unidades", 1], m: ["largo", 1],
};
const CUANTO: Record<Por, number> = { ...(Object.fromEntries(Object.entries(MEDIDAS).map(([k, v]) => [k, v[1]])) as Record<Unidad, number>), g100: 100, ml100: 100 };
/** Una diferencia menor no da ganador. */
export const CASI_IGUAL = 0.005;
/** Hasta cuántos productos se comparan, y desde cuántos. */
export const PRODUCTOS = [2, 6] as const;

/** Los números de otros alfabetos (árabe, persa, hindi) y los de ancho completo, en 0-9. */
const cifras = (s: string) => s.replace(/[٠-٩۰-۹०-९０-９]/g, (c) => { const n = c.charCodeAt(0); return String(n - [0xff10, 0x0966, 0x06f0, 0x0660].find((b) => n >= b)!); }).replace(/٫/g, ",").replace(/[٬’‘´`]/g, "'").replace(/，/g, ",").replace(/．/g, ".");
const MONEDA = /(?:\p{Sc}|us\$|usd|cop|mxn|ars|clp|pen|eur|euros?|brl|gbp|bs|soles|pesos?|d[oó]lar(?:es)?|dollars?|reais)/giu;
/** «8.000», «8,000», «12,50», «1.250,90»… Lo que no se entiende con seguridad da null. */
function partes(s: string): { entero: string; decimal: string; /** Un solo separador con tres cifras después. */ dudoso: boolean; /** El signo de los decimales (o el dudoso) y el de los miles. */ coma: string; miles: string } | null {
  const t = s.replace(/([0-9])[\s\u00a0\u202f']+(?=[0-9]{3}(?![0-9]))/g, "$1");
  if (!/^[0-9]+(?:[.,][0-9]+)*$/.test(t) && !/^[.,][0-9]+$/.test(t)) return null;
  const seps = t.replace(/[0-9]/g, ""), g = t.split(/[.,]/), ult = g[g.length - 1];
  if (!seps) return { entero: t, decimal: "", dudoso: false, coma: "", miles: "" };
  const miles = (l: string[]) => l[0].length >= 1 && l[0].length <= 3 && l.slice(1, -1).every((x) => x.length === 2 || x.length === 3) && l[l.length - 1].length === 3;
  if (seps.length === 1) return { entero: g[0] || "0", decimal: ult, dudoso: ult.length === 3 && /^[1-9][0-9]{0,2}$/.test(g[0]), coma: seps, miles: "" };
  const cambia = seps[seps.length - 1];
  // Varios iguales: todos son de miles. Uno distinto al final: ese es el de los decimales.
  if (new Set(seps).size === 1) return miles(g) ? { entero: g.join(""), decimal: "", dudoso: false, coma: "", miles: cambia } : null;
  if (new Set(seps.slice(0, -1)).size > 1 || seps.slice(0, -1).includes(cambia) || !miles(g.slice(0, -1))) return null;
  return { entero: g.slice(0, -1).join(""), decimal: ult, dudoso: false, coma: cambia, miles: seps[0] };
}
const valor = (p: { entero: string; decimal: string }) => Number(`${p.entero}.${p.decimal || 0}`);
export interface Leido { v: number; /** Con cuántos decimales se escribió. */ dec: number }
const SIGLA = /^\$?\s*\p{L}{1,3}[./]{0,2}\s*\$?\s*(?=[0-9])/u;
const partesDe = (s: string) => partes(cifras(String(s)).trim().replace(/^(?:s\/|r\$)\.?/i, "").replace(MONEDA, " ").trim().replace(SIGLA, "").replace(/^[\s.]+(?=[0-9])/, "").replace(/[.,]?\s*[-–—]+$/, "").trim());
/** Varios precios que van juntos. «3.499» solo es de miles; al lado de «3.59», donde el punto es de los decimales, es tres con 499. Cero,
 * negativo o «8 mil»: null. */
export function leerPrecios(l: string[]): (Leido | null)[] {
  const ps = l.map(partesDe), decimales = new Set(ps.filter((p) => p && !p.dudoso).map((p) => p!.coma)), deMiles = new Set(ps.map((p) => p?.miles));
  return ps.map((p) => {
    if (!p) return null;
    const miles = p.dudoso && (!decimales.has(p.coma) || deMiles.has(p.coma)), v = miles ? Number(p.entero + p.decimal) : valor(p);
    return v > 0 && v < 1e13 ? { v, dec: miles ? 0 : p.decimal.length } : null;
  });
}
export const leerPrecio = (s: string): Leido | null => leerPrecios([s])[0];
/** En qué moneda se escribió, si se dijo. «$» solo es de muchos países: choca con las que nunca lo usan, no con «COP» ni «US$». */
function monedaDe(s: string): string {
  const t = String(s).toLowerCase().replace(/[\s.]+(?=$)|^[\s.]+/g, ""), esta = (re: RegExp) => re.test(t);
  if (esta(/us\$|usd|\$us|d[oó]lar|dollar/)) return "usd";
  if (esta(/r\$|brl|reais/)) return "brl";
  if (esta(/€|eur/)) return "eur";
  if (esta(/s\/|pen|soles/)) return "pen";
  if (esta(/£|gbp/)) return "gbp";
  const c = t.match(/cop|mxn?|ars|clp?|chf|[₡₲₹₩₺₽₴₫]/)?.[0].slice(0, 3) ?? "";
  return c ? c.replace(/^mx$/, "mxn").replace(/^cl$/, "clp") : /\$|peso/.test(t) ? "$" : "";
}
const SIN_PESOS = ["brl", "eur", "pen", "gbp", "chf"];
/** La posición del primero que está en otra moneda. -1: no se nota ninguna. */
export function otraMoneda(l: string[]): number {
  const ms = l.map(monedaDe), choca = (a: string, b: string) => !!a && !!b && a !== b && (a === "$" ? SIN_PESOS.includes(b) : b === "$" ? SIN_PESOS.includes(a) : true);
  return ms.findIndex((m, i) => ms.slice(0, i).some((x) => choca(x, m)));
}
/** Una cantidad. «1.5» y «1,5» son uno y medio; «1.500» puede ser mil quinientos o uno y medio: se pregunta. */
export function leerCantidad(s: string): Leido | { dudoso: [number, number] } | null {
  const p = partes(cifras(String(s)).trim());
  if (!p) return null;
  if (p.dudoso) return { dudoso: [Number(p.entero + p.decimal), valor(p)] };
  const v = valor(p);
  return v > 0 && v < 1e10 ? { v, dec: p.decimal.length } : null;
}
export const numero = (v: number, lang: string, dec = 0, min = dec) => new Intl.NumberFormat(lang, { minimumFractionDigits: min, maximumFractionDigits: dec, useGrouping: "always" } as unknown as Intl.NumberFormatOptions).format(v);
/** Redondea igual que `numero`: toFixed(2) deja 1,005 en 1,00 y en la pantalla sale 1,01. */
export const redondo = (v: number, dec: number) => Number(new Intl.NumberFormat("en-US", { maximumFractionDigits: dec, useGrouping: false }).format(v));
/** Como se escribió, pero en el idioma de la página. */
export const comoSeLeyo = (l: Leido, lang: string) => numero(l.v, lang, Math.min(6, l.dec));
/** El símbolo va donde lo pondría la gente: «$8.000», «8.000 €», «8.000 COP». */
export function conMoneda(n: string, moneda: string, lang: string) {
  const m = moneda.trim();
  if (!m) return n;
  return /^\p{L}{2,}$/u.test(m) || (/^[€₽zł₫₴]+$/.test(m) && !/^en/.test(lang)) ? `${n}\u00a0${m}` : m + n;
}

export interface Producto { nombre: string; precio: string; cantidad: string; unidad: Unidad; /** Cuántos trae el paquete. */ trae: string; llevo: string; pago: string }
export type Malo = { codigo: "vacio" | "precio_malo" | "cantidad_mala" | "cantidad_dudosa" | "promo_mala" | "medidas_distintas" | "monedas_distintas" | "texto_largo"; i: number; campo: keyof Producto; opciones?: [number, number] };
export interface Cuenta { i: number; precio: Leido; cantidad: Leido; trae: number; llevo: number; pago: number; /** Por gramo, mililitro, unidad o metro. */ base: number; /** Cuánto más cuesta que el más barato: 0,0625 es 6,25 %. */ mas: number }
export interface Comparacion { lineas: Cuenta[]; por: Por; /** La otra medida, cuando todos son pequeños. */ tambien: Por | null; /** Cuántos empatan de primeros: 1 es que hay ganador. */ primeros: number; dec: number }
export const enBlanco = (p: Producto) => ![p.nombre, p.precio, p.cantidad, p.trae, p.llevo, p.pago].some((x) => x.trim());

export function comparar(todos: Producto[]): { malos: Malo[] } | Comparacion {
  const malos: Malo[] = [], lineas: Cuenta[] = [], van = todos.map((p, i) => ({ p, i })).filter(({ p, i }) => !enBlanco(p) || i < PRODUCTOS[0]), precios = leerPrecios(van.map(({ p }) => p.precio));
  for (const [k, { p, i }] of van.entries()) {
    const mal = (codigo: Malo["codigo"], campo: Malo["campo"], opciones?: [number, number]) => { malos.push({ codigo, i, campo, opciones }); };
    const precio = precios[k], c = leerCantidad(p.cantidad), entero = (s: string) => { const x = leerCantidad(s); return x && "v" in x && Number.isInteger(x.v) ? x.v : x && "dudoso" in x ? x.dudoso[0] : null; };
    if (!precio) mal(p.precio.trim() ? "precio_malo" : "vacio", "precio");
    if (!c) mal(p.cantidad.trim() ? "cantidad_mala" : "vacio", "cantidad"); else if ("dudoso" in c) mal("cantidad_dudosa", "cantidad", c.dudoso);
    const trae = p.trae.trim() ? entero(p.trae) : 1, hay = p.llevo.trim() || p.pago.trim(), llevo = hay ? entero(p.llevo) : 1, pg = hay ? leerCantidad(p.pago) : { v: 1, dec: 0 }, pago = pg && "v" in pg ? pg.v : null;
    if (!trae) mal("cantidad_mala", "trae");
    if (!llevo) mal("promo_mala", "llevo"); else if (!pago || pago > llevo) mal("promo_mala", "pago");
    if (p.nombre.length > 60) mal("texto_largo", "nombre");
    if (precio && c && "v" in c && trae && llevo && pago) lineas.push({ i, precio, cantidad: c, trae, llevo, pago, base: (precio.v * pago) / (c.v * MEDIDAS[p.unidad][1] * trae * llevo), mas: 0 });
  }
  // No se compara peso con volumen: se dice cuál no coincide con los demás.
  const clases = van.map(({ p }) => MEDIDAS[p.unidad][0]), cuantas = (c: Clase) => clases.filter((x) => x === c).length, comun = clases.reduce((a, b) => (cuantas(b) > cuantas(a) ? b : a), clases[0]);
  if (!malos.length) van.forEach(({ i }, k) => { if (clases[k] !== comun) malos.push({ codigo: "medidas_distintas", i, campo: "unidad" }); });
  const otra = malos.length ? -1 : otraMoneda(van.map(({ p }) => p.precio));
  if (otra >= 0) malos.push({ codigo: "monedas_distintas", i: van[otra].i, campo: "precio" });
  if (!malos.length && lineas.length < PRODUCTOS[0]) malos.push({ codigo: "vacio", i: lineas.length, campo: "precio" });
  if (malos.length) return { malos };
  lineas.sort((a, b) => a.base - b.base || a.i - b.i);
  for (const l of lineas) l.mas = l.base / lineas[0].base - 1;
  const us = lineas.map((l) => todos[l.i].unidad), son = (...u: Unidad[]) => us.every((x) => u.includes(x)), chicos = lineas.every((l) => l.cantidad.v * MEDIDAS[todos[l.i].unidad][1] < 500);
  let por: Por, tambien: Por | null = null;
  if (comun === "peso") { por = son("oz") ? "oz" : son("lb", "oz") ? "lb" : "kg"; if (por === "kg" && chicos) { por = "g100"; tambien = "kg"; } }
  else if (comun === "volumen") { por = son("gal") ? "gal" : son("floz", "gal") ? "floz" : "l"; if (por === "l" && chicos) { por = "ml100"; tambien = "l"; } }
  else por = comun === "largo" ? "m" : "u";
  const primeros = lineas.filter((l) => l.mas < CASI_IGUAL).length, todosPor = lineas.map((l) => l.base * CUANTO[por]);
  // Nunca dos números iguales con uno «más barato»: se suman decimales hasta que se vea la diferencia.
  let dec = todosPor[0] < 100 || lineas.some((l) => l.precio.dec > 0) ? 2 : 0;
  while (dec < 8 && (redondo(todosPor[0], dec) === 0 || todosPor.slice(primeros).some((v) => redondo(v, dec) === redondo(todosPor[0], dec)))) dec++;
  return { lineas, por, tambien, primeros, dec };
}
export const enMedida = (c: Cuenta, por: Por) => c.base * CUANTO[por];
