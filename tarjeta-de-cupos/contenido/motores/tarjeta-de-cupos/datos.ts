// contenido/motores/tarjeta-de-cupos/datos.ts — Lo que la persona escribe: su forma, sus topes y cómo se lee lo que volvió de
// localStorage. Sin lienzo ni textos. Las fechas son del lugar del negocio: se arman con año, mes y día, y nunca se convierten.

export type Accion = "citas" | "cupos" | "tallas" | "colecta";
export type Medida = "historia" | "publicacion" | "hoja";
export const DISENOS = ["claro", "oscuro", "calido", "frio"] as const;
export type Diseno = (typeof DISENOS)[number];
export const PALABRAS = ["cupos", "plazas", "lugares", "entradas"] as const;
export type Palabra = (typeof PALABRAS)[number];

export interface Comun { /** null: el que propone la herramienta. */ titulo: string | null; negocio: string; hacer: string; medida: Medida; diseno: Diseno; actualizado: boolean }
export interface Hora { /** «09:00», siempre de 24 horas. */ h: string; /** Ya se ocupó. */ o: boolean }
export interface Dia { /** «2027-01-15» */ fecha: string; horas: Hora[] }
export interface Citas extends Comun { dias: Dia[]; ocupadas: "tachadas" | "ocultas"; reloj: "12" | "24"; servicio: string }
export interface Fila { nombre: string; cuando: string; quedan: number | null; total: number | null }
export interface Cupos extends Comun { filas: Fila[]; palabra: Palabra; numero: "siempre" | "pocos"; pocos: number }
/** 0: no hay · 1: hay · 2: queda 1 */
export type Estado = 0 | 1 | 2;
export interface Columna { nombre: string; marcas: Record<string, Estado> }
export interface Tallas extends Comun { producto: string; clase: "letras" | "numeros" | "otras"; desde: number; hasta: number; cada: number; otras: string; separar: "nada" | "sede" | "color"; columnas: Columna[]; agotadas: "tachadas" | "ocultas" }
export interface Equipo { nombre: string; lleva: string }
export interface Colecta extends Comun { meta: string; va: string; que: "dinero" | "otra"; simbolo: string; palabra: string; forma: "termometro" | "barra"; mostrar: "todo" | "porcentaje"; hasta: string; porEquipos: boolean; equipos: Equipo[]; hoja: "carta" | "a4"; vacio: boolean }
export interface Por { citas: Citas; cupos: Cupos; tallas: Tallas; colecta: Colecta }
export type Datos = Por[Accion];

export const TOPES = { dias: 7, horasDia: 10, horas: 40, filas: 10, tallas: 16, columnas: 4, equipos: 8, numero: 9999, texto: 80 } as const;
export const LETRAS = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

// ── Fechas y horas ──────────────────────────────────────────────────────────
const dos = (n: number) => String(n).padStart(2, "0");
/** El día y la hora del reloj de este dispositivo. */
export const hoyDe = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const horaDe = (d: Date) => `${dos(d.getHours())}:${dos(d.getMinutes())}`;
/** «2027-01-15» → [2027, 1, 15]; lo que no existe (un 30 de febrero), null. */
export function partes(f: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f);
  if (!m) return null;
  const a = +m[1], b = +m[2], c = +m[3], d = new Date(Date.UTC(a, b - 1, c));
  return a >= 2000 && a < 2100 && d.getUTCMonth() === b - 1 && d.getUTCDate() === c ? [a, b, c] : null;
}
export const esHora = (h: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
export function diaMas(f: string, n: number): string {
  const p = partes(f)!, d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
}
// Se escriben con Intl en UTC sobre una fecha armada en UTC: así ninguna zona horaria las corre.
export function diceFecha(f: string, lang: string, conDia = true): string {
  const p = partes(f);
  if (!p) return "";
  const s = new Intl.DateTimeFormat(lang, { ...(conDia ? { weekday: "long" as const } : {}), day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(p[0], p[1] - 1, p[2])));
  return /^es/.test(lang) ? s.replace(",", "") : s;
}
export function diceHora(h: string, lang: string, reloj: "12" | "24"): string {
  const [a, b] = h.split(":").map(Number), d = new Date(Date.UTC(2027, 0, 15, a, b));
  const o: Intl.DateTimeFormatOptions = reloj === "24" ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : { hour: "numeric", ...(b ? { minute: "2-digit" as const } : {}), hour12: true };
  return new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(d);
}
/** En español, 12 horas (así se dice en América); en los demás, lo de su idioma. */
export const relojDe = (lang: string): "12" | "24" => (/^es/.test(lang) || new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hour12 ? "12" : "24");
export const mayuscula = (s: string, lang: string) => { const [a = "", ...b] = Array.from(s); return a.toLocaleUpperCase(lang) + b.join(""); };

/** Suma un día en su orden; uno repetido no se duplica. */
export const conDia = (dias: Dia[], fecha: string): Dia[] => (!partes(fecha) || dias.some((d) => d.fecha === fecha) || dias.length >= TOPES.dias ? dias : [...dias, { fecha, horas: [] }].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)));
export const cuantasHoras = (dias: Dia[]) => dias.reduce((n, d) => n + d.horas.length, 0);
/** Suma una hora libre en su orden; una repetida no se duplica ni cambia la que ya está. */
export const conHora = (dias: Dia[], fecha: string, h: string): Dia[] => dias.map((d) => (d.fecha !== fecha || !esHora(h) || d.horas.some((x) => x.h === h) || d.horas.length >= TOPES.horasDia || cuantasHoras(dias) >= TOPES.horas ? d : { ...d, horas: [...d.horas, { h, o: false }].sort((a, b) => (a.h < b.h ? -1 : 1)) }));
/** Lo que ya pasó: los días enteros y, de hoy, las horas que siguen como libres. */
export const pasado = (dias: Dia[], ahora: Date) => { const hoy = hoyDe(ahora), va = horaDe(ahora); return { dias: dias.filter((d) => d.fecha < hoy).map((d) => d.fecha), horas: dias.filter((d) => d.fecha === hoy).flatMap((d) => d.horas.filter((h) => !h.o && h.h <= va).map((h) => h.h)) }; };

// ── Números escritos con otras cifras ───────────────────────────────────────
const CERO = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10];
/** «٣» y «３» son 3: así los escriben los teclados de otros idiomas. */
export const cifras = (s: string) => Array.from(s.normalize("NFKC")).map((c) => { const k = c.codePointAt(0)!, z = CERO.find((b) => k >= b && k < b + 10); return z === undefined ? c : String(k - z); }).join("");

// ── Tallas ──────────────────────────────────────────────────────────────────
/** Con qué nombre se guarda la marca de una talla: «38,5» y «38.5» son la misma en cualquier idioma, y «m» es «M». */
export const claveTalla = (t: string) => cifras(t).replace(/(\d)[,\u066b](?=\d)/g, "$1.").toUpperCase();
/**
 * «6, 8, 10», «38,5, 39», «Única». Número, coma, 5 y sin espacio es media talla; menos en una lista seguida y sin espacios, «3,4,5,6»,
 * donde son la 4 y la 5. Sin repetidas y en el orden en que se escribió.
 */
export function leerTallas(s: string): string[] {
  const seguidas = !/,\s/.test(s.trim());
  let l = s.replace(/(\d),5(?!\d)/g, (x, n: string, i: number) => (n === "4" && seguidas && !/\d/.test(s[i - 1] ?? "") && (/(^|,)3,$/.test(s.slice(0, i)) || /^,6(?!\d)/.test(s.slice(i + 3))) ? x : `${n}\u00015`)).split(/[,;\n\u060c\u3001\uff0c]+/).map((x) => x.replace(/\u0001/g, ",").replace(/\s+/g, " ").trim()).filter(Boolean);
  // Solo números o solo letras de talla, separados por espacios: «38 39 40», «S M L».
  if (l.length === 1 && /^(\d+([.,]5)?( \d+([.,]5)?)+|(\d*X*[SL]|M)( (\d*X*[SL]|M))+)$/i.test(l[0])) l = l[0].split(" ");
  const ya = new Set<string>();
  return l.filter((x) => { const k = claveTalla(x); return ya.has(k) ? false : (ya.add(k), true); });
}
/** Todas las que salen de lo elegido, aunque pasen del tope. */
export function tallasDe(d: Tallas, lang: string): string[] {
  if (d.clase === "letras") return LETRAS;
  if (d.clase === "otras") return leerTallas(d.otras);
  const f = new Intl.NumberFormat(lang, { useGrouping: false, maximumFractionDigits: 1 }), r: string[] = [];
  for (let x = Math.min(d.desde, d.hasta); x <= Math.max(d.desde, d.hasta) + 1e-9 && r.length < 200; x += d.cada) r.push(f.format(x));
  return r;
}
export const columnasDe = (d: Tallas): Columna[] => (d.separar === "nada" ? d.columnas.slice(0, 1) : d.columnas);
export const estadoDe = (c: Columna, talla: string): Estado => { const k = claveTalla(talla); return Object.hasOwn(c.marcas, k) ? c.marcas[k] : 0; };

// ── Montos ──────────────────────────────────────────────────────────────────
const MAX = 1e14;
const cruda = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * Un monto escrito a mano, en centavos enteros. «1.500.000», «1,500,000» y «$ 1500000» son lo mismo; «1.500» es mil quinientos;
 * «1.500,50» y «1500.5» llevan decimales. Lo que no se entiende sin adivinar («2 millones», «1.50.0») devuelve null.
 */
export function leerMonto(texto: string, suyo = ""): number | null {
  let s = cifras(texto).replace(/\u066b/g, ",").replace(/\u066c/g, ".").replace(/[−–]/g, "-");
  if (/[\p{L}\p{Sc}]/u.test(suyo)) s = s.replace(new RegExp(cruda(suyo.trim().normalize("NFKC")), "giu"), " ");
  s = s.replace(/S\/\.?|R\$|\bBs\.?|\bRs\.?|\p{Sc}/giu, " ").trim().replace(/^[A-Z]{1,3}(?![A-Za-z])|\b(?:USD|EUR|COP|MXN|ARS|CLP|PEN|UYU|BOB|PYG|VES|GTQ|HNL|NIO|CRC|DOP|BRL|GBP|CAD|AUD)$/g, "").replace(/\s+(?=[\u0301'’`])/g, "");
  // Los millones con apóstrofo, como se escriben a mano en Colombia y México: «1'500.000».
  s = s.replace(/^(\d{1,3})['’`\u0301](\d{3}([.,])\d{3}(?!\d))/, "$1$3$2");
  s = s.replace(/[\s'’`\u0301]+/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const puntos = s.split(".").length - 1, comas = s.split(",").length - 1;
  let entero = s, decimal = "";
  const corta = (i: number) => { entero = s.slice(0, i); decimal = s.slice(i + 1); };
  if (puntos && comas) {
    const i = Math.max(s.lastIndexOf("."), s.lastIndexOf(",")), c = s[i];
    if ((c === "." ? puntos : comas) > 1) return null;
    corta(i);
    if (decimal.length > 2) return null;
  } else if (puntos + comas === 1) {
    const i = s.search(/[.,]/), a = i, b = s.length - i - 1;
    if (b !== 3 || a > 3 || s[0] === "0") corta(i);
    if (decimal.length > 2 && s[0] !== "0") return null;
  }
  if (/[.,]/.test(entero)) {
    const g = entero.split(/[.,]/), signos = new Set(entero.replace(/\d/g, ""));
    // De a tres; de a dos, menos los últimos, como se escribe en la India.
    if (signos.size > 1 || g.at(-1)!.length !== 3 || !(g.slice(1).every((x) => x.length === 3) && g[0].length <= 3) && !(g.slice(1, -1).every((x) => x.length === 2) && g[0].length <= 2)) return null;
    entero = g.join("");
  }
  const n = Number(entero) * 100 + Math.round(Number((decimal + "000").slice(0, 3)) / 10);
  return Number.isSafeInteger(n) && n <= MAX ? n : null;
}
/** El porcentaje entero, hacia abajo: 99,9 % no es 100 %. */
export const porciento = (va: number, meta: number) => Number((BigInt(va) * BigInt(100)) / BigInt(meta));
/** La parte que va en la raya i de 10. La última es la meta exacta. */
export const raya = (meta: number, i: number) => Math.round((meta * i) / 10);
export interface Cuentas { meta: number | null; va: number | null; equipos: { nombre: string; lleva: number | null }[] }
export function cuentasDe(d: Colecta): Cuentas {
  const suyo = d.que === "dinero" ? d.simbolo : d.palabra, equipos = d.porEquipos ? d.equipos.filter((e) => e.nombre.trim() || e.lleva.trim()).map((e) => ({ nombre: e.nombre.trim(), lleva: e.lleva.trim() ? leerMonto(e.lleva, suyo) : 0 })) : [];
  const m = leerMonto(d.meta, suyo), suma = equipos.some((e) => e.lleva === null) ? null : equipos.reduce((n, e) => n + e.lleva!, 0);
  return { meta: m && m > 0 ? m : null, va: d.porEquipos ? suma : d.va.trim() ? leerMonto(d.va, suyo) : 0, equipos };
}

// ── Empezar y volver ────────────────────────────────────────────────────────
const COMUN: Comun = { titulo: null, negocio: "", hacer: "", medida: "historia", diseno: "claro", actualizado: true };
export const FILA: Fila = { nombre: "", cuando: "", quedan: null, total: null };
export const COLUMNA: Columna = { nombre: "", marcas: {} };
export const EQUIPO: Equipo = { nombre: "", lleva: "" };
export function nuevo<A extends Accion>(accion: A, lang: string, ahora: Date): Por[A] {
  const t: Por = {
    citas: { ...COMUN, dias: [{ fecha: hoyDe(ahora), horas: [] }], ocupadas: "tachadas", reloj: relojDe(lang), servicio: "" },
    cupos: { ...COMUN, filas: [FILA], palabra: "cupos", numero: "siempre", pocos: 5 },
    tallas: { ...COMUN, producto: "", clase: "letras", desde: 35, hasta: 40, cada: 1, otras: "", separar: "nada", columnas: [COLUMNA], agotadas: "tachadas" },
    colecta: { ...COMUN, meta: "", va: "", que: "dinero", simbolo: "$", palabra: "", forma: "termometro", mostrar: "todo", hasta: "", porEquipos: false, equipos: [EQUIPO, EQUIPO], hoja: "carta", vacio: false },
  };
  return t[accion];
}
type Suelto = Record<string, unknown>;
const esObjeto = (x: unknown): x is Suelto => !!x && typeof x === "object" && !Array.isArray(x);
/** Lo guardado, campo por campo: lo que no tenga la forma que es, se descarta. null: no sirve nada y se empieza limpio. */
export function sanear<A extends Accion>(accion: A, crudo: unknown, lang: string, ahora: Date): Por[A] | null {
  if (!esObjeto(crudo)) return null;
  const base = nuevo(accion, lang, ahora) as unknown as Suelto, texto = (x: unknown) => (typeof x === "string" ? x.slice(0, 400) : "");
  const num = (x: unknown, max: number = TOPES.numero) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max ? x : null);
  const lista = (x: unknown, max: number): Suelto[] | null => (Array.isArray(x) && x.every(esObjeto) ? x.slice(0, max) : null);
  const UNA: Record<string, readonly unknown[]> = {
    medida: accion === "colecta" ? ["historia", "publicacion", "hoja"] : ["historia", "publicacion"], diseno: DISENOS, ocupadas: ["tachadas", "ocultas"], agotadas: ["tachadas", "ocultas"], reloj: ["12", "24"], palabra: accion === "cupos" ? PALABRAS : [],
    numero: ["siempre", "pocos"], clase: ["letras", "numeros", "otras"], separar: ["nada", "sede", "color"], que: ["dinero", "otra"], forma: ["termometro", "barra"], mostrar: ["todo", "porcentaje"], hoja: ["carta", "a4"], cada: [0.5, 1, 2],
  };
  const r: Suelto = { ...base };
  for (const [k, v] of Object.entries(base)) {
    const x = crudo[k];
    if (x === undefined) continue;
    if (k === "titulo") r[k] = typeof x === "string" ? texto(x) : null;
    else if (UNA[k]?.length) { if (UNA[k].includes(x)) r[k] = x; }
    else if (typeof v === "string") r[k] = texto(x);
    else if (typeof v === "boolean") { if (typeof x === "boolean") r[k] = x; }
    else if (typeof v === "number") r[k] = num(x, k === "pocos" ? 99 : 200) ?? v;
  }
  if (accion === "citas") {
    const l = lista(crudo.dias, 50);
    if (!l) return null;
    let dias: Dia[] = [];
    for (const d of l) {
      const f = texto(d.fecha), hs = lista(d.horas, 50);
      if (!partes(f) || !hs || dias.some((y) => y.fecha === f)) continue;
      dias = conDia(dias, f);
      for (const h of hs) { dias = conHora(dias, f, texto(h.h)); if (h.o === true) dias = dias.map((y) => (y.fecha === f ? { ...y, horas: y.horas.map((z) => (z.h === h.h ? { ...z, o: true } : z)) } : y)); }
    }
    r.dias = dias;
  }
  if (accion === "cupos") {
    const l = lista(crudo.filas, TOPES.filas);
    if (!l) return null;
    r.filas = l.length ? l.map((f): Fila => ({ nombre: texto(f.nombre), cuando: texto(f.cuando), quedan: num(f.quedan), total: num(f.total) })) : [FILA];
  }
  if (accion === "tallas") {
    const l = lista(crudo.columnas, TOPES.columnas);
    if (!l?.length) return null;
    r.columnas = l.map((c): Columna => ({ nombre: texto(c.nombre), marcas: Object.fromEntries(Object.entries(esObjeto(c.marcas) ? c.marcas : {}).filter(([, v]) => v === 1 || v === 2).slice(0, 200).map(([k, v]) => [claveTalla(k), v])) as Columna["marcas"] }));
    if (r.separar !== "nada" && l.length < 2) (r.columnas as Columna[]).push(COLUMNA);
  }
  if (accion === "colecta") {
    const l = lista(crudo.equipos, TOPES.equipos);
    if (!l) return null;
    r.equipos = l.map((e): Equipo => ({ nombre: texto(e.nombre), lleva: texto(e.lleva) }));
    while ((r.equipos as Equipo[]).length < 2) (r.equipos as Equipo[]).push(EQUIPO);
    if (r.hasta && !partes(r.hasta as string)) r.hasta = "";
  }
  return r as unknown as Por[A];
}
const LLAVE = "kop-tarjeta-";
export function leerGuardado<A extends Accion>(accion: A, lang: string, ahora: Date): Por[A] | null {
  try { const s = localStorage.getItem(LLAVE + accion); return s ? sanear(accion, JSON.parse(s), lang, ahora) : null; } catch { return null; }
}
/** false: este navegador no deja guardar (modo privado, lleno). La herramienta sigue igual. */
export function guardarDatos(accion: Accion, d: Datos): boolean {
  try { localStorage.setItem(LLAVE + accion, JSON.stringify(d)); return true; } catch { return false; }
}
export function borrarGuardado(accion: Accion) { try { localStorage.removeItem(LLAVE + accion); } catch { /* no había dónde */ } }
