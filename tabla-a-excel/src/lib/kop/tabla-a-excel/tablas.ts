// src/lib/kop/tabla-a-excel/tablas.ts — hk8 · Del texto pegado a las tablas, y de cada celda a su valor de Excel.
//
// Reglas que cuidan los datos: un código con ceros adelante (007) queda como texto y con él toda su columna; un número largo sin
// separadores (un teléfono) no gana separador de miles; 1.234 se puede leer de dos formas y se marca. Las fórmulas no se crean.
// Sin nada del navegador salvo DOMParser para el HTML: se prueba en Node.

/** Una celda → `v` valor, `t` tipo (n número, s texto) y `z` formato de Excel. `dudosa`: «numero» (1.234) o «fecha» (03/04/2026). */
export interface Celda { v: string | number; t: "n" | "s"; z?: string; dudosa?: "numero" | "fecha" }
export type Tabla = string[][];
/** Cómo leer lo dudoso. `dia`: ¿03/04 es 3 de abril? Si no se dice, se va con el decimal (con coma, día primero). */
/** hk10 · `soloClaras`: una fecha dudosa se queda como texto, y con ella toda su columna (así lo pide el CSV hasta que la persona diga cuál es el día). */
export interface Lectura { decimal?: "." | ","; dia?: boolean; soloClaras?: boolean }
/** El más ancho. Sin Math.max(...lista): con cientos de miles de filas se queda sin pila. */
export const masAncha = (t: { length: number }[]) => t.reduce((m, f) => Math.max(m, f.length), 0);

const esRaya = (l: string) => l.includes("-") && l.includes("|") && /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(l);
const celdas = (l: string) => l.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map((c) => limpiar(c.trim().replace(/\\\|/g, "|")));
const limpiar = (c: string) => c.replace(/<br\s*\/?>/gi, "\n").replace(/\*\*(.+?)\*\*|__(.+?)__/g, "$1$2").replace(/(?<![\w*])[*_](?!\s)(.+?)(?<!\s)[*_](?![\w*])/g, "$1")
  .replace(/~~(.+?)~~/g, "$1").replace(/`([^`]*)`/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();

/** Tablas de Markdown (lo que copia ChatGPT), del HTML pegado, o separadas por tabuladores. Todo lo demás del mensaje se deja por fuera. */
export function leerTablas(texto: string, html = ""): Tabla[] {
  if (html) {
    const t = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("table")].filter((x) => !x.querySelector("table"))
      .map((x) => [...x.rows].map((r) => [...r.cells].map((c) => (c.textContent ?? "").replace(/\s+/g, " ").trim()))).filter((x) => x.length && x.some((r) => r.some(Boolean)));
    if (t.length) return t;
  }
  const L = String(texto).split(/\r?\n/), R: Tabla[] = [];
  for (let i = 0; i + 1 < L.length; i++) {
    // Un «| ... |» sin raya debajo no es una tabla; una raya sola, tampoco.
    if (!L[i].includes("|") || !esRaya(L[i + 1])) continue;
    const t = [celdas(L[i])], n = t[0].length;
    for (i += 2; i < L.length && L[i].includes("|") && L[i].trim(); i++) { const f = celdas(L[i]); t.push(Array.from({ length: Math.max(n, f.length) }, (_, k) => f[k] ?? "")); }
    R.push(t);
    i--;
  }
  if (!R.length && /\t/.test(texto)) R.push(L.filter((l) => l.includes("\t")).map((l) => l.split("\t").map((c) => limpiar(c.trim()))));
  return R;
}

function fecha(a: number, m: number, d: number): Celda | null {
  const t = Date.UTC(a, m - 1, d), f = new Date(t);
  return a >= 1900 && f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? { v: t / 864e5 + 25569, t: "n", z: "yyyy-mm-dd" } : null;
}

export function valor(s: string, lectura: Lectura | "." | "," = {}): Celda {
  const { decimal = ".", dia = decimal === "," } = typeof lectura === "string" ? { decimal: lectura } : lectura;
  const x = s.trim(), texto: Celda = { v: x, t: "s" };
  if (!x) return { v: "", t: "s" };
  let m = x.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return fecha(+m[1], +m[2], +m[3]) ?? texto;
  m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const a = +m[1], b = +m[2], dudosa = a <= 12 && b <= 12 && a !== b;
    const r = a > 12 || (dia && b <= 12) ? fecha(+m[3], b, a) : fecha(+m[3], a, b);
    return r ? { ...r, ...(dudosa ? { dudosa: "fecha" as const } : {}) } : texto;
  }
  m = x.match(/^([-−(]?)\s*(US\$|[$€£]|R\$|COP|MXN|USD)?\s*([-−]?)\s*([\d.,\s\u00a0\u202f]*\d)\s*(%|€|USD|COP|MXN)?(\)?)$/);
  if (!m || (m[1] === "(") !== (m[6] === ")")) return texto;
  const escrito = m[4].trim(), cuerpo = m[4].replace(/[\s\u00a0\u202f]/g, "");
  if (/^0\d/.test(cuerpo) || (cuerpo.length > 15 && !/[.,]/.test(cuerpo)) || (/\s/.test(escrito) && !/^\d{1,3}(\s\d{3})+([.,]\d+)?$/.test(escrito))) return texto;
  const p = cuerpo.split(".").length - 1, c = cuerpo.split(",").length - 1;
  let dec: string = decimal, dudosa = false;
  if (p && c) dec = cuerpo.lastIndexOf(".") > cuerpo.lastIndexOf(",") ? "." : ",";
  else if (p > 1 || c > 1) dec = p > 1 ? "," : ".";
  else if (p || c) { if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(cuerpo)) dudosa = true; else dec = p ? "." : ","; }
  const mil = dec === "." ? "," : ".", lim = cuerpo.split(mil).join("").replace(dec, ".");
  if (!/^\d+(\.\d+)?$/.test(lim)) return texto;
  if (cuerpo.includes(mil) && !new RegExp(`^\\d{1,3}(\\${mil}\\d{3})+(\\${dec}\\d+)?$`).test(cuerpo)) return texto;
  const v = +lim * (m[1] || m[3] ? -1 : 1), d = (lim.split(".")[1] ?? "").length, cola = d ? "." + "0".repeat(d) : "", mas = dudosa ? { dudosa: "numero" as const } : {};
  if (m[5] === "%") return { v: +(v / 100).toPrecision(15), t: "n", z: "0" + cola + "%", ...mas };
  const mon = m[2] ?? m[5];
  return { v, t: "n", z: mon ? `"${mon}"#,##0${cola}` : cuerpo.includes(mil) || escrito !== cuerpo ? "#,##0" + cola : "0" + cola, ...mas };
}

/** Todas las celdas con su valor. La primera fila son los títulos; una columna con un código que empieza en cero va entera como texto. */
export function valores(t: Tabla, lectura: Lectura = {}): Celda[][] {
  const texto = Array.from({ length: masAncha(t) }, (_, k) => t.some((f, r) => { if (!r) return false; const s = (f[k] ?? "").trim(); return /^0\d+$/.test(s) || (!!lectura.soloClaras && s.includes("/") && valor(s, lectura).dudosa === "fecha"); }));
  return t.map((f, r) => f.map((s, k): Celda => (r === 0 || texto[k] ? { v: s, t: "s" } : valor(s, lectura))));
}

/** Cómo escribe los números quien hizo la tabla, por los que no dejan duda (1.250,50 · 3.5); si no hay ninguno, null. */
export function decimalDe(ts: Tabla[]): "." | "," | null {
  let punto = 0, coma = 0;
  for (const s of ts.flatMap((t) => t.slice(1).flat())) {
    const n = s.replace(/[^\d.,]/g, "");
    if (valor(s).t !== "n" || !/[.,]/.test(n) || valor(s).dudosa) continue;
    const p = n.split(".").length - 1, c = n.split(",").length - 1;
    const dec = p && c ? (n.lastIndexOf(".") > n.lastIndexOf(",") ? "." : ",") : p > 1 ? "," : c > 1 ? "." : p ? "." : ",";
    if (dec === ".") punto++; else coma++;
  }
  return punto === coma ? null : punto > coma ? "." : ",";
}
