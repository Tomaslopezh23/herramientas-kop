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

// contenido/motores/cuentas-de-estudio/listas.ts
var TOPE = 5e3;
var Mala = class extends Error {
  constructor(codigo, datos = {}) {
    super(codigo);
    this.codigo = codigo;
    this.datos = datos;
    this.name = "Mala";
  }
};
var ORILLAS = /^[\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]+|[\s\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]+$/g;
var limpiar = (s) => s.normalize("NFC").replace(/[\t\n\v\f\r]+/g, " ").replace(ORILLAS, "");
var igualar = (s) => limpiar(s).toLowerCase().replace(/i\u0307/g, "i").replace(/[\u200B\u200E\u200F\u2060\uFEFF\uFE0F]/g, "").replace(/[‘’]/g, "'").replace(/ñ/g, "").normalize("NFD").replace(/[\u0300-\u0303\u0308]/g, "").normalize("NFC").replace(/\u0001/g, "\xF1").replace(/\s+/g, " ");
var enLineas = (texto) => texto.replace(/^\uFEFF/, "").replace(/\r\n?|[\u2028\u2029]/g, "\n");
function renglones(texto) {
  const l = enLineas(texto).split("\n").map(limpiar);
  while (l.length && !l[l.length - 1]) l.pop();
  return l;
}
var sinVacios = (texto) => renglones(texto).filter(Boolean);
function conTope(n) {
  if (n > TOPE) throw new Mala("demasiados", { N: n, A: TOPE });
}
function celdas(s, sep, comillas) {
  const filas = [], n = s.length;
  let fila = [], i = 0;
  for (; ; ) {
    let v = null;
    if (comillas && s[i] === '"') {
      let j = i + 1;
      const hasta2 = Math.min(n, i + 33e3);
      while (j < hasta2 && (s[j] !== '"' || s[j + 1] === '"')) j += s[j] === '"' ? 2 : 1;
      if (s[j] === '"' && j < hasta2 && (j + 1 === n || s[j + 1] === sep || s[j + 1] === "\n")) {
        const dentro = s.slice(i + 1, j);
        if (sep === ";" || !dentro.includes("	")) {
          v = sep === ";" || /\n|""/.test(dentro) ? dentro.replace(/""/g, '"') : `"${dentro}"`;
          i = j + 1;
        }
      }
    }
    if (v === null) {
      let j = i;
      while (j < n && s[j] !== sep && s[j] !== "\n") j++;
      v = s.slice(i, j);
      i = j;
    }
    fila.push(limpiar(v));
    if (i >= n) {
      filas.push(fila);
      return filas;
    }
    if (s[i] === "\n") {
      filas.push(fila);
      fila = [];
    }
    i++;
  }
}
function cuadrar(todas) {
  const filas = todas.map((c, i) => ({ n: i + 1, c })).filter((f) => f.c.some(Boolean)), veces = /* @__PURE__ */ new Map();
  for (const f of filas) veces.set(f.c.length, (veces.get(f.c.length) ?? 0) + 1);
  const usual = [...veces].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
  let ancho = usual;
  while (ancho > 3 && filas.every((f) => !f.c[ancho - 1])) ancho--;
  const listas = filas.map((f) => f.c.length > ancho && f.c.slice(ancho).every((x) => !x) ? { n: f.n, c: f.c.slice(0, ancho) } : f);
  return { ancho, filas: listas, malas: listas.filter((f) => f.c.length !== ancho) };
}
function leerTabla(texto) {
  const s = enLineas(texto);
  if (!limpiar(s)) throw new Mala("vacio");
  const sep = s.includes("	") ? "	" : ";";
  let t = cuadrar(celdas(s, sep, true));
  if (t.malas.length && s.includes('"')) {
    const otra = cuadrar(celdas(s, sep, false));
    if (!otra.malas.length) t = otra;
  }
  if (!t.filas.length) throw new Mala("vacio");
  if (t.malas.length) throw new Mala("columnas_distintas", { N: t.malas[0].n, A: t.malas[0].c.length, B: t.ancho });
  if (t.ancho < 2) throw new Mala("una_columna");
  if (t.ancho > 3) throw new Mala("muchas_columnas", { N: t.ancho });
  return { ancho: t.ancho, filas: t.filas };
}
function celda(v) {
  let s = limpiar(String(v)).replace(/^@+\s*/, "");
  if (/^[=+-]/.test(s) && !/^-\d+([.,]\d+)?$/.test(s)) s = "'" + s;
  return s.startsWith('"') ? `"${s.replace(/"/g, '""')}"` : s;
}
var enFilas = (filas) => filas.map((f) => f.map(celda).join("	")).join("\n");

// contenido/motores/cuentas-de-estudio/comparar.ts
var TABLA = 12;
function leer(p) {
  let casos;
  if (p.forma === "listas") {
    const a = renglones(p.a), b = renglones(p.b);
    if (!a.length && !b.length) throw new Mala("vacio");
    if (a.length !== b.length) throw new Mala("largos_distintos", { A: a.length, B: b.length });
    casos = a.map((x, i) => ({ n: i + 1, caso: null, a: x, b: b[i] }));
  } else {
    const t = leerTabla(p.tabla);
    casos = t.filas.map(({ n, c }) => t.ancho === 3 ? { n, caso: c[0] || null, a: c[1], b: c[2] } : { n, caso: null, a: c[0], b: c[1] });
  }
  return casos;
}
var TITULO = /^(caso|casos|id|item|ítem|n|no|nº|n°|#|numero|nombre|comentarios?|mensajes?|textos?|cases?|number|comments?|text|name|(persona|evaluador|evaluadora|revisor|revisora|codificador|codificadora|juez|jueza|respuesta|etiqueta|codigo|categoria|rater|coder|reviewer|judge|annotator|person|answer|label|code|category|rating)( ?\w{1,2})?)$/;
var NUMERO = /^-?\d+([.,]\d+)?$/;
var clave = (s) => {
  const k = igualar(s);
  return /^-?\d+[.,]\d{1,2}$/.test(k) ? k.replace(",", ".").replace(/\.0+$/, "") : k;
};
function parecen(casos) {
  if (casos.length < 3) return false;
  const [x, ...resto] = casos, hay = /* @__PURE__ */ new Set(), a = igualar(x.a), b = igualar(x.b);
  for (const c of resto) {
    hay.add(igualar(c.a));
    hay.add(igualar(c.b));
  }
  if (x.caso && TITULO.test(igualar(x.caso))) return true;
  if (!a || !b || hay.has(a) || hay.has(b)) return false;
  const numeros = [...hay].every((s) => !s || NUMERO.test(s)) && !NUMERO.test(a) && !NUMERO.test(b), sinEsquina = !x.caso && resto.every((c) => c.caso);
  return TITULO.test(a) || TITULO.test(b) || numeros || sinEsquina || a !== b && hay.size < resto.length;
}
function mirarCasos(p) {
  try {
    const l = leer(p), si = parecen(l);
    return { casos: l.length - (si && p.titulos ? 1 : 0), titulos: si ? [l[0].caso, l[0].a, l[0].b].filter((x) => !!x) : null };
  } catch (e) {
    if (e instanceof Mala) return null;
    throw e;
  }
}
function comparar(p) {
  let casos = leer(p), nombres = p.nombres.map(limpiar);
  if (parecen(casos)) {
    if (p.titulos === null) throw new Mala("falta_titulos");
    if (p.titulos) {
      const [x, ...resto] = casos;
      if (igualar(x.a) !== igualar(x.b)) nombres = [nombres[0] || x.a, nombres[1] || x.b];
      casos = resto.map((c) => ({ ...c, n: c.n - x.n }));
    }
  }
  conTope(casos.length);
  const van = casos.filter((c) => igualar(c.a) && igualar(c.b)), total = van.length;
  if (!total) throw new Mala("sin_casos");
  const num = /* @__PURE__ */ new Map(), respuestas = [], de = (s) => {
    const k = clave(s);
    let i = num.get(k);
    if (i === void 0) {
      num.set(k, i = respuestas.length);
      respuestas.push(s);
    }
    return i;
  };
  const cruces = /* @__PURE__ */ new Map(), filas = [], columnas = [], distintos = [], pares = /* @__PURE__ */ new Map();
  let coinciden = 0;
  for (const c of van) {
    const i = de(c.a), j = de(c.b);
    filas[i] = (filas[i] ?? 0) + 1;
    columnas[j] = (columnas[j] ?? 0) + 1;
    cruces.set(i * 2e4 + j, (cruces.get(i * 2e4 + j) ?? 0) + 1);
    if (i === j) {
      coinciden++;
      continue;
    }
    distintos.push(c);
    const [x, y] = i < j ? [i, j] : [j, i], k = `${x}-${y}`, ya = pares.get(k);
    if (ya) ya.n++;
    else pares.set(k, { a: respuestas[x], b: respuestas[y], n: 1 });
  }
  let azar = 0, mayor = 0, cual = 0;
  respuestas.forEach((_, i) => {
    const a = filas[i] ?? 0, b = columnas[i] ?? 0;
    azar += a * b;
    if (a + b > mayor) {
      mayor = a + b;
      cual = i;
    }
  });
  const abajo = total * total - azar, arriba = total * coinciden - azar;
  const kappa = abajo === 0 ? null : Math.sign(arriba) * Math.round(Math.abs(arriba) * 100 / abajo) || 0;
  return {
    accion: "comparar",
    total,
    coinciden,
    sinRespuesta: casos.length - total,
    distintos,
    confusiones: [...pares.values()].sort((a, b) => b.n - a.n),
    respuestas,
    tabla: respuestas.length <= TABLA ? respuestas.map((_, i) => respuestas.map((__, j) => cruces.get(i * 2e4 + j) ?? 0)) : null,
    kappa,
    casiSiempre: kappa !== null && coinciden < total && coinciden / total >= 0.7 && mayor / (2 * total) >= 0.8 ? respuestas[cual] : null,
    nombres
  };
}

// contenido/motores/cuentas-de-estudio/diario.ts
var META = 20;
var DESDE = 10;
var TEMAS_MAX = 12;
var NOMBRE_MAX = 30;
var YA = ["amigos", "humor", "noticias", "deportes", "comida", "belleza", "compras", "musica", "viajes", "mascotas"];
var OTRO = "otro";
var QUIERE = ["mas", "igual", "menos"];
var ORIGEN = ["sigo", "sugerida", "anuncio"];
var DIAS = 30;
var nuevoDiario = () => ({ paso: "temas", dia: { fecha: "", temas: [], marcas: [] }, dias: [] });
function hoy(d = /* @__PURE__ */ new Date()) {
  const dos = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}
var quiereDe = (dia, id) => dia.temas.find((x) => x.id === id)?.quiere ?? "igual";
function temaNuevo(dia, escrito2, dichos) {
  const nombre = [...limpiar(escrito2)].slice(0, NOMBRE_MAX).join("").trim();
  if (!nombre) return null;
  if (dia.temas.length >= TEMAS_MAX) throw new Mala("muchos_temas", { N: TEMAS_MAX });
  if (dia.temas.some((x) => igualar(x.nombre || dichos[x.id]) === igualar(nombre))) throw new Mala("tema_repetido");
  const ya = YA.find((x) => igualar(dichos[x]) === igualar(nombre));
  if (ya) return { id: ya, nombre: "", quiere: "igual" };
  let n = 1;
  while (dia.temas.some((x) => x.id === `p${n}`)) n++;
  return { id: `p${n}`, nombre, quiere: "igual" };
}
function revisarTemas(dia) {
  if (!dia.temas.length) throw new Mala("faltan_temas");
  if (dia.temas.every((x) => x.quiere === "igual")) throw new Mala("falta_querer");
}
function contar(d) {
  const c = { total: d.marcas.length, mas: 0, menos: 0, igual: 0 };
  for (const m of d.marcas) c[quiereDe(d, m.t)]++;
  return c;
}
function cambio(a, de, b, otro) {
  const d = a * otro - b * de;
  return 5 * d * d > 6 * de * otro * (de + otro) ? d > 0 ? 1 : -1 : 0;
}
var gustos = (d) => d.temas.filter((x) => x.quiere !== "igual").map((x) => `${igualar(x.nombre) || x.id}:${x.quiere}`).sort().join("|");
function diario({ dia, anterior }) {
  if (dia.marcas.length < DESDE) throw new Mala("faltan_marcas", { N: DESDE });
  const c = contar(dia), n = /* @__PURE__ */ new Map(), cero = () => ({ sigo: 0, sugerida: 0, anuncio: 0 }), origen = cero(), origenMenos = cero();
  for (const m of dia.marcas) {
    n.set(m.t, (n.get(m.t) ?? 0) + 1);
    origen[m.d]++;
    if (quiereDe(dia, m.t) === "menos") origenMenos[m.d]++;
  }
  const todos = [...dia.temas, { id: OTRO, nombre: "", quiere: "igual" }].map((x) => ({ ...x, n: n.get(x.id) ?? 0 }));
  const temas = todos.filter((x) => x.n).sort((a2, b) => b.n - a2.n);
  if (temas.reduce((s, x) => s + x.n, 0) !== c.total) throw new Error("las marcas no cuadran");
  const sugerencia = c.menos ? ["sugerida", "sigo", "anuncio"].reduce((a2, b) => origenMenos[b] > origenMenos[a2] ? b : a2) : null;
  const a = anterior && anterior.marcas.length >= DESDE ? contar(anterior) : null;
  return {
    accion: "diario",
    fecha: dia.fecha,
    ...c,
    temas,
    nunca: todos.filter((x) => x.quiere === "mas" && !x.n).map(({ id, nombre }) => ({ id, nombre })),
    origen,
    origenMenos,
    sugerencia,
    antes: a && { ...a, fecha: anterior.fecha, otroGusto: gustos(anterior) !== gustos(dia), cambioMas: cambio(c.mas, c.total, a.mas, a.total), cambioMenos: cambio(c.menos, c.total, a.menos, a.total) }
  };
}
var LLAVE = "kop:que-me-muestra-instagram";
var objeto = (v) => v && typeof v === "object" ? v : {};
var lista = (v) => Array.isArray(v) ? v : [];
function leerDia(v) {
  const d = objeto(v), temas = [];
  for (const x of lista(d.temas).slice(0, TEMAS_MAX).map(objeto)) {
    const id = String(x.id), propio = /^p\d{1,3}$/.test(id), nombre = propio && typeof x.nombre === "string" ? [...limpiar(x.nombre)].slice(0, NOMBRE_MAX).join("") : "";
    if ((propio ? !nombre : !YA.includes(id)) || temas.some((t) => t.id === id)) continue;
    temas.push({ id, nombre, quiere: QUIERE.includes(x.quiere) ? x.quiere : "igual" });
  }
  const marcas = lista(d.marcas).slice(0, META).map(objeto).filter((m) => (m.t === OTRO || temas.some((t) => t.id === m.t)) && ORIGEN.includes(m.d)).map((m) => ({ t: m.t, d: m.d }));
  const f = typeof d.fecha === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d.fecha) ? d.fecha : "";
  return { fecha: marcas.length ? f || hoy() : "", temas, marcas };
}
function leerDiario() {
  try {
    const d = objeto(JSON.parse(localStorage.getItem(LLAVE) ?? "null"));
    if (d.v !== 1) return null;
    const dia = leerDia(d.dia), dias = lista(d.dias).slice(-DIAS).map(leerDia).filter((x) => x.marcas.length >= DESDE), n = dia.marcas.length;
    if (!dia.temas.length && !dias.length) return null;
    const elige = dia.temas.some((x) => x.quiere !== "igual");
    return { paso: !elige ? "temas" : n >= META || d.paso === "listo" && n >= DESDE ? "listo" : d.paso === "marcar" || d.paso === "listo" ? "marcar" : "temas", dia, dias };
  } catch {
    return null;
  }
}
function guardarDiario(d) {
  try {
    const s = JSON.stringify({ v: 1, ...d, dias: d.dias.slice(-DIAS) });
    localStorage.setItem(LLAVE, s);
    return localStorage.getItem(LLAVE) === s;
  } catch {
    return false;
  }
}
function borrarDiario() {
  try {
    localStorage.removeItem(LLAVE);
  } catch {
  }
}

// contenido/motores/cuentas-de-estudio/publico.ts
var GRUPOS = { min: 2, max: 6 };
var LARGO = 40;
var sinArroba = (s) => limpiar(s.replace(/^@+/, ""));
var igual = (s) => s.toLowerCase().replace(/\s+/g, " ");
function juntos(lista2) {
  const l = lista2.split(/[\r\n]+/).map((x2) => x2.trim()).filter(Boolean);
  const x = l.find((x2) => x2.includes("	") || /[,;].*[,;]/.test(x2)) ?? (l.length === 1 && /[,;]/.test(l[0]) ? l[0] : null);
  return x && limpiar(x);
}
function personas(lista2) {
  const l = sinVacios(lista2).map(sinArroba).filter(Boolean), gente = /* @__PURE__ */ new Map();
  for (const x of l) if (!gente.has(igual(x))) gente.set(igual(x), x);
  return { gente, renglones: l.length, comentario: l.find((x) => [...x].length > LARGO) ?? null, juntos: juntos(lista2) };
}
function publico(p) {
  const todos = p.grupos.slice(0, GRUPOS.max).map((g2) => ({ nombre: limpiar(g2.nombre), ...personas(g2.lista) }));
  todos.forEach((g2) => conTope(g2.renglones));
  const van = todos.filter((g2) => g2.gente.size);
  if (!van.length) throw new Mala("vacio");
  if (van.length < GRUPOS.min) throw new Mala("un_solo_grupo");
  const donde = /* @__PURE__ */ new Map();
  van.forEach((g2, i) => g2.gente.forEach((persona, k) => {
    const ya2 = donde.get(k);
    if (ya2) ya2.en.push(i);
    else donde.set(k, { persona, en: [i] });
  }));
  const solo = van.map(() => 0), pares = [], repetidas = [];
  donde.forEach((x) => {
    if (x.en.length > 1) repetidas.push(x);
    else solo[x.en[0]]++;
  });
  repetidas.sort((a, b) => b.en.length - a.en.length);
  for (let a = 0; a < van.length; a++) for (let b = a + 1; b < van.length; b++) pares.push({ a, b, n: [...van[a].gente.keys()].filter((k) => van[b].gente.has(k)).length });
  const orden = [], ya = /* @__PURE__ */ new Set(), faltan = van.map((_, i) => i);
  while (faltan.length) {
    let mejor = faltan[0], suma = -1;
    for (const i of faltan) {
      let n = 0;
      van[i].gente.forEach((_, k) => {
        if (!ya.has(k)) n++;
      });
      if (n > suma) {
        suma = n;
        mejor = i;
      }
    }
    van[mejor].gente.forEach((_, k) => ya.add(k));
    faltan.splice(faltan.indexOf(mejor), 1);
    orden.push({ grupo: mejor, suma, van: ya.size });
  }
  if (solo.reduce((a, b) => a + b, 0) + repetidas.length !== donde.size || ya.size !== donde.size) throw new Error("las cuentas no cuadran");
  return { accion: "publico", nombres: van.map((g2) => g2.nombre), cuantas: van.map((g2) => g2.gente.size), vacios: todos.filter((g2) => !g2.gente.size).map((g2) => g2.nombre), distintas: donde.size, repetidas, solo, pares, orden };
}

// contenido/motores/cuentas-de-estudio/repartir.ts
var LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
var AZAR = 6;
var HUELLA = 3;
function semilla(s) {
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    a = b ^ Math.imul(a ^ k, 597399067);
    b = c ^ Math.imul(b ^ k, 2869860233);
    c = d ^ Math.imul(c ^ k, 951274213);
    d = a ^ Math.imul(d ^ k, 2716044179);
  }
  return [a >>> 0, b >>> 0, c >>> 0, d >>> 0];
}
function generador(letras) {
  let [a, b, c, d] = semilla(letras);
  const sigue = () => {
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ b >>> 9;
    b = c + (c << 3) | 0;
    c = c << 21 | c >>> 11;
    c = c + t | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 20; i++) sigue();
  return sigue;
}
function hasta(n, azar) {
  const tope = 4294967296 - 4294967296 % n;
  for (; ; ) {
    const x = azar();
    if (x < tope) return x % n;
  }
}
function barajar(l, azar) {
  for (let i = l.length - 1; i > 0; i--) {
    const j = hasta(i + 1, azar);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
var antes = (a, b) => a < b ? -1 : a > b ? 1 : 0;
var ordenar = (l) => [...l].sort((a, b) => antes(a.k, b.k) || antes(a.nombre, b.nombre));
function huella(letras, l, grupos) {
  const [a] = semilla(`1|${letras}|${grupos}|${ordenar(l).map((x) => `${x.k}${x.nombre}`).join("")}`);
  let n = a % LETRAS.length ** HUELLA, s = "";
  for (let i = 0; i < HUELLA; i++) {
    s += LETRAS[n % LETRAS.length];
    n = Math.floor(n / LETRAS.length);
  }
  return s;
}
function repartirCon(letras, l, grupos) {
  const azar = generador(letras), turno = barajar(Array.from({ length: grupos }, (_, i) => i), azar), sale = turno.map(() => []), todos = ordenar(l);
  let va = 0;
  for (let i = 0; i < todos.length; ) {
    let j = i;
    while (j < todos.length && todos[j].k === todos[i].k) j++;
    for (const x of barajar(todos.slice(i, j), azar)) sale[turno[va++ % grupos]].push(x);
    i = j;
  }
  return sale;
}
function letrasNuevas() {
  const uno = new Uint8Array(1);
  let s = "";
  while (s.length < AZAR) {
    crypto.getRandomValues(uno);
    if (uno[0] < 248) s += LETRAS[uno[0] % 31];
  }
  return s;
}
var escrito = (s) => s.match(/.{3}/g).join("-");
function leerCodigo(s) {
  const c = s.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (c.length !== AZAR + HUELLA || [...c].some((x) => !LETRAS.includes(x))) throw new Mala("codigo_malo");
  return c;
}
function juntar(p) {
  const r = renglones(p.lista), l = r.filter(Boolean), tr = renglones(p.tipos), t = tr.filter(Boolean);
  if (!l.length) throw new Mala("vacio");
  conTope(l.length);
  const uno = (nombre, tipo) => ({ nombre, tipo, k: igualar(tipo) });
  if (!t.length) return l.map((x) => uno(x, ""));
  if (tr.length === t.length && t.length === l.length) return l.map((x, i) => uno(x, t[i]));
  if (r.length !== tr.length) throw new Mala("faltan_tipos", { A: l.length, B: t.length });
  const mal = r.findIndex((x, i) => !x !== !tr[i]);
  if (mal >= 0) throw new Mala("tipo_vacio", { N: mal + 1 });
  return r.flatMap((x, i) => x ? [uno(x, tr[i])] : []);
}
function unir(l) {
  const ya = /* @__PURE__ */ new Map(), repetidos = /* @__PURE__ */ new Set();
  for (const x of ordenar(l)) {
    const k = igualar(x.nombre);
    if (ya.has(k)) repetidos.add(ya.get(k).nombre);
    else ya.set(k, x);
  }
  return { sinRepetir: [...ya.values()], repetidos: [...repetidos] };
}
var cuantosGrupos = (personas2, p) => p.por === "grupos" ? p.n : Math.ceil(personas2 / p.n);
function previa(p) {
  let l;
  try {
    l = juntar({ ...p, tipos: "" });
  } catch (e) {
    if (e instanceof Mala) return null;
    throw e;
  }
  const { sinRepetir, repetidos } = unir(l), personas2 = p.repetidos === "una" ? sinRepetir.length : l.length, g2 = cuantosGrupos(personas2, p), va = g2 >= 2 && g2 <= personas2;
  const menos = va ? Math.floor(personas2 / g2) : 0, mas = va ? personas2 % g2 : 0;
  return { personas: personas2, repetidos, grupos: va ? g2 : 0, tamanos: [{ gente: menos + 1, grupos: mas }, { gente: menos, grupos: va ? g2 - mas : 0 }].filter((x) => x.grupos), solos: menos === 1 ? g2 - mas : 0 };
}
function repartir(p) {
  let l = juntar(p);
  const { sinRepetir, repetidos } = unir(l);
  if (repetidos.length && !p.repetidos) throw new Mala("repetidos");
  if (p.repetidos === "una") l = sinRepetir;
  const g2 = cuantosGrupos(l.length, p);
  if (!Number.isInteger(p.n) || g2 > l.length) throw new Mala("grupos_de_mas", { A: l.length, B: g2 || 0 });
  if (g2 < 2) throw new Mala("un_grupo", { N: l.length });
  const dado = p.codigo.trim() ? leerCodigo(p.codigo) : "", letras = dado.slice(0, AZAR) || letrasNuevas(), firma = huella(letras, l, g2);
  if (dado && dado.slice(AZAR) !== firma) throw new Mala("codigo_otro");
  const grupos = repartirCon(letras, l, g2);
  const quedan = new Map(l.map((x) => [x, 1]));
  for (const x of grupos.flat()) {
    if (!quedan.delete(x)) throw new Error("alguien sobra");
  }
  const t = grupos.map((x) => x.length);
  if (quedan.size || Math.max(...t) - Math.min(...t) > 1) throw new Error("alguien falta");
  return { accion: "repartir", codigo: escrito(letras + firma), total: l.length, grupos: grupos.map((x) => x.map(({ nombre, tipo }) => ({ nombre, tipo }))), conTipos: l.some((x) => x.k) };
}

// contenido/motores/cuentas-de-estudio/motor.ts
var cuenta = (p) => p.accion === "comparar" ? comparar(p) : p.accion === "publico" ? publico(p) : p.accion === "repartir" ? repartir(p) : diario(p);
async function hacer(p) {
  const r = await sinLanzar(async () => {
    try {
      return { ok: true, interno: cuenta(p) };
    } catch (e) {
      if (e instanceof Mala) return { ok: false, codigo: e.codigo, datos: e.datos };
      throw e;
    }
  }, "no_se_pudo");
  return r.ok ? r.interno : r;
}
var motor = {
  convertir: async (_, extra) => extra ? hacer(extra.opciones) : { ok: false, codigo: "vacio" }
};
export {
  DESDE,
  GRUPOS,
  LLAVE,
  META,
  Mala,
  NOMBRE_MAX,
  ORIGEN,
  OTRO,
  QUIERE,
  TABLA,
  TEMAS_MAX,
  TOPE,
  YA,
  borrarDiario,
  celda,
  comparar,
  conTope,
  diario,
  enFilas,
  guardarDiario,
  hacer,
  hoy,
  igualar,
  leerDiario,
  leerTabla,
  limpiar,
  mirarCasos,
  motor,
  nuevoDiario,
  personas,
  previa,
  publico,
  quiereDe,
  renglones,
  repartir,
  revisarTemas,
  sinVacios,
  temaNuevo
};
