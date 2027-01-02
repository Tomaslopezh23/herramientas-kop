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

// contenido/motores/cuentas-de-atencion/numeros.ts
var TOPES = {
  chats: 1e5,
  minutos: 1440,
  horas: 24,
  utiles: 60,
  personas: 1e3,
  porDia: 1e8,
  alcance: 1e10,
  preguntas: 1e6,
  franjas: 8,
  cuentas: 8,
  reparten: 4,
  campanas: 6,
  dias: 60,
  minimoDias: 4,
  quedan: 3,
  segundos: 3600,
  nombre: 40
};
var latinas = (s) => s.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\p{Nd}/gu, (d) => {
  const c = d.codePointAt(0);
  let i = 0;
  while (i < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - i - 1))) i++;
  return c < 58 ? d : String(i);
}).replace(/٫/g, ".").replace(/٬/g, ",").replace(/−/g, "-");
function aEntero(s) {
  if (/^\d+$/.test(s)) return Number(s);
  if (/^[1-9]\d{0,2}([.,'’ \u00a0\u202f\u2009])\d{3}(?:\1\d{3})*$/.test(s)) return Number(s.replace(/\D/g, ""));
  const d = /^(\d+)[.,](\d+)$/.exec(s);
  return !d ? null : /^0+$/.test(d[2]) ? Number(d[1]) : "decimal";
}
function leer(crudo, r) {
  const s = latinas(crudo).trim(), mal = (m, tope = 0) => ({ v: null, mal: m, tope }), min = r.min ?? 0;
  if (!s) return mal("falta");
  if (/^-\s*\d/.test(s)) return r.sobreCero ? mal("cero") : mal("menor", min);
  let v;
  if (r.entero) {
    const e = aEntero(s);
    if (e === null) return mal("no_numero");
    if (e === "decimal") return mal("entero");
    v = e;
  } else {
    if (!/^(?:\d+[.,]?\d*|[.,]\d+)$/.test(s)) return mal("no_numero");
    const miles = r.max >= 1e3 && /^[1-9]\d{0,2}[.,]\d\d0$/.test(s);
    v = miles ? Number(s.replace(/[.,]/, "")) : Number(s.replace(",", "."));
  }
  if (r.sobreCero && !(v > 0)) return mal("cero");
  if (v < min) return mal("menor", min);
  if (v > r.max) return mal("mayor", r.max);
  return { v, mal: null, tope: 0 };
}
var pizca = (x) => 1e-9 + Math.abs(x) * 1e-13;
var techo = (x) => Math.ceil(x - pizca(x)) + 0;
var piso = (x) => Math.floor(x + pizca(x)) + 0;
var pon = (texto, v) => texto.replace(/\{([A-Z]+)\}/g, (x, k) => k in v ? String(v[k]) : x);
var limpia = (s) => s.replace(/[\u00a0\u202f]/g, " ");
function num(x, c, dec = 1) {
  let d = dec;
  while (d < 6 && Math.abs(x - Math.round(x)) > 1e-7 && Number.isInteger(Number(x.toFixed(d)))) d++;
  return limpia(new Intl.NumberFormat(c.lang, { maximumFractionDigits: d, useGrouping: true }).format(x + 0));
}
function porciento(x, c, dec = 0) {
  const v = x * 100;
  let d = dec;
  while (d < 7 && v > 1e-9 && v < 100 - 1e-9 && [0, 100].includes(Number(v.toFixed(d)))) d++;
  return limpia(new Intl.NumberFormat(c.lang, { style: "percent", maximumFractionDigits: d }).format(x));
}
function entrePorcientos(a, b, c) {
  let d = 0, A = porciento(a, c), B = porciento(b, c);
  while (A === B && d < 4 && b - a > 1e-9) {
    d++;
    A = porciento(a, c, d);
    B = porciento(b, c, d);
  }
  return { A, B };
}
var par = (n, p, c, dec = 1, mas = {}) => pon(n === 1 ? p[0] : formaPlural(n, p[1]), { N: num(n, c, dec), ...mas });
function tiempo(seg, c) {
  const u = c.t.unidades, uno = (x) => Number(x.toFixed(1));
  if (seg < 60 && Math.round(seg) < 60) return par(Math.round(seg), u.segundos, c, 0);
  return uno(seg / 60) < 60 ? par(uno(seg / 60), u.minutos, c) : par(uno(seg / 3600), u.horas, c);
}
var lista = (l, c) => new Intl.ListFormat(c.lang).format(l);
var relojDeDoce = () => {
  try {
    return new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 === true;
  } catch {
    return false;
  }
};
var hora = (m, { lang, doce }) => limpia(new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", hourCycle: doce ? "h12" : "h23", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, 0, m % 1440)));
var respuesta = (x) => ({ bien: true, r: { sabe: true, cifras: [], filas: [], cuenta: [], ojo: [], datos: [], ...x } });
var falla = (codigo, dice) => ({ bien: false, no: { codigo, dice } });
var queTiene = (l, c) => l.mal ? pon(c.t.males[l.mal], { N: num(l.tope, c) }) : "";
function revisa(l, c) {
  const malo = l.find(([x]) => x.mal && x.mal !== "falta"), faltan = l.filter(([x]) => x.mal === "falta");
  if (malo) return falla("numero_malo", `${malo[1]}: ${queTiene(malo[0], c)}`);
  if (faltan.length) return falla(faltan.length === l.length ? "vacio" : "falta_dato", pon(c.t.faltan, { DATOS: faltan.map(([, n]) => n).join(" \xB7 ") }));
  return null;
}
function enTexto(r, c, sigue = []) {
  const k = c.t.copia, dos = (l) => l.map(([a, b]) => pon(k.linea, { A: a, B: b }));
  const filas = r.filas.map((f) => pon(k.linea, { A: f.nombre, B: [...f.lineas, ...f.ojo ? [f.ojo] : []].join(" ") }));
  return [[r.grande, ...dos(r.cifras), ...r.ojo], filas, [k.cuenta, ...r.cuenta], [k.datos, ...dos(r.datos), ...sigue.length ? [pon(k.ejemplo, { DATOS: sigue.join(" \xB7 ") })] : []]].filter((g2, i) => g2.length > (i > 1 ? 1 : 0)).map((g2) => g2.join("\n")).join("\n\n");
}

// contenido/motores/cuentas-de-atencion/cuentas.ts
function necesita(chats, min, horas2, utiles2) {
  const trabajo = chats * min, deUna = horas2 * utiles2, exacto = trabajo / deUna, n = techo(exacto);
  return { trabajo, deUna, exacto, n, llenas: n ? Math.min(1, exacto / n) : 0, caben: (p) => piso(p * deUna / min) };
}
var DIA = 1440;
var aMinutos = (s) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
var dura = (f) => (f.hasta - f.desde + DIA) % DIA;
function cruces(l) {
  const r = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = (l[j].desde - l[i].desde + DIA) % DIA, b = (l[i].desde - l[j].desde + DIA) % DIA;
    if (a < dura(l[i]) || b < dura(l[j])) r.push([i, j]);
  }
  return r;
}
function porFranjas(l, min, utiles2) {
  const o = l.map((_, i) => i).sort((a, b) => l[a].desde - l[b].desde), hueco = (k) => (l[o[(k + 1) % o.length]].desde - l[o[k]].hasta + DIA) % DIA;
  let mayor = o.length - 1;
  o.forEach((_, k) => {
    if (hueco(k) > hueco(mayor)) mayor = k;
  });
  const desde = hueco(mayor) ? (mayor + 1) % o.length : o.indexOf(0), va = o.map((_, k) => o[(desde + k) % o.length]);
  let falta = 0;
  const orden = va.map((i) => {
    const f = l[i], trabajo = f.chats * min, deUna = dura(f) / 60 * utiles2;
    falta = Math.max(0, falta + trabajo - f.personas * deUna);
    return { i, pide: techo(trabajo / deUna), esperan: techo(falta / min), sinNadie: f.chats > 0 && f.personas === 0 };
  });
  const huecos = va.slice(1).flatMap((i, k) => l[va[k]].hasta === l[i].desde ? [] : [[l[va[k]].hasta, l[i].desde]]);
  return { orden, huecos, quedan: orden.at(-1)?.esperan ?? 0 };
}
function alDia(pendientes, nuevos, personas2, min, utiles2) {
  const trabajo = pendientes * min, entra = nuevos * min, sale = personas2 * utiles2, libre = sale - entra;
  return { trabajo, entra, sale, libre, horas: !pendientes ? 0 : libre > 1e-9 ? trabajo / libre : null, hacenFalta: piso(entra / utiles2) + 1 };
}
function ventasDelTurno(personas2, horas2, utiles2, min, compran, extra) {
  const porChat = min + compran / 10 * extra, tiempo2 = personas2 * horas2 * utiles2, chats = piso(tiempo2 / porChat);
  return { porChat, tiempo: tiempo2, chats, ventas: piso(chats * compran / 10) };
}
function repartir(trabajos, tiempos) {
  const P = tiempos.length, C = trabajos.length, de = Array(C).fill(0), carga = tiempos.map(() => 0);
  let mejor = [...de], falta = Infinity, pareja = Infinity;
  const todo = trabajos.reduce((a, b) => a + b, 0), casi = 1e-9 * (1 + todo);
  const mira = (c) => {
    if (c < C) {
      for (let p = 0; p < P; p++) {
        const antes = carga[p];
        de[c] = p;
        carga[p] = antes + trabajos[c];
        mira(c + 1);
        carga[p] = antes;
      }
      return;
    }
    let f = 0, q = 0;
    for (let p = 0; p < P; p++) {
      f += Math.max(0, carga[p] - tiempos[p]);
      q += carga[p] * carga[p] / tiempos[p];
    }
    if (f < falta - casi || f < falta + casi && q < pareja - 1e-9 * (1 + pareja)) {
      mejor = [...de];
      falta = f;
      pareja = q;
    }
  };
  mira(0);
  const suya = tiempos.map((_, p) => trabajos.reduce((a, t, c) => a + (mejor[c] === p ? t : 0), 0));
  return { de: mejor, falta: falta <= casi ? 0 : falta, carga: suya, sobra: suya.map((x, p) => tiempos[p] - x) };
}
function noCaben(suyas, trabajos, falta) {
  const l = [...suyas].sort((a, b) => trabajos[a] - trabajos[b] || a - b), una = l.find((c) => trabajos[c] >= falta - 1e-9);
  if (una !== void 0) return [una];
  const r = [];
  for (let f = falta; f > 1e-9 && l.length; ) {
    const c = l.pop();
    r.push(c);
    f -= trabajos[c];
  }
  return r;
}
var Z95 = 1.959964;
function margen(x, n, z = Z95) {
  const p = x / n, z2 = z * z, d = 1 + z2 / n, c = p + z2 / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [x === 0 ? 0 : Math.max(0, (c - r) / d), x === n ? 1 : Math.min(1, (c + r) / d)];
}
var Z_DE = { 2: 1.96, 3: 2.394, 4: 2.638, 5: 2.807, 6: 2.935 };
function vendeMas(a, b, z) {
  const xb = b.compraron + b.abiertas, pa = a.compraron / a.escribieron, pb = xb / b.escribieron, la = margen(a.compraron, a.escribieron, z)[0], ub = margen(xb, b.escribieron, z)[1];
  return pa - pb - Math.sqrt((pa - la) ** 2 + (ub - pb) ** 2) > 0;
}
function comparar(l) {
  const parte = (v) => v.compraron / v.escribieron, orden = l.map((_, i) => i).sort((a, b) => parte(l[b]) - parte(l[a]) || a - b), z = Z_DE[l.length] ?? Z_DE[6];
  const leGana = orden.map((i, k) => k > 0 && vendeMas(l[orden[0]], l[i], z));
  return { orden, leGana, clara: leGana.slice(1).every(Boolean) };
}
var mediana = (l) => {
  const s = [...l].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
var suma = (l) => l.reduce((a, b) => a + b, 0);
var seSale = (x, mitad) => x >= 2 * mitad && x >= mitad + 3 * Math.sqrt(Math.max(1, mitad));
var cuantosSalen = (n) => Math.max(0, Math.min(Math.floor(n / 2), n - 3));
function sinPico(l, fuera) {
  const alto = l.indexOf(Math.max(...l)), salen = fuera ?? [alto], dejan = l.filter((_, i) => !salen.includes(i)), s = suma(dejan), media = s / dejan.length;
  const otros = l.filter((_, i) => i !== alto), mitad = mediana(otros);
  return {
    salen,
    dejan,
    suma: s,
    media,
    todo: suma(l) / l.length,
    min: Math.min(...dejan),
    max: Math.max(...dejan),
    deMas: suma(salen.map((i) => l[i])) - media * salen.length,
    empate: fuera === null && otros.includes(l[alto]),
    /** ¿El más alto sí se sale? */
    esPico: seSale(l[alto], mitad)
  };
}
function otroAlto(l, salen) {
  const q = l.map((_, i) => i).filter((i) => !salen.includes(i)), k = q.reduce((a, i) => l[i] > l[a] ? i : a, q[0]), mitad = mediana(q.filter((i) => i !== k).map((i) => l[i]));
  return seSale(l[k], mitad) ? k : null;
}
var SEMANAS = 52;
function guardada(veces, escribir, usar, preparar) {
  const ahorra = escribir - usar;
  if (ahorra <= 0) return null;
  const desde = Math.max(1, techo(preparar / ahorra)), anio = veces * SEMANAS * ahorra - preparar;
  return { ahorra, desde, semanas: techo(desde / veces), semana: veces * ahorra, anio, recupera: anio > 0 };
}
var CHICOS = [0, 0];
for (let i = 2; i < 256; i++) CHICOS[i] = CHICOS[i - 1] + Math.log(i);
var lnFact = (n) => n < 256 ? CHICOS[n] : (n + 0.5) * Math.log(n) - n + 0.9189385332046727 + 1 / (12 * n) - 1 / (360 * n ** 3);
function porAzar(k, n, p) {
  if (!n) return 1;
  const a = Math.log(p), b = Math.log1p(-p), ln = (i) => lnFact(n) - lnFact(i) - lnFact(n - i) + i * a + (n - i) * b, tope = ln(k) + 1e-7;
  const centro = Math.min(n, Math.floor((n + 1) * p));
  let lo = -1, hi = centro;
  while (hi - lo > 1) {
    const m = lo + hi >> 1;
    if (ln(m) <= tope) lo = m;
    else hi = m;
  }
  const izq = ln(centro) <= tope ? centro : lo;
  let lo2 = centro, hi2 = n + 1;
  while (hi2 - lo2 > 1) {
    const m = lo2 + hi2 >> 1;
    if (ln(m) <= tope) hi2 = m;
    else lo2 = m;
  }
  let s = 0;
  for (let i = izq; i >= 0; i--) {
    const t = Math.exp(ln(i));
    s += t;
    if (t < 1e-18 * (s || 1) || t === 0) break;
  }
  for (let i = izq === centro ? centro + 1 : hi2; i <= n; i++) {
    const t = Math.exp(ln(i));
    s += t;
    if (t < 1e-18 * (s || 1) || t === 0) break;
  }
  return Math.min(1, s);
}
var CLARA = 0.05;
function antesYDespues(a, d) {
  const ra = a.preguntas / a.personas * 1e3, rd = d.preguntas / d.personas * 1e3, igual = a.preguntas * d.personas === d.preguntas * a.personas;
  const azar = porAzar(a.preguntas, a.preguntas + d.preguntas, a.personas / (a.personas + d.personas));
  return { antes: ra, despues: rd, cambio: a.preguntas ? rd / ra - 1 : null, habrian: a.preguntas / a.personas * d.personas, igual, azar, clara: !igual && azar < CLARA };
}
var MEDIDA = { letras: 0, primera: 0, ultima: 0, teclas: 0, golpe: false };
var PEGADO = /^insertFrom(?!Composition)|^insertReplacementText$|^insertDictation/;
function teclea(m, x) {
  if (!x.largo) return MEDIDA;
  if (m.golpe) return m;
  const entro = x.largo - m.letras, golpe = PEGADO.test(x.tipo) || entro > 15 || entro > 2 && /\S\s+\S/.test(x.nuevo.trim());
  return { letras: x.largo, primera: m.teclas ? m.primera : x.ms, ultima: x.ms, teclas: m.teclas + 1, golpe };
}
function medido(m) {
  const s = (m.ultima - m.primera) / 1e3;
  if (m.golpe || m.letras >= 20 && m.letras / Math.max(s, 1e-3) > 12) return { ok: false, por: "golpe" };
  return m.teclas < 2 || m.letras < 5 || s < 1 ? { ok: false, por: "corta" } : { ok: true, segundos: Math.max(1, Math.round(s)) };
}

// contenido/motores/cuentas-de-atencion/otras.ts
var DE_OTRAS = {
  escribieron: { entero: true, min: 1, max: TOPES.porDia },
  cuantas: { entero: true, max: TOPES.porDia },
  alDia: { entero: true, max: TOPES.porDia },
  veces: { entero: true, min: 1, max: TOPES.chats },
  enteros: { entero: true, max: TOPES.minutos },
  segundos: { entero: true, max: TOPES.segundos },
  preparar: { max: TOPES.minutos },
  preguntas: { entero: true, max: TOPES.preguntas },
  vieron: { entero: true, min: 1, max: TOPES.alcance }
};
var R = DE_OTRAS;
function leerVenta(d, c, antes = "") {
  const p = c.t.ventas, l = [[leer(d.escribieron, R.escribieron), antes + p.escribieron], [leer(d.compraron, R.cuantas), antes + p.compraron], [leer(d.abiertas, R.cuantas), antes + p.abiertas]], no = revisa(l, c);
  if (no) return { no };
  const [escribieron, compraron, abiertas] = l.map(([x]) => x.v), n = (x) => num(x, c);
  if (compraron > escribieron) return { no: falla("no_cuadra", antes + pon(p.pasan, { A: n(compraron), B: n(escribieron) })) };
  if (compraron + abiertas > escribieron) return { no: falla("no_cuadra", antes + pon(p.pasanAbiertas, { A: n(compraron), B: n(abiertas), C: n(compraron + abiertas), D: n(escribieron) })) };
  return { v: { escribieron, compraron, abiertas } };
}
var elMargen = (v) => [margen(v.compraron, v.escribieron)[0], margen(v.compraron + v.abiertas, v.escribieron)[1]];
function ventas(d, c) {
  const p = c.t.ventas, x = leerVenta(d, c);
  if ("no" in x) return x.no;
  const { v } = x, n = (y) => num(y, c), parte = v.compraron / v.escribieron, [bajo, alto] = elMargen(v), hoy = margen(v.compraron, v.escribieron), sabe = hoy[1] - hoy[0] <= 0.5, pocos = hoy[1] - hoy[0] > 0.1;
  let de = 100;
  while (parte > 0 && parte * de < 1) de *= 10;
  const cada = Math.min(Number((parte * de).toFixed(1)), parte < 1 ? de - 0.1 : de), rango = entrePorcientos(bajo, alto, c);
  return respuesta({
    sabe,
    grande: !sabe ? p.noSeSabe : !v.compraron ? p.ninguna : parte === 1 ? p.todas : par(cada, p.deCada, c, 1, { B: n(de) }),
    cifras: [...v.abiertas ? [[p.minimo, porciento(parte, c, 1)], [p.maximo, porciento((v.compraron + v.abiertas) / v.escribieron, c, 1)]] : [], ...pocos ? [] : [[p.real, pon(p.entre, rango)]]],
    ojo: [...pocos ? [pon(p.pocos, rango)] : [], ...v.abiertas ? [p.notaAbiertas] : []],
    cuenta: [pon(p.cuentaUna, { A: n(v.compraron), B: n(v.escribieron), C: porciento(parte, c, 1) }), ...v.abiertas ? [pon(p.cuentaMaxima, { A: n(v.compraron), B: n(v.abiertas), C: n(v.escribieron), D: porciento((v.compraron + v.abiertas) / v.escribieron, c, 1) })] : []],
    datos: [[p.escribieron, n(v.escribieron)], [p.compraron, n(v.compraron)], [p.abiertas, n(v.abiertas)]]
  });
}
var conAlgo = (d) => !!(d.escribieron.trim() || d.compraron.trim() || d.nombre.trim());
function campanas(l, c) {
  const p = c.t.ventas, van = l.map((d, i) => ({ d, nombre: d.nombre.trim() || pon(p.campana, { N: i + 1 }) })).filter(({ d }) => conAlgo(d)), n = (y) => num(y, c);
  if (!van.length) return falla("vacio", pon(c.t.faltan, { DATOS: p.escribieron }));
  const v = [];
  for (const { d, nombre } of van) {
    const x2 = leerVenta(d, c, `${nombre}: `);
    if ("no" in x2) return x2.no;
    v.push(x2.v);
  }
  if (v.length < 2) return falla("falta_dato", pon(c.t.faltan, { DATOS: pon(p.campana, { N: 2 }) }));
  const x = comparar(v), primera = van[x.orden[0]].nombre, menos = x.orden.filter((_, k) => x.leGana[k]).map((i) => van[i].nombre);
  return respuesta({
    sabe: x.clara,
    grande: x.clara ? pon(p.gana, { A: primera }) : p.noSabeCual,
    filas: x.orden.map((i) => {
      const y = v[i], [bajo, alto] = elMargen(y);
      return { nombre: van[i].nombre, lineas: [pon(p.resumen, { A: porciento(y.compraron / y.escribieron, c, 1), B: n(y.compraron), C: n(y.escribieron) }), ...y.abiertas ? [pon(p.hastaAbiertas, { A: porciento((y.compraron + y.abiertas) / y.escribieron, c, 1) })] : [], pon(p.margen, entrePorcientos(bajo, alto, c))] };
    }),
    ojo: [...!x.clara && menos.length ? [pon(p.ganaA, { A: primera, DATOS: menos.join(" \xB7 ") })] : [], p.notaComparar],
    cuenta: [p.cuentaComparar],
    datos: x.orden.map((i) => [van[i].nombre, pon(p.dato, { A: n(v[i].escribieron), B: n(v[i].compraron), C: n(v[i].abiertas) })])
  });
}
var casilla = (i, d, c) => pon(d.cada === "dia" ? c.t.pico.casillaDia : c.t.pico.casillaSemana, { N: i + 1 });
var escritos = (d) => d.numeros.map((s, i) => ({ i, x: leer(s, R.alDia) })).filter(({ x }) => x.mal !== "falta");
function salenAhora(d) {
  const l = escritos(d);
  if (l.length < TOPES.minimoDias || l.some(({ x }) => x.mal)) return [];
  return d.fuera ? d.fuera.filter((i) => l.some((y) => y.i === i)) : [l[sinPico(l.map(({ x }) => x.v), null).salen[0]].i];
}
function tocar(d, i) {
  const van = salenAhora(d), q = van.includes(i) ? van.filter((y) => y !== i) : [...van, i].sort((a, b) => a - b);
  return q.length > cuantosSalen(escritos(d).length) ? null : q;
}
function pico(d, c) {
  const p = c.t.pico, l = escritos(d), no = revisa(l.filter(({ x: x2 }) => x2.mal).map(({ i, x: x2 }) => [x2, casilla(i, d, c)]), c), n = (y) => num(y, c), nombre = (k) => pon(p.dato, { A: casilla(l[k].i, d, c), B: n(l[k].x.v) });
  if (no) return no;
  if (l.length < TOPES.minimoDias) return falla(l.length ? "pocos_datos" : "vacio", pon(p.pocos, { N: TOPES.minimoDias }));
  const hoy = leer(d.hoy, R.alDia);
  if (hoy.mal && hoy.mal !== "falta") return revisa([[hoy, d.cada === "dia" ? p.hoyDia : p.hoySemana]], c);
  const v = l.map(({ x: x2 }) => x2.v), fuera = d.fuera && l.flatMap(({ i }, k) => d.fuera.includes(i) ? [k] : []);
  if (fuera && fuera.length > cuantosSalen(v.length)) return falla("pocos_datos", p.muchos);
  const x = sinPico(v, fuera), soloAlto = x.salen.length === 1 && v[x.salen[0]] === Math.max(...v), flojo = soloAlto && !x.esPico, ninguno = !x.salen.length, normal = d.cada === "dia" ? p.normalDia : p.normalSemana, otro = flojo || ninguno || x.empate || x.salen.length >= cuantosSalen(v.length) ? null : otroAlto(v, x.salen);
  const [min, max] = flojo ? [Math.min(...v), Math.max(...v)] : [x.min, x.max], dejan = x.dejan, dos = (a, b) => [[a, b]];
  return respuesta({
    grande: flojo ? p.noSeSale : pon(normal, { N: n(x.media) }),
    cifras: [
      ...ninguno ? [] : dos(p.conTodo, n(x.todo)),
      ...flojo ? dos(p.sinMas, n(x.media)) : [],
      ...flojo || ninguno ? [] : dos(p.movieron, pon(p.rango, { A: n(min), B: n(max) })),
      ...flojo || ninguno || x.deMas <= 0 ? [] : dos(p.deMas, n(x.deMas)),
      ...hoy.v === null ? [] : dos(pon(d.cada === "dia" ? p.hoy : p.hoyS, { N: n(hoy.v) }), hoy.v > max ? p.encima : hoy.v < min ? p.debajo : p.dentro)
    ],
    ojo: [...flojo ? [pon(p.quedate, { N: n(x.todo) })] : [], ...x.empate && !flojo ? [p.empate] : [], ...otro === null ? [] : [pon(p.otroAlto, { DATOS: nombre(otro) })]],
    cuenta: [
      ...ninguno ? [] : [pon(p.cuentaSalen, { DATOS: x.salen.map(nombre).join(" \xB7 ") }), dejan.length > 12 ? pon(p.cuentaSumaLarga, { A: n(dejan.length), B: n(x.suma) }) : pon(p.cuentaSuma, { A: dejan.map(n).join(" + "), B: n(x.suma) }), pon(p.cuentaDivide, { A: n(x.suma), B: n(dejan.length), C: n(x.media) })],
      pon(p.cuentaTodo, { A: n(v.reduce((a, b) => a + b, 0)), B: n(v.length), C: n(x.todo) })
    ],
    datos: l.map(({ i }, k) => [casilla(i, d, c), n(v[k])])
  });
}
function leerLista(texto) {
  const TROZO = /\d(?:[\d.,'’\u00a0\u202f\u2009]*\d)?/g, FECHA = /\d{1,4}([/-])\d{1,2}(?:\1\d{1,4})?(?!\d)|\d{1,2}:\d{2}(?::\d{2})?/g;
  const ultimo = (r) => {
    const s = r.replace(FECHA, " ").match(TROZO)?.at(-1);
    if (!s) return null;
    const e = aEntero(s);
    return typeof e === "number" ? String(e) : s;
  };
  let l = latinas(texto).split(/\r\n?|\n/).filter((r) => r.trim());
  const MILES = /^\s*([1-9]\d{0,2})(?: \d{3})+\s*$/, adelante = l.flatMap((r) => {
    const m = MILES.exec(r);
    return m ? [Number(m[1])] : [];
  });
  if (adelante.length && l.every((r) => MILES.test(r) || /^\s*\d+\s*$/.test(r)) && (adelante.length < l.length || adelante.some((x, i) => i > 0 && x <= adelante[i - 1] && x !== 1) || adelante.every((x) => x === 1))) l = l.map((r) => r.replace(/ /g, ""));
  if (l.length === 1 && /^\s*\d+(?:\s*([|/-])\s*\d+)(?:\s*\1\s*\d+){2,}\s*$/.test(l[0])) l = l[0].split(/[|/-]/);
  else if (l.length === 1) {
    const t = l[0].replace(FECHA, " "), q = (/[\t;]/.test(t) ? t.split(/[\t;]/) : /,\s/.test(t) ? t.split(/,\s+/) : t.split(/ +/)).filter((r) => /\d/.test(r));
    if (q.length > 2) l = q;
    else if (/^\s*\d+(,\d+){3,},?\s*$/.test(t)) l = t.split(",").filter((r) => r.trim());
  }
  const todos = l.map(ultimo), si = todos.filter((x) => x !== null);
  return { numeros: si.slice(0, TOPES.dias), saltados: todos.length - si.length, recortados: si.length > TOPES.dias };
}
function respuestaGuardada(d, c) {
  const p = c.t.guardada, min = leer(d.minutos, R.enteros), seg = leer(d.segundos, R.segundos), solo = (x2, y) => x2.mal === "falta" && y.mal !== "falta" ? { ...x2, v: 0, mal: null } : x2;
  const m = solo(min, seg), s = solo(seg, min), l = [[leer(d.veces, R.veces), p.veces], [m, m.mal === "falta" ? p.escribir : `${p.escribir}, ${p.minutos}`], ...s.mal === "falta" ? [] : [[s, `${p.escribir}, ${p.segundos}`]], [leer(d.usar, R.segundos), p.usar], [leer(d.preparar, R.preparar), p.preparar]], no = revisa(l, c);
  if (no) return no;
  const escribir = m.v * 60 + s.v, veces = l[0][0].v, usar = l.at(-2)[0].v, preparar = l.at(-1)[0].v * 60, t = (x2) => tiempo(x2, c), n = (x2) => num(x2, c), enSeg = (x2) => par(x2, c.t.unidades.segundos, c);
  if (!escribir) return falla("numero_malo", p.tiempoCero);
  const x = guardada(veces, escribir, usar, preparar), datos = [[p.veces, n(veces)], [p.escribir, t(escribir)], [p.usar, n(usar)], [p.preparar, num(preparar / 60, c, 2)]];
  if (!x) return respuesta({ grande: p.noConviene, ojo: [p.tarda], datos });
  const cuenta = [pon(p.cuentaCada, { A: enSeg(escribir), B: enSeg(usar), C: enSeg(x.ahorra) }), par(preparar / x.ahorra, p.cuentaDesde, c, 1, { A: enSeg(preparar), B: enSeg(x.ahorra) }), pon(p.cuentaSemana, { A: n(veces), B: enSeg(x.ahorra), C: t(x.semana) })];
  if (!x.recupera) return respuesta({ grande: p.noRecupera, ojo: [pon(p.faltaria, { A: n(x.desde), B: n(veces * SEMANAS) })], cuenta, datos });
  return respuesta({
    grande: pon(p.ahorras, { N: t(x.semana) }),
    cifras: [[p.desde, pon(p.desdeVez, { N: n(x.desde) })], [p.llegas, par(x.semanas, p.enSemanas, c)], [p.anio, t(x.anio)]],
    cuenta: [...cuenta, pon(p.cuentaAnio, { A: t(x.semana), B: t(preparar), C: t(x.anio) })],
    datos
  });
}
function dudas(d, c) {
  const p = c.t.dudas, lado = (x2, nombre) => [[leer(x2.preguntas, R.preguntas), `${nombre}, ${p.preguntas}`], [leer(x2.personas, R.vieron), `${nombre}, ${p.personas}`]];
  const hay2 = !!(d.despues.preguntas.trim() || d.despues.personas.trim()), la = lado(d.antes, p.antes), ld = lado(d.despues, p.despues), no = revisa(hay2 ? [...la, ...ld] : la, c);
  if (no) return no;
  const n = (x2, dec = 1) => num(x2, c, dec), de = (l) => ({ preguntas: l[0][0].v, personas: l[1][0].v }), a = de(la), q = de(ld), mil = (x2) => n(x2, x2 < 1 ? 2 : 1);
  const datosDe = (l) => l.map(([x2, k]) => [k, n(x2.v)]), suya = (x2) => pon(p.cuentaUna, { A: n(x2.preguntas), B: n(x2.personas), C: mil(x2.preguntas / x2.personas * 1e3) });
  const revisar = [...a.preguntas > a.personas ? [pon(p.revisa, { A: p.antes })] : [], ...hay2 && q.preguntas > q.personas ? [pon(p.revisa, { A: p.despues })] : []];
  if (!hay2) {
    const r = a.preguntas / a.personas * 1e3;
    return respuesta({ grande: par(r, p.porMil, c, r < 1 ? 2 : 1), ojo: revisar, cuenta: [suya(a)], datos: datosDe(la) });
  }
  const x = antesYDespues(a, q), ninguna = !a.preguntas && !q.preguntas, sabe = x.clara;
  const cambio = x.cambio === null ? null : x.cambio > 1 ? pon(p.multiplico, { N: n(x.cambio + 1) }) : pon(x.cambio < 0 ? p.bajaron : p.subieron, { N: porciento(Math.abs(x.cambio), c) });
  return respuesta({
    sabe,
    grande: x.igual && !ninguna ? pon(p.iguales, { N: mil(x.antes) }) : !sabe || !cambio ? sabe ? par(x.despues, p.porMil, c, x.despues < 1 ? 2 : 1) : p.noSeSabe : cambio,
    cifras: [[p.antesMil, mil(x.antes)], [p.despuesMil, mil(x.despues)], ...a.preguntas ? [[p.sinCambio, par(q.preguntas, p.llegaron, c, 1, { A: n(x.habrian) })]] : []],
    ojo: [ninguna ? p.ninguna : x.igual ? "" : sabe ? p.clara : p.casualidad, !a.preguntas && !ninguna ? p.sinAntes : "", ...revisar].filter(Boolean),
    cuenta: [pon(p.cuentaLado, { A: p.antes, B: suya(a) }), pon(p.cuentaLado, { A: p.despues, B: suya(q) }), ...a.preguntas ? [pon(p.cuentaHabrian, { A: n(q.personas), B: mil(x.antes), C: n(x.habrian) })] : []],
    datos: [...datosDe(la), ...datosDe(ld)]
  });
}

// contenido/motores/cuentas-de-atencion/personas.ts
var DE_PERSONAS = {
  chats: { entero: true, min: 1, max: TOPES.chats },
  minutos: { sobreCero: true, max: TOPES.minutos },
  horas: { sobreCero: true, max: TOPES.horas },
  utiles: { min: 1, max: TOPES.utiles },
  cuantos: { entero: true, max: TOPES.chats },
  nuevos: { max: TOPES.chats },
  gente: { entero: true, max: TOPES.personas },
  alguien: { entero: true, min: 1, max: TOPES.personas },
  deDiez: { max: 10 },
  extra: { max: TOPES.minutos }
};
var R2 = DE_PERSONAS;
var utiles = (b, c) => [leer(b.utiles, R2.utiles), c.t.personas.utiles];
var minutos = (b, c) => [leer(b.minutos, R2.minutos), c.t.personas.minutos];
var horas = (b, c) => [leer(b.horas, R2.horas), c.t.personas.horas];
var chatsDe = (x, c) => par(x, c.t.turno.chats, c);
var conRato = (min, p, c, mas = {}) => {
  const s = rato(min, c);
  return pon(p[Object.values(c.t.unidades).some(([uno]) => uno === s) ? 0 : 1], { N: s, ...mas });
};
var rato = (min, c) => tiempo(min * 60, c);
function personas(b, c) {
  const p = c.t.personas, l = [[leer(b.chats, R2.chats), p.chats], minutos(b, c), horas(b, c)], u = utiles(b, c), no = revisa(l, c) ?? revisa([u], c);
  if (no) return no;
  const [chats, min, h] = l.map(([x2]) => x2.v), x = necesita(chats, min, h, u[0].v), n = (v, d = 1) => num(v, c, d);
  const menos = [.../* @__PURE__ */ new Set([x.n - 1, 1])].filter((k) => k > 0 && k < x.n), caben = x.caben(x.n);
  return respuesta({
    grande: par(x.n, p.necesitas, c),
    cifras: [
      [x.n === 1 ? p.llena : p.llenas, pon(p.delTiempo, { N: porciento(x.llenas, c) })],
      ...menos.map((k) => [par(k, p.con, c), par(chats - x.caben(k), p.alcanza, c, 1, { A: n(x.caben(k)), B: n(chats) })]),
      [p.caben, par(caben, p.cabenChats, c)]
    ],
    // Del 90 % en adelante: en días simulados al 98 % quedaban unos 10 de 130 sin terminar (contenido/medidas/personas-para-responder.json).
    ojo: x.llenas >= 0.9 ? [par(x.n + 1, p.casiLlenas, c)] : [],
    cuenta: [pon(p.cuentaTrabajo, { A: chatsDe(chats, c), B: n(min, 2), C: n(x.trabajo) }), pon(p.cuentaUna, { A: n(h, 2), B: n(u[0].v, 2), C: n(x.deUna) }), pon(p.cuentaFinal, { A: n(x.trabajo), B: n(x.deUna), C: n(x.exacto, 2), D: par(x.n, p.enPersonas, c) })],
    datos: [[p.chats, n(chats)], [p.minutos, n(min, 2)], [p.horas, n(h, 2)], [p.utiles, n(u[0].v, 2)]]
  });
}
var deBase = (min, u, c) => [[c.t.personas.minutos, num(min, c, 2)], [c.t.personas.utiles, num(u, c, 2)]];
function franjas(l, b, c) {
  const p = c.t.franjas, nombre = (i) => pon(p.franja, { N: i + 1 }), base = revisa([minutos(b, c), utiles(b, c)], c);
  if (base) return base;
  const van = l.map((f, i) => ({ f, i })).filter(({ f }) => f.desde || f.hasta || f.chats.trim() || f.personas.trim());
  if (!van.length) return falla("vacio", pon(c.t.faltan, { DATOS: nombre(0) }));
  const laHora = (s) => ({ v: aMinutos(s), mal: aMinutos(s) === null ? "falta" : null, tope: 0 });
  const leidas = van.map(({ f }) => ({ desde: laHora(f.desde), hasta: laHora(f.hasta), chats: leer(f.chats, R2.cuantos), personas: leer(f.personas, R2.gente) }));
  for (const [k, { i }] of van.entries()) {
    const x2 = leidas[k], no = revisa([[x2.desde, `${nombre(i)}, ${p.desde}`], [x2.hasta, `${nombre(i)}, ${p.hasta}`], [x2.chats, `${nombre(i)}, ${p.chats}`], [x2.personas, `${nombre(i)}, ${p.personas}`]], c);
    if (no) return no;
    if (x2.desde.v === x2.hasta.v) return falla("numero_malo", pon(p.iguales, { A: nombre(i) }));
  }
  const q = leidas.map((x2) => ({ desde: x2.desde.v, hasta: x2.hasta.v, chats: x2.chats.v, personas: x2.personas.v })), rango = (a, z) => pon(p.rango, { A: hora(a, c), B: hora(z, c) }), cruzan = [...new Set(cruces(q).flat())].sort((a, z) => a - z);
  if (cruzan.length) return falla("horas_cruzadas", pon(p.cruzan, { DATOS: cruzan.map((k) => rango(q[k].desde, q[k].hasta)).join(" \xB7 ") }));
  const min = minutos(b, c)[0].v, u = utiles(b, c)[0].v, x = porFranjas(q, min, u), solas = x.orden.filter((f) => f.sinNadie).length;
  return respuesta({
    grande: solas ? par(solas, p.sinNadie, c) : x.quedan ? par(x.quedan, p.esperando, c) : x.orden.some((f) => f.esperan) ? p.atrasa : p.bien,
    cifras: solas && x.quedan ? [[p.alFinal, par(x.quedan, p.quedan, c)]] : [],
    filas: x.orden.map((f) => {
      const y = q[f.i];
      return { nombre: rango(y.desde, y.hasta), ojo: f.sinNadie ? p.solos : void 0, lineas: [par(y.chats, p.llegan, c), ...y.chats ? [par(f.pide, p.pide, c, 1, { A: num(y.personas, c) })] : [], f.esperan ? par(f.esperan, p.cola, c) : p.nada] };
    }),
    cuenta: [pon(p.cuentaHora, { A: num(u, c, 2), B: num(min, c, 2), C: chatsDe(u / min, c) }), p.cuentaPasa],
    ojo: x.huecos.map(([a, z]) => pon(p.hueco, { A: hora(a, c), B: hora(z, c) })),
    datos: [...x.orden.map((f) => [rango(q[f.i].desde, q[f.i].hasta), pon(p.dato, { A: chatsDe(q[f.i].chats, c), B: par(q[f.i].personas, c.t.personas.enPersonas, c) })]), ...deBase(min, u, c)]
  });
}
function ponerseAlDia(d, b, c) {
  const p = c.t.alDia, l = [[leer(d.pendientes, R2.cuantos), p.pendientes], [leer(d.nuevos, R2.nuevos), p.nuevos], [leer(d.personas, R2.alguien), p.personas]], no = revisa(l, c) ?? revisa([minutos(b, c), utiles(b, c)], c);
  if (no) return no;
  const [pend, nuevos, gente] = l.map(([x2]) => x2.v), min = minutos(b, c)[0].v, u = utiles(b, c)[0].v, x = alDia(pend, nuevos, gente, min, u), n = (v) => num(v, c);
  const t = x.horas === null ? "" : tiempo(x.horas * 3600, c), atras = !pend && x.libre < -1e-9;
  return respuesta({
    grande: x.horas === null ? p.nunca : pend ? pon(p.tardas, { N: t }) : atras ? p.yaPero : p.ya,
    cifras: x.horas === null || atras ? [[p.hacenFalta, par(atras ? techo(x.entra / u) : x.hacenFalta, p.alMenos, c)]] : [],
    cuenta: [pon(p.cuentaPendiente, { A: n(pend), B: num(min, c, 2), C: n(x.trabajo) }), pon(p.cuentaHora, { A: n(x.sale), B: n(x.entra) }), ...x.horas === null ? [p.cuentaNunca] : pend ? [pon(p.cuentaFinal, { A: n(x.trabajo), B: n(x.sale), C: n(x.entra), D: t })] : []],
    datos: [[p.pendientes, n(pend)], [p.nuevos, num(nuevos, c, 2)], [p.personas, n(gente)], ...deBase(min, u, c)]
  });
}
function turno(d, b, c) {
  const p = c.t.turno, l = [[leer(d.personas, R2.alguien), p.personas], [leer(d.compran, R2.deDiez), p.compran], [leer(d.extra, R2.extra), p.extra]], no = revisa(l, c) ?? revisa([minutos(b, c), horas(b, c), utiles(b, c)], c);
  if (no) return no;
  const [gente, compran, extra] = l.map(([x2]) => x2.v), min = minutos(b, c)[0].v, h = horas(b, c)[0].v, u = utiles(b, c)[0].v, x = ventasDelTurno(gente, h, u, min, compran, extra), n = (v, dec = 2) => num(v, c, dec);
  return respuesta({
    grande: pon(p.caben, { A: par(x.chats, p.chats, c), B: par(x.ventas, p.ventas, c) }),
    cuenta: [pon(p.cuentaChat, { A: n(min), B: n(compran), C: n(extra), D: n(x.porChat) }), pon(p.cuentaTiempo, { A: par(gente, c.t.personas.enPersonas, c), B: n(h), C: n(u), D: n(x.tiempo, 1) }), pon(p.cuentaFinal, { A: n(x.tiempo, 1), B: n(x.porChat), C: par(x.chats, p.chats, c), D: n(compran) })],
    datos: [[p.personas, n(gente)], [c.t.personas.horas, n(h)], [p.compran, n(compran)], [p.extra, n(extra)], ...deBase(min, u, c)]
  });
}
function reparto(d, b, c) {
  const p = c.t.reparto, base = revisa([minutos(b, c), utiles(b, c)], c);
  if (base) return base;
  const comoC = (i) => d.cuentas[i].nombre.trim() || pon(p.cuenta, { N: i + 1 }), comoP = (i) => d.gente[i].nombre.trim() || pon(p.persona, { N: i + 1 });
  const cs = d.cuentas.map((x, i) => ({ i, x: leer(x.chats, R2.cuantos), va: !!(x.chats.trim() || x.nombre.trim()) })).filter((x) => x.va), ps = d.gente.map((x, i) => ({ i, x: leer(x.horas, R2.horas), va: !!(x.horas.trim() || x.nombre.trim()) })).filter((x) => x.va);
  if (!cs.length || !ps.length) return falla(cs.length || ps.length ? "falta_dato" : "vacio", pon(c.t.faltan, { DATOS: [...cs.length ? [] : [p.cuentas], ...ps.length ? [] : [p.personas]].join(" \xB7 ") }));
  const no = revisa([...cs.map(({ i, x }) => [x, `${comoC(i)}, ${p.chats}`]), ...ps.map(({ i, x }) => [x, `${comoP(i)}, ${p.horas}`])], c);
  if (no) return no;
  const min = minutos(b, c)[0].v, u = utiles(b, c)[0].v, trabajos = cs.map(({ x }) => x.v * min), tiempos = ps.map(({ x }) => x.v * u), r = repartir(trabajos, tiempos);
  return respuesta({
    grande: r.falta ? conRato(r.falta, p.noCabe, c) : p.cabe,
    filas: ps.map(({ i }, k) => {
      const suyas = cs.flatMap((_, j) => r.de[j] === k ? [j] : []), sobra = r.sobra[k], pasa = sobra < -1e-9;
      return {
        nombre: comoP(i),
        ojo: pasa ? conRato(-sobra, p.falta, c, { A: noCaben(suyas, trabajos, -sobra).map((j) => comoC(cs[j].i)).join(" \xB7 "), C: chatsDe(Math.ceil(-sobra / min - 1e-9), c) }) : void 0,
        lineas: suyas.length ? [pon(p.toca, { A: suyas.map((j) => comoC(cs[j].i)).join(" \xB7 ") }), pon(p.usa, { A: rato(r.carga[k], c), B: rato(tiempos[k], c) }), ...pasa ? [] : [sobra > 1e-9 ? conRato(sobra, p.sobra, c) : p.justo]] : [p.nada, conRato(sobra, p.sobra, c)]
      };
    }),
    cuenta: [pon(p.cuentaUna, { A: num(min, c, 2) }), pon(p.cuentaTiempo, { A: num(u, c, 2) }), p.cuentaComo],
    datos: [...cs.map(({ i, x }) => [comoC(i), chatsDe(x.v, c)]), ...ps.map(({ i, x }) => [comoP(i), pon(p.datoPersona, { A: num(x.v, c, 2) })]), ...deBase(min, u, c)]
  });
}
function publicar(d, b, c) {
  const p = c.t.publicar, l = [[leer(d.veces, R2.cuantos), p.veces], [leer(d.evita, R2.deDiez), p.evita]], no = revisa(l, c) ?? revisa([minutos(b, c)], c);
  if (no) return no;
  const [veces, evita] = l.map(([x]) => x.v), min = minutos(b, c)[0].v, menos = veces * evita / 10, chats = leer(b.chats, R2.chats).v;
  return respuesta({
    grande: menos ? par(menos, p.menos, c) : p.nada,
    cifras: menos ? [[p.tiempoMenos, pon(p.alDia, { N: rato(menos * min, c) })]] : [],
    cuenta: [pon(p.cuentaChats, { A: num(veces, c), B: num(evita, c, 2), C: num(menos, c) }), pon(p.cuentaTiempo, { A: num(menos, c), B: num(min, c, 2), C: rato(menos * min, c) })],
    ojo: [p.nota, ...chats !== null && veces > chats ? [p.muchas] : []],
    datos: [[p.veces, num(veces, c)], [p.evita, num(evita, c, 2)], [c.t.personas.minutos, num(min, c, 2)]]
  });
}

// contenido/motores/cuentas-de-atencion/motor.ts
function calcular(p, c) {
  switch (p.que) {
    case "personas":
      return personas(p.d, c);
    case "franjas":
      return franjas(p.d, p.base, c);
    case "al_dia":
      return ponerseAlDia(p.d, p.base, c);
    case "turno":
      return turno(p.d, p.base, c);
    case "reparto":
      return reparto(p.d, p.base, c);
    case "publicar":
      return publicar(p.d, p.base, c);
    case "ventas":
      return ventas(p.d, c);
    case "campanas":
      return campanas(p.d, c);
    case "pico":
      return pico(p.d, c);
    case "guardada":
      return respuestaGuardada(p.d, c);
    case "dudas":
      return dudas(p.d, c);
  }
}
var motor = {
  convertir: (_, extra) => sinLanzar(async () => {
    const { pedido, ...c } = extra.opciones, s = calcular(pedido, c);
    if (!s.bien) return fallar(s.no.codigo);
    return { respuesta: s.r, texto: enTexto(s.r, c) };
  }, "no_se_pudo")
};
export {
  CLARA,
  DE_OTRAS,
  DE_PERSONAS,
  DIA,
  MEDIDA,
  SEMANAS,
  TOPES,
  Z95,
  Z_DE,
  aEntero,
  aMinutos,
  alDia,
  antesYDespues,
  calcular,
  campanas,
  comparar,
  cruces,
  cuantosSalen,
  dudas,
  dura,
  enTexto,
  entrePorcientos,
  falla,
  franjas,
  guardada,
  hora,
  latinas,
  leer,
  leerLista,
  lista,
  margen,
  mediana,
  medido,
  motor,
  necesita,
  noCaben,
  num,
  otroAlto,
  par,
  personas,
  pico,
  piso,
  pon,
  ponerseAlDia,
  porAzar,
  porFranjas,
  porciento,
  publicar,
  queTiene,
  relojDeDoce,
  repartir,
  reparto,
  respuesta,
  respuestaGuardada,
  revisa,
  salenAhora,
  sinPico,
  techo,
  teclea,
  tiempo,
  tocar,
  turno,
  vendeMas,
  ventas,
  ventasDelTurno
};
