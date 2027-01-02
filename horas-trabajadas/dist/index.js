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

// contenido/motores/horas-trabajadas/cuentas.ts
var TOPES = { turnos: 6, largo: 16 * 60, pausa: 180 };
var DIAS = 7;
var DIA = 1440;
var cuenta = 0;
var turnoNuevo = (x = {}) => ({ entrada: "", salida: "", descanso: "0", parte: null, ...x, id: ++cuenta });
var semanaNueva = (noche = { va: false, desde: "", hasta: "" }) => ({ dias: Array.from({ length: DIAS }, () => [turnoNuevo()]), noche });
var aMinutos = (s) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
var leerDescanso = (s) => {
  const x = s.trim();
  return !x ? 0 : /^\d{1,4}$/.test(x) ? Number(x) : null;
};
var tieneAlgo = (t) => !!(t.entrada || t.salida || t.medias?.entrada || t.medias?.salida || leerDescanso(t.descanso) !== 0);
function minutosDeNoche(a, b, desde, hasta) {
  const dura = (hasta - desde + DIA) % DIA;
  let n = 0;
  for (const k of [-1, 0, 1]) n += Math.max(0, Math.min(b, k * DIA + desde + dura) - Math.max(a, k * DIA + desde));
  return n;
}
var VACIO = { problema: null, completo: false, cruza: false, largo: false, entra: 0, sale: 0, bruto: 0, descanso: 0, neto: 0, deDia: null, deNoche: null, pregunta: false, noCabe: null, pisa: null };
function deTurno(t, noche) {
  const mal = (problema) => ({ ...VACIO, problema });
  if (t.medias?.entrada) return mal("entrada_a_medias");
  if (t.medias?.salida) return mal("salida_a_medias");
  const entra = aMinutos(t.entrada), hasta = aMinutos(t.salida);
  if (entra === null && hasta === null) return tieneAlgo(t) ? mal("falta_todo") : VACIO;
  if (entra === null) return mal("falta_entrada");
  if (hasta === null) return mal("falta_salida");
  if (entra === hasta) return mal("hora_igual");
  const descanso = leerDescanso(t.descanso);
  if (descanso === null) return mal("descanso_malo");
  const cruza = hasta < entra, sale = hasta + (cruza ? DIA : 0), bruto = sale - entra;
  if (descanso >= bruto) return mal("descanso_largo");
  const r = { ...VACIO, completo: true, cruza, largo: bruto > TOPES.largo, entra, sale, bruto, descanso, neto: bruto - descanso };
  if (!noche) return r;
  const n = minutosDeNoche(entra, sale, ...noche), d = bruto - n, pregunta = descanso > 0 && n > 0 && d > 0, parte = pregunta ? t.parte : n > 0 ? "noche" : "dia";
  if (!parte) return { ...r, pregunta };
  const suya = parte === "noche" ? n : d;
  if (descanso > suya) return { ...r, pregunta, noCabe: suya };
  return { ...r, pregunta, deDia: d - (parte === "dia" ? descanso : 0), deNoche: n - (parte === "noche" ? descanso : 0) };
}
function marcarPisados(dias) {
  const fijos = [], dobles = [];
  dias.forEach(({ turnos }, dia2) => turnos.forEach((t, i) => {
    if (!t.completo) return;
    const p = { t, dia: dia2, a: dia2 * DIA + t.entra, b: dia2 * DIA + t.sale };
    (turnos.slice(0, i).some((x) => x.completo && t.entra >= x.sale - DIA && t.entra < x.entra && (x.cruza || t.entra + DIA - x.sale <= TOPES.pausa)) ? dobles : fijos).push(p);
  }));
  const choca = (p, l, mas = 0) => l.filter((x) => p.a + mas < x.b && x.a < p.b + mas);
  const marca = (p, con) => {
    var _a, _b;
    for (const x of con) {
      (_a = p.t).pisa ?? (_a.pisa = x.dia);
      (_b = x.t).pisa ?? (_b.pisa = p.dia);
    }
  };
  fijos.forEach((p, i) => marca(p, choca(p, fijos.slice(0, i))));
  for (const p of dobles) {
    const aqui = choca(p, fijos);
    if (aqui.length && !choca(p, fijos, DIA).length) {
      p.a += DIA;
      p.b += DIA;
    } else marca(p, aqui);
    fijos.push(p);
  }
}
var suma = (l) => l.reduce((a, b) => a === null || b === null ? null : a + b, 0);
var indices = (l, si) => l.flatMap((d, i) => si(d) ? [i] : []);
function contar({ dias, noche }) {
  const desde = aMinutos(noche.desde), hasta = aMinutos(noche.hasta), estado = !noche.va ? "apagada" : desde === null || hasta === null ? "falta" : desde === hasta ? "iguales" : "bien";
  const corte = estado === "bien" ? [desde, hasta] : null;
  const l = dias.map((d) => {
    const turnos = d.map((t) => ({ ...deTurno(t, corte) })), si2 = turnos.filter((t) => t.completo);
    return { turnos, completos: si2.length, neto: si2.reduce((a, t) => a + t.neto, 0), deDia: corte ? suma(si2.map((t) => t.deDia)) : null, deNoche: corte ? suma(si2.map((t) => t.deNoche)) : null };
  });
  marcarPisados(l);
  const sePisan = indices(l, (d) => d.turnos.some((t) => t.pisa !== null)), si = (x) => sePisan.length ? null : x;
  return {
    dias: l,
    completos: l.reduce((a, d) => a + d.completos, 0),
    noche: estado,
    sePisan,
    neto: si(l.reduce((a, d) => a + d.neto, 0)),
    deDia: corte ? si(suma(l.map((d) => d.deDia))) : null,
    deNoche: corte ? si(suma(l.map((d) => d.deNoche))) : null,
    faltan: indices(l, (d) => d.turnos.some((t) => t.problema)),
    sinSeparar: corte ? indices(l, (d) => d.deDia === null) : []
  };
}
function queImpide(c) {
  if (c.sePisan.length) return "se_pisan";
  if (c.completos) return null;
  const p = c.dias.flatMap((d) => d.turnos).find((t) => t.problema)?.problema;
  return !p ? "vacio" : p === "hora_igual" || p === "descanso_malo" || p === "descanso_largo" ? p : "falta_hora";
}
var diasDeAbajo = (dia2) => Array.from({ length: Math.max(0, 4 - dia2) }, (_, i) => dia2 + 1 + i);
var sePuedeRepetir = (d, dia2) => dia2 < 4 && d.completos > 0 && d.turnos.every((t) => !t.problema);
function repetir(s, dia2) {
  const van = s.dias[dia2].filter(tieneAlgo), a = diasDeAbajo(dia2);
  return { ...s, dias: s.dias.map((d, i) => a.includes(i) ? van.map((t) => turnoNuevo({ ...t, medias: void 0 })) : d) };
}

// src/lib/kop/archivos.ts
var langPagina = () => typeof document !== "undefined" && document.documentElement.lang || "es";
function formaPlural(n, varios) {
  if (typeof varios === "string") return varios;
  return varios[new Intl.PluralRules(langPagina()).select(n)] ?? varios.other ?? Object.values(varios)[0] ?? "";
}

// contenido/motores/horas-trabajadas/resumen.ts
var pon = (texto, v) => texto.replace(/\{([A-Z]+)\}/g, (x, k) => v[k] ?? x);
var limpia = (s) => s.replace(/[\u00a0\u202f]/g, " ");
var relojDeDoce = () => {
  try {
    return new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 === true;
  } catch {
    return false;
  }
};
var dia = (i, lang) => new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1 + i));
var titulo = (i, lang) => {
  const s = dia(i, lang);
  return s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
};
var lista = (l, lang) => new Intl.ListFormat(lang).format(l.map((i) => dia(i, lang)));
var hora = (m, { lang, doce }) => limpia(new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", hourCycle: doce ? "h12" : "h23", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, 0, m)));
function horas(min, { t, lang }) {
  const n = new Intl.NumberFormat(lang), A = n.format(Math.floor(min / 60)), B = n.format(min % 60);
  return pon(min % 60 === 0 ? t.soloHoras : min < 60 ? t.soloMinutos : t.horasMinutos, { A, B });
}
function decimal(min, { t, lang }) {
  const h = min / 60;
  return pon(h === 1 ? t.decimal[0] : formaPlural(h, t.decimal[1]), { N: new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(h) });
}
function partes(x, c, conDecimal = false) {
  if (x.deDia === null || x.deNoche === null) return null;
  const di = (m) => conDecimal ? pon(c.t.conDecimal, { A: horas(m, c), B: decimal(m, c) }) : horas(m, c);
  return pon(c.t.partes, { A: di(x.deDia), B: di(x.deNoche) });
}
var elTurno = (t, c) => pon(c.t.turno, { A: hora(t.entra, c), B: hora(t.sale, c) }) + (t.cruza ? ` ${c.t.otroDia}` : "") + (t.descanso ? pon(c.t.descanso, { N: new Intl.NumberFormat(c.lang).format(t.descanso) }) : "");
var elDia = (d, i, c, separa) => {
  const p = separa ? partes(d, c) : null;
  return pon(c.t.dia, { DIA: titulo(i, c.lang), TURNOS: d.turnos.filter((t) => t.completo).map((t) => elTurno(t, c)).join("; "), HORAS: horas(d.neto, c) }) + (p ? ` (${p})` : "");
};
function resumen(x, c) {
  if (x.neto === null) return "";
  const separa = x.deDia !== null, p = partes(x, c, true);
  return [
    c.t.titulo,
    ...x.dias.flatMap((d, i) => d.completos ? [elDia(d, i, c, separa)] : []),
    pon(c.t.total, { A: horas(x.neto, c), B: decimal(x.neto, c) }),
    ...p ? [p] : [],
    ...x.faltan.length ? [pon(c.t.falta, { DIAS: lista(x.faltan, c.lang) })] : []
  ].join("\n");
}

// contenido/motores/horas-trabajadas/guardado.ts
var LLAVE = "kop:horas-trabajadas";
var hora2 = (v) => typeof v === "string" && aMinutos(v) !== null ? v : "";
var objeto = (v) => v && typeof v === "object" ? v : {};
var serie = (s) => JSON.stringify({ v: 1, dias: s.dias.map((d) => d.map(({ entrada, salida, descanso, parte }) => ({ entrada, salida, descanso, parte }))), noche: s.noche });
function leer(crudo2) {
  let x;
  try {
    x = objeto(JSON.parse(crudo2 ?? "null"));
  } catch {
    apuntar(new Error("lo guardado no es JSON"));
    return null;
  }
  if (x.v !== 1 || !Array.isArray(x.dias) || x.dias.length !== DIAS) return null;
  const n = objeto(x.noche), dias = x.dias.map((d) => {
    const l = (Array.isArray(d) ? d : []).slice(0, TOPES.turnos).map((y) => {
      const t = objeto(y);
      return turnoNuevo({ entrada: hora2(t.entrada), salida: hora2(t.salida), descanso: typeof t.descanso === "string" ? t.descanso.slice(0, 6) : "0", parte: t.parte === "dia" || t.parte === "noche" ? t.parte : null });
    });
    return l.length ? l : [turnoNuevo()];
  });
  return { dias, noche: { va: n.va === true, desde: hora2(n.desde), hasta: hora2(n.hasta) } };
}
var crudo = () => {
  try {
    return localStorage.getItem(LLAVE);
  } catch {
    return null;
  }
};
var guardada = () => leer(crudo());
var hayAlgo = (s) => !!s?.dias.some((d) => d.some(tieneAlgo));
function guardar(s) {
  const x = serie(s);
  try {
    localStorage.setItem(LLAVE, x);
    return localStorage.getItem(LLAVE) === x;
  } catch {
    return false;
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
var otraSemana = (s) => semanaNueva(s.noche);

// contenido/motores/horas-trabajadas/motor.ts
var motor = {
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones, cuenta2 = contar(o.semana), no = queImpide(cuenta2);
    if (no) fallar(no);
    return { cuenta: cuenta2, texto: resumen(cuenta2, o) };
  }, "no_se_pudo")
};
export {
  DIA,
  DIAS,
  LLAVE,
  TOPES,
  aMinutos,
  contar,
  crudo,
  decimal,
  deja,
  dia,
  diasDeAbajo,
  guardada,
  guardar,
  hayAlgo,
  hora,
  horas,
  leer,
  leerDescanso,
  lista,
  minutosDeNoche,
  motor,
  otraSemana,
  partes,
  pon,
  queImpide,
  relojDeDoce,
  repetir,
  resumen,
  sePuedeRepetir,
  semanaNueva,
  serie,
  tieneAlgo,
  titulo,
  turnoNuevo
};
