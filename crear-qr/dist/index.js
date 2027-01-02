var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// contenido/motores/crear-qr/numeros.ts
var numeros_exports = {};
__export(numeros_exports, {
  paisDe: () => paisDe,
  paises: () => paises,
  paraWhatsapp: () => paraWhatsapp
});
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from "libphonenumber-js/min";
function paraWhatsapp(escrito, pais, sinUno = false) {
  const limpio = escrito.normalize("NFKC").replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").trim().replace(/^tel:/i, "").replace(/^(?:https?:\/\/)?(?:wa\.me\/|(?:api|web)\.whatsapp\.com\/send\/?\?phone=)\+?(\d+)(?:[/?&#].*)?$/i, "+$1");
  if (/\p{L}/u.test(limpio)) return null;
  const cifras = limpio.replace(/[^\d+]/g, "").replace(/^00/, "+"), p0 = leer(cifras, pais);
  const mx = (cifras.startsWith("+") ? /^\+521?(\d{10})$/ : pais === "MX" ? /^(?:52)?(?:044|045|01|1)?(\d{10})$/ : /^$/).exec(cifras)?.[1];
  if (pais !== "MX" && /^521?\d{10}$/.test(cifras) && !p0?.isValid()) return paraWhatsapp("+" + cifras, pais, sinUno);
  const p = mx ? leer("+52" + mx, "MX") : p0;
  if (!p?.isValid()) {
    const q = [leer(cifras.replace(/^0+/, ""), pais), ...p ? [leer(`+${p.countryCallingCode}${p.nationalNumber.replace(/^0+/, "")}`, pais)] : [], .../^\d{12,15}$/.test(cifras) ? [leer("+" + cifras, pais)] : []].find((x) => x?.isValid());
    if (q) return cierra(q, sinUno);
  }
  return cierra(p, sinUno);
}
function cierra(p, sinUno) {
  if (!p || !p.isPossible()) return null;
  const cod = p.countryCallingCode;
  let nac = p.nationalNumber, visible2 = p.formatInternational();
  if (cod === "54" && nac.length === 10) {
    nac = "9" + nac;
    visible2 = leer("+54" + nac, "AR")?.formatInternational() ?? `+54 ${nac}`;
  }
  if (cod === "52" && nac.length === 10 && !sinUno) {
    nac = "1" + nac;
    visible2 = visible2.replace(/^\+52 /, "+52 1 ");
  }
  return { digitos: cod + nac, visible: visible2, pais: p.country, seguro: p.isValid() };
}
function paises(lang) {
  const n = new Intl.DisplayNames(lang, { type: "region", fallback: "none" });
  return getCountries().flatMap((id) => {
    const nombre = n.of(id);
    return nombre ? [{ id, nombre, codigo: getCountryCallingCode(id) }] : [];
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
}
function paisDe(lang) {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "", region = (navigator.language ?? "").match(/-([A-Z]{2})\b/)?.[1];
  const p = /^America\/Argentina\//.test(zona) ? "AR" : HORA[zona.split("/").at(-1) ?? ""] ?? region;
  return p && getCountries().includes(p) ? p : lang.startsWith("es") ? "CO" : "US";
}
var leer, HORA;
var init_numeros = __esm({
  "contenido/motores/crear-qr/numeros.ts"() {
    "use strict";
    leer = (s, pais) => parsePhoneNumberFromString(s, { defaultCountry: pais, extract: false });
    HORA = {
      Bogota: "CO",
      Mexico_City: "MX",
      Monterrey: "MX",
      Tijuana: "MX",
      Cancun: "MX",
      Merida: "MX",
      Chihuahua: "MX",
      Ciudad_Juarez: "MX",
      Hermosillo: "MX",
      Mazatlan: "MX",
      Matamoros: "MX",
      Bahia_Banderas: "MX",
      Lima: "PE",
      Santiago: "CL",
      Punta_Arenas: "CL",
      Guayaquil: "EC",
      Caracas: "VE",
      La_Paz: "BO",
      Asuncion: "PY",
      Montevideo: "UY",
      Panama: "PA",
      Costa_Rica: "CR",
      Guatemala: "GT",
      El_Salvador: "SV",
      Tegucigalpa: "HN",
      Managua: "NI",
      Santo_Domingo: "DO",
      Puerto_Rico: "PR",
      Havana: "CU",
      Sao_Paulo: "BR",
      Fortaleza: "BR",
      Recife: "BR",
      Bahia: "BR",
      Manaus: "BR",
      Madrid: "ES",
      Canary: "ES",
      London: "GB",
      Buenos_Aires: "AR",
      New_York: "US",
      Chicago: "US",
      Denver: "US",
      Los_Angeles: "US",
      Phoenix: "US"
    };
  }
});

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

// contenido/motores/crear-qr/dato.ts
var CORREO = /^[^\s@/:,;]+@(?:[^\s@/:.,;]+\.)+[^\s@/:.,;]{2,}$/;
var entero = (s) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => x.length > 1 ? x : "");
var visible = (s) => entero(s).replace(/[\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, "");
var lineas = (s) => entero(s).replace(/\r\n?/g, "\n");
var wifi = (s) => s.replace(/[\\;,:"]/g, "\\$&");
var tarjeta = (s) => s.trim().replace(/[\\;,]/g, "\\$&").replace(/\s*\n\s*/g, " ");
var enUrl = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
function enlace(s) {
  const u = visible(s).trim();
  if (!u) fallar("vacio");
  if (CORREO.test(u)) return { texto: "mailto:" + u, avisos: ["se_completo"] };
  if (/^(mailto|tel|sms|smsto|geo):\S/i.test(u)) return { texto: u.replace(/\s+/g, /^mailto/i.test(u) ? "%20" : ""), avisos: [] };
  if (/^[htps]+:\/\//i.test(u) && !/^https?:/i.test(u) || /\s\S*:\/\//.test(u)) fallar("enlace_malo");
  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(u) && !/^(https?|javascript|data|file|blob):/i.test(u)) return { texto: u, avisos: [] };
  const con = /^https?:\/\//i.test(u), todo = con ? u : "https://" + u.replace(/^\/+/, "");
  let r;
  try {
    r = new URL(todo);
  } catch (e) {
    return fallar("enlace_malo", e);
  }
  const sitio = /^https?:\/\/(?:[^/?#]*@)?([^/?#:]*)/i.exec(todo)?.[1] ?? "";
  if (!/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(r.hostname) && !/^\d+(\.\d+){3}$/.test(sitio)) fallar("enlace_malo");
  if (!con && (/^[^/?#]*@/.test(u) || /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(r.hostname))) fallar("enlace_malo");
  return { texto: /^[\x21-\x7e]+$/.test(todo) ? todo : r.href, avisos: con ? [] : ["se_completo"] };
}
function red(d) {
  const nombre = entero(d.red), clave = visible(d.clave), libre = d.seguridad === "nopass";
  if (!nombre.trim()) fallar("vacio");
  if (new TextEncoder().encode(nombre).length > 32) fallar("red_larga");
  if (!libre && !clave) fallar("falta_clave");
  if (d.seguridad === "WPA" && (clave.length < 8 || new TextEncoder().encode(clave).length > 63) && !/^[\da-f]{64}$/i.test(clave)) fallar("clave_corta");
  return {
    texto: `WIFI:T:${d.seguridad};S:${wifi(nombre)};${libre ? "" : `P:${wifi(clave)};`}${d.oculta ? "H:true;" : ""};`,
    avisos: [...nombre !== nombre.trim() || !libre && clave !== clave.trim() ? ["espacio"] : [], ...libre ? [] : ["clave_abierta"]]
  };
}
function contacto(d) {
  const nombre = tarjeta(entero(d.nombre)), correo = visible(d.correo).trim(), escrito = visible(d.telefono).normalize("NFKC").replace(/[\u2010-\u2015\u2212]/g, "-").trim(), tel = escrito.replace(/[^\d+*#]/g, "").replace(/(?!^)\+/g, ""), cifras = tel.replace(/\D/g, "").length;
  if (!nombre && !correo && !escrito) fallar("vacio");
  if (!nombre) fallar("falta_nombre");
  if (!escrito && !correo) fallar("falta_dato");
  if (escrito && (/[^\d\s()+.*#-]/.test(escrito) || cifras < 3 || cifras > 20)) fallar("telefono_malo");
  if (correo && !CORREO.test(correo)) fallar("correo_malo");
  return { texto: ["BEGIN:VCARD", "VERSION:3.0", `N:;${nombre};;;`, `FN:${nombre}`, ...tel ? [`TEL;TYPE=CELL:${tel}`] : [], ...correo ? [`EMAIL:${tarjeta(correo)}`] : [], "END:VCARD"].join("\r\n"), avisos: [] };
}
var cargarNumeros = () => Promise.resolve().then(() => (init_numeros(), numeros_exports));
async function whatsapp(d) {
  if (!/\d/.test(d.numero)) fallar(d.numero.trim() ? "numero_malo" : "vacio");
  const n = (await cargarNumeros()).paraWhatsapp(d.numero, d.pais, d.sinUno) ?? fallar("numero_malo"), mensaje = lineas(d.mensaje).trim();
  return { texto: `https://wa.me/${n.digitos}${mensaje ? `?text=${enUrl(mensaje)}` : ""}`, avisos: n.seguro ? [] : ["numero_raro"], numero: n.visible, pais: n.pais };
}
async function armarDato(d) {
  switch (d.tipo) {
    case "enlace":
      return enlace(d.url);
    case "texto": {
      const t = lineas(d.texto);
      return t.trim() ? { texto: t, avisos: [] } : fallar("vacio");
    }
    case "wifi":
      return red(d);
    case "contacto":
      return contacto(d);
    case "whatsapp":
      return whatsapp(d);
  }
}

// src/lib/kop/lienzo.ts
var lienzo = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
var soltarLienzo = (c) => {
  c.width = c.height = 0;
};
var aBlob = (c, tipo, calidad) => new Promise((ok, no) => c.toBlob((b) => b?.size ? ok(b) : no(new Fallo("imagen_grande")), tipo, calidad));
async function abrirImagen(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

// contenido/motores/crear-qr/dibujo.ts
var TOPE_BYTES = 1e3;
var MUCHO = 61;
var cargarQr = () => import("qrcode-generator").then((m) => m.default);
var cargarLector = () => import("jsqr").then((m) => m.default);
var precargar = async () => {
  await Promise.all([cargarQr(), cargarLector()]);
};
var bytesDe = (s) => new TextEncoder().encode(s);
async function cuadrosDe(texto) {
  if (bytesDe(texto).length > TOPE_BYTES) fallar("texto_largo");
  const qr = await cargarQr(), hace = (nivel) => {
    const q2 = qr(0, nivel), antes = qr.stringToBytes;
    qr.stringToBytes = (s) => [...bytesDe(s)];
    try {
      q2.addData(texto, "Byte");
      q2.make();
    } finally {
      qr.stringToBytes = antes;
    }
    return q2;
  };
  let q = hace("M");
  const n = q.getModuleCount();
  for (const nivel of ["Q", "H"]) {
    const x = hace(nivel);
    if (x.getModuleCount() > n) break;
    q = x;
  }
  return { n, negro: (f, c) => q.isDark(f, c) };
}
var LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
function plano(n, e) {
  const lados = n + e.margen * 2, w = Math.max(e.tamano, lados * 4), px = Math.floor(w / lados), off = Math.floor((w - n * px) / 2), pie = e.pie.replace(/\s+/g, " ").trim();
  if (!pie) return { w, h: w, px, off, letra: 0, ancho: 0, y: 0, pie };
  const c = lienzo(1, 1), x = c.getContext("2d"), cabe = w - Math.max(off, w * 0.05) * 2;
  let letra = Math.round(w * 0.085);
  x.font = `600 ${letra}px ${LETRA}`;
  const mide = x.measureText(pie).width;
  if (mide > cabe) letra = Math.max(1, Math.floor(letra * cabe / mide));
  x.font = `600 ${letra}px ${LETRA}`;
  const ancho = Math.min(cabe, x.measureText(pie).width), y = off + n * px + Math.max(off, px * 4) * 0.5 + Math.max(off, letra) * 0.5;
  soltarLienzo(c);
  return { w, h: Math.round(y + letra * 1.1 + Math.max(off * 0.7, letra * 0.6)), px, off, letra, ancho, y: Math.round(y + letra * 0.85), pie };
}
function tramos(q, f) {
  for (let i = 0; i < q.n; i++) for (let j = 0; j < q.n; j++) {
    const d = j;
    while (j < q.n && q.negro(i, j)) j++;
    if (j > d) f(i, d, j - d);
  }
}
async function enPng(q, e) {
  const p = plano(q.n, e), c = lienzo(p.w, p.h);
  try {
    const x = c.getContext("2d") ?? fallar("no_se_pudo");
    x.fillStyle = e.fondo;
    x.fillRect(0, 0, p.w, p.h);
    x.fillStyle = e.color;
    tramos(q, (f, d, k) => x.fillRect(p.off + d * p.px, p.off + f * p.px, k * p.px, p.px));
    if (p.pie) {
      x.font = `600 ${p.letra}px ${LETRA}`;
      x.textAlign = "center";
      x.fillText(p.pie, p.w / 2, p.y, p.ancho + 1);
    }
    return { blob: await aBlob(c, "image/png"), w: p.w, h: p.h };
  } finally {
    soltarLienzo(c);
  }
}
var xml = (s) => s.replace(/[\u0000-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function enSvg(q, e) {
  const p = plano(q.n, e);
  let d = "";
  tramos(q, (f, c, k) => {
    d += `M${p.off + c * p.px} ${p.off + f * p.px}h${k * p.px}v${p.px}h-${k * p.px}z`;
  });
  const pie = p.pie ? `<text x="${p.w / 2}" y="${p.y}" fill="${e.color}" font-family="${xml(LETRA).replace(/&quot;/g, "'")}" font-size="${p.letra}" font-weight="600" text-anchor="middle" textLength="${Math.round(p.ancho)}" lengthAdjust="spacingAndGlyphs">${xml(p.pie)}</text>` : "";
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}"><path fill="${e.fondo}" d="M0 0h${p.w}v${p.h}H0z"/><path fill="${e.color}" shape-rendering="crispEdges" d="${d}"/>${pie}</svg>`], { type: "image/svg+xml" });
}
async function dice(b, texto, n) {
  const leer2 = await cargarLector(), url = URL.createObjectURL(b), va = bytesDe(texto);
  try {
    const img = await abrirImagen(url), w = img.naturalWidth, h = img.naturalHeight;
    for (const k of [6, 4, 8, 3, 5]) {
      const a = Math.min(w, (n + 8) * k), c = lienzo(a, Math.round(h * a / w));
      try {
        const x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(img, 0, 0, c.width, c.height);
        const r = leer2(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" });
        if (r && r.binaryData.length === va.length && va.every((v, i) => v === r.binaryData[i])) return { bien: true, w, h };
      } finally {
        soltarLienzo(c);
      }
    }
    return { bien: false, w, h };
  } catch {
    return { bien: false, w: 0, h: 0 };
  } finally {
    URL.revokeObjectURL(url);
  }
}
var luz = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
function contraste(color, fondo) {
  const a = luz(color), b = luz(fondo);
  return { razon: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), alReves: a > b };
}

// contenido/motores/crear-qr/motor.ts
var ESTILO = { color: "#000000", fondo: "#ffffff", tamano: 1e3, margen: 4, pie: "" };
var CONTRASTE = [3, 4.5];
var motor = {
  precargar,
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones, a = await armarDato(o.dato), q = await cuadrosDe(a.texto), c = contraste(o.color, o.fondo), avisos = [...a.avisos];
    if (!(c.razon >= CONTRASTE[0])) fallar("sin_contraste");
    if (c.alReves) avisos.push("al_reves");
    else if (c.razon < CONTRASTE[1]) avisos.push("poco_contraste");
    if (o.margen < 4) avisos.push("margen");
    if (q.n >= MUCHO) avisos.push("mucho");
    const { blob, w, h } = await enPng(q, o), svg = enSvg(q, o);
    return { texto: a.texto, avisos, numero: a.numero, pais: a.pais, png: blob, svg, nombre: o.nombre, w, h, n: q.n, cm: Math.max(2, Math.ceil((q.n + o.margen * 2) * 0.05)) };
  }, "no_se_pudo"),
  armar: (h) => new File([h.png], h.nombre + ".png", { type: "image/png" }),
  /** Lee el PNG que se va a guardar y también el SVG: los dos tienen que decir lo que se escribió. */
  comprobar: async (salida, h) => {
    const p = await dice(salida, h.texto, h.n), s = p.bien && await dice(h.svg, h.texto, h.n);
    return { completa: p.bien && p.w === h.w && p.h === h.h && !!s && s.bien, miniatura: null };
  }
};
export {
  CONTRASTE,
  ESTILO,
  cargarNumeros,
  motor
};
