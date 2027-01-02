// src/lib/kop/rastro.ts
var CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
var g = globalThis;
var rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
var ahora = () => Math.round(performance.now());
function apuntar(e) {
  const { causas } = rastro();
  if (causas.some((c) => "e" in c && c.e === e)) return;
  causas.push({ en: ahora(), e });
  if (causas.length > 12) causas.shift();
}

// src/lib/kop/fallo.ts
var Fallo = class extends Error {
  /** `porque`: el error que lo causó. */
  constructor(codigo, porque) {
    super(codigo);
    this.name = "Fallo";
    if (porque !== void 0) this.cause = porque;
  }
};
var fallar = (codigo, porque) => {
  throw new Fallo(codigo, porque);
};
var codigoDe = (e, otro) => {
  apuntar(e);
  return e instanceof Fallo ? e.message : otro;
};
async function sinLanzar(f, otro) {
  try {
    return { ok: true, interno: await f() };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e, otro) };
  }
}

// src/lib/kop/tabla-a-excel/tablas.ts
var masAncha = (t) => t.reduce((m, f) => Math.max(m, f.length), 0);
var esRaya = (l) => l.includes("-") && l.includes("|") && /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(l);
var celdas = (l) => l.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map((c) => limpiar(c.trim().replace(/\\\|/g, "|")));
var limpiar = (c) => c.replace(/<br\s*\/?>/gi, "\n").replace(/\*\*(.+?)\*\*|__(.+?)__/g, "$1$2").replace(/(?<![\w*])[*_](?!\s)(.+?)(?<!\s)[*_](?![\w*])/g, "$1").replace(/~~(.+?)~~/g, "$1").replace(/`([^`]*)`/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();
function leerTablas(texto, html = "") {
  if (html) {
    const t = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("table")].filter((x) => !x.querySelector("table")).map((x) => [...x.rows].map((r) => [...r.cells].map((c) => (c.textContent ?? "").replace(/\s+/g, " ").trim()))).filter((x) => x.length && x.some((r) => r.some(Boolean)));
    if (t.length) return t;
  }
  const L = String(texto).split(/\r?\n/), R = [];
  for (let i = 0; i + 1 < L.length; i++) {
    if (!L[i].includes("|") || !esRaya(L[i + 1])) continue;
    const t = [celdas(L[i])], n = t[0].length;
    for (i += 2; i < L.length && L[i].includes("|") && L[i].trim(); i++) {
      const f = celdas(L[i]);
      t.push(Array.from({ length: Math.max(n, f.length) }, (_, k) => f[k] ?? ""));
    }
    R.push(t);
    i--;
  }
  if (!R.length && /\t/.test(texto)) R.push(L.filter((l) => l.includes("	")).map((l) => l.split("	").map((c) => limpiar(c.trim()))));
  return R;
}
function fecha(a, m, d) {
  const t = Date.UTC(a, m - 1, d), f = new Date(t);
  return a >= 1900 && f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? { v: t / 864e5 + 25569, t: "n", z: "yyyy-mm-dd" } : null;
}
function valor(s, lectura = {}) {
  const { decimal = ".", dia = decimal === "," } = typeof lectura === "string" ? { decimal: lectura } : lectura;
  const x = s.trim(), texto = { v: x, t: "s" };
  if (!x) return { v: "", t: "s" };
  let m = x.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return fecha(+m[1], +m[2], +m[3]) ?? texto;
  m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const a = +m[1], b = +m[2], dudosa2 = a <= 12 && b <= 12 && a !== b;
    const r = a > 12 || dia && b <= 12 ? fecha(+m[3], b, a) : fecha(+m[3], a, b);
    return r ? { ...r, ...dudosa2 ? { dudosa: "fecha" } : {} } : texto;
  }
  m = x.match(/^([-−(]?)\s*(US\$|[$€£]|R\$|COP|MXN|USD)?\s*([-−]?)\s*([\d.,\s\u00a0\u202f]*\d)\s*(%|€|USD|COP|MXN)?(\)?)$/);
  if (!m || m[1] === "(" !== (m[6] === ")")) return texto;
  const escrito = m[4].trim(), cuerpo = m[4].replace(/[\s\u00a0\u202f]/g, "");
  if (/^0\d/.test(cuerpo) || cuerpo.length > 15 && !/[.,]/.test(cuerpo) || /\s/.test(escrito) && !/^\d{1,3}(\s\d{3})+([.,]\d+)?$/.test(escrito)) return texto;
  const p = cuerpo.split(".").length - 1, c = cuerpo.split(",").length - 1;
  let dec = decimal, dudosa = false;
  if (p && c) dec = cuerpo.lastIndexOf(".") > cuerpo.lastIndexOf(",") ? "." : ",";
  else if (p > 1 || c > 1) dec = p > 1 ? "," : ".";
  else if (p || c) {
    if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(cuerpo)) dudosa = true;
    else dec = p ? "." : ",";
  }
  const mil = dec === "." ? "," : ".", lim = cuerpo.split(mil).join("").replace(dec, ".");
  if (!/^\d+(\.\d+)?$/.test(lim)) return texto;
  if (cuerpo.includes(mil) && !new RegExp(`^\\d{1,3}(\\${mil}\\d{3})+(\\${dec}\\d+)?$`).test(cuerpo)) return texto;
  const v = +lim * (m[1] || m[3] ? -1 : 1), d = (lim.split(".")[1] ?? "").length, cola = d ? "." + "0".repeat(d) : "", mas = dudosa ? { dudosa: "numero" } : {};
  if (m[5] === "%") return { v: +(v / 100).toPrecision(15), t: "n", z: "0" + cola + "%", ...mas };
  const mon = m[2] ?? m[5];
  return { v, t: "n", z: mon ? `"${mon}"#,##0${cola}` : cuerpo.includes(mil) || escrito !== cuerpo ? "#,##0" + cola : "0" + cola, ...mas };
}
function valores(t, lectura = {}) {
  const texto = Array.from({ length: masAncha(t) }, (_, k) => t.some((f, r) => {
    if (!r) return false;
    const s = (f[k] ?? "").trim();
    return /^0\d+$/.test(s) || !!lectura.soloClaras && s.includes("/") && valor(s, lectura).dudosa === "fecha";
  }));
  return t.map((f, r) => f.map((s, k) => r === 0 || texto[k] ? { v: s, t: "s" } : valor(s, lectura)));
}
function decimalDe(ts) {
  let punto = 0, coma = 0;
  for (const s of ts.flatMap((t) => t.slice(1).flat())) {
    const n = s.replace(/[^\d.,]/g, "");
    if (valor(s).t !== "n" || !/[.,]/.test(n) || valor(s).dudosa) continue;
    const p = n.split(".").length - 1, c = n.split(",").length - 1;
    const dec = p && c ? n.lastIndexOf(".") > n.lastIndexOf(",") ? "." : "," : p > 1 ? "," : c > 1 ? "." : p ? "." : ",";
    if (dec === ".") punto++;
    else coma++;
  }
  return punto === coma ? null : punto > coma ? "." : ",";
}

// src/lib/kop/tabla-a-excel/excel.ts
var cargarXlsx = () => import("xlsx");
var TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
async function tablasAExcel(tablas, { nombre = "Tabla", ...lectura } = {}) {
  const X = await cargarXlsx();
  if (!tablas.length) fallar("sin_tablas");
  const wb = X.utils.book_new(), hojas = tablas.map((t) => valores(t, lectura));
  let dudosas = 0;
  hojas.forEach((filas, i) => {
    const ws = {}, n = masAncha(filas);
    filas.forEach((f, r) => f.forEach((c, k) => {
      if (c.dudosa) dudosas++;
      if (c.v !== "") ws[X.utils.encode_cell({ r, c: k })] = { v: typeof c.v === "string" ? c.v.slice(0, 32767) : c.v, t: c.t, ...c.z ? { z: c.z } : {} };
    }));
    ws["!ref"] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: filas.length - 1, c: n - 1 } });
    ws["!cols"] = Array.from({ length: n }, (_, k) => ({ wch: Math.min(60, tablas[i].reduce((m, f) => Math.max(m, (f[k] ?? "").length + 2), 8)) }));
    X.utils.book_append_sheet(wb, ws, `${nombre} ${i + 1}`.replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
  });
  return { blob: new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: TIPO }), dudosas, hojas };
}
async function comprobarLibro(salida, { hojas }) {
  try {
    const X = await cargarXlsx(), wb = X.read(await salida.arrayBuffer(), { type: "array" });
    return wb.SheetNames.length === hojas.length && hojas.every((filas, i) => {
      const ws = wb.Sheets[wb.SheetNames[i]];
      return filas.every((f, r) => f.every((c, k) => {
        const x = ws[X.utils.encode_cell({ r, c: k })];
        if (c.v === "") return !x || x.v === "" || x.v === void 0;
        return typeof c.v === "number" ? typeof x?.v === "number" && Math.abs(x.v - c.v) <= Math.abs(c.v) * 1e-12 : String(x?.v).replace(/\r\n?/g, "\n") === c.v;
      }));
    });
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}

// src/lib/kop/tabla-a-excel/motor.ts
var motor = {
  precargar: async () => {
    await cargarXlsx();
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const texto = await archivo.text();
    if (!texto.trim()) fallar("vacio");
    const html = /html/i.test(archivo.type) || /\.html?$/i.test(archivo.name), tablas = leerTablas(html ? "" : texto, html ? texto : "");
    return { tablas, libro: await tablasAExcel(tablas, extra?.opciones) };
  }, "no_se_pudo"),
  armar: async (h, o) => {
    h.libro = await tablasAExcel(h.tablas, o);
    return new File([h.libro.blob], (o?.archivo || "tabla") + ".xlsx", { type: h.libro.blob.type });
  },
  comprobar: async (salida, h) => ({ completa: await comprobarLibro(salida, h.libro), miniatura: null })
};
export {
  comprobarLibro,
  decimalDe,
  leerTablas,
  motor,
  tablasAExcel,
  valores
};
