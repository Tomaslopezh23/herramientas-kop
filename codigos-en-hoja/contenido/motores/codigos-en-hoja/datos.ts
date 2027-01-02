// contenido/motores/codigos-en-hoja/datos.ts — De lo que la persona pega a la lista de códigos: qué nombre lleva cada uno y qué dice, exacto.
// Un renglón malo no se salta: sale en la lista con su problema. Lo que se supuso (un enlace completado, un número calculado) se avisa.
import { apuntar } from "../../../src/lib/kop/rastro";
import { Fallo, fallar } from "../../../src/lib/kop/fallo";
import { control, cuadra, type Simbologia } from "./barras";

/** Cuántos códigos salen de una vez, contando las copias. */
export const TOPE = 500;
export type Clase = "ean" | "upc" | "interno";
/** En una lista para uso interno, qué va primero. `auto` lo decide mirando las dos columnas. */
export type Orden = "auto" | "nombre" | "codigo";
export type Problema =
  | "vacio" | "enlace_malo" | "sobra_dato" | "falta_codigo" | "texto_largo" | "codigo_denso" | "nombre_largo" | "numero_de_excel" | "no_es_numero" | "cifras_mal" | "ultimo_mal" | "duda_upc" | "duda_cero" | "es_ean"
  | "letra_mala" | "codigo_largo";
export type Aviso = "se_completo" | "es_texto" | "separado" | "repetido" | "mismo_nombre" | "calculado" | "no_unico";
export interface Fila {
  /** De qué renglón a qué renglón va en lo pegado. */
  desde: number; hasta: number;
  nombre: string;
  /** Como se escribió. */
  escrito: string;
  /** Lo que va a decir el código. */
  dice: string;
  simbologia: "qr" | Simbologia;
  problema?: Problema; avisos: Aviso[];
  /** Lo que va en las {VARIABLES} de su problema o de su aviso. */
  vars: Record<string, string | number>;
  /** El código iba primero. */
  alReves?: boolean;
}
export interface Lista { filas: Fila[]; /** El renglón que se saltó por ser el encabezado. */ encabezado: string | null }

/** Marcas que no se ven y se pegan al copiar de un chat: dañan un enlace o un número. */
const visible = (s: string) => s.replace(/[\u200b\u200e\u200f\u2028-\u202e\u2060\u2066-\u2069\ufeff]/g, "").replace(/\u00a0/g, " ");
/** Un emoji partido haría fallar la escritura en UTF-8. */
const entero = (s: string) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => (x.length > 1 ? x : ""));
const unaLinea = (s: string) => entero(s).replace(/\s+/g, " ").trim();

// ── El enlace: las reglas de contenido/motores/crear-qr/dato.ts ─────────────
const CORREO = /^[^\s@/:,;]+@(?:[^\s@/:.,;]+\.)+[^\s@/:.,;]{2,}$/;
const SITIO = /^(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/iu;
const ESQUEMA = /(^|[\s,;|:])((?:https?:\/\/|www\.|mailto:|tel:|smsto:|sms:|geo:|[a-z][a-z\d+.-]*:\/\/)(?=\S))/i;
export const pareceEnlace = (s: string) => { const t = visible(s).trim(); return ESQUEMA.exec(t)?.index === 0 || SITIO.test(t) || CORREO.test(t); };
/** El enlace como va en el código y si hubo que completarlo. Lanza vacio o enlace_malo. */
export function enlace(s: string): { dice: string; completo: boolean } {
  const u = entero(visible(s)).trim();
  if (!u) fallar("vacio");
  if (CORREO.test(u)) return { dice: "mailto:" + u, completo: true };
  if (/^(mailto|tel|sms|smsto|geo):\S/i.test(u)) return { dice: u.replace(/\s+/g, /^mailto/i.test(u) ? "%20" : ""), completo: false };
  if ((/^[htps]+:\/\//i.test(u) && !/^https?:/i.test(u)) || /\s\S*:\/\//.test(u)) fallar("enlace_malo");
  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(u) && !/^(https?|javascript|data|file|blob):/i.test(u)) return { dice: u, completo: false };
  const con = /^https?:\/\//i.test(u), todo = con ? u : "https://" + u.replace(/^\/+/, "");
  let r: URL;
  try { r = new URL(todo); } catch (e) { return fallar("enlace_malo", e); }
  const sitio = /^https?:\/\/(?:[^/?#]*@)?([^/?#:]*)/i.exec(todo)?.[1] ?? "";
  if (!/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(r.hostname) && !/^\d+(\.\d+){3}$/.test(sitio)) fallar("enlace_malo");
  if (!con && (/^[^/?#]*@/.test(u) || /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(r.hostname))) fallar("enlace_malo");
  return { dice: /^[\x21-\x7e]+$/.test(todo) ? todo : r.href, completo: !con };
}

// ── Los renglones ───────────────────────────────────────────────────────────
interface Renglon { desde: number; hasta: number; crudo: string; /** Si venía de una hoja de cálculo: sus celdas. */ celdas: string[] | null }
/** Una celda entre comillas puede traer comas y saltos de línea (así copia Excel). Unas comillas sueltas son solo comillas. */
function renglones(s: string): Renglon[] {
  const L = s.replace(/\r\n?/g, "\n").split("\n"), R: Renglon[] = [];
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    let celdas: string[] | null = null, hasta = i + 1;
    const q = l.startsWith('"') ? 0 : l.search(/[\t;,] *"/);
    if (q >= 0) {
      const resto = L.slice(i, i + 10).join("\n"), abre = resto.indexOf('"', q), m = /^"((?:[^"]|"")*)" *(?=[\t;,\n]|$)/.exec(resto.slice(abre));
      if (m) {
        const sep = q > 0 ? l[q] : resto[m[0].length] ?? "", c: string[] = [];
        let p = 0;
        for (;;) {
          const e = /^ *"((?:[^"]|"")*)" */.exec(resto.slice(p)), y = e && p + e[0].length;
          if (e && (y === resto.length || resto[y!] === "\n" || resto[y!] === sep)) { c.push(e[1].replace(/""/g, '"')); p = y!; }
          else { let z = p; while (z < resto.length && resto[z] !== "\n" && resto[z] !== sep) z++; c.push(resto.slice(p, z)); p = z; }
          if (resto[p] !== sep || sep === "\n") break;
          p++;
        }
        hasta = i + resto.slice(0, p).split("\n").length;
        celdas = c;
      }
    }
    if (!celdas && l.includes("\t")) celdas = l.split("\t");
    const crudo = visible(celdas ? celdas.join("\t") : l);
    if (crudo.trim().replace(/[,;]/g, "")) R.push({ desde: i, hasta, crudo, celdas: celdas && celdas.map((c) => visible(c).replace(/\s+/g, " ").trim()) });
    i = hasta - 1;
  }
  return R;
}
const TITULOS = new Set(("nombre nombres name names enlace enlaces link links liga ligas url urls local locales sede sedes sucursal sucursales mesa mesas store stores location locations table codigo codigos code codes texto text destino destination "
  + "direccion web website pagina page sitio producto productos product products articulo item items referencia referencias ref sku ean upc gtin barcode barcodes barras numero number descripcion description etiqueta label qr ciudad city zona pais precio precios price cantidad telefono phone nota notas notes").split(" "));
const SUELTAS = new Set(["de", "del", "la", "el", "los", "las", "the", "of", "to", "para", "a"]);
const esTitulo = (r: Renglon) => {
  const c = (r.celdas ?? r.crudo.split(/[;,]/)).map((x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\d ]/g, " ").trim()).filter(Boolean);
  return c.length > 0 && c.length < 4 && c.every((x) => { const p = x.split(/ +/); return p.some((w) => TITULOS.has(w)) && p.every((w) => TITULOS.has(w) || SUELTAS.has(w)); });
};
const sinCola = (s: string) => s.replace(/[\s,;|]+$/, "").replace(/\s+[-–—]$|\s*:$/, "").trim();
const sinPunta = (s: string) => s.replace(/^[\s,;|]+/, "").trim();

/** «enlace,Bogotá», sin espacio: un CSV de tres columnas. No entra al enlace: se muestra para corregir. Las comas de un mapa sí son suyas. */
const otraColumna = (d: string) => {
  const m = /^([^,]+),(.+)$/.exec(d);
  if (!m || /maps|waze|^(?:https?:\/\/)?www\.[^./]+$/i.test(m[1])) return false; // «www.koptiva,com» es un enlace mal escrito
  const cola = d.slice(d.lastIndexOf(",") + 1);
  return /\s/.test(m[2]) || (/[?#@]/.test(m[1]) ? /^\p{L}[^/=&?%@#.]*$/u : /^(?:[\p{L}\d][^/=&?%@#.]*|[\d.]+)$/u).test(cola);
};
/** Trae un enlace y algo más detrás: «a.com; Bogotá». */
const conCola = (b: string) => { const m = /^([^\s;,]+)\s*[;,]\s*\S/.exec(b); return !!m && pareceEnlace(m[1]); };
const WIFI = /^(?:(.+?)\s*[,;]\s*)?(WIFI:.+;;)$/i;

interface Partido { nombre: string; dato: string; aviso?: Aviso; problema?: Problema }
/** El renglón se parte por el lado del enlace: un enlace puede traer comas, y un nombre también. */
function partirEnlace(r: Renglon): Partido {
  const celdas = r.celdas && (r.celdas.length === 1 ? null : r.celdas), s = (r.celdas?.length === 1 ? r.celdas[0] : r.crudo).trim();
  if (celdas) {
    const c = celdas.filter(Boolean);
    if (c.length > 2) return { nombre: c[0], dato: c.slice(1).join(" · "), problema: "sobra_dato" };
    if (c.length === 1) return pareceEnlace(c[0]) || !celdas[0] ? { nombre: "", dato: c[0] } : { nombre: c[0], dato: "", problema: "falta_codigo" };
    const a = pareceEnlace(c[0]), b = pareceEnlace(c[1]), conA = a && /^[a-z]+:\/\//i.test(c[0]) && !(b && /^[a-z]+:\/\//i.test(c[1]));
    return conA || (a && !b) ? { nombre: c[1], dato: c[0] } : { nombre: c[0], dato: c[1] };
  }
  const w = WIFI.exec(s);
  if (w) return { nombre: w[1] ?? "", dato: w[2] };
  const e = ESQUEMA.exec(s), en = e ? e.index + e[1].length : -1;
  if (en > 0) { // nombre, enlace
    const antes = s.slice(0, en), nombre = sinCola(antes), dato = s.slice(en).replace(/[\s,;]+$/, ""), pc = /;\s*$/.test(antes);
    return { nombre: sinPunta(nombre), dato, problema: /[,;]\s+\S/.test(dato) || (pc && dato.includes(";")) || otraColumna(dato) ? "sobra_dato" : undefined };
  }
  if (en === 0) { // enlace, nombre
    const t = s.replace(/[\s,;]+$/, ""), m = /^([^\s;]+?)\s*[;,]\s+(.+)$/.exec(t) ?? /^([^\s;]+)\s*;\s*(.+)$/.exec(t);
    if (m) return { nombre: m[2], dato: m[1], problema: ESQUEMA.test(m[2]) || /;/.test(m[2]) ? "sobra_dato" : undefined };
    const x = /^(\S+)\s+(.+)$/.exec(t);
    if (x && !/:\/\//.test(x[2])) { const k = x[1].lastIndexOf(","); return k > 0 ? { nombre: sinPunta(t.slice(k + 1)), dato: x[1].slice(0, k), aviso: "separado" } : { nombre: x[2], dato: x[1], aviso: "separado" }; }
    // Pegado a la coma, sin espacio: puede ser el nombre o parte del enlace («@4.6,-74.1,17z»). Solo es nombre si empieza por letra y no trae signos de enlace.
    const y = /^(.+),([^,]+)$/.exec(t);
    return !x && y && /^\p{L}[^/=&?%@#]*$/u.test(y[2]) ? { nombre: y[2], dato: y[1], aviso: "separado", problema: otraColumna(y[1]) ? "sobra_dato" : undefined } : { nombre: "", dato: t, problema: otraColumna(t) ? "sobra_dato" : undefined };
  }
  const t = s.replace(/[\s,;]+$/, "");
  if (pareceEnlace(t)) return { nombre: "", dato: t, problema: otraColumna(t) ? "sobra_dato" : undefined };
  const cortes = [...t.matchAll(/[;,]/g)].map((m) => m.index!);
  for (const k of cortes) { const b = t.slice(k + 1).trim(); if (pareceEnlace(b) || conCola(b)) return { nombre: sinPunta(t.slice(0, k)), dato: b, problema: conCola(b) && (!pareceEnlace(b) || otraColumna(b)) ? "sobra_dato" : undefined }; }
  for (const k of cortes) { const a = t.slice(0, k).trim(); if (pareceEnlace(a)) return { nombre: t.slice(k + 1).trim(), dato: a, problema: t[k] === ";" && t.slice(k + 1).includes(";") ? "sobra_dato" : undefined }; }
  const p = /^(.+?)\s+(\S+)$/.exec(t);
  if (p && SITIO.test(p[2])) return { nombre: sinCola(p[1]), dato: p[2], aviso: "separado" };
  // No hay enlace: lo que sigue a la primera separación es un texto.
  if (cortes.length) return { nombre: sinPunta(t.slice(0, cortes[0])), dato: t.slice(cortes[0] + 1).trim() };
  return t !== s ? { nombre: t, dato: "", problema: "falta_codigo" } : { nombre: "", dato: t };
}

const DE_EXCEL = /\d(?:[.,]\d+)?E\+\d+/i;
const comoNumero = (s: string) => (DE_EXCEL.test(s) ? 99 : /^'?[\d\s-]+$/.test(s) ? s.replace(/\D/g, "").length : 0);
const celdasDe = (r: Renglon) => {
  if (r.celdas) return r.celdas;
  const s = r.crudo.trim().replace(/(\d),(\d+E\+\d+)/gi, "$1.$2"); // «7,70E+12»: esa coma no separa
  return s.split(s.includes(";") ? ";" : ",").map((x) => x.trim());
};
/** «Camisa,CAM-001,15000», sin espacios: tres columnas de un CSV. «Camisa, azul, CAM-001» es un nombre con coma. */
const tresColumnas = (r: Renglon) => !r.celdas && celdasDe(r).filter(Boolean).length > 2 && (r.crudo.includes(";") || !/,\s/.test(r.crudo.trim()));
const juntas = (c: string[]) => c.filter(Boolean).join(", ");
/** ¿Qué tan código se ve? Sin tildes ni espacios, y con números. */
const deCodigo = (s: string) => (!s || /[^\x21-\x7e]/.test(s) ? 0 : /\d/.test(s) ? 2 : /^[A-Z_-]+$/.test(s) ? 1 : 0);
function partirBarras(R: Renglon[], clase: Clase, orden: Orden): (Partido & { alReves: boolean })[] {
  const T = R.map(celdasDe);
  if (clase !== "interno") return T.map((c, i) => {
    const mejor = c.reduce((m, x, k) => (comoNumero(x) > comoNumero(c[m]) ? k : m), c.length - 1), alReves = mejor === 0 && c.length > 1, otras = c.filter((_, k) => k !== mejor);
    return { nombre: juntas(otras), dato: c[mejor], alReves, problema: !c[mejor] ? "falta_codigo" : (R[i].celdas && otras.filter(Boolean).length > 1) || (mejor > 0 && mejor < c.length - 1 && c[c.length - 1]) ? "sobra_dato" : undefined };
  });
  const dos = T.filter((c) => c.length > 1), suma = (f: (c: string[]) => string) => dos.reduce((n, c) => n + deCodigo(f(c)), 0);
  const alReves = orden === "codigo" || (orden === "auto" && suma((c) => c[0]) > suma((c) => c.at(-1)!));
  return T.map((c, i) => {
    if (c.length === 1) return { nombre: "", dato: c[0], alReves };
    while (!alReves && c.length > 2 && !c.at(-1)) c.pop();
    const dato = alReves ? c[0] : c.at(-1)!, otras = alReves ? c.slice(1) : c.slice(0, -1);
    return { nombre: juntas(otras), dato, alReves, problema: !dato ? "falta_codigo" : (R[i].celdas && otras.filter(Boolean).length > 1) || tresColumnas(R[i]) ? "sobra_dato" : undefined };
  });
}

// ── El número ───────────────────────────────────────────────────────────────
/** Lo que la persona contestó cuando un número era dudoso: «duda_upc:036000291452» → sí o no. */
export type Respuestas = Record<string, boolean>;
type Revisado = Pick<Fila, "dice" | "simbologia" | "problema" | "avisos" | "vars">;
export function revisarCodigo(clase: Clase, escrito: string, respuestas: Respuestas): Revisado {
  const s = visible(escrito).trim(), simb: Simbologia = clase === "interno" ? "code128" : clase === "upc" ? "upca" : "ean13";
  const mal = (problema: Problema, vars: Fila["vars"] = {}): Revisado => ({ dice: "", simbologia: simb, problema, avisos: [], vars });
  if (!s) return mal("vacio");
  if (DE_EXCEL.test(s)) return mal("numero_de_excel", { CODIGO: s });
  if (clase === "interno") { const x = Array.from(s).filter((c) => !/[\x20-\x7e]/.test(c)); return x.length ? mal("letra_mala", { LETRA: [...new Set(x)].slice(0, 5).join(" ") }) : { dice: s, simbologia: simb, avisos: [], vars: {} }; }
  const d = s.replace(/^'/, "").replace(/[\s\-\u2010-\u2015\u2212]/g, ""), raro = Array.from(d).find((c) => !/\d/.test(c)), n = d.length;
  if (raro) return mal("no_es_numero", { LETRA: raro });
  const bien = (simbologia: Simbologia, dice: string, calculado = false): Revisado => {
    const avisos: Aviso[] = calculado ? ["calculado"] : [], t = simbologia === "upca" ? "0" + dice : dice;
    if (simbologia !== "ean8" && /^(02|2)/.test(t)) avisos.push("no_unico");
    return { dice, simbologia, avisos, vars: calculado ? { N: dice.at(-1)! } : {} };
  };
  const completo = (simbologia: Simbologia) => (cuadra(d) ? bien(simbologia, d) : mal("ultimo_mal", { A: d.at(-1)!, B: control(d.slice(0, -1)) })), calcula = (simbologia: Simbologia) => bien(simbologia, d + control(d), true);
  /** ¿Es un número completo al que Excel le quitó los ceros del comienzo? Se pregunta. */
  const cero = (largo: number, simbologia: Simbologia, si: () => Revisado): Revisado => {
    const todo = d.padStart(largo, "0"), r = respuestas["duda_cero:" + d];
    return !cuadra(todo) || r === false ? si() : r ? bien(simbologia, todo) : mal("duda_cero", { CODIGO: todo, CLAVE: "duda_cero:" + d });
  };
  const largo = () => mal("cifras_mal", { N: n });
  if (clase === "upc") {
    if (n === 12) return completo("upca");
    if (n === 11) return cero(12, "upca", () => calcula("upca"));
    if (n === 13 && cuadra(d)) return mal("es_ean");
    return n === 10 || n === 9 ? cero(12, "upca", largo) : largo();
  }
  if (n === 13) return completo("ean13");
  if (n === 8) return completo("ean8");
  if (n === 12) { const r = respuestas["duda_upc:" + d]; return !cuadra(d) || r === false ? calcula("ean13") : r ? bien("upca", d) : mal("duda_upc", { CODIGO: d, CLAVE: "duda_upc:" + d }); }
  if (n === 7) return cero(8, "ean8", () => calcula("ean8"));
  return n === 10 || n === 11 ? cero(13, "ean13", largo) : n === 6 ? cero(8, "ean8", largo) : largo();
}

// ── La lista ────────────────────────────────────────────────────────────────
export type ComoLeer = { que: "enlaces" } | { que: "barras"; clase: Clase; orden: Orden; respuestas: Respuestas };
export function leerLista(pegado: string, como: ComoLeer): Lista {
  let R = renglones(pegado), encabezado: string | null = null;
  if (R.length > 1 && esTitulo(R[0])) { encabezado = R[0].crudo.replace(/\t+/g, ", ").trim(); R = R.slice(1); }
  const P: (Partido & { alReves?: boolean })[] = como.que === "enlaces" ? R.map(partirEnlace) : partirBarras(R, como.clase, como.orden);
  // Una lista de EAN sin su último número: uno de cada diez cuadra por azar como UPC. Si otros dos que empiezan igual no cuadran, no se pregunta.
  const sin = new Map<string, number>(), doce = (s: string) => { const d = visible(s).replace(/[\s-]/g, ""); return /^\d{12}$/.test(d) ? d : ""; };
  if (como.que === "barras" && como.clase === "ean") for (const p of P) { const d = doce(p.dato); if (d && !cuadra(d)) sin.set(d.slice(0, 3), (sin.get(d.slice(0, 3)) ?? 0) + 1); }
  const respuestasDe = (s: string, r: Respuestas): Respuestas => { const d = doce(s); return d && (sin.get(d.slice(0, 3)) ?? 0) > 1 ? { ["duda_upc:" + d]: false, ...r } : r; };
  const filas = P.map((p, i): Fila => {
    const base = { desde: R[i].desde, hasta: R[i].hasta, nombre: unaLinea(p.nombre), escrito: entero(p.dato), alReves: p.alReves };
    if (p.problema) return { ...base, dice: "", simbologia: como.que === "enlaces" ? "qr" : "code128", problema: p.problema, avisos: [], vars: {} };
    if (como.que === "barras") return { ...base, ...revisarCodigo(como.clase, base.escrito, respuestasDe(base.escrito, como.respuestas)) };
    const avisos: Aviso[] = p.aviso ? [p.aviso] : [];
    // «htps://», «https:/a.com» o «www.koptiva,com» querían ser un enlace: no entran como texto.
    if (!pareceEnlace(p.dato) && !/:\/\/|^www\.|^https?[:/]/i.test(p.dato)) return { ...base, dice: base.escrito, simbologia: "qr", avisos: [...avisos, "es_texto"], vars: {} };
    try { const e = enlace(p.dato); return { ...base, dice: e.dice, simbologia: "qr", avisos: e.completo ? [...avisos, "se_completo"] : avisos, vars: {} }; } catch (e) { apuntar(e); return { ...base, dice: "", simbologia: "qr", problema: e instanceof Fallo ? (e.message as Problema) : "enlace_malo", avisos: [], vars: {} }; }
  });
  const cuenta = (f: (x: Fila) => string) => { const m = new Map<string, number>(); for (const x of filas) { const k = f(x); if (k) m.set(k, (m.get(k) ?? 0) + 1); } return m; }, dicen = cuenta((x) => x.dice), nombres = cuenta((x) => x.nombre.toLowerCase());
  for (const x of filas) { if (x.problema) continue; if (dicen.get(x.dice)! > 1) x.avisos.push("repetido"); else if (x.nombre && nombres.get(x.nombre.toLowerCase())! > 1) x.avisos.push("mismo_nombre"); }
  return { filas, encabezado };
}
/** Cambia un renglón en lo pegado (o lo quita, sin `va`). Con tabulación no hay duda de qué es cada cosa. */
export function cambiarRenglon(pegado: string, f: Fila, va: { nombre: string; dato: string } | null): string {
  const L = pegado.replace(/\r\n?/g, "\n").split("\n"), limpio = (s: string) => s.replace(/\s+/g, " ").trim();
  L.splice(f.desde, f.hasta - f.desde, ...(va ? [(f.alReves ? [va.dato, va.nombre] : [va.nombre, va.dato]).map(limpio).join("\t")] : []));
  return L.join("\n");
}

/** Un .csv o un .txt → su texto. El Excel de antes no guarda en UTF-8. Lanza vacio, es_excel, muy_grande o no_es_csv. */
export async function abrirTexto(f: Blob): Promise<string> {
  if (!f.size) fallar("vacio");
  if (f.size > 2_000_000) fallar("muy_grande");
  const u = new Uint8Array(await f.arrayBuffer());
  if ((u[0] === 0x50 && u[1] === 0x4b && u[2] < 9) || (u[0] === 0xd0 && u[1] === 0xcf)) fallar("es_excel");
  let cod = u[0] === 0xff && u[1] === 0xfe ? "utf-16le" : u[0] === 0xfe && u[1] === 0xff ? "utf-16be" : "utf-8";
  if (cod === "utf-8") try { new TextDecoder("utf-8", { fatal: true }).decode(u); } catch (e) {
    apuntar(e);
    // Un archivo cortado puede acabar a mitad de una tilde: si lo demás es UTF-8, lo es.
    try { if (!/[^\x00-\x7f]/.test(new TextDecoder("utf-8", { fatal: true }).decode(u, { stream: true }))) cod = "windows-1252"; } catch (x) { apuntar(x); cod = "windows-1252"; }
  }
  const t = new TextDecoder(cod).decode(u).replace(/^\ufeff/, "").replace(/^sep=.\r?\n/i, "");
  // Una foto o un PDF con otro nombre: trae signos que un texto no tiene.
  if (/[\0-\x08\x0e-\x1f]/.test(t) || t.startsWith("%PDF")) fallar("no_es_csv");
  if (!t.trim()) fallar("vacio");
  return t;
}
