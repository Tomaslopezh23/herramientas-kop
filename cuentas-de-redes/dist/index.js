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

// src/lib/kop/archivos.ts
var langPagina = () => typeof document !== "undefined" && document.documentElement.lang || "es";
function formaPlural(n, varios) {
  if (typeof varios === "string") return varios;
  return varios[new Intl.PluralRules(langPagina()).select(n)] ?? varios.other ?? Object.values(varios)[0] ?? "";
}

// contenido/motores/cuentas-de-redes/numeros.ts
var B0 = BigInt(0);
var B1 = BigInt(1);
var B2 = BigInt(2);
var B10 = BigInt(10);
var B100 = BigInt(100);
var B1000 = BigInt(1e3);
var ENTEROS = 12;
var DECIMALES = 6;
var diez = (d) => B10 ** BigInt(d);
var redondo = (a, b) => (a * B2 + b) / (b * B2);
var enUnidades = (x, d) => x.d <= d ? x.n * diez(d - x.d) : redondo(x.n, diez(x.d - d));
function corto(n, d) {
  while (d > 0 && n % B10 === B0) {
    n /= B10;
    d--;
  }
  return { n, d };
}
var num = (entera, parte = "") => corto(BigInt((entera || "0") + parte), parte.length);
var INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g;
var ESPACIO = /[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]+/g;
var LETRAS = "US|RD|C|R|S\\/\\.?|Bs\\.?|Q|L|kr\\.?|K\u010D|z\u0142|Ft|USD|EUR|GBP|COP|MXN|ARS|CLP|PEN|BRL|UYU|PYG|BOB|CRC|GTQ|HNL|NIO|PAB|DOP|CUP|VES|CAD|AUD|NZD|CHF|JPY|CNY|INR|PHP|IDR|TRY|PLN|CZK|HUF|RON|SEK|NOK|DKK|VND|KRW|ZAR|NGN|KES|MAD|AED|SAR|ILS|UAH|RUB";
var ANTES = new RegExp(`^(?:${LETRAS})\\s*(?=[\\d.,])`);
var DESPUES = new RegExp(`\\s*(?:${LETRAS})$`);
function leer(s, miles = "") {
  let t = s.replace(INVISIBLE, "").replace(/[٠-٩]/g, (c2) => String(c2.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, (c2) => String(c2.charCodeAt(0) - 1776)).replace(/[０-９]/g, (c2) => String(c2.charCodeAt(0) - 65296)).replace(/٫/g, ",").replace(/٬/g, "'").replace(ESPACIO, " ").trim();
  if (!t) return { que: "vacio" };
  t = t.replace(/\p{Sc}/gu, " ").trim();
  t = t.replace(ANTES, "").replace(DESPUES, "").trim();
  if (!/^[\d.,' ’´`]+$/.test(t) || !/\d/.test(t)) return { que: "mal" };
  let junto = false;
  if (/[ '’´`]/.test(t)) {
    if (!/^\d{1,3}(?:[ '’´`.,]\d{3})*(?:[.,]\d*)?$/.test(t)) return { que: "mal" };
    const m = t.search(/[.,]/), u = Math.max(t.lastIndexOf(" "), ...["'", "\u2019", "\xB4", "`"].map((c2) => t.lastIndexOf(c2)));
    if (m >= 0 && m < u) return { que: "mal" };
    t = t.replace(/[ '’´`]/g, "");
    junto = true;
  }
  const p = t.split(".").length - 1, c = t.split(",").length - 1, bien = (v) => v.d > DECIMALES || String(v.n / diez(v.d)).length > ENTEROS ? { que: "largo" } : { que: "bien", v };
  const grupos = (x, signo3) => {
    const g2 = x.split(signo3);
    return /^\d{1,3}$/.test(g2[0]) && g2.slice(1).every((y, i) => (i === g2.length - 2 ? /^\d{3}$/ : /^\d{2,3}$/).test(y)) ? g2.join("") : null;
  };
  if (!p && !c) return bien(num(t));
  if (p && c) {
    const d = t.lastIndexOf(".") > t.lastIndexOf(",") ? "." : ",", m = d === "." ? "," : ".";
    if (t.split(d).length !== 2) return { que: "mal" };
    const [e2, f2] = t.split(d), g2 = e2.includes(m) ? grupos(e2, m) : null;
    return g2 === null || f2.includes(m) ? { que: "mal" } : bien(num(g2, f2));
  }
  const signo2 = p ? "." : ",";
  if (p + c > 1) {
    const g2 = grupos(t, signo2);
    return g2 === null ? { que: "mal" } : bien(num(g2));
  }
  const [e, f] = t.split(signo2);
  if (f.length === 3 && e && !/^0/.test(e) && (junto || e.length <= 3)) {
    const a = num(e + f), b = num(e, f);
    if (String(a.n).length > ENTEROS) return { que: "largo" };
    if (!miles) return { que: "dudoso", miles: a, decimal: b, signo: signo2 };
    return miles === signo2 ? { que: "bien", v: a, otra: { v: b, texto: e + signo2 + (f.replace(/0+$/, "").length === 3 ? f + "0" : f.replace(/0+$/, "") || "0") } } : { que: "bien", v: b, otra: { v: a, texto: e + f } };
  }
  return bien(num(e, f));
}
function leerCantidad(s, miles, o = {}) {
  let t = s.replace(INVISIBLE, "").trim(), menos = false, por2 = 0;
  if (o.signo) {
    const m = t.match(/^([-−–+])\s*/);
    if (m) {
      menos = m[1] !== "+";
      t = t.slice(m[0].length);
    }
  }
  const pc = !!o.porcentaje && /%$/.test(t);
  if (pc) t = t.slice(0, -1);
  else {
    const m = t.match(/\s*(k|mil|thousand|m|mill\.?|millón|millones|million)$/i);
    if (m && m.index) {
      por2 = /^(k|mil|thousand)$/i.test(m[1]) ? 3 : 6;
      t = t.slice(0, m.index);
    }
  }
  const r = leer(t, miles), x = (v) => corto(v.n * diez(por2) * (menos ? -B1 : B1), v.d), pasa = (v) => String(v.n / diez(v.d)).length + por2 > ENTEROS + 3;
  if (r.que === "bien" && pasa(r.v) || r.que === "dudoso" && pasa(r.miles)) return { que: "largo" };
  if (r.que === "dudoso") return { ...r, miles: x(r.miles), decimal: x(r.decimal), porcentaje: pc };
  if (r.que === "bien") return { que: "bien", v: x(r.v), porcentaje: pc, otra: r.otra && { v: x(r.otra.v), texto: (menos ? "-" : "") + r.otra.texto + s.trim().slice(s.trim().length - (s.trim().match(/\s*(?:%|[a-zó.]+)$/i)?.[0].length ?? 0)) } };
  return r;
}
function estiloDe(local, miles) {
  let m = ",", c = ".";
  try {
    const p = new Intl.NumberFormat(local, { useGrouping: true, minimumFractionDigits: 1 }).formatToParts(12345675e-1);
    m = p.find((x) => x.type === "group")?.value ?? m;
    c = p.find((x) => x.type === "decimal")?.value ?? c;
  } catch {
  }
  if (!/^[.,'’]$/.test(m)) m = "\xA0";
  if (c !== "." && c !== ",") c = ".";
  return miles && (c === miles || m === "." || m === ",") ? { miles, coma: miles === "." ? "," : "." } : { miles: m, coma: c };
}
function escribir(v, e, min = 0) {
  const menos = v.n < B0, n = menos ? -v.n : v.n, d = Math.max(v.d, min), s = String(n * diez(d - v.d)).padStart(d + 1, "0"), entera = s.slice(0, s.length - d);
  return (menos ? "-" : "") + entera.replace(/\B(?=(\d{3})+$)/g, e.miles) + (d ? e.coma + s.slice(s.length - d) : "");
}
var PAIS = { USD: "US", EUR: "ES", COP: "CO", MXN: "MX", ARS: "AR", CLP: "CL", PEN: "PE", BRL: "BR", GBP: "GB", BOB: "BO", CRC: "CR", DOP: "DO", GTQ: "GT", HNL: "HN", NIO: "NI", PAB: "PA", PYG: "PY", UYU: "UY", VES: "VE", CAD: "CA", AUD: "AU" };
var ENTERAS = ["COP", "CLP", "PYG", "CRC"];
function monedaDe(codigo, lang, miles) {
  const local = `${lang.split("-")[0]}-${PAIS[codigo] ?? ""}`.replace(/-$/, "");
  let signo2 = codigo, antes = true, hueco = "\xA0", dec = 2;
  try {
    const p = new Intl.NumberFormat(local, { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol" }), x = p.formatToParts(1), i = x.findIndex((y) => y.type === "currency"), j = x.findIndex((y) => y.type === "integer");
    dec = p.resolvedOptions().maximumFractionDigits ?? 2;
    signo2 = x[i].value;
    antes = i < j;
    hueco = x.some((y, k) => y.type === "literal" && /\s/.test(y.value) && k > Math.min(i, j) && k < Math.max(i, j + 3)) ? "\xA0" : "";
  } catch {
  }
  if (/[A-Za-z]$/.test(signo2) && antes) hueco = "\xA0";
  return { codigo, dec: ENTERAS.includes(codigo) ? 0 : dec, signo: signo2, antes, hueco, estilo: estiloDe(local, miles) };
}
var plata = (v, m, min) => {
  const s = escribir(v, m.estilo, min);
  return m.antes ? m.signo + m.hueco + s : s + m.hueco + m.signo;
};
function leerComo(v, como, miles, sinCentavos = false) {
  if (como === "numero") return leer(v.replace(/\s*%\s*$/, ""), miles);
  if (como === "plata") {
    const r2 = leerCantidad(v, sinCentavos ? "" : miles);
    return sinCentavos && r2.que === "dudoso" ? { que: "bien", v: r2.miles } : r2;
  }
  if (v.includes("+")) {
    let suma = B0, redondeado = false;
    for (const x of v.split("+")) {
      const r2 = leerComo(x, "cuenta", miles);
      if (r2.que !== "bien") return r2.que === "vacio" ? { que: "mal" } : r2;
      suma += r2.v.n;
      redondeado || (redondeado = !!r2.redondeado);
    }
    return { que: "bien", v: { n: suma, d: 0 }, redondeado };
  }
  const corta = /\p{L}\.?\s*$/u.test(v), r = leerCantidad(v, corta ? miles : "");
  if (corta) return r.que === "bien" ? { que: "bien", v: { n: enUnidades(r.v, 0), d: 0 }, redondeado: true } : r;
  if (r.que === "dudoso") return { que: "bien", v: r.miles };
  return r.que === "bien" && r.v.d ? { que: "mal", entero: true } : r;
}
function signoDe(vs) {
  for (const { v, entero } of vs) {
    const m = v.match(/^\D*\d{1,3}([.,])\d{3}((?:\1\d{3})*)([.,]\d+)?(?!\d)/);
    if (m && !/\p{L}\s*$/u.test(v) && (entero || m[2] || m[3] && m[3][0] !== m[1])) return m[1];
  }
  return "";
}
var fr = (x) => [x.n, diez(x.d)];
var por = (a, b) => [a[0] * b[0], a[1] * b[1]];
var entre = (a, b) => [a[0] * b[1], a[1] * b[0]];
var mas = (a, b) => [a[0] * b[1] + b[0] * a[1], a[1] * b[1]];
var compara = (a, b) => {
  const x = a[0] * b[1] - b[0] * a[1];
  return x > B0 ? 1 : x < B0 ? -1 : 0;
};
var aNumero = (a) => {
  const e = a[0] / a[1];
  return Number(e) + Number((a[0] - e * a[1]) * diez(12) / a[1]) / 1e12;
};
function cifras(a, dec) {
  let d = dec;
  while (a[0] > B0 && d < 12 && a[0] * diez(d) < a[1] * (d === dec ? B1 : B10)) d++;
  const n = redondo(a[0] * diez(d), a[1]);
  return { v: corto(n, d), exacto: n * a[1] === a[0] * diez(d) };
}

// contenido/motores/cuentas-de-redes/comun.ts
var di = (t, v = {}) => t.replace(/\{([A-Z]+\d?)\}/g, (todo, k) => k in v ? String(v[k]) : todo);
var par = (n, p, v = {}) => di(n === 1 ? p[0] : formaPlural(n, p[1]), { N: n, ...v });
var lista = (l, lang) => {
  try {
    return new Intl.ListFormat(lang).format(l);
  } catch {
    return l.join(", ");
  }
};
var localDe = (lang) => {
  const n = typeof navigator === "undefined" ? "" : navigator.language;
  return n && n.split("-")[0] === lang.split("-")[0] ? n : lang;
};
var estiloPara = (lang, miles, enteros = []) => estiloDe(localDe(lang), miles || signoDe(enteros.map((v) => ({ v, entero: true }))));
var signo = (exacto) => exacto ? "=" : "\u2248";
var cifra = (a, dec, e) => {
  const c = cifras(a, dec);
  return { s: escribir(c.v, e), exacto: c.exacto, igual: signo(c.exacto) };
};
var num2 = (x, dec, e) => {
  const k = 10 ** dec;
  return escribir(cifras([BigInt(Math.round(x * k + 1e-7)), BigInt(k)], dec).v, e);
};
var copiable = (h, mas2 = []) => ({ ...h, texto: [h.grande, h.frase, ...h.cuenta, ...mas2].filter(Boolean).join("\n") });
var Lector = class {
  constructor(miles, sinCentavos = false) {
    this.miles = miles;
    this.sinCentavos = sinCentavos;
    this.problemas = [];
  }
  mal(codigo, ruta, que) {
    this.problemas.push({ codigo, ruta, que });
    return null;
  }
  /** Null: vacía (o con un problema, ya anotado). Vacío no es cero. */
  lee(v, como, ruta, que, o = {}) {
    const l = leerComo(v, como, this.miles, this.sinCentavos);
    if (l.que === "vacio") return o.falta ? this.mal("falta_dato", ruta, que) : null;
    if (l.que !== "bien") return this.mal(l.que === "largo" ? "numero_largo" : l.que === "dudoso" ? "numero_dudoso" : l.entero ? "numero_entero" : "numero_malo", ruta, que);
    return o.algo && l.v.n === B0 ? this.mal("divide_cero", ruta, que) : l.v;
  }
};
var falta = (p) => ({ hecho: null, problemas: p });

// contenido/motores/cuentas-de-redes/datos.ts
var METRICAS = ["gusta", "comentarios", "compartidos", "guardados"];
var DE_HISTORIA = ["respuestas", "gusta", "compartidos"];
var TIPOS = ["reel", "carrusel", "foto", "historia", "video"];
var PIEZAS = ["reel", "historia", "foto", "inedito", "otro"];
var CASOS = ["mal", "normal", "bien"];
var FILAS = 50;
var LETRAS2 = 1e5;
var van = 0;
var uno = () => ({ alcance: "", vistas: "", seguidores: "", gusta: "", comentarios: "", compartidos: "", guardados: "", respuestas: "" });
var filaNueva = () => ({ id: ++van, nombre: "", tipo: "", ...uno() });
function vacio(a, moneda = "USD") {
  if (a === "cobrar") return { accion: a, miles: "", modo: "crea", moneda, piezas: { reel: 1, historia: 0, foto: 0, inedito: 0, otro: 0 }, otro: "", horas: "", hora: "", gastos: "", alMes: "", horasMes: "", vistas: "", porMil: "", antesCobro: "", antesVistas: "", anuncios: false, meses: "1", porcentaje: "25", exclusiva: false, deja: "", propio: "", ofrecen: "", precio: "", otros: "", ganancia: "", ventas: { mal: "", normal: "", bien: "" }, recibes: "", sirven: "" };
  if (a === "guion") return { accion: a, miles: "", texto: "", ritmo: "normal", mio: 0, limite: "0", otro: "" };
  if (a === "peso") return { accion: a, miles: "", h: "", m: "1", s: "", calidad: "1080", cuadros: 30, mbps: "", video: null, libre: "", menos: "" };
  return { accion: "engagement", miles: "", modo: "una", historia: false, divisor: "alcance", post: uno(), story: uno(), que: "publicaciones", filas: [filaNueva(), filaNueva()], perfiles: [filaNueva(), filaNueva()], cuantas: "6", sobran: 0 };
}

// contenido/motores/cuentas-de-redes/cobrar.ts
var MIL = BigInt(1e3);
function monedaPara(d, lang) {
  const sin = monedaDe(d.moneda, lang, "").dec === 0, dinero = [d.hora, d.gastos, d.alMes, d.porMil, d.antesCobro, d.deja, d.propio, d.ofrecen, d.precio, d.otros, d.ganancia], cuentas = [d.vistas, d.antesVistas, ...Object.values(d.ventas)];
  return monedaDe(d.moneda, lang, d.miles || signoDe([...dinero.map((v) => ({ v, entero: sin })), ...cuentas.map((v) => ({ v, entero: true }))]));
}
var plataDe = (v, m) => plata(v, m, v.d ? Math.max(2, m.dec) : 0);
function atajo(a, b, comoB, veces, d, lang) {
  const m = monedaPara(d, lang), x = leerComo(a, "plata", d.miles, m.dec === 0), y = leerComo(b, comoB, d.miles);
  if (x.que !== "bien" || y.que !== "bien" || y.v.n === B0) return null;
  const D = m.dec ? 2 : 0, f = por(entre(fr(x.v), fr(y.v)), [veces, B1]), v = corto(redondo(f[0] * diez(D), f[1]), D);
  return v.n === B0 ? null : { valor: escribir(v, { miles: "", coma: m.estilo.coma }), dice: plataDe(v, m) };
}
var valorHora = (d, lang) => atajo(d.alMes, d.horasMes, "numero", B1, d, lang);
var valorMil = (d, lang) => atajo(d.antesCobro, d.antesVistas, "cuenta", MIL, d, lang);
function cobrar(d, t, lang) {
  return d.modo === "crea" ? crea(d, t, lang) : marca(d, t, lang);
}
function herramientas(d, t, lang) {
  const m = monedaPara(d, lang), D = Math.max(2, m.dec), L = new Lector(d.miles, m.dec === 0);
  const u = (v) => enUnidades(v, D), paso = m.dec ? B1 : diez(D), r = (f) => redondo(f[0] * diez(D), f[1] * paso) * paso, S = (f) => signo(r(f) * f[1] === f[0] * diez(D)), $ = (x) => plataDe(corto(x, D), m), n = (v) => escribir(v, m.estilo);
  return { m, L, u, r, S, $, n, D, T: t.cobrar };
}
function crea(d, t, lang) {
  const { L, u, r, S, $, n, D, T, m } = herramientas(d, t, lang), E = T.campos;
  if (![d.horas, d.hora, d.gastos, d.vistas, d.porMil, d.propio, d.ofrecen].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "horas" }]);
  const van2 = PIEZAS.filter((k) => d.piezas[k] > 0), total = van2.reduce((a, k) => a + d.piezas[k], 0), publica = total - d.piezas.inedito;
  if (!total) L.mal("sin_piezas", "piezas.reel");
  const horas = L.lee(d.horas, "numero", "horas", E.horas, { falta: true, algo: true }), hora = L.lee(d.hora, "plata", "hora", E.hora, { falta: true, algo: true }), gastos = L.lee(d.gastos, "plata", "gastos", E.gastos);
  const conVistas = !!(d.vistas.trim() || d.porMil.trim()), vistas = L.lee(d.vistas, "cuenta", "vistas", E.vistas, { falta: conVistas }), porMil = L.lee(d.porMil, "plata", "porMil", E.porMil, { falta: conVistas });
  const meses = d.anuncios ? L.lee(d.meses, "numero", "meses", E.meses, { falta: true, algo: true }) : null, pct = d.anuncios ? L.lee(d.porcentaje, "numero", "porcentaje", E.porcentaje, { falta: true, algo: true }) : null;
  const deja = d.exclusiva ? L.lee(d.deja, "plata", "deja", E.deja, { falta: true }) : null, propio = L.lee(d.propio, "plata", "propio", E.propio, { algo: true }), ofrecen = L.lee(d.ofrecen, "plata", "ofrecen", E.ofrecen);
  if (L.problemas.length) return falta(L.problemas);
  const gasto = gastos ? u(gastos) : B0, trabajo = por(fr(horas), fr(hora)), minimo = r(trabajo) + gasto, cuenta = [di(T.cuentaMinimo, { CUENTA: `${n(horas)} \xD7 ${$(u(hora))}${gasto ? ` + ${$(gasto)}` : ""}`, S: S(trabajo), TOTAL: $(minimo) })], notas = [];
  let base = minimo;
  if (vistas && porMil) {
    if (publica) {
      const f = por(por(fr(vistas), fr(porMil)), [BigInt(publica), MIL]), v = r(f);
      cuenta.push(di(T.cuentaVistas, { CUENTA: `${n(vistas)} \xF7 ${n({ n: MIL, d: 0 })} \xD7 ${$(u(porMil))}${publica > 1 ? ` \xD7 ${publica}` : ""}`, S: S(f), TOTAL: $(v) }));
      if (v > base) base = v;
    }
    if (d.piezas.inedito) notas.push(T.ineditoNota);
  }
  if (propio) {
    base = u(propio);
    cuenta.push(di(T.cuentaPropio, { TOTAL: $(base) }));
  }
  const deAnuncios = meses && pct ? por(por([base, diez(D)], fr(pct)), [fr(meses)[0], fr(meses)[1] * B100]) : null, anuncios = deAnuncios ? r(deAnuncios) : B0, extra = deja ? u(deja) : B0, suma = base + anuncios + extra;
  const nMeses = meses ? par(meses.d || meses.n !== B1 ? 2 : 1, T.meses, { N: n(meses) }) : "";
  if (deAnuncios) cuenta.push(di(T.cuentaAnuncios, { CUENTA: `${$(base)} \xD7 ${di(t.pct, { N: n(pct) })} \xD7 ${nMeses}`, S: S(deAnuncios), TOTAL: $(anuncios) }));
  if (extra) cuenta.push(di(T.cuentaDeja, { TOTAL: $(extra) }));
  if (anuncios || extra) cuenta.push(`${[base, anuncios, extra].filter(Boolean).map($).join(" + ")} = ${$(suma)}`);
  const bajo = base < minimo, piezas = lista(van2.map((k) => k === "otro" && d.otro.trim() ? `${d.piezas.otro} \xD7 ${d.otro.trim()}` : par(d.piezas[k], T.piezas[k])), lang);
  if (total > 1) {
    const c = r([base, BigInt(total) * diez(D)]), x = { P: $(c), IGUAL: c * BigInt(total) === base ? "=" : "\u2248", BASE: $(base), N: total };
    cuenta.push(di(T.porPieza, x));
    if (van2.length > 1) notas.push(T.porPiezaNota);
  }
  if (anuncios) notas.push(T.anunciosNota);
  const mensaje = [
    T.mensaje.hola,
    "",
    di(T.mensaje.incluye, { QUE: piezas }),
    di(T.mensaje.precio, { P: $(base) }),
    ...anuncios ? [di(T.mensaje.anuncios, { MESES: nMeses, P: $(anuncios) })] : [],
    ...extra ? [di(T.mensaje.exclusiva, { P: $(extra) })] : [],
    ...suma !== base ? [di(T.mensaje.total, { P: $(suma) })] : [],
    "",
    di(T.mensaje.moneda, { M: m.codigo }),
    ...anuncios ? [] : [T.mensaje.sinAnuncios],
    T.mensaje.cierre
  ].join("\n");
  let ofrece;
  if (ofrecen) {
    const o = u(ofrecen), dif = o - minimo;
    ofrece = (dif < B0 ? di(T.ofreceFalta, { P: $(-dif), MIN: $(minimo) }) : dif ? di(T.ofreceSobra, { P: $(dif), MIN: $(minimo) }) : di(T.ofreceJusto, { MIN: $(minimo) })) + (o < suma ? " " + di(T.ofrecePrecio, { P: $(suma - o) }) : "");
  }
  const h = copiable({ grande: $(suma), frase: di(bajo ? T.fraseBajo : T.frase, { MIN: $(minimo), P: $(minimo - base) }), cuenta, notas, mensaje, ofrecen: ofrece, aviso: bajo ? di(T.bajo, { P: $(minimo - base) }) : void 0 });
  return { hecho: h, problemas: [] };
}
function marca(d, t, lang) {
  const { L, u, r, S, $, n, D, T, m } = herramientas(d, t, lang), E = T.campos;
  if (![d.precio, d.otros, d.ganancia, ...Object.values(d.ventas), d.recibes, d.sirven].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "precio" }]);
  const precio = L.lee(d.precio, "plata", "precio", E.precio), otros = L.lee(d.otros, "plata", "otros", E.otros), gana = L.lee(d.ganancia, "plata", "ganancia", E.ganancia, { falta: true, algo: true });
  const ventas = CASOS.map((k) => ({ k, v: L.lee(d.ventas[k], "cuenta", `ventas.${k}`, `${E.ventas}: ${T.casos[k]}`) })), hay = ventas.filter((x) => !!x.v);
  const pares = !!(d.recibes.trim() || d.sirven.trim()), recibes = L.lee(d.recibes, "cuenta", "recibes", E.recibes, { falta: pares, algo: true }), sirven = L.lee(d.sirven, "cuenta", "sirven", E.sirven, { falta: pares });
  if (recibes && sirven && (sirven.n === B0 || sirven.n > recibes.n)) L.mal("piezas_malas", "sirven", E.sirven);
  if (!precio && !L.problemas.length && (!hay.length || pares)) L.mal("falta_dato", "precio", E.precio);
  if (L.problemas.length) return falta(L.problemas);
  const gasto = otros ? u(otros) : B0, menos = gasto ? ` \u2212 ${$(gasto)}` : "", cuenta = [], notas = [], topes = /* @__PURE__ */ new Map();
  for (const { k, v } of hay) {
    const f = por(fr(v), fr(gana)), x = r(f) - gasto, tope = x < B0 ? B0 : x;
    topes.set(k, tope);
    cuenta.push(`${di(T.siCaso[k])}: ${n(v)} \xD7 ${$(u(gana))}${menos} ${x < B0 ? "<" : S(f)} ${$(tope)}`);
    if (!tope) notas.push(di(T.noAlcanza, { CASO: T.siCaso[k] }));
  }
  let necesita = "";
  if (precio) {
    const todo = u(precio) + gasto, g2 = u(gana), v = (todo + g2 - B1) / g2, dos = cifra([todo, g2], 2, m.estilo), exacto = v * g2 === todo;
    necesita = par(v === B1 ? 1 : 2, T.ventas, { N: n({ n: v, d: 0 }) });
    cuenta.push(di(T.cuentaVentas, { CUENTA: `${gasto ? `(${$(u(precio))} + ${$(gasto)})` : $(u(precio))} \xF7 ${$(g2)}`, N: exacto ? `= ${necesita}` : `${dos.igual} ${dos.s}. ${di(T.haciaArriba, { N: necesita })}` }));
  }
  if (precio && recibes && sirven) {
    const c = r([u(precio), sirven.n * diez(D)]);
    cuenta.push(di(T.cuentaPieza, { CUENTA: `${$(u(precio))} \xF7 ${n(sirven)}`, S: c * sirven.n === u(precio) ? "=" : "\u2248", P: $(c), R: n(recibes) }));
  }
  const cual = ["normal", "mal", "bien"].find((k) => topes.has(k));
  let grande = necesita, frase = di(T.fraseVentas, { P: precio ? $(u(precio)) : "" });
  if (cual) {
    grande = $(topes.get(cual));
    frase = di(T.fraseMarca, { CASO: T.siCaso[cual].toLowerCase() });
    if (precio) frase += " " + di(u(precio) <= topes.get(cual) ? T.conviene : T.noConviene, { P: $(u(precio)), N: necesita });
  }
  return { hecho: copiable({ grande, frase, cuenta, notas: [...notas, T.marcaNota] }), problemas: [] };
}

// contenido/motores/cuentas-de-redes/engagement.ts
var zeta = (i1, b1, i2, b2, v1 = i1, v2 = i2) => Math.abs(Math.log((i1 + 0.5) / b1 / ((i2 + 0.5) / b2))) / Math.sqrt((v1 + 0.5) / (i1 + 0.5) ** 2 + (v2 + 0.5) / (i2 + 0.5) ** 2);
var esClara = (...x) => zeta(...x) >= 2;
var varia = (partes, veces = 1) => veces * [...partes].sort((a, b) => b - a).reduce((a, x, k) => a + x * (2 * k + 1), 0);
function mediana(l) {
  const o = [...l].sort(compara), k = o.length >> 1;
  if (o.length % 2) return o[k];
  const [n, d] = mas(o[k - 1], o[k]);
  return [n, d * BigInt(2)];
}
var divisorDe = (d) => d.modo === "varias" && d.que === "perfiles" ? "seguidores" : d.divisor;
function engagement(d, t, lang) {
  return d.modo === "una" ? una(d, t, lang) : varias(d, t, lang);
}
function una(d, t, lang) {
  const casa = d.historia ? "story" : "post", v = d[casa], claves = d.historia ? DE_HISTORIA : METRICAS, L = new Lector(d.miles), T = t.engagement;
  const nombre = (k) => T.metricas[k];
  if (![d.divisor, ...claves].some((k) => v[k].trim())) return falta([{ codigo: "vacio", ruta: `${casa}.${d.divisor}` }]);
  const base = L.lee(v[d.divisor], "cuenta", `${casa}.${d.divisor}`, T.divisores[d.divisor], { falta: true, algo: true });
  const leidas = claves.map((k) => ({ k, v: L.lee(v[k], "cuenta", `${casa}.${k}`, nombre(k)) })), hay = leidas.filter((x) => !!x.v);
  if (!hay.length && !L.problemas.some((p) => p.codigo !== "falta_dato")) L.mal("sin_interacciones", `${casa}.${claves[0]}`);
  if (L.problemas.length) return falta(L.problemas);
  const e = estiloPara(lang, d.miles, [v[d.divisor], ...claves.map((k) => v[k])]), n = (x) => escribir(x, e), suma = hay.reduce((a, x) => a + x.v.n, B0);
  const r = cifra([suma * B100, base.n], 2, e), pct = di(t.pct, { N: r.s }), vacias = leidas.filter((x) => !v[x.k].trim()).map((x) => nombre(x.k).toLowerCase());
  const cuenta = [...hay.length > 1 ? [`${hay.map((x) => n(x.v)).join(" + ")} = ${escribir({ n: suma, d: 0 }, e)}`] : [], `${escribir({ n: suma, d: 0 }, e)} \xF7 ${n(base)} \xD7 100 ${r.igual} ${pct}`];
  const notas = [];
  if (suma > base.n) notas.push(d.divisor === "seguidores" ? T.masDeCienSeguidores : d.divisor === "vistas" ? T.masDeCienVistas : T.masDeCien);
  if (vacias.length) notas.push(di(T.sinContar, { QUE: lista(vacias, lang) }));
  notas.push(T.esBueno);
  return { hecho: copiable({ grande: pct, frase: par(r.s === "1" ? 1 : 2, T.hubo[d.divisor], { N: r.s }), cuenta, notas }), problemas: [] };
}
function varias(d, t, lang) {
  const T = t.engagement, perfiles = d.que === "perfiles", div = divisorDe(d), casa = perfiles ? "perfiles" : "filas", filas = d[casa], claves = perfiles ? ["gusta", "comentarios"] : METRICAS;
  const P = new Lector(d.miles), N = perfiles ? P.lee(d.cuantas, "cuenta", "cuantas", T.cuantas, { falta: true, algo: true }) : { n: BigInt(1), d: 0 };
  const buenas = [], malas = [];
  filas.forEach((f, i) => {
    if (![f.nombre, f.tipo, f[div], ...claves.map((k) => f[k])].some((x) => x.trim())) return;
    const L = new Lector(d.miles), ruta = (k) => `${casa}.${i}.${k}`, nombre = f.nombre.trim() || di(perfiles ? T.perfilN : T.filaN, { N: i + 1 });
    if (d.que === "tipos" && !f.tipo) L.mal("falta_dato", ruta("tipo"), T.titTipo);
    const base = L.lee(f[div], "cuenta", ruta(div), T.divisores[div], { falta: true, algo: true }), v = {};
    for (const k of claves) {
      const x = L.lee(f[k], "cuenta", ruta(k), T.metricas[k]);
      if (x) v[k] = x;
    }
    if (!Object.keys(v).length && !L.problemas.length) L.mal("sin_interacciones", ruta(claves[0]));
    if (L.problemas.length) malas.push({ nombre, p: L.problemas[0] });
    else buenas.push({ f, i, nombre, base, v });
  });
  if (P.problemas.length) return falta(P.problemas);
  if (!buenas.length && !malas.length) return falta([{ codigo: "vacio", ruta: `${casa}.0.nombre` }]);
  if (buenas.length < 2) return falta(malas.length ? malas.map((m) => m.p) : [{ codigo: "pocas_filas", ruta: `${casa}.${filas.length > 1 ? 1 : 0}.nombre` }]);
  const comunes = claves.filter((k) => buenas.every((b2) => b2.v[k])), fuera = claves.filter((k) => !comunes.includes(k) && buenas.some((b2) => b2.v[k]));
  if (!comunes.length) return falta([{ codigo: "sin_comun", ruta: `${casa}.${buenas.find((b2) => !b2.v[fuera[0]]).i}.${fuera[0]}` }]);
  const e = estiloPara(lang, d.miles, filas.flatMap((f) => [f[div], ...claves.map((k) => f[k])])), n = (x) => escribir(x, e), pctDe = (x) => {
    const c = cifra(x, 2, e);
    return { ...c, s: di(t.pct, { N: c.s }) };
  };
  const medidas = buenas.map((b2) => {
    const suma = comunes.reduce((a2, k) => a2 + b2.v[k].n, B0), tasa = [suma * B100, b2.base.n * N.n], r = pctDe(tasa), partes = comunes.map((k) => n(b2.v[k]));
    return { ...b2, suma, tasa, pct: r.s, cuenta: `${partes.length > 1 ? `(${partes.join(" + ")})` : partes[0]}${perfiles ? ` \xF7 ${n(N)}` : ""} \xF7 ${n(b2.base)} \xD7 100 ${r.igual} ${r.s}` };
  }).sort((a2, b2) => compara(b2.tasa, a2.tasa) || a2.i - b2.i);
  const notas = [];
  if (malas.length) notas.push(di(T.noEntraron, { QUE: lista(malas.map((m) => m.nombre), lang) }));
  if (fuera.length) notas.push(di(perfiles ? T.faltaEnPerfil : T.faltaEnAlguna, { QUE: lista(fuera.map((k) => T.metricas[k].toLowerCase()), lang) }));
  if (d.sobran) notas.push(par(d.sobran, T.noCupieron, { T: FILAS }));
  const contadas = di(T.contamos, { QUE: lista(comunes.map((k) => T.metricas[k].toLowerCase()), lang) });
  if (d.que === "tipos") return porTipos(medidas, t, contadas, notas, pctDe);
  const renglones = medidas.map((m, k) => {
    const s = medidas[k + 1], b2 = (x) => Number(x.base.n * N.n), v = (x) => varia(comunes.map((c) => Number(x.v[c].n)), Number(N.n)), clara = !!s && compara(m.tasa, s.tasa) !== 0 && esClara(Number(m.suma), b2(m), Number(s.suma), b2(s), v(m), v(s));
    return { titulo: m.nombre, valor: m.pct, cuenta: m.cuenta, sigue: s && { clara, dice: clara ? T.clara : T.empatadas } };
  });
  const [a, b] = medidas, si = renglones[0].sigue.clara;
  notas.push(si ? T.claraNota : T.empateNota);
  const h = copiable(
    { grande: a.pct, frase: di((perfiles ? T.ganaPerfil : T.gana)[si ? 0 : 1], { A: a.nombre, B: b.nombre }), cuenta: [di(T.seDivide[div]) + " " + contadas], notas, lista: renglones },
    renglones.flatMap((r, k) => [`${k + 1}. ${r.titulo}: ${r.cuenta}`, ...r.sigue ? [`   (${r.sigue.dice})`] : []])
  );
  return { hecho: h, problemas: [] };
}
function porTipos(medidas, t, contadas, notas, pctDe) {
  const T = t.engagement, hay = TIPOS.filter((k) => medidas.some((m) => m.f.tipo === k));
  if (hay.length < 2) return falta([{ codigo: "pocas_filas", ruta: `filas.${medidas.at(-1).i}.tipo` }]);
  const orden = (l) => hay.flatMap((k) => {
    const x = l.filter((m) => m.f.tipo === k);
    return x.length ? [{ k, n: x.length, m: mediana(x.map((y) => y.tasa)) }] : [];
  }).sort((a, b) => compara(b.m, a.m));
  const primero = (l) => {
    const o2 = orden(l);
    return o2.length > 1 && compara(o2[0].m, o2[1].m) === 0 ? null : o2[0].k;
  };
  const o = orden(medidas), va = primero(medidas), firme = !!va && medidas.every((m) => primero(medidas.filter((x) => x !== m)) === va), pocas = o.some((x) => x.n < 5);
  const renglones = o.map((x) => ({ titulo: T.tipos[x.k], valor: pctDe(x.m).s, cuenta: par(x.n, T.deTantas) + (x.n < 5 ? ` \xB7 ${T.pocas}` : "") }));
  const frase = di(!firme ? T.tipoNoSabe : pocas ? T.tipoPocas : T.tipoFirme, { A: T.tipos[o[0].k] });
  return { hecho: copiable(
    { grande: renglones[0].valor, frase, cuenta: [T.medio + " " + contadas], notas: [...notas, T.tipoNota], lista: renglones, detalle: medidas.map((m) => `${T.tipos[m.f.tipo]} \xB7 ${m.nombre}: ${m.cuenta}`) },
    renglones.map((r, k) => `${k + 1}. ${r.titulo}: ${r.valor} (${r.cuenta})`)
  ), problemas: [] };
}
function celdas(s) {
  const sep = s.includes("	") ? "	" : s.includes(";") || (s.trim().split("\n")[0].match(/,/g)?.length ?? 0) < 2 ? ";" : ",", filas = [[]];
  let x = "", dentro = false;
  const t = s.replace(/\r\n?/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          x += c;
          i++;
        } else dentro = false;
      } else x += c;
    } else if (c === '"' && !x && t.indexOf('"', i + 1) > 0) dentro = true;
    else if (c === sep || c === "\n") {
      filas.at(-1).push(x.replace(/\s+/g, " ").trim());
      x = "";
      if (c === "\n") filas.push([]);
    } else x += c;
  }
  filas.at(-1).push(x.replace(/\s+/g, " ").trim());
  return filas.filter((f) => f.some(Boolean));
}
var OTRAS = /\bid\b|identificador|comentario de datos|data comment|^hora|^fecha|time$|^date|enlace|link/i;
var DE_CUENTA = /cuenta|account|usuario|username|perfil|profile/i;
var TITULOS = [["tipo", /tipo|type|formato|format/i], ["alcance", /alcan|reach|personas/i], ["vistas", /visualiz|view|vistas|reproduc|impres|plays/i], ["seguidores", /seguidor|follower/i], ["comentarios", /coment|comment|respuest|repl/i], ["compartidos", /compart|share/i], ["guardados", /guard|save/i], ["gusta", /me gusta|like|reacci|reaction/i], ["nombre", /nombre|publica|t[ií]tulo|name|title|post|caption|descrip|perfil|profile|cuenta|account|usuario|username/i]];
var CUAL = [["reel", /reel/i], ["carrusel", /carr|carou|album|álbum/i], ["historia", /histor|stor(y|ies)/i], ["foto", /foto|photo|imag/i], ["video", /v[ií]deo|tiktok|short/i]];
var columnasDe = (que, div) => que === "perfiles" ? ["nombre", "seguidores", "gusta", "comentarios"] : ["nombre", ...que === "tipos" ? ["tipo"] : [], div, ...METRICAS];
function deExcel(s, que, div) {
  const c = celdas(s);
  if (!c.length) return [];
  let orden = columnasDe(que, div);
  if (!c[0].slice(1).some((x) => /^\D{0,4}\d/.test(x))) {
    const otroNombre = que !== "perfiles" && c[0].some((x) => !OTRAS.test(x) && !DE_CUENTA.test(x) && TITULOS.find(([, re]) => re.test(x))?.[0] === "nombre");
    const ya = /* @__PURE__ */ new Set(), m = c[0].map((x) => {
      const k = OTRAS.test(x) ? null : TITULOS.find(([k2, re]) => !ya.has(k2) && re.test(x) && !(k2 === "nombre" && otroNombre && DE_CUENTA.test(x)))?.[0] ?? null;
      if (k) ya.add(k);
      return k;
    });
    if (ya.size > 1) {
      orden = m;
      c.shift();
    } else if (c.length > 1 && c[0].length > 1) c.shift();
  }
  return c.map((f) => {
    const x = filaNueva();
    f.forEach((v, i) => {
      const k = orden[i];
      if (!k) return;
      x[k] = k === "tipo" ? CUAL.find(([, re]) => re.test(v))?.[0] ?? "" : v.slice(0, k === "nombre" ? 80 : 200);
    });
    return x;
  });
}
function conPegadas(antes, nuevas) {
  const todas = [...antes.filter((f) => Object.entries(f).some(([k, v]) => k !== "id" && v)), ...nuevas], filas = todas.slice(0, FILAS);
  while (filas.length < 2) filas.push(filaNueva());
  return { filas, sobran: todas.length - Math.min(FILAS, todas.length) };
}

// contenido/motores/cuentas-de-redes/guion.ts
var RITMOS = { pausado: 130, normal: 150, rapido: 170 };
var MEDIR = { palabras: 40, min: 60, max: 260 };
var cortador = (lang, g2) => {
  try {
    return typeof Intl.Segmenter === "function" ? new Intl.Segmenter(lang, { granularity: g2 }) : null;
  } catch {
    return null;
  }
};
var LETRA = /[\p{L}\p{N}]/u;
var SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/gu;
var ENLACE = /^(?:https?:\/\/|www\.)|^[@#]?[\w.-]+@[\w-]+\.\w|^[\w-]+(?:\.[\w-]+)*\.(?:com|co|net|org|io|app|es|mx|ar|cl|pe|me|tv|shop|store|dev|ai)(?:\/|$)/i;
var ABREVIA = /(?:^|[\s(«“"¿¡])(?:sra?s?|dra?s?|prof|profa|ing|lic|arq|uds?|vds?|d|dña|av|avda|núm|nro|pág|cía|ee|aprox|máx|mín|tel|ej|mr|mrs|ms|st|jr|vs|e\.g|i\.e|approx|dept)\.\s*$/i;
var CON_CIFRA = /(?:^|\s)(?:no|art|est|ext)\.\s*$/i;
var DE_LISTA = /^\s*\d{1,3}[.)]\s*$/;
var INICIAL = /(?:^|\p{Lu}[\p{L}.]*\s+|^[¡¿«“"]?)\p{Lu}\.\s*$/u;
var COMUNES = new Set("NO SI S\xCD YA HOY M\xC1S T\xDA TU YO EL LA UN Y O A DE EN ES QUE QU\xC9 VA VEN SOLO GRATIS NOW NOT YES FREE THE AND YOU ALL ONE NEW I WE IT IS OK".split(" "));
var TECLA = /[\d#*]\ufe0f?\u20e3/g;
var limpia = (x) => x.slice(0, 200).replace(TECLA, "").replace(/^[^\p{L}\p{N}@#$€£¥]+|[^\p{L}\p{N}%$€£¥]+$/gu, "");
function palabrasDe(todo, w) {
  const x = todo.replace(TECLA, "");
  if (!LETRA.test(x)) return 0;
  const l = limpia(x);
  if (ENLACE.test(l) || /^[^\p{L}]*$/u.test(l) || /\d/.test(l) && !l.match(SIN_ESPACIOS)) return 1;
  if (!w) return 1;
  let n = 0;
  for (const s of w.segment(x)) if (s.isWordLike) n++;
  return n || 1;
}
var esRara = (x, mayus) => {
  const l = limpia(x);
  return ENLACE.test(l) || /\d/.test(l) && LETRA.test(l) || !mayus && /^(?:\p{Lu}{2,6}|(?:\p{Lu}\.){2,})$/u.test(l) && !COMUNES.has(l) ? l : null;
};
function sinCorchetes(s) {
  const pausas = [];
  let sale = s, antes = "";
  for (let k = 0; k < 20 && antes !== sale; k++) {
    antes = sale;
    sale = sale.replace(/\[([^[\]]*)\]/g, (_, d) => {
      const m = d.trim().match(/^(?:pausa|pause)\s*:?\s*(?:(?:de|of|for)\s+)?(\d{1,3}(?:[.,]\d+)?)\s*(?:s|seg|segs|sec|secs|segundos?|seconds?|(m|min|mins|minutos?|minutes?))?\.?$/i);
      if (!m) return " ";
      pausas.push(Number(m[1].replace(",", ".")) * (m[2] ? 60 : 1));
      return ` ${pausas.length - 1} `;
    });
  }
  return { texto: sale, pausas };
}
function partir(guion2, lang) {
  const { texto, pausas } = sinCorchetes(guion2.replace(/[\u0001\u0002\u200b\ufeff\u00ad]/g, "")), f = cortador(lang, "sentence"), w = cortador(lang, "word");
  const letras = texto.match(/\p{L}/gu)?.length ?? 0, mayus = letras > 0 && (texto.match(/\p{Lu}/gu)?.length ?? 0) > letras / 2, sinRitmo = (texto.match(SIN_ESPACIOS)?.length ?? 0) > letras * 0.3;
  const frases = [], raras = /* @__PURE__ */ new Set();
  let pendiente = 0;
  for (const linea of texto.split(/\r\n?|\n|\u2028|\u2029/)) {
    if (!linea.trim()) continue;
    const trozos = f ? [...f.segment(linea)].map((x) => x.segment) : linea.split(/(?<=[.!?…]["»”')]*\s)(?=\S)/u), juntos = [];
    for (const x of trozos) {
      const u = juntos.at(-1)?.slice(-80);
      if (u !== void 0 && (ABREVIA.test(u) || INICIAL.test(u) || DE_LISTA.test(u) || CON_CIFRA.test(u) && /^\s*\d/.test(x) || /(?:\.\.\.|…)["»”')]*\s*$/.test(u) || !LETRA.test(x.replace(/\u0001\d+\u0002/g, "")))) juntos[juntos.length - 1] += x;
      else juntos.push(x);
    }
    juntos.forEach((x, k) => {
      let pausa = 0;
      const dice = x.replace(/\u0001(\d+)\u0002/g, (_, i) => {
        pausa += pausas[Number(i)];
        return " ";
      }).replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();
      let palabras = 0;
      for (const p of dice.split(" ")) {
        palabras += palabrasDe(p, w);
        const r = p && esRara(p, mayus);
        if (r) raras.add(r);
      }
      if (palabras) {
        frases.push({ texto: dice, palabras, pausa: pausa + pendiente });
        pendiente = 0;
      } else if (k && frases.length) {
        const u = frases.at(-1);
        u.pausa += pausa;
        if (dice) u.texto += " " + dice;
      } else if (frases.length) frases.at(-1).pausa += pausa;
      else pendiente += pausa;
    });
  }
  return { frases, palabras: frases.reduce((a, x) => a + x.palabras, 0), pausa: frases.reduce((a, x) => a + x.pausa, 0), raras: [...raras], sinRitmo };
}
function pedazo(p, lang = "es") {
  const l = [];
  let n = 0;
  for (const f of p.frases) {
    if (n >= MEDIR.palabras) break;
    l.push(f.texto);
    n += f.palabras;
  }
  const palabras = l.join("\n").split(" ");
  if (palabras.length > MEDIR.palabras * 2) {
    const texto = palabras.slice(0, MEDIR.palabras + 10).join(" ");
    return { texto, palabras: partir(texto, lang).palabras };
  }
  return { texto: l.join("\n"), palabras: n };
}
function ritmoDe(palabras, ms) {
  const r = palabras / ms * 6e4;
  return Number.isFinite(r) && r >= MEDIR.min && r <= MEDIR.max ? Math.round(r) : null;
}
function guion(d, t, lang, ya) {
  const T = t.guion, L = new Lector(d.miles);
  if (!d.texto.trim()) return falta([{ codigo: "vacio", ruta: "texto" }]);
  if (d.texto.length > LETRAS2) return falta([{ codigo: "texto_largo", ruta: "texto" }]);
  const p = ya ?? partir(d.texto, lang);
  if (!p.palabras) return falta([{ codigo: "sin_palabras", ruta: "texto" }]);
  if (p.sinRitmo && d.ritmo !== "mio") return falta([{ codigo: "sin_ritmo", ruta: "medir" }]);
  const otro = d.limite === "otro" ? L.lee(d.otro, "numero", "otro", T.otroLimite, { falta: true, algo: true }) : null;
  if (L.problemas.length) return falta(L.problemas);
  const ppm = d.ritmo === "mio" ? d.mio : RITMOS[d.ritmo], limite = otro ? aNumero(fr(otro)) : Number(d.limite), e = estiloPara(lang, d.miles), total = p.palabras / ppm * 60 + p.pausa, con = (r) => tiempo(p.palabras / r * 60 + p.pausa, t);
  const N = (x) => num2(x, 0, e), palabras = par(p.palabras, T.palabras, { N: N(p.palabras) }), exacto = Math.abs(total * 10 - Math.round(total * 10)) < 1e-6;
  const cuenta = [di(T.cuenta, { PALABRAS: palabras, R: ppm, PAUSAS: p.pausa ? " + " + di(T.pausas, { N: num2(p.pausa, 1, e) }) : "", S: exacto ? "=" : "\u2248", T: di(t.seg, { N: num2(total, 1, e) }) })];
  const notas = [];
  let aviso;
  if (limite) {
    const cupo = Math.max(0, Math.floor((limite - p.pausa) * ppm / 60 + 1e-9)), dif = total - limite, pal = Math.abs(p.palabras - cupo), v = { S: di(t.seg, { N: num2(Math.abs(dif), 1, e) }), P: par(pal, T.palabras, { N: N(pal) }), L: di(t.seg, { N: num2(limite, 1, e) }) };
    if (dif > 1e-9 && dif < 0.05) v.S = di(t.seg, { N: num2(0.1, 1, e) });
    aviso = dif > 1e-9 ? p.pausa >= limite ? di(T.soloPausas, v) : par(pal, T.sobra, v) : pal ? di(T.falta, v) : di(T.justo, v);
    cuenta.push(aviso);
  }
  if (p.raras.length) notas.push(di(T.raras, { QUE: lista(p.raras.slice(0, 5).map((x) => `\xAB${x}\xBB`), lang) }));
  const seg = p.frases.map((f) => f.palabras / ppm * 60 + f.pausa), largas = p.frases.length > 3 ? new Set(seg.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map((x) => x[1])) : /* @__PURE__ */ new Set();
  let va = 0, cortada = false;
  const frases = p.frases.map((f, i) => {
    const desde = va;
    va += seg[i];
    const corte = !!limite && !cortada && va > limite + 1e-6;
    if (corte) cortada = true;
    return { texto: f.texto, segundos: di(t.seg, { N: num2(seg[i], 1, e) }), desde: reloj(desde), pausa: f.pausa ? di(T.conPausa, { N: num2(f.pausa, 1, e) }) : "", larga: largas.has(i), corte };
  });
  const frase = p.sinRitmo || ppm > RITMOS.rapido || ppm < RITMOS.pausado ? di(T.fraseMio, { PALABRAS: palabras }) : di(T.frase, { PALABRAS: palabras, A: con(RITMOS.rapido), B: con(RITMOS.pausado) });
  return { hecho: copiable({ grande: tiempo(total, t), frase, cuenta, notas, frases, aviso, corte: limite ? di(T.corte, { L: di(t.seg, { N: num2(limite, 1, e) }) }) : void 0 }), problemas: [] };
}
function tiempo(s, t) {
  const x = Math.max(1, Math.round(s + 1e-9)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), r = x % 60;
  return [h && di(t.hora, { N: h }), m && di(t.min, { N: m }), r && di(t.seg, { N: r })].filter(Boolean).join(" ") || di(t.seg, { N: 0 });
}
var reloj = (s) => {
  const x = Math.floor(s + 1e-6), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), r = String(x % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};

// contenido/motores/cuentas-de-redes/peso.ts
var MBPS = { "720": [5, 7.5], "1080": [8, 12], "4k": [40, 60] };
var AUDIO = 0.128;
var DEJA = 0.95;
var pesa = (mb, e, t) => mb >= 1e6 ? di(t.peso.tb, { N: num2(mb / 1e6, 2, e) }) : mb >= 1e3 ? di(t.peso.gb, { N: num2(mb / 1e3, 2, e) }) : di(t.peso.mb, { N: num2(mb, mb < 0.1 ? 4 : 2, e) });
var abajo = (x, dec) => Math.floor(x * 10 ** dec + 1e-7) / 10 ** dec;
function peso(d, t, lang) {
  const T = t.peso, L = new Lector(d.miles), C = T.campos, v = (x) => x ? aNumero(fr(x)) : 0;
  if (![d.h, d.m, d.s].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "m" }]);
  const s = v(L.lee(d.h, "numero", "h", C.h)) * 3600 + v(L.lee(d.m, "numero", "m", C.m)) * 60 + v(L.lee(d.s, "numero", "s", C.s));
  if (!L.problemas.length && !s) L.mal("divide_cero", "m", C.duracion);
  else if (s > 36e5) L.mal("numero_largo", "h", C.duracion);
  const propio = d.video ? null : L.lee(d.mbps, "numero", "mbps", C.mbps, { algo: true }), libre = L.lee(d.libre, "numero", "libre", C.libre), menos = L.lee(d.menos, "numero", "menos", C.menos, { algo: true });
  if (v(propio) > 1e4) L.mal("numero_largo", "mbps", C.mbps);
  if (L.problemas.length) return falta(L.problemas);
  const e = estiloPara(lang, d.miles), N = (x, k = 2) => num2(x, k, e), video = propio ? v(propio) : MBPS[d.calidad][d.cuadros === 60 ? 1 : 0];
  const total = d.video ? d.video.bytes * 8 / 1e6 / d.video.segundos : video + AUDIO, mb = total * s / 8, dura = tiempo(s, t), igual = (x, k = 2) => Math.abs(x * 10 ** k - Math.round(x * 10 ** k)) < 1e-6 ? "=" : "\u2248";
  const cuenta = [], notas = [], pesoDe = pesa(mb, e, t), exacto = mb >= 1e3 ? igual(mb / 1e3) : igual(mb);
  if (d.video) {
    const x = d.video.bytes / 1e6;
    cuenta.push(di(T.cuentaVideo, { MB: pesa(x, e, t), S: N(d.video.segundos), I: "\u2248", R: N(total) }));
  }
  cuenta.push(`${di(T.cuenta, { R: d.video ? N(total) : `(${N(video)} + ${N(AUDIO, 3)})`, S: N(s) })} ${d.video ? "\u2248" : exacto} ${pesoDe}`, di(T.porMinuto, { P: pesa(total * 60 / 8, e, t) }));
  notas.push(d.video ? T.notaVideo : propio ? T.notaPropio : T.nota);
  notas.push(di(T.windows, { P: mb >= 1073.741824 ? di(T.gb, { N: N(mb * 1e6 / 2 ** 30) }) : di(T.mb, { N: N(mb * 1e6 / 2 ** 20, 1) }) }));
  let caben, poner;
  if (libre) {
    const n = Math.floor(v(libre) * 1e3 * DEJA / mb + 1e-9);
    caben = n ? par(n, T.caben, { N: N(n, 0), D: dura, L: N(v(libre)) }) : di(T.noCabeUno, { P: pesoDe, L: N(v(libre)) });
  }
  if (menos) {
    const M = v(menos), hasta = M * DEJA * 8 / s - AUDIO, r = abajo(hasta, 2), q = { M: N(M), D: dura, R: N(r), A: num2(AUDIO, 3, e), CUENTA: `${N(M)} \xD7 0${e.coma}95 \xD7 8 \xF7 ${N(s)} \u2212 ${num2(AUDIO, 3, e)}`, P: pesoDe };
    const esa = d.video || propio ? "" : d.calidad, pocos = esa === "4k" ? 4 : 1;
    poner = mb <= M * DEJA ? di(T.yaCabe, q) : r <= 0 ? di(T.noCabe, q) : di(T.poner, q) + (r < pocos ? " " + (esa === "720" ? T.seVeMalCorto : T.seVeMal) : "") + (s < 30 ? " " + T.esCorto : "");
  }
  return { hecho: copiable({ grande: pesoDe, frase: di(T.frase, { D: dura, COMO: d.video ? "" : propio ? di(T.conMbps, { R: N(video) }) : di(T.conCalidad, { C: T.calidades[d.calidad], F: d.cuadros }) }), cuenta, notas, caben, poner }, [caben, poner].filter((x) => !!x)), problemas: [] };
}

// contenido/motores/cuentas-de-redes/video.ts
var ext = (n) => (n.match(/\.([^.]+)$/) || [, ""])[1].toLowerCase();
var cargarMediabunny = () => import("mediabunny");
var VIEJOS = /^(avi|wmv|flv|mpe?g|3gp|vob|rm|rmvb|divx)$/;
var DE_VIDEO = /^(mp4|mov|m4v|mkv|webm|ts|mts|m2ts|qt)$/;
async function leerVideo(f) {
  if (!f.size) fallar("vacio");
  const M = await cargarMediabunny().catch((e) => fallar("carga", e)), input = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }), x = ext(f.name);
  try {
    const pista = await input.getPrimaryVideoTrack().catch((e) => fallar(VIEJOS.test(x) ? "no_compatible" : f.type.startsWith("video/") || DE_VIDEO.test(x) ? "danado" : "no_es_video", e));
    if (!pista) return fallar("no_es_video");
    const ultimo = await new M.EncodedPacketSink(pista).getPacket(Infinity).catch((e) => fallar("danado", e));
    if (!ultimo?.data.byteLength) fallar("danado");
    const empieza = await input.getFirstTimestamp().catch((e) => fallar("danado", e)), segundos = await input.computeDuration().catch((e) => fallar("danado", e)) - Math.max(0, empieza);
    if (!(segundos > 0) || !Number.isFinite(segundos)) fallar("danado");
    return { nombre: f.name, bytes: f.size, segundos };
  } finally {
    input.dispose();
  }
}

// contenido/motores/cuentas-de-redes/motor.ts
function calcular({ d, t, lang, partido }) {
  return d.accion === "engagement" ? engagement(d, t, lang) : d.accion === "cobrar" ? cobrar(d, t, lang) : d.accion === "guion" ? guion(d, t, lang, partido) : peso(d, t, lang);
}
var mirarVideo = (f) => sinLanzar(() => leerVideo(f), "no_se_pudo");
var motor = {
  precargar: async () => {
    await cargarMediabunny();
  },
  /** Con un archivo que no esté vacío, «peso» usa los Mbps de ese video. */
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra.opciones, d = o.d.accion === "peso" && archivo?.size ? { ...o.d, video: await leerVideo(archivo) } : o.d, r = calcular({ ...o, d });
    return r.hecho ?? fallar(r.problemas[0].codigo);
  }, "no_se_pudo")
};
export {
  calcular,
  celdas,
  conPegadas,
  deExcel,
  esClara,
  escribir,
  filaNueva,
  leerComo,
  mediana,
  mirarVideo,
  monedaPara,
  motor,
  partir,
  pedazo,
  plataDe,
  ritmoDe,
  signoDe,
  tiempo,
  vacio,
  valorHora,
  valorMil,
  varia,
  zeta
};
