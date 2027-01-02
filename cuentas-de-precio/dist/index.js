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

// contenido/motores/cuentas-de-precio/numeros.ts
var B0 = BigInt(0);
var B1 = BigInt(1);
var B2 = BigInt(2);
var B10 = BigInt(10);
var CENT = BigInt(100);
var diez = (d) => B10 ** BigInt(d);
var abs = (x) => x < B0 ? -x : x;
function fr(a, b) {
  if (b < B0) {
    a = -a;
    b = -b;
  }
  let x = abs(a), y = b;
  while (y) [x, y] = [y, x % y];
  return x > B1 ? { a: a / x, b: b / x } : { a, b };
}
var de = (n, entre2 = 1) => fr(BigInt(n), BigInt(entre2));
var CERO = de(0);
var UNO = de(1);
var mas = (...l) => l.reduce((x, y) => fr(x.a * y.b + y.a * x.b, x.b * y.b), CERO);
var menos = (x, y) => fr(x.a * y.b - y.a * x.b, x.b * y.b);
var por = (x, y) => fr(x.a * y.a, x.b * y.b);
var entre = (x, y) => fr(x.a * y.b, x.b * y.a);
var cmp = (x, y) => {
  const d = x.a * y.b - y.a * x.b;
  return d < B0 ? -1 : d > B0 ? 1 : 0;
};
var signo = (x) => cmp(x, CERO);
var parte = (x) => fr(x.a, x.b * CENT);
function unidades(x, d, modo = "cerca") {
  const n = x.a * diez(d), q = n / x.b, r = n % x.b;
  if (modo === "abajo") return r < B0 ? q - B1 : q;
  if (modo === "arriba") return r > B0 ? q + B1 : q;
  return abs(r) * B2 >= x.b ? q + (n < B0 ? -B1 : B1) : q;
}
var centavos = (x, modo) => unidades(x, 2, modo);
var deCentavos = (c) => fr(c, CENT);
var ENTEROS = 12;
var DECIMALES = 6;
var CANTIDAD = 9;
var INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g;
var ESPACIO = /[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]+/g;
var LETRAS = "US|MX|RD|C|Rs\\.?|R|S\\/\\.?|Bs\\.?|Q|L|kr\\.?|K\u010D|z\u0142|Ft|USD|EUR|GBP|COP|MXN|ARS|CLP|PEN|BRL|UYU|PYG|BOB|CRC|GTQ|HNL|NIO|PAB|DOP|CUP|VES|CAD|AUD|NZD|CHF|JPY|CNY|INR|PHP|IDR|TRY|PLN|CZK|HUF|RON|SEK|NOK|DKK|VND|KRW|ZAR|NGN|KES|MAD|AED|SAR|ILS|UAH|RUB";
var ANTES = new RegExp(`^(?:${LETRAS})\\s*(?=[\\d.,])`);
var DESPUES = new RegExp(`\\s*(?:${LETRAS})$`);
var cifras = (s) => s.replace(/\p{Nd}/gu, (x) => {
  const d = x.normalize("NFKC"), c = d.codePointAt(0);
  if (c < 58) return d;
  let i = 0;
  while (i < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - i - 1))) i++;
  return String(i);
});
var pelar = (s) => cifras(s.replace(INVISIBLE, "")).replace(/٫/g, ",").replace(/٬/g, "'").replace(/٪/g, "%").replace(/[．，％]/g, (x) => x.normalize("NFKC")).replace(/\p{Sc}/gu, " ").replace(ESPACIO, " ").trim().replace(ANTES, "").replace(DESPUES, "").trim();
function grupos(x, s) {
  const g2 = x.split(s);
  return /^\d{1,3}$/.test(g2[0]) && g2.slice(1).every((y, i) => (i === g2.length - 2 ? /^\d{3}$/ : s === "," ? /^\d{2,3}$/ : /^\d{3}$/).test(y)) ? g2.join("") : null;
}
function separar(t, como) {
  if (!/^[\d.,' ’´`]+$/.test(t) || !/\d/.test(t)) return null;
  let junto = false;
  if (/[ '’´`]/.test(t)) {
    if (!/^\d{1,3}(?:[ '’´`.,]\d{3})*(?:[.,]\d*)?$/.test(t)) return null;
    const m = t.search(/[.,]/), u = Math.max(...[" ", "'", "\u2019", "\xB4", "`"].map((c2) => t.lastIndexOf(c2)));
    if (m >= 0 && m < u) return null;
    t = t.replace(/[ '’´`]/g, "");
    junto = true;
  }
  const p = t.split(".").length - 1, c = t.split(",").length - 1;
  if (!p && !c) return { e: t, f: "" };
  if (p && c) {
    const d = t.lastIndexOf(".") > t.lastIndexOf(",") ? "." : ",", m = d === "." ? "," : ".";
    if (t.split(d).length !== 2) return null;
    const [e2, f2] = t.split(d), g2 = grupos(e2, m);
    return g2 === null ? null : { e: g2, f: f2, miles: m, coma: d };
  }
  const s = p ? "." : ",";
  if (p + c > 1) {
    const g2 = grupos(t, s);
    return g2 === null ? null : { e: g2, f: "", miles: s };
  }
  const [e, f] = t.split(s);
  if (como !== "porcentaje" && f.length === 3 && (junto || e.length <= 3) && /^[1-9]/.test(e)) return { e: e + f, f: "", miles: s, deMiles: !junto };
  return { e, f, coma: f ? s : void 0 };
}
function leer(s, como) {
  let t = pelar(s);
  if (como === "porcentaje") t = t.replace(/\s*%$/, "").replace(/^%\s*/, "");
  if (!t) return s.replace(INVISIBLE, "").trim() ? { que: "mal", codigo: "numero_malo" } : { que: "vacio" };
  const x = separar(t, como);
  if (!x) return { que: "mal", codigo: "numero_malo" };
  const e = x.e.replace(/^0+(?=\d)/, ""), f = x.f.replace(/0+$/, "");
  if (como === "entero" && f) return { que: "mal", codigo: "no_es_entero" };
  if (e.length > (como === "entero" ? CANTIDAD : ENTEROS) || f.length > DECIMALES) return { que: "mal", codigo: "numero_largo" };
  const v = fr(BigInt((e || "0") + f), diez(f.length));
  if (como === "porcentaje" && cmp(v, de(1e3)) > 0) return { que: "mal", codigo: "porcentaje_malo" };
  return { que: "bien", v, deMiles: x.deMiles, muestra: !/^\d{1,3}$/.test(t) };
}
function estiloDe(escritos, local) {
  for (const s of escritos) {
    const x = separar(pelar(s), "plata");
    if (x?.miles === "." || x?.coma === ",") return { miles: ".", coma: "," };
    if (x?.miles === "," || x?.coma === ".") return { miles: ",", coma: "." };
  }
  let miles = ",", coma = ".";
  try {
    const p = new Intl.NumberFormat(local, { useGrouping: true, minimumFractionDigits: 1 }).formatToParts(12345675e-1);
    miles = p.find((x) => x.type === "group")?.value ?? miles;
    coma = p.find((x) => x.type === "decimal")?.value ?? coma;
  } catch {
  }
  if (!/^[.,'’]$/.test(miles)) miles = "\xA0";
  if (coma !== "." && coma !== ",") coma = ".";
  return { miles, coma };
}
function escribir(u, d, e, fijos) {
  const s = String(abs(u)).padStart(d + 1, "0"), corte = s.length - d, f = s.slice(corte).replace(/0+$/, "");
  return (u < B0 ? "\u2212" : "") + s.slice(0, corte).replace(/\B(?=(\d{3})+$)/g, e.miles) + (f ? e.coma + f.padEnd(fijos, "0") : "");
}
var dinero = (c, e) => escribir(c, 2, e, 2);
var numero = (x, e, d = DECIMALES) => escribir(unidades(x, d), d, e, 0);
var cantidad = (n, e) => escribir(BigInt(n), 0, e, 0);
var limpiarSimbolo = (s) => s.replace(INVISIBLE, "").replace(/[\p{Nd},%+\-−{}]/gu, "").replace(ESPACIO, " ").trim().slice(0, 5);
function conSimbolo(s, simbolo, lang) {
  const x = limpiarSimbolo(simbolo);
  if (!x) return s;
  if (x === "\u20AC" && !/^en/.test(lang)) return `${s}\xA0\u20AC`;
  const m = s.startsWith("\u2212") ? "\u2212" : "";
  return m + x + (/[\p{L}.]$/u.test(x) ? "\xA0" : "") + s.slice(m.length);
}
function cuadrar(l, total) {
  const c = l.map((x) => centavos(x)), falta = total - c.reduce((x, y) => x + y, B0);
  if (falta === B0 || !l.length) return c;
  const redondeados = l.map((x, i) => i).filter((i) => cmp(l[i], deCentavos(c[i])) !== 0), en = redondeados.length ? redondeados : l.map((_, i) => i);
  c[en.reduce((m, i) => abs(c[i]) > abs(c[m]) ? i : m, en[0])] += falta;
  return c;
}
var pon = (t, v) => t.replace(/\{([A-Z_]+)\}/g, (x, k) => Object.hasOwn(v, k) ? v[k] : x);
var par = (n, l, e) => pon(l[BigInt(n) === B1 ? 0 : 1], { N: cantidad(n, e) });
var escribeEjemplo = (s, e) => {
  const [a, f] = s.split(".");
  return a.replace(/\B(?=(\d{3})+$)/g, e.miles) + (f ? e.coma + f : "");
};

// contenido/motores/cuentas-de-precio/combos.ts
var TOPES = { productos: 20, combos: 6, lleva: 999 };
var ultimo = 0;
var nuevoId = () => ultimo = Math.max(ultimo + 1, Date.now());
var cosaNueva = (x = {}) => ({ id: nuevoId(), nombre: "", hay: "", apartados: "0", precio: "", costo: "", ...x });
var comboNuevo = (x = {}) => ({ id: nuevoId(), nombre: "", lleva: {}, precio: "", ofrece: "", ...x });
var combosNuevos = () => ({ cosas: [cosaNueva()], combos: [comboNuevo()], simbolo: "" });
var entero = (s) => {
  const l = leer(s, "entero");
  return l.que === "bien" ? { n: Number(l.v.a) } : { n: null, no: l.que === "vacio" ? "vacio" : l.codigo };
};
var plata = (s) => {
  const l = leer(s, "plata");
  return l.que === "bien" ? { v: l.v } : { v: null, mal: l.que === "mal" ? l.codigo : void 0 };
};
var igual = (s) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
function contarCombos(s) {
  const lleva = (c, id) => c.lleva[id] ?? 0, llevan = (id) => s.combos.filter((c) => lleva(c, id) > 0).length;
  const nombres = (l) => {
    const m = /* @__PURE__ */ new Map();
    l.forEach((x) => {
      const n = igual(x.nombre);
      if (n) m.set(n, (m.get(n) ?? 0) + 1);
    });
    return (x) => (m.get(igual(x.nombre)) ?? 0) > 1;
  };
  const repiteCosa = nombres(s.cosas), repiteCombo = nombres(s.combos), plataDe = new Map(s.cosas.map((x) => [x.id, { precio: plata(x.precio), costo: plata(x.costo) }]));
  const cosas = s.cosas.map((x) => {
    const h = entero(x.hay), a = entero(x.apartados), p = plataDe.get(x.id), libres = h.n === null || a.n === null ? null : Math.max(0, h.n - a.n);
    return { id: x.id, blanca: !x.nombre.trim() && !x.hay.trim() && !llevan(x.id), hay: h.n, apartados: a.n, noHay: h.no, noApartados: a.no, malPrecio: p.precio.mal, malCosto: p.costo.mal, libres, debe: h.n !== null && a.n !== null ? Math.max(0, a.n - h.n) : 0, repetido: repiteCosa(x), usa: 0, sobra: null, falta: 0 };
  });
  const de_ = new Map(cosas.map((x) => [x.id, x])), comunes = s.cosas.filter((x) => llevan(x.id) > 1).map((x) => x.id);
  const combos = s.combos.map((c) => {
    const suyas = s.cosas.filter((x) => lleva(c, x.id) > 0).map((x) => x.id), faltaDe = suyas.filter((id) => de_.get(id).libres === null), vacio = !suyas.length;
    const salen = (id) => Math.floor(de_.get(id).libres / lleva(c, id)), solo = vacio || faltaDe.length ? null : Math.min(...suyas.map(salen)), o = entero(c.ofrece);
    const pr = plata(c.precio), suma = (k) => mas(...suyas.map((id) => por(plataDe.get(id)[k].v, de(lleva(c, id))))), sin = (k) => suyas.filter((id) => !plataDe.get(id)[k].v);
    const sinPrecio = sin("precio"), sinCosto = sin("costo"), sep = vacio || sinPrecio.length ? null : suma("precio"), cos = vacio || sinCosto.length ? null : suma("costo"), cen = (x) => x && centavos(x);
    return {
      id: c.id,
      vacio,
      repetido: repiteCombo(c),
      solo,
      faltaDe,
      primero: solo === null ? [] : suyas.filter((id) => salen(id) === solo),
      comparte: suyas.some((id) => comunes.includes(id)),
      ofrece: o.n,
      noOfrece: o.no,
      malPrecio: pr.mal,
      conPrecio: !!pr.v,
      separado: cen(sep),
      ahorra: pr.v && sep ? cen(menos(sep, pr.v)) : null,
      cuesta: cen(cos),
      gana: pr.v && cos ? cen(menos(pr.v, cos)) : null,
      sinPrecio,
      sinCosto
    };
  });
  const comparten = comunes.length > 0, cuentan = combos.filter((c) => !c.vacio);
  const completo = cuentan.length > 0 && cuentan.every((c) => c.solo !== null && (!comparten || c.ofrece !== null));
  if (completo) for (const x of cosas) {
    x.usa = s.combos.reduce((n, c, i) => n + (combos[i].vacio ? 0 : (comparten ? combos[i].ofrece : combos[i].solo) * lleva(c, x.id)), 0);
    if (x.libres !== null) {
      x.sobra = Math.max(0, x.libres - x.usa);
      x.falta = Math.max(0, x.usa - x.libres);
    }
  }
  return { cosas, combos, comparten, comunes, completo, alcanza: completo && cosas.every((x) => !x.falta) };
}
var ofrecidos = (k) => k.combos.map((c) => c.vacio || !k.completo ? null : k.comparten ? c.ofrece : c.solo);
function repartir(s) {
  const k = contarCombos(s), lleva = s.combos.map((c) => s.cosas.map((x) => c.lleva[x.id] ?? 0)), libres = k.cosas.map((x) => x.libres ?? 0), r = k.combos.map((c) => c.vacio ? null : 0);
  if (k.combos.every((c) => c.vacio) || k.combos.some((c) => !c.vacio && c.solo === null)) return null;
  const cabe = (i) => lleva[i].every((n, j) => n <= libres[j]), agrega = (i, n) => {
    r[i] += n;
    lleva[i].forEach((x, j) => {
      libres[j] -= x * n;
    });
  };
  for (; ; ) {
    const van = k.combos.map((_, i) => i).filter((i) => r[i] !== null && cabe(i));
    if (!van.length) return r;
    const vueltas = Math.min(...libres.map((l, j) => {
      const n = van.reduce((x, i) => x + lleva[i][j], 0);
      return n ? Math.floor(l / n) : Infinity;
    }));
    if (vueltas > 0) van.forEach((i) => agrega(i, vueltas));
    else van.forEach((i) => {
      if (cabe(i)) agrega(i, 1);
    });
  }
}
var llevanEse = (s, id) => s.combos.filter((c) => (c.lleva[id] ?? 0) > 0);
var sinCosa = (s, id) => ({ ...s, cosas: s.cosas.filter((x) => x.id !== id), combos: s.combos.map((c) => {
  const { [id]: _, ...lleva } = c.lleva;
  void _;
  return { ...c, lleva };
}) });
var hayCombos = (s) => !!s && (s.cosas.length > 1 || s.combos.length > 1 || s.cosas.some((x) => x.nombre.trim() || x.hay.trim() || x.precio.trim() || x.costo.trim()) || s.combos.some((c) => c.nombre.trim() || c.precio.trim() || Object.keys(c.lleva).length));

// contenido/motores/cuentas-de-precio/copias.ts
var plata2 = (c, x) => conSimbolo(dinero(c, x.e), x.simbolo, x.lang);
var valor = (v, x) => conSimbolo(/^\d+$/.test(numero(v, { miles: "", coma: "." })) ? dinero(centavos(v), x.e) : numero(v, x.e).replace(/([.,]\d)$/, "$10"), x.simbolo, x.lang);
var pct = (v, x, d) => pon(x.t.porCiento, { N: numero(v, x.e, d) });
function textoDescuento(d, k, x) {
  const p = leer(d.precio, "plata");
  return p.que === "bien" && k.prueba && !k.prueba.igual ? pon(x.t.descuento.historia, { A: plata2(centavos(p.v), x), B: plata2(k.prueba.rebajado, x), N: pct(k.prueba.pct, x) }) : "";
}
var nombreCosa = (s, id, x) => {
  const i = s.cosas.findIndex((y) => y.id === id);
  return s.cosas[i]?.nombre.trim() || pon(x.t.combos.cosaN, { N: cantidad(i + 1, x.e) });
};
var nombreCombo = (s, i, x) => s.combos[i].nombre.trim() || pon(x.t.combos.comboN, { N: cantidad(i + 1, x.e) });
var lista = (l, lang) => {
  try {
    return new Intl.ListFormat(lang).format(l);
  } catch {
    return l.join(", ");
  }
};
var veces = (n, nombre, x) => pon(x.t.combos.veces, { N: cantidad(n, x.e), NOMBRE: nombre });
var queLleva = (s, i, x) => s.cosas.filter((y) => (s.combos[i].lleva[y.id] ?? 0) > 0).map((y) => veces(s.combos[i].lleva[y.id], nombreCosa(s, y.id, x), x)).join(", ");
var nVeces = veces;
function textoCombos(s, k, x) {
  if (!k.completo || !k.alcanza) return "";
  const t = x.t.combos, n = ofrecidos(k), suelto = k.cosas.filter((c) => !c.blanca && c.sobra !== null && c.sobra > 0);
  return [
    t.copiaTitulo,
    ...s.combos.flatMap((_, i) => n[i] === null ? [] : [pon(t.copiaCombo, { NOMBRE: nombreCombo(s, i, x), N: cantidad(n[i], x.e), LLEVA: queLleva(s, i, x) })]),
    suelto.length ? pon(t.copiaSuelto, { LISTA: suelto.map((c) => veces(c.sobra, nombreCosa(s, c.id, x), x)).join(", ") }) : t.copiaNada
  ].join("\n");
}
var nombreCargo = (r, x) => r.nombre || pon(x.t.total.cargoN, { N: cantidad(r.cargo ?? 1, x.e) });
function rotulo(r, x) {
  const t = x.t.total, p = r.pct ? pct(r.pct, x) : "", n = r.n === void 0 ? "" : cantidad(r.n, x.e), v = r.cuota ? valor(r.cuota, x) : "";
  if (r.que === "cargo") return r.c === null ? { que: t.r.cargos, nota: "" } : { que: nombreCargo(r, x), nota: r.cada ? pon(t.nota.cada, { N: n, V: v }) : r.pct ? pon(r.sobre === "todo" ? t.nota.todo : t.nota.precio, { N: p }) : "" };
  if (r.que === "cuotas") return { que: t.r.cuotas, nota: pon(t.nota.cuotas, { N: n, V: v }) };
  return { que: t.r[r.que], nota: !r.pct ? "" : r.que === "impuesto" ? pon(r.sobre === "con_envio" ? t.nota.conEnvio : t.nota.precio, { N: p }) : p };
}
var importe = (r, x) => r.c !== null ? plata2(r.c, x) : r.que === "envio" ? x.t.total.gratis : r.que === "impuesto" ? x.t.total.incluido : x.t.total.noHay;
var pregunta = (p, x) => pon(x.t.total.preguntas[p.que], { NOMBRE: p.que === "cargo_valor" ? nombreCargo(p, x) : "" });
function textoTotal(k, x) {
  if (k.total === null) return "";
  const t = x.t.total;
  return [
    t.copiaTitulo,
    ...k.renglones.map((r) => {
      const { que, nota } = rotulo(r, x);
      return pon(nota ? t.copiaNota : t.copiaLinea, { QUE: que, NOTA: nota, V: importe(r, x) });
    }),
    pon(k.alMenos ? t.alMenos : t.totalEs, { V: plata2(k.total, x) }),
    ...k.pendientes.length ? ["", t.copiaFalta, ...k.pendientes.map((p) => `- ${pregunta(p, x)}`)] : [],
    "",
    t.copiaFin
  ].join("\n");
}

// contenido/motores/cuentas-de-precio/descuento.ts
var CAMPOS_DESCUENTO = { precio: "plata", costo: "plata", comision: "porcentaje", fija: "plata", impuesto: "porcentaje", ganancia: "plata", prueba: "porcentaje" };
var descuentoNuevo = () => ({ precio: "", costo: "", comision: "", fija: "", impuesto: "", ganancia: "", prueba: "", simbolo: "" });
function calcularDescuento(d) {
  const malas = {}, v = {};
  for (const k of Object.keys(CAMPOS_DESCUENTO)) {
    const l = leer(d[k], CAMPOS_DESCUENTO[k]);
    if (l.que === "mal") malas[k] = l.codigo;
    else if (l.que === "bien") v[k] = l.v;
  }
  if (v.precio && centavos(v.precio) <= 0) {
    malas.precio = "precio_cero";
    delete v.precio;
  }
  if (v.prueba && (signo(v.prueba) <= 0 || cmp(v.prueba, de(100)) >= 0)) {
    malas.prueba = "prueba_mala";
    delete v.prueba;
  }
  const P = v.precio, C = v.costo, c = parte(v.comision ?? CERO), t = parte(v.impuesto ?? CERO), dentro = entre(t, mas(UNO, t)), fija = v.fija ?? CERO, g2 = v.ganancia ?? CERO, queda = menos(menos(UNO, c), dentro);
  const faltan = ["precio", "costo"].filter((k) => !v[k] && !malas[k]);
  const r = { malas, faltan, estado: "falta", maximo: null, minimo: null, hoy: null, enMinimo: null, pide: signo(g2) > 0 ? centavos(g2) : null, prueba: null, costoCero: !!C && signo(C) === 0 };
  const opcionMala = !!(malas.comision || malas.fija || malas.impuesto || malas.ganancia);
  const gana = (p) => menos(por(p, queda), mas(C, fija));
  const renglones = (p) => {
    const x = [["precio", p]], resta = (k, y) => {
      x.push([k, menos(CERO, y)]);
    };
    if (v.impuesto && signo(t) > 0) resta("impuesto", por(p, dentro));
    if (v.comision && signo(c) > 0) resta("comision", por(p, c));
    if (signo(fija) > 0) resta("fija", fija);
    resta("costo", C);
    const total = centavos(gana(p)), l = cuadrar(x.map(([, y]) => y), total);
    return { ...Object.fromEntries(x.map(([k], i) => [k, l[i]])), gana: total };
  };
  if (Object.keys(malas).some((k) => k !== "prueba")) r.estado = "revisa";
  if (C && !opcionMala) {
    if (signo(queda) <= 0) r.estado = malas.precio ? "revisa" : "sin_precio";
    else {
      const min = entre(mas(C, fija, g2), queda);
      r.minimo = centavos(min, "arriba");
      r.enMinimo = renglones(deCentavos(r.minimo));
      if (P) {
        r.hoy = renglones(P);
        const libre = por(entre(menos(P, min), P), de(100));
        if (signo(libre) < 0) r.estado = signo(gana(P)) < 0 ? "ya_pierdes" : "no_llegas";
        else {
          let m = Number(unidades(libre, 0, "abajo"));
          while (m > 0 && cmp(deCentavos(centavos(conMenos(P, de(m)))), min) < 0) m--;
          r.estado = m < 1 ? "sin_espacio" : "bien";
          r.maximo = m < 1 ? null : m;
        }
      }
    }
    if (P && signo(queda) <= 0) r.hoy = renglones(P);
  }
  if (P && v.prueba) {
    const rebajado = centavos(conMenos(P, v.prueba)), p = { rebajado, pct: v.prueba, igual: rebajado === centavos(P), gana: null, signo: 0, corto: false, ventas: null, noArregla: false };
    if (C && !opcionMala) {
      const y = gana(deCentavos(rebajado)), hoy = gana(P);
      p.gana = centavos(y);
      p.signo = signo(y);
      p.corto = signo(y) >= 0 && cmp(y, g2) < 0;
      if (signo(y) > 0 && signo(hoy) > 0) p.ventas = unidades(entre(por(de(10), hoy), y), 0, "arriba");
      else p.noArregla = true;
    }
    r.prueba = p;
  }
  return r;
}
var conMenos = (p, pct2) => por(p, menos(UNO, parte(pct2)));

// contenido/motores/cuentas-de-precio/total.ts
var TOPES_TOTAL = { cargos: 8, cuotas: 360 };
var ultimo2 = 0;
var cargoNuevo = (x = {}) => ({ id: ++ultimo2, nombre: "", valor: "", en: "dinero", base: "precio", veces: "una", ...x });
var totalNuevo = () => ({ modo: "contado", precio: "", descuento: "", descuentoEn: "porcentaje", inicial: "", cuota: "", numero: "", contado: "", envio: "", envioValor: "", impuesto: "", impuestoPct: "", impuestoEnvio: false, cargos: "", lista: [cargoNuevo()], simbolo: "" });
function calcularTotal(s) {
  const malas = {}, faltan = [], pendientes = [], filas = [];
  const lee = (k, x, como) => {
    const l2 = leer(x, como);
    if (l2.que === "mal") malas[k] = l2.codigo;
    return l2.que === "bien" ? l2.v : null;
  };
  const conValor = (k, x) => {
    const v = lee(k, x, "plata");
    if (v && centavos(v) <= 0) {
      malas[k] = "precio_cero";
      return null;
    }
    return v;
  };
  const nada = (estado) => ({ malas, faltan, estado, total: null, alMenos: false, renglones: [], pendientes: [], contra: null, porCuotas: null });
  const cuotas = s.modo === "cuotas";
  let base = CERO, neto = CERO, contado = null, sinInicial = false;
  if (!cuotas) {
    const p = conValor("precio", s.precio);
    if (!p && !malas.precio) faltan.push("precio");
    const d = lee("descuento", s.descuento, s.descuentoEn === "dinero" ? "plata" : "porcentaje");
    base = neto = p ?? CERO;
    filas.push({ que: "precio", v: p });
    if (d && p) {
      const pct2 = s.descuentoEn === "porcentaje", v = pct2 ? por(p, parte(d)) : d;
      if (cmp(v, p) > 0) malas.descuento = "descuento_mayor";
      else if (signo(v) > 0) {
        neto = menos(p, v);
        filas.push({ que: "descuento", v: menos(CERO, v), pct: pct2 ? d : void 0 });
      }
    } else if (d && s.descuentoEn === "porcentaje" && cmp(d, de(100)) > 0) malas.descuento = "descuento_mayor";
  } else {
    const i = lee("inicial", s.inicial, "plata"), c = conValor("cuota", s.cuota), n = lee("numero", s.numero, "entero");
    contado = conValor("contado", s.contado);
    if (n && (cmp(n, de(1)) < 0 || cmp(n, de(TOPES_TOTAL.cuotas)) > 0)) malas.numero = "cuotas_malas";
    if (!c && !malas.cuota) faltan.push("cuota");
    if (!n && !malas.numero) faltan.push("numero");
    sinInicial = !i;
    if (i) filas.push({ que: "inicial", v: i });
    else if (!malas.inicial) pendientes.push({ que: "inicial" });
    if (c && n) {
      filas.push({ que: "cuotas", v: por(c, n), n: Number(n.a), cuota: c });
      base = neto = mas(i ?? CERO, por(c, n));
    }
  }
  const veces2 = cuotas ? lee("numero", s.numero, "entero") ?? CERO : de(1);
  const envio = s.envio === "cuesta" ? lee("envioValor", s.envioValor, "plata") : null;
  if (s.envio === "" || s.envio === "no_se") pendientes.push({ que: "envio" });
  else if (s.envio === "cuesta" && !envio && !malas.envioValor) pendientes.push({ que: "envio_valor" });
  if (s.impuesto === "suma") {
    const t = lee("impuestoPct", s.impuestoPct, "porcentaje"), con = s.impuestoEnvio && !!envio;
    if (t) filas.push({ que: "impuesto", v: por(con ? mas(neto, envio) : neto, parte(t)), pct: t, sobre: con ? "con_envio" : "precio" });
    else if (!malas.impuestoPct) pendientes.push({ que: "impuesto_pct" });
  } else if (s.impuesto === "incluido") filas.push({ que: "impuesto", v: null });
  else pendientes.push({ que: "impuesto" });
  if (envio) filas.push({ que: "envio", v: envio });
  else if (s.envio === "gratis") filas.push({ que: "envio", v: null });
  if (s.cargos === "si") {
    const leidos = s.lista.map((x, i) => ({ x, i: i + 1, nombre: x.nombre.trim(), v: lee(`cargo.${x.id}`, x.valor, x.en === "dinero" ? "plata" : "porcentaje") }));
    for (const { x, i, nombre, v } of leidos) if (!v && !malas[`cargo.${x.id}`]) pendientes.push({ que: "cargo_valor", cargo: i, nombre });
    if (!leidos.length) pendientes.push({ que: "cargos" });
    const va = (f) => leidos.filter((y) => y.v && f(y.x));
    for (const { x, i, nombre, v } of va((x2) => x2.en === "dinero")) {
      const cada = cuotas && x.veces === "cada";
      filas.push({ que: "cargo", v: cada ? por(v, veces2) : v, cargo: i, nombre, cada, n: cada ? Number(veces2.a) : void 0, cuota: cada ? v : void 0 });
    }
    for (const { i, nombre, v } of va((x) => x.en === "porcentaje" && x.base === "precio")) filas.push({ que: "cargo", v: por(neto, parte(v)), pct: v, sobre: "precio", cargo: i, nombre });
    const suma = mas(...filas.map((f) => f.v ?? CERO));
    for (const { i, nombre, v } of va((x) => x.en === "porcentaje" && x.base === "todo")) filas.push({ que: "cargo", v: por(suma, parte(v)), pct: v, sobre: "todo", cargo: i, nombre });
  } else if (s.cargos === "no") filas.push({ que: "cargo", v: null });
  else pendientes.push({ que: "cargos" });
  if (Object.keys(malas).length) return nada("revisa");
  if (faltan.length) return nada("falta");
  const exacto = mas(...filas.map((f) => f.v ?? CERO)), total = centavos(exacto), suman = filas.filter((f) => f.v), l = cuadrar(suman.map((f) => f.v), total);
  const renglones = filas.map(({ v, ...f }) => ({ ...f, c: v ? l[suman.findIndex((y) => y.v === v && y.que === f.que && y.cargo === f.cargo)] : null }));
  const cual = contado ? "contado" : cuotas ? "cuotas" : "precio", ref = contado ?? base;
  const contra = sinInicial || signo(ref) <= 0 ? null : { cual, c: centavos(ref), dif: total - centavos(ref), pct: por(entre(menos(exacto, ref), ref), de(100)) };
  const porCuotas = contado && !sinInicial && cmp(exacto, base) !== 0 && cmp(base, contado) !== 0 ? centavos(base) - centavos(contado) : null;
  return { malas, faltan, estado: "bien", total, alMenos: pendientes.length > 0, renglones, pendientes, contra, porCuotas };
}
var sumaRenglones = (k) => k.renglones.reduce((x, r) => x + (r.c ?? BigInt(0)), BigInt(0));

// contenido/motores/cuentas-de-precio/guardado.ts
var LLAVE = "kop:cuentas-de-precio:combos";
var objeto = (v) => v && typeof v === "object" ? v : {};
var lista2 = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []).map(objeto);
var texto = (v, n, si = "") => typeof v === "string" ? v.slice(0, n) : si;
var LARGO = { nombre: 60, numero: 40, simbolo: 5 };
var serie = (s) => JSON.stringify({ v: 1, ...s });
function leerGuardado(crudo2) {
  let x;
  try {
    x = objeto(JSON.parse(crudo2 ?? "null"));
  } catch {
    apuntar(new Error("lo guardado no es JSON"));
    return null;
  }
  if (x.v !== 1 || !Array.isArray(x.cosas) || !Array.isArray(x.combos)) return null;
  const ids = /* @__PURE__ */ new Map();
  const cosas = lista2(x.cosas, TOPES.productos).map((y) => {
    const c = cosaNueva({ nombre: texto(y.nombre, LARGO.nombre), hay: texto(y.hay, LARGO.numero), apartados: texto(y.apartados, LARGO.numero, "0"), precio: texto(y.precio, LARGO.numero), costo: texto(y.costo, LARGO.numero) });
    if (!ids.has(String(y.id))) ids.set(String(y.id), c.id);
    return c;
  });
  const combos = lista2(x.combos, TOPES.combos).map((y) => {
    const lleva = {};
    for (const [k, n] of Object.entries(objeto(y.lleva))) {
      const id = ids.get(k);
      if (id && Number.isInteger(n) && n > 0) lleva[id] = Math.min(n, TOPES.lleva);
    }
    return comboNuevo({ nombre: texto(y.nombre, LARGO.nombre), lleva, precio: texto(y.precio, LARGO.numero), ofrece: texto(y.ofrece, LARGO.numero) });
  });
  return { cosas: cosas.length ? cosas : [cosaNueva()], combos: combos.length ? combos : [comboNuevo()], simbolo: texto(x.simbolo, LARGO.simbolo) };
}
var crudo = () => {
  try {
    return localStorage.getItem(LLAVE);
  } catch {
    return null;
  }
};
var guardados = () => {
  const c = crudo(), s = c ? leerGuardado(c) : null;
  return hayCombos(s) ? s : null;
};
function guardarCombos(s) {
  const x = serie(s);
  try {
    localStorage.setItem(LLAVE, x);
    return localStorage.getItem(LLAVE) === x;
  } catch {
    return false;
  }
}
function olvidar() {
  try {
    localStorage.removeItem(LLAVE);
  } catch {
  }
}
function deja() {
  try {
    localStorage.setItem(`${LLAVE}:prueba`, "1");
    localStorage.removeItem(`${LLAVE}:prueba`);
    return true;
  } catch {
    return false;
  }
}

// contenido/motores/cuentas-de-precio/motor.ts
function impideDescuento(d, k) {
  const mala = Object.values(k.malas)[0];
  return mala ?? (k.faltan.length === 2 && !d.prueba.trim() ? "vacio" : k.faltan.length ? "falta_dato" : null);
}
function impideCombos(s, k) {
  const mala = [...k.cosas.flatMap((x) => [x.noHay, x.noApartados]), ...k.comparten ? k.combos.map((c) => c.noOfrece) : []].find((x) => x && x !== "vacio");
  if (mala) return mala;
  if (!hayCombos(s)) return "vacio";
  if (k.combos.every((c) => c.vacio) || k.combos.some((c) => c.faltaDe.length)) return "falta_dato";
  return !k.completo ? "falta_ofrecer" : !k.alcanza ? "no_alcanza" : null;
}
function impideTotal(s, k) {
  const mala = Object.values(k.malas)[0];
  return mala ?? (k.estado !== "falta" ? null : [s.precio, s.cuota, s.numero, s.inicial].every((x) => !x.trim()) ? "vacio" : "falta_dato");
}
var motor = {
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones;
    if (o.accion === "descuento") {
      const k2 = calcularDescuento(o.datos), no2 = impideDescuento(o.datos, k2);
      if (no2) fallar(no2);
      return { cuenta: k2, texto: textoDescuento(o.datos, k2, o) };
    }
    if (o.accion === "combos") {
      const k2 = contarCombos(o.datos), no2 = impideCombos(o.datos, k2);
      if (no2) fallar(no2);
      return { cuenta: k2, texto: textoCombos(o.datos, k2, o) };
    }
    const k = calcularTotal(o.datos), no = impideTotal(o.datos, k);
    if (no) fallar(no);
    return { cuenta: k, texto: textoTotal(k, o) };
  }, "no_se_pudo")
};
export {
  CAMPOS_DESCUENTO,
  CERO,
  LARGO,
  LLAVE,
  TOPES,
  TOPES_TOTAL,
  UNO,
  calcularDescuento,
  calcularTotal,
  cantidad,
  cargoNuevo,
  centavos,
  cmp,
  comboNuevo,
  combosNuevos,
  conSimbolo,
  contarCombos,
  cosaNueva,
  crudo,
  cuadrar,
  de,
  deCentavos,
  deja,
  descuentoNuevo,
  dinero,
  entre,
  escribeEjemplo,
  estiloDe,
  guardados,
  guardarCombos,
  hayCombos,
  impideCombos,
  impideDescuento,
  impideTotal,
  importe,
  leer,
  leerGuardado,
  limpiarSimbolo,
  lista,
  llevanEse,
  mas,
  menos,
  motor,
  nVeces,
  nombreCargo,
  nombreCombo,
  nombreCosa,
  numero,
  ofrecidos,
  olvidar,
  par,
  parte,
  pct,
  plata2 as plata,
  pon,
  por,
  pregunta,
  queLleva,
  repartir,
  rotulo,
  serie,
  signo,
  sinCosa,
  sumaRenglones,
  textoCombos,
  textoDescuento,
  textoTotal,
  totalNuevo,
  unidades,
  valor
};
