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

// contenido/motores/enlaces/carta.ts
var TOPE_MENSAJE = 1500;
var TOPE_NOMBRE = 60;
var TOPE_FOTOS = 3;
var ESTILOS = 4;
var TOPE_ENLACE = 24e3;
var LEE_LETRAS = 6e4;
var LEE_TEXTO = 65536;
var LEE_LADO = 640;
var cargar = () => import("fflate");
var precargarCarta = async () => {
  await cargar();
};
var letras = (s) => [...s].length;
var texto = (s) => s.replace(/\r\n?|[\u000b\u000c\u0085\u2028\u2029]/g, "\n").replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => x.length > 1 ? x : "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
var seVe = (s) => /[^\s\u00ad\u115f\u1160\u200b-\u200f\u202a-\u202e\u2060-\u2069\u2800\u3164\ufe0e\ufe0f\ufeff\uffa0]/.test(s);
var renglon = (s) => texto(s).replace(/\s+/g, " ");
var ID = "[\\w-]{4,80}";
var QUE = {
  "www.youtube.com": [new RegExp(`^/(watch|playlist|(shorts|live)/${ID})$`), "YouTube"],
  "music.youtube.com": [new RegExp(`^/(watch|playlist|browse/${ID})$`), "YouTube Music"],
  "youtu.be": [new RegExp(`^/${ID}$`), "YouTube"],
  "open.spotify.com": [/^\/(track|album|playlist|episode|artist)\/[a-zA-Z\d]{10,40}$/, "Spotify"],
  "spotify.link": [/^\/[a-zA-Z\d]{4,40}$/, "Spotify"],
  "music.apple.com": [/^\/[a-z]{2}\/(album|song|playlist|music-video)\/[\w.%~'()!*,&+-]{1,900}(\/[\w.-]{1,80})?$/, "Apple Music"]
};
var comoUrl = (s) => {
  try {
    return new URL(s);
  } catch {
    return null;
  }
};
function leerCancion(s) {
  const x = s.trim(), pega = /https?:\/\/[^\s<>"]+/i.exec(x)?.[0] ?? (/\s/.test(x) ? "" : "https://" + x), u = comoUrl(pega.replace(/[).,;!]+$/, "").replace(/\/embed\/([\w-]+)(\?|$)/, "/watch?v=$1&"));
  if (!u || u.username || u.password || u.port) return null;
  const host = /^((m\.)?youtube|(www\.)?youtube-nocookie)\.com$/.test(u.hostname) ? "www.youtube.com" : u.hostname.replace(/^(geo|embed)\.(?=music\.apple\.com$)/, ""), sitio = Object.hasOwn(QUE, host) ? QUE[host] : null, ruta = u.pathname.replace(/\/+$/, "").replace(/^\/(intl-[a-z-]+|embed|user\/[^/]+(?=\/playlist\/))(?=\/)/i, "");
  if (!sitio || !sitio[0].test(ruta)) return null;
  const q = [], toma = (k, re) => {
    const v = u.searchParams.get(k);
    if (v && re.test(v)) q.push(`${k}=${v}`);
    return !!v && re.test(v);
  };
  if (ruta === "/watch" && !toma("v", /^[\w-]{4,80}$/)) return null;
  if (ruta === "/playlist" && !toma("list", /^[\w-]{4,80}$/)) return null;
  if (/youtu/.test(host) && ruta !== "/playlist") toma("t", /^\d{1,6}s?$/);
  if (host === "music.apple.com") toma("i", /^\d{4,20}$/);
  return `https://${host}${ruta}${q.length ? "?" + q.join("&") : ""}`;
}
var appDe = (cancion) => QUE[comoUrl(cancion)?.hostname ?? ""]?.[1] ?? "";
function mirarBytes(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), es = (i, s) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (b[0] === 255 && b[1] === 216) {
    for (let i = 2; i + 9 < b.length; ) {
      if (b[i] !== 255) return null;
      const m = b[i + 1];
      if (m === 255) {
        i++;
        continue;
      }
      if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) return { tipo: "image/jpeg", h: v.getUint16(i + 5), w: v.getUint16(i + 7) };
      if (m === 218 || m === 217) return null;
      i += 2 + v.getUint16(i + 2);
    }
    return null;
  }
  if (b.length < 30 || !es(0, "RIFF") || !es(8, "WEBP")) return null;
  const tipo = "image/webp";
  if (es(12, "VP8 ")) return { tipo, w: v.getUint16(26, true) & 16383, h: v.getUint16(28, true) & 16383 };
  if (es(12, "VP8L")) {
    const n = v.getUint32(21, true);
    return { tipo, w: (n & 16383) + 1, h: (n >>> 14 & 16383) + 1 };
  }
  return es(12, "VP8X") ? { tipo, w: (v.getUint32(24, true) & 16777215) + 1, h: (v.getUint32(26, true) >>> 8) + 1 } : null;
}
var fotoBuena = (b) => {
  const m = mirarBytes(b);
  return !!m && m.w > 0 && m.h > 0 && m.w <= LEE_LADO && m.h <= LEE_LADO;
};
var comoBlob = (b) => new Blob([b], { type: mirarBytes(b)?.tipo ?? "image/jpeg" });
var tabla = null;
function suma(b) {
  tabla ?? (tabla = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1;
    return n >>> 0;
  }));
  let c = 4294967295;
  for (const x of b) c = tabla[(c ^ x) & 255] ^ c >>> 8;
  return ((c ^ 4294967295) >>> 0).toString(36);
}
function aLetras(b) {
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
var aBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
function revisar(d) {
  const c = { para: renglon(d.para), mensaje: texto(d.mensaje), de: renglon(d.de), cancion: "", estilo: d.estilo, fotos: [] };
  if (!seVe(c.mensaje)) fallar("falta_mensaje");
  if (!seVe(c.para)) c.para = "";
  if (!seVe(c.de)) c.de = "";
  if (letras(c.mensaje) > TOPE_MENSAJE) fallar("texto_largo");
  if (letras(c.para) > TOPE_NOMBRE || letras(c.de) > TOPE_NOMBRE) fallar("nombre_largo");
  if (d.cancion.trim()) c.cancion = leerCancion(d.cancion) ?? fallar("cancion_mala");
  return c;
}
async function escribirEnlace(base, c) {
  const { deflateSync } = await cargar(), json = JSON.stringify({ p: c.para || void 0, m: c.mensaje, d: c.de || void 0, c: c.cancion || void 0, e: c.estilo || void 0, f: c.fotos.length ? c.fotos.map((f) => f.length) : void 0 });
  const t = deflateSync(new TextEncoder().encode(json), { level: 9 }), b = new Uint8Array(2 + t.length + c.fotos.reduce((a, f) => a + f.length, 0));
  new DataView(b.buffer).setUint16(0, t.length);
  b.set(t, 2);
  let i = 2 + t.length;
  for (const f of c.fotos) {
    b.set(f, i);
    i += f.length;
  }
  const datos = aLetras(b);
  return `${base}#d1.${datos.length.toString(36)}.${suma(b)}.${datos}k`;
}
var esCarta = (hash) => /^#d\d+(\.|$)/.test(hash);
var DANADO = { codigo: "enlace_danado" };
async function leerEnlace(hash) {
  const v = /^#d(\d+)(?:\.|$)/.exec(hash)?.[1];
  if (v && v !== "1") return { codigo: "enlace_nuevo" };
  const m = /^#d1\.([\da-z]+)\.([\da-z]+)\.([\w-]*)/.exec(hash);
  if (!m) return { codigo: /^#d1(\.[\da-z]*){0,2}$/.test(hash) ? "enlace_cortado" : "enlace_danado" };
  const n = parseInt(m[1], 36);
  if (!(n > 0 && n <= LEE_LETRAS)) return DANADO;
  if (m[3].length < n) return { codigo: /^#d1\.[\da-z]+\.[\da-z]+\.[\w-]*$/.test(hash) ? "enlace_cortado" : "enlace_danado" };
  const { Inflate } = await cargar();
  try {
    const b = aBytes(m[3].slice(0, n));
    if (suma(b) !== m[2] || b.length < 3) return DANADO;
    const hasta = 2 + new DataView(b.buffer).getUint16(0);
    if (hasta > b.length) return DANADO;
    const trozos = [];
    let van = 0, fin = false;
    const abre2 = new Inflate((x, f2) => {
      van += x.length;
      if (van <= LEE_TEXTO) trozos.push(x.slice());
      if (f2) fin = true;
    });
    for (let i2 = 2; i2 < hasta; i2 += 64) {
      abre2.push(b.subarray(i2, Math.min(hasta, i2 + 64)), i2 + 64 >= hasta);
      if (van > LEE_TEXTO) return DANADO;
    }
    if (!fin) return DANADO;
    const junto = new Uint8Array(van);
    let k = 0;
    for (const x of trozos) {
      junto.set(x, k);
      k += x.length;
    }
    const j = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(junto));
    if (!j || typeof j !== "object") return DANADO;
    const { p = "", m: mensaje, d = "", c = "", e = 0, f = [] } = j;
    if (![p, mensaje, d, c].every((x) => typeof x === "string") || !Number.isInteger(e) || !Array.isArray(f) || f.length > TOPE_FOTOS) return DANADO;
    const carta = { para: renglon(p), mensaje: texto(mensaje), de: renglon(d), cancion: c, estilo: e >= 0 && e < ESTILOS ? e : 0, fotos: [] };
    if (!carta.mensaje || letras(carta.mensaje) > TOPE_MENSAJE || letras(carta.para) > TOPE_NOMBRE || letras(carta.de) > TOPE_NOMBRE || carta.cancion && leerCancion(carta.cancion) !== carta.cancion) return DANADO;
    let i = hasta;
    for (const t of f) {
      if (!Number.isInteger(t) || t <= 0 || i + t > b.length) return DANADO;
      const foto = b.slice(i, i += t);
      if (!fotoBuena(foto)) return DANADO;
      carta.fotos.push(foto);
    }
    return i === b.length ? { carta } : DANADO;
  } catch {
    return DANADO;
  }
}

// src/lib/kop/lienzo.ts
var TOPE = 16777216;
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
function pinta(x, w, h) {
  try {
    x.fillStyle = "#fff";
    x.fillRect(w - 1, h - 1, 1, 1);
    const bien = x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255;
    x.clearRect(w - 1, h - 1, 1, 1);
    return bien;
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}
async function abrirImagen(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

// src/lib/kop/convertir-imagen/convertir.ts
var letras2 = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
var esSvg = (f) => /svg/i.test(f.type) || /\.svg$/i.test(f.name);
async function entero(f, ini) {
  const v = (b, le, i = 0) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(i, le);
  if (letras2(ini, 0, 4) === "RIFF") return v(ini, true, 4) + 8 <= f.size;
  if (ini[0] === 137) return /IEND/.test(await f.slice(-64).text());
  if (letras2(ini, 4, 4) === "ftyp") {
    for (let o = 0; o + 8 <= f.size; ) {
      const n = v(new Uint8Array(await f.slice(o, o + 8).arrayBuffer()), false);
      if (n === 0 || n === 1) break;
      if (n < 8 || o + n > f.size) return false;
      o += n;
    }
  }
  if (ini[0] === 255 && ini[1] === 216) {
    const fin = new Uint8Array(await f.slice(-65536).arrayBuffer());
    for (let i = fin.length - 2; i >= 0; i--) if (fin[i] === 255 && fin[i + 1] === 217) return true;
    return false;
  }
  return true;
}
var conocida = (f, b) => letras2(b, 8, 4) === "WEBP" || b[0] === 137 || b[0] === 255 && b[1] === 216 || letras2(b, 0, 3) === "GIF" || letras2(b, 0, 2) === "BM" || letras2(b, 4, 4) === "ftyp" && /avi[fs]/.test(letras2(b, 8, 24)) || /\.(webp|avif|png|jpe?g|jfif|jpe|jif|gif|bmp)$/i.test(f.name);
async function prepararSvg(file, ancho) {
  const doc = new DOMParser().parseFromString(await file.text(), "image/svg+xml"), s = doc.documentElement;
  if (doc.querySelector("parsererror") || s.localName !== "svg") fallar("danado");
  const vb = (s.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
  const caja = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  const n = (x) => {
    const v = s.getAttribute(x);
    return v && !/%$/.test(v.trim()) ? parseFloat(v) || 0 : 0;
  };
  let W = n("width") || (caja ? vb[2] : 0) || 300, H = n("height") || (caja ? vb[3] : 0) || 150;
  if (caja && !(n("width") && n("height"))) {
    if (n("width")) H = W * vb[3] / vb[2];
    else if (n("height")) W = H * vb[2] / vb[3];
  }
  if (!caja) s.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const a = Math.min(ancho, Math.floor(Math.sqrt(TOPE * W / H))), w = Math.max(1, Math.round(a)), h = Math.max(1, Math.floor(a * H / W + 0.5));
  s.setAttribute("width", String(w));
  s.setAttribute("height", String(h));
  return { url: URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" })), w, h };
}
async function convertirImagen(file, { a = "jpg", calidad = 0.92, anchoSvg = 2e3, exacta = false, soloMirar = false } = {}) {
  if (!file.size) fallar("vacio");
  const ini = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const esJpg = ini[0] === 255 && ini[1] === 216 && ini[2] === 255;
  const jfif = /\.(jfif|jpe|jif)$/i.test(file.name);
  if (jfif && a === "jpg" && !esJpg) fallar("no_es_jpg");
  if (!esSvg(file) && !await entero(file, ini)) fallar("danado");
  const tal = esJpg && a === "jpg" && (jfif || exacta);
  let url = "", w = 0, h = 0;
  if (esSvg(file)) ({ url, w, h } = await prepararSvg(file, anchoSvg));
  else url = URL.createObjectURL(file);
  let c = null;
  try {
    let img;
    try {
      img = await abrirImagen(url);
    } catch (e_) {
      apuntar(e_);
      throw new Fallo(/avif/i.test(file.type + file.name) || /avi[fs]/.test(letras2(ini, 8, 24)) ? "avif_no_compatible" : esSvg(file) || conocida(file, ini) ? "danado" : "no_compatible");
    }
    w || (w = img.naturalWidth);
    h || (h = img.naturalHeight);
    if (!w || !h) fallar("danado");
    if (soloMirar) return { blob: file, w, h };
    if (tal) return { blob: new Blob([file], { type: "image/jpeg" }), w, h, identico: true };
    if (w * h > TOPE * 4) fallar("imagen_grande");
    c = lienzo(w, h);
    const x = c.getContext("2d");
    if (!x || w * h > TOPE && !pinta(x, w, h)) throw new Fallo("imagen_grande");
    if (a === "jpg") {
      x.fillStyle = "#fff";
      x.fillRect(0, 0, w, h);
    }
    x.drawImage(img, 0, 0, w, h);
    return { blob: await aBlob(c, a === "jpg" ? "image/jpeg" : "image/png", calidad), w, h };
  } finally {
    URL.revokeObjectURL(url);
    if (c) soltarLienzo(c);
  }
}

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");
var ASCII = (b, i, n) => LATIN.decode(b.subarray(i, i + n));
function cajas(b, ini, fin) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const r = [];
  let p = ini;
  while (p + 8 <= fin) {
    let tam = v.getUint32(p);
    const tipo = ASCII(b, p + 4, 4);
    let cab = 8;
    if (tam === 1) {
      if (p + 16 > fin) break;
      const alto = v.getUint32(p + 8);
      if (alto) break;
      tam = v.getUint32(p + 12);
      cab = 16;
    } else if (tam === 0) tam = fin - p;
    if (tam < cab || p + tam > fin) break;
    r.push({ tipo, ini: p + cab, fin: p + tam });
    p += tam;
  }
  return r;
}
function entero2(v, p, n) {
  if (n === 0) return 0;
  if (n === 1) return v.getUint8(p);
  if (n === 2) return v.getUint16(p);
  if (n === 4) return v.getUint32(p);
  if (n === 8) return v.getUint32(p) * 4294967296 + v.getUint32(p + 4);
  throw new Error("entero");
}
function ubicarExif(meta) {
  const v = new DataView(meta.buffer, meta.byteOffset, meta.byteLength);
  const hijas = cajas(meta, 4, meta.length);
  const iinf = hijas.find((c) => c.tipo === "iinf");
  const iloc = hijas.find((c) => c.tipo === "iloc");
  if (!iinf || !iloc) return null;
  let idExif = -1;
  {
    const ver2 = v.getUint8(iinf.ini);
    const ini = iinf.ini + 4 + (ver2 === 0 ? 2 : 4);
    for (const c of cajas(meta, ini, iinf.fin)) {
      if (c.tipo !== "infe") continue;
      const vi = v.getUint8(c.ini);
      if (vi < 2) continue;
      let p2 = c.ini + 4;
      const id = vi === 2 ? v.getUint16(p2) : v.getUint32(p2);
      p2 += vi === 2 ? 2 : 4;
      p2 += 2;
      if (ASCII(meta, p2, 4) === "Exif") {
        idExif = id;
        break;
      }
    }
  }
  if (idExif < 0) return null;
  const ver = v.getUint8(iloc.ini);
  let p = iloc.ini + 4;
  const a = v.getUint8(p), c2 = v.getUint8(p + 1);
  const tOff = a >> 4, tLar = a & 15, tBase = c2 >> 4, tInd = ver === 1 || ver === 2 ? c2 & 15 : 0;
  p += 2;
  const cuantos = ver < 2 ? v.getUint16(p) : v.getUint32(p);
  p += ver < 2 ? 2 : 4;
  for (let i = 0; i < cuantos && p < iloc.fin; i++) {
    const id = ver < 2 ? v.getUint16(p) : v.getUint32(p);
    p += ver < 2 ? 2 : 4;
    let metodo = 0;
    if (ver === 1 || ver === 2) {
      metodo = v.getUint16(p) & 15;
      p += 2;
    }
    p += 2;
    const base = entero2(v, p, tBase);
    p += tBase;
    const tramos = v.getUint16(p);
    p += 2;
    let ini = -1, largo = 0;
    for (let k = 0; k < tramos; k++) {
      p += tInd;
      const off = entero2(v, p, tOff);
      p += tOff;
      const lar = entero2(v, p, tLar);
      p += tLar;
      if (k === 0) {
        ini = base + off;
        largo = lar;
      } else if (id === idExif) return null;
    }
    if (id !== idExif) continue;
    if (ini < 0 || largo < 12 || largo > 4 * 1024 * 1024) return null;
    if (metodo === 1) {
      const idat = hijas.find((x) => x.tipo === "idat");
      if (!idat || idat.ini + ini + largo > idat.fin) return null;
      return { ini, largo, enIdat: meta.subarray(idat.ini + ini, idat.ini + ini + largo) };
    }
    if (metodo !== 0) return null;
    return { ini, largo, enIdat: null };
  }
  return null;
}
function tiffDelItem(item) {
  if (item.length < 12) return null;
  const salto = new DataView(item.buffer, item.byteOffset, item.byteLength).getUint32(0);
  const ini = 4 + salto;
  if (ini + 8 > item.length) return null;
  const t = item.subarray(ini);
  return esTiff(t) ? t : null;
}
var esTiff = (t) => t.length >= 8 && (t[0] === 73 && t[1] === 73 && t[2] === 42 && t[3] === 0 || t[0] === 77 && t[1] === 77 && t[2] === 0 && t[3] === 42);
function marcaHeif(cabecera) {
  if (cabecera.length < 12 || ASCII(cabecera, 4, 4) !== "ftyp") return null;
  const tam = Math.min(new DataView(cabecera.buffer, cabecera.byteOffset, cabecera.byteLength).getUint32(0), cabecera.length);
  const marcas = [ASCII(cabecera, 8, 4)];
  for (let p = 16; p + 4 <= tam; p += 4) marcas.push(ASCII(cabecera, p, 4));
  if (marcas.some((m) => /^(heic|heix|heim|heis|hevc|hevx|hevm|hevs)$/.test(m))) return "heic";
  if (marcas.some((m) => m === "avif" || m === "avis")) return "avif";
  if (marcas.some((m) => m === "mif1" || m === "msf1")) return "heic";
  return null;
}
async function exifDeHeif(archivo) {
  try {
    const leer2 = async (ini, fin) => new Uint8Array(await archivo.slice(ini, fin).arrayBuffer());
    let p = 0;
    for (let vueltas = 0; vueltas < 16 && p + 8 <= archivo.size; vueltas++) {
      const cab = await leer2(p, p + 16);
      const v = new DataView(cab.buffer);
      let tam = v.getUint32(0), ccab = 8;
      const tipo = ASCII(cab, 4, 4);
      if (tam === 1) {
        if (v.getUint32(8)) return null;
        tam = v.getUint32(12);
        ccab = 16;
      } else if (tam === 0) tam = archivo.size - p;
      if (tam < ccab) return null;
      if (tipo === "meta") {
        if (tam > 8 * 1024 * 1024) return null;
        const meta = await leer2(p + ccab, p + tam);
        const u = ubicarExif(meta);
        if (!u) return null;
        const item = u.enIdat ?? await leer2(u.ini, u.ini + u.largo);
        if (item.length !== u.largo) return null;
        return tiffDelItem(item);
      }
      p += tam;
    }
    return null;
  } catch (e_) {
    apuntar(e_);
    return null;
  }
}
var EXIF_ID = [69, 120, 105, 102, 0, 0];
function segmentosJpeg(b) {
  if (b.length < 4 || b[0] !== 255 || b[1] !== 216) return null;
  const segmentos = [];
  let p = 2;
  for (; ; ) {
    if (p + 4 > b.length) return { segmentos, finCabecera: p, completo: false };
    if (b[p] !== 255) return null;
    const marca = b[p + 1];
    if (marca === 255) {
      p++;
      continue;
    }
    if (marca === 218 || marca === 217) return { segmentos, finCabecera: p, completo: true };
    const largo = b[p + 2] << 8 | b[p + 3];
    if (largo < 2) return null;
    if (p + 2 + largo > b.length) return { segmentos, finCabecera: p, completo: false };
    segmentos.push({ marca, ini: p, fin: p + 2 + largo });
    p += 2 + largo;
  }
}
var esExif = (b, s) => s.marca === 225 && s.fin - s.ini >= 10 && EXIF_ID.every((x, i) => b[s.ini + 4 + i] === x);
function exifDeJpeg(cabecera) {
  const s = segmentosJpeg(cabecera);
  const e = s?.segmentos.find((x) => esExif(cabecera, x));
  if (!e) return null;
  const t = cabecera.subarray(e.ini + 10, e.fin);
  return esTiff(t) ? t : null;
}
function medidasJpeg(cabecera) {
  const s = segmentosJpeg(cabecera);
  if (!s) return null;
  for (const x of s.segmentos) {
    if (x.marca >= 192 && x.marca <= 207 && x.marca !== 196 && x.marca !== 200 && x.marca !== 204) {
      return { alto: cabecera[x.ini + 5] << 8 | cabecera[x.ini + 6], ancho: cabecera[x.ini + 7] << 8 | cabecera[x.ini + 8] };
    }
  }
  return null;
}

// src/lib/kop/heic/convertir.ts
var CALIDAD = 0.92;
var heicTo = null;
var cargarHeicTo = () => heicTo || (heicTo = import("heic-to").then((m) => m.heicTo).catch((e) => {
  heicTo = null;
  throw e;
}));
var heic2any = null;
var cargarHeic2any = () => heic2any || (heic2any = import("heic2any").then((m) => m.default).catch((e) => {
  heic2any = null;
  throw e;
}));
var leer = async (b, ini, fin) => new Uint8Array(await b.slice(ini, fin).arrayBuffer());
async function cabeceraJpeg(b) {
  for (const n of [64 * 1024, 1024 * 1024, 8 * 1024 * 1024]) {
    const cab = await leer(b, 0, Math.min(n, b.size));
    const s = segmentosJpeg(cab);
    if (!s) return null;
    if (s.completo) return cab.subarray(0, s.finCabecera + 4);
    if (n >= b.size) return null;
  }
  return null;
}
async function aImagen(bmp, fondoBlanco, a) {
  const ancho = bmp.width, alto = bmp.height;
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  try {
    const directo = !fondoBlanco && a === "jpg" ? c.getContext("bitmaprenderer") : null;
    if (directo) directo.transferFromImageBitmap(bmp);
    else {
      const x = c.getContext("2d");
      if (!x) return null;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, ancho, alto);
      x.drawImage(bmp, 0, 0);
    }
    const blob = await new Promise((ok) => a === "png" ? c.toBlob(ok, "image/png") : c.toBlob(ok, "image/jpeg", CALIDAD));
    return blob && blob.size > 0 ? { blob, ancho, alto } : null;
  } finally {
    bmp.close?.();
    c.width = c.height = 0;
  }
}
var nombreNuevo = (n, a) => (n.replace(/\.[^.\\/]+$/, "") || "foto") + "." + a;
var CABECERA_PNG = 33;
var medidasPng = (b) => b.length >= CABECERA_PNG && b[0] === 137 && b[1] === 80 ? { ancho: new DataView(b.buffer, b.byteOffset).getUint32(16), alto: new DataView(b.buffer, b.byteOffset).getUint32(20) } : null;
async function convertir(archivo, a = "jpg") {
  try {
    const cab = await leer(archivo, 0, 64);
    const fecha = archivo.lastModified || Date.now();
    const esJpeg = cab[0] === 255 && cab[1] === 216 && cab[2] === 255;
    if (esJpeg && a === "jpg") {
      const cabecera2 = await cabeceraJpeg(archivo);
      const m = cabecera2 && medidasJpeg(cabecera2);
      if (!cabecera2 || !m) return { ok: false, codigo: "no_se_pudo" };
      return { ok: true, base: archivo, cabecera: cabecera2, tiff: exifDeJpeg(cabecera2), ancho: m.ancho, alto: m.alto, yaEraJpg: true, a, via: "igual", comprobable: true, nombre: /\.jpe?g$/i.test(archivo.name) ? archivo.name : nombreNuevo(archivo.name, a), fecha };
    }
    const heif = marcaHeif(cab) || (/\.(heic|heif)$/i.test(archivo.name) ? "heic" : null);
    const otra = !heif && (esJpeg || /^image\//.test(archivo.type) || /\.(png|webp|gif|bmp|avif|tiff?)$/i.test(archivo.name));
    if (!heif && !otra) return { ok: false, codigo: "no_compatible" };
    let jpg = null;
    let comprobable = true;
    let via = "libheif";
    if (heif) {
      try {
        const f = await cargarHeicTo();
        jpg = await aImagen(await f({ blob: archivo, type: "bitmap" }), false, a);
      } catch (e_) {
        apuntar(e_);
        jpg = null;
      }
    }
    if (!jpg) {
      try {
        via = "navegador";
        jpg = await aImagen(await createImageBitmap(archivo), !heif && a === "jpg", a);
      } catch (e_) {
        apuntar(e_);
        jpg = null;
      }
    }
    if (!jpg && heif) {
      try {
        const f = await cargarHeic2any();
        const r = await f({ blob: archivo, toType: a === "png" ? "image/png" : "image/jpeg", quality: CALIDAD });
        const blob = Array.isArray(r) ? r[0] : r;
        const cab2 = await leer(blob, 0, 64 * 1024), m = a === "png" ? medidasPng(cab2) : medidasJpeg(cab2);
        if (m) {
          jpg = { blob, ...m };
          comprobable = false;
          via = "heic2any";
        }
      } catch (e_) {
        apuntar(e_);
        jpg = null;
      }
    }
    if (!jpg) return { ok: false, codigo: heif ? "no_se_pudo" : "no_compatible" };
    const cabecera = a === "png" ? await leer(jpg.blob, 0, CABECERA_PNG) : await cabeceraJpeg(jpg.blob);
    if (!cabecera) return { ok: false, codigo: "no_se_pudo" };
    const tiff = heif ? await exifDeHeif(archivo) : esJpeg ? exifDeJpeg(await cabeceraJpeg(archivo) ?? new Uint8Array()) : null;
    return { ok: true, base: jpg.blob, cabecera, tiff, ancho: jpg.ancho, alto: jpg.alto, yaEraJpg: false, a, via, comprobable, nombre: nombreNuevo(archivo.name, a), fecha };
  } catch (e_) {
    apuntar(e_);
    return { ok: false, codigo: "no_se_pudo" };
  }
}
var CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});

// src/lib/kop/fotos.ts
var lz = (w, h) => {
  w = Math.round(w);
  h = Math.round(h);
  return w < 1 || h < 1 || w * h > TOPE ? fallar("imagen_grande") : lienzo(w, h);
};
var suelta = (...cs) => cs.forEach((c) => c && soltarLienzo(c));
var cx = (c, o) => {
  const x = c.getContext("2d", o);
  if (!x) throw new Fallo("imagen_grande");
  x.imageSmoothingQuality = "high";
  return x;
};
function cabe(w, h, max = 1) {
  const e = Math.min(max, 1, Math.sqrt(TOPE / (w * h)));
  return e === 1 ? { w, h, e } : { w: Math.max(1, Math.floor(w * e)), h: Math.max(1, Math.floor(h * e)), e };
}
var listas = /* @__PURE__ */ new WeakMap();
async function blobDe(f) {
  const ya = listas.get(f);
  if (ya) return ya;
  if (!f.size) fallar("vacio");
  let b = f;
  if (marcaHeif(new Uint8Array(await f.slice(0, 64).arrayBuffer())) === "heic") {
    const r = await convertir(f);
    b = r.ok ? r.base : fallar("danado");
  } else if (/svg/i.test(f.type) || /\.svg$/i.test(f.name)) b = (await convertirImagen(f, { a: "png", anchoSvg: 1600 })).blob;
  else await convertirImagen(f, { a: "png", soloMirar: true });
  listas.set(f, b);
  return b;
}
async function abrir(f) {
  const b = await blobDe(f), u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u), w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) fallar("danado");
    return { img, w, h, f, real: { w, h } };
  } catch (e) {
    throw e instanceof Fallo ? e : new Fallo("danado", e);
  } finally {
    setTimeout(() => URL.revokeObjectURL(u), 0);
  }
}
async function abrirReducida(f, lado = 2400) {
  const a = await abrir(f), m = cabe(a.w, a.h, lado / Math.max(a.w, a.h)), c = lz(m.w, m.h);
  cx(c).drawImage(a.img, 0, 0, c.width, c.height);
  return { img: c, w: c.width, h: c.height, f, real: a.real };
}

// contenido/motores/enlaces/fotos.ts
var PASOS = [[320, 0.6], [320, 0.5], [320, 0.4], [280, 0.4], [240, 0.4], [200, 0.4], [160, 0.4]];
var chicas = /* @__PURE__ */ new WeakMap();
var soltarChicas = () => {
  chicas = /* @__PURE__ */ new WeakMap();
};
function chicaDe(f) {
  let p = chicas.get(f);
  if (!p) {
    p = (async () => {
      if (!f.size) fallar("danado");
      const a = await abrirReducida(f, PASOS[0][0]), c = lz(a.w, a.h), x = cx(c);
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(a.img, 0, 0);
      suelta(a.img);
      return { c, ya: /* @__PURE__ */ new Map() };
    })();
    chicas.set(f, p);
    p.catch(() => chicas.delete(f));
  }
  return p;
}
function pelar(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), deja = [b.subarray(0, 2)];
  for (let i = 2; i + 4 < b.length && b[i] === 255; ) {
    if (b[i + 1] === 218) {
      deja.push(b.subarray(i));
      return new Uint8Array(deja.flatMap((x) => [...x]));
    }
    const j = i + 2 + v.getUint16(i + 2);
    if (b[i + 1] < 225 || b[i + 1] > 239) deja.push(b.subarray(i, j));
    i = j;
  }
  return b;
}
async function enPaso(f, i) {
  const { c, ya } = await chicaDe(f), [lado, q] = PASOS[i];
  let b = ya.get(i);
  if (!b) {
    const e = Math.min(1, lado / Math.max(c.width, c.height)), d = lz(Math.max(1, c.width * e), Math.max(1, c.height * e));
    try {
      cx(d).drawImage(c, 0, 0, d.width, d.height);
      const s = await aBlob(d, "image/jpeg", q);
      if (s.type !== "image/jpeg") fallar("no_se_pudo");
      ya.set(i, b = pelar(new Uint8Array(await s.arrayBuffer())));
    } finally {
      suelta(d);
    }
  }
  return b;
}
async function conFotos(base, c, fotos) {
  if (fotos.length > TOPE_FOTOS) fallar("cantidad");
  for (let i = 0; i < (fotos.length ? PASOS.length : 1); i++) {
    const carta = { ...c, fotos: [] };
    for (const f of fotos) carta.fotos.push(await enPaso(f, i));
    const url = await escribirEnlace(base, carta);
    if (url.length <= TOPE_ENLACE) return { url, carta };
  }
  return fallar("no_cabe");
}
async function abre(b) {
  const u = URL.createObjectURL(comoBlob(b));
  try {
    return (await abrirImagen(u)).naturalWidth > 0;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(u);
  }
}

// contenido/motores/enlaces/qr.ts
var TOPE_QR = 800;
var cargarQr = () => import("qrcode-generator").then((m) => m.default);
var cargarLector = () => import("jsqr").then((m) => m.default);
var precargarQr = async () => {
  await Promise.all([cargarQr(), cargarLector()]);
};
async function hacerQr(url) {
  if (url.length > TOPE_QR) return null;
  const q = (await cargarQr())(0, "M");
  q.addData(url, "Byte");
  q.make();
  const n = q.getModuleCount(), px = Math.max(8, Math.floor(1e3 / (n + 8))), c = lienzo((n + 8) * px, (n + 8) * px), x = c.getContext("2d");
  if (!x) return null;
  try {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#000";
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * px, (i + 4) * px, px, px);
    return await aBlob(c, "image/png");
  } finally {
    soltarLienzo(c);
  }
}
async function diceQr(b, url) {
  const leer2 = await cargarLector(), u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u);
    for (const lado of [1, 0.6]) {
      const c = lienzo(Math.round(img.naturalWidth * lado), Math.round(img.naturalHeight * lado)), x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return false;
      try {
        x.drawImage(img, 0, 0, c.width, c.height);
        if (leer2(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data === url) return true;
      } finally {
        soltarLienzo(c);
      }
    }
    return false;
  } finally {
    URL.revokeObjectURL(u);
  }
}

// contenido/motores/enlaces/utm.ts
var TOPE_CREADORES = 200;
var TOPE_ENLACES = 1e3;
var ETIQUETAS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
var visible = (s) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => x.length > 1 ? x : "").replace(/[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufe0e\ufe0f\u20e3\ufeff]/g, "");
var SUELTAS = { \u00DF: "ss", \u00F8: "o", \u00E6: "ae", \u0153: "oe", \u0142: "l", \u0111: "d", \u00F0: "d", \u00FE: "th", \u0131: "i" };
var NO = /[^\p{L}\p{N}\p{M}._-]+/gu;
var MEDIO = / (?:[-_]+ )*/g;
function limpiar(s) {
  const x = visible(s).normalize("NFKD").toLowerCase().replace(/[ßøæœłđðþı]/g, (c) => SUELTAS[c]).replace(/([a-z])[\u0300-\u036f]+/g, "$1").normalize("NFC").replace(NO, " ").trim().replace(MEDIO, "_");
  return /[\p{L}\p{N}]/u.test(x) ? x : "";
}
var sinOrillas = (s) => limpiar(s).replace(/^[._-]+|[._-]+$/g, "");
var comoUrl2 = (s) => {
  try {
    return new URL(s);
  } catch {
    return null;
  }
};
function leerPagina(s) {
  const x = visible(s).trim().replace(/^[<"'«“]+|[>"'»”]+$/g, "");
  if (!x) fallar("falta_pagina");
  const con = /^https?:\/\//i.test(x);
  if (!con && /^[a-z]*:?\/\//i.test(x) && !x.startsWith("//") || /\s\S*:\/\//.test(x)) fallar("pagina_mala");
  const u = comoUrl2(con ? x : "https://" + x.replace(/^\/+/, ""));
  if (!u || u.username || u.password || /^[^/?#]*@/.test(x) || !/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(u.hostname) || !con && /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(u.hostname)) return fallar("pagina_mala");
  return { u, completada: !con };
}
var clave = (p) => {
  const k = p.split("=")[0].replace(/\+/g, " ");
  try {
    return decodeURIComponent(k);
  } catch {
    return k;
  }
};
var esNuestra = (p) => ETIQUETAS.includes(clave(p).toLowerCase());
var partes = (u) => u.search.slice(1).split("&").filter(Boolean);
function conEtiquetas(u, v) {
  return `${u.origin}${u.pathname}?${[...partes(u).filter((p) => !esNuestra(p)), ...ETIQUETAS.map((k, i) => `${k}=${encodeURIComponent(v[i])}`)].join("&")}${u.hash}`;
}
var AJENA = /(^|\.)(instagram\.com|tiktok\.com|facebook\.com|fb\.com|m\.me|youtube\.com|youtu\.be|wa\.me|whatsapp\.com|t\.me|threads\.(net|com)|twitter\.com|x\.com|pinterest\.com)\.?$/;
var PERFIL = /^(?:https?:\/\/)?(?:[a-z]{1,3}\.)?(?:(?:instagram|tiktok|youtube|facebook|threads|x|twitter|linkedin)\.(?:com|net)|twitch\.tv|pinterest\.[a-z.]{2,6})\/([^?#]*)/i;
var NO_ES = /^(p|t|i|v|reels?|tv|live|explore|watch|shorts|embed|clips?|share|photos?|photo\.php|story\.php|permalink\.php|profile\.php|playlist|results|search|hashtag|tag|highlights|groups|events|feed|posts|pin|home|music|discover|marketplace)$/i;
function usuarioDe(s) {
  if (/^(?:https?:\/\/)?(?:v[mt]\.tiktok\.com|youtu\.be|fb\.watch|pin\.it)(?:\/|$)/i.test(s)) return null;
  const m = PERFIL.exec(s);
  if (!m) return /^https?:\/\//i.test(s) ? s.replace(/^https?:\/\/(?:www\.)?|[?#].*$/gi, "") : s;
  const [a = "", b = ""] = m[1].split("/").filter(Boolean);
  const x = /^(c|user|channel|stories|_u|people|in|company)$/i.test(a) ? b : a;
  if (!x || NO_ES.test(x)) return null;
  try {
    return decodeURIComponent(x);
  } catch {
    return x;
  }
}
var celdas = (s) => s.replace(/(^|[\t\n])"((?:[^"]|"")*)"(?=[\t\n]|$)/g, (_, a, x) => a + x.replace(/""/g, '"').replace(/\s+/g, " "));
var sinVineta = (s) => s.replace(/^(?:[-–—•*·]|\d{1,3}[.)])\s+(?=\S)/, "");
function renglones(s) {
  const l = celdas(s.replace(/\r\n?/g, "\n")).split("\n").map((x) => {
    const c = x.split("	");
    return sinVineta(visible(c.find((y) => /\p{L}/u.test(y)) ?? c.find((y) => y.trim()) ?? "").trim());
  }).filter(Boolean);
  return l.length === 1 ? l[0].split(/[,;]/).map((x) => x.trim()).filter(Boolean) : l;
}
var RED = { ig: "instagram", insta: "instagram", fb: "facebook", yt: "youtube", tik_tok: "tiktok", wa: "whatsapp", whats_app: "whatsapp", mail: "email", "e-mail": "email", e_mail: "email", correo: "email", correo_electronico: "email" };
var medioDe = (red, pagada) => red === "whatsapp" ? "whatsapp" : /^(email|newsletter|boletin|mailing)([-_]|$)/.test(red) ? "email" : pagada ? "paid_social" : "social";
var esPersonal = (s) => /[^\s@]@[^\s@]+\.[^\s@]{2,}/.test(s) || /^[\d\s()+.-]+$/.test(s) && s.replace(/\D/g, "").length >= 7;
function leerCreadores(s) {
  const lista = renglones(s), repetidos = [], saltados = [], personales = [], quienes = [], ya = /* @__PURE__ */ new Set();
  for (const r of lista) {
    const x = usuarioDe(r), nombre = (x ?? "").replace(/^@+/, "").trim(), slug = limpiar(nombre);
    if (!slug) {
      saltados.push(r);
      continue;
    }
    if (ya.has(slug)) {
      repetidos.push(nombre);
      continue;
    }
    if (esPersonal(nombre)) personales.push(nombre);
    ya.add(slug);
    quienes.push({ nombre, slug });
  }
  return { quienes, repetidos, saltados, personales, escritos: lista.length };
}
function hacerUtm(d) {
  const { u, completada } = leerPagina(d.pagina), campana = sinOrillas(d.campana);
  if (!campana) fallar("falta_campana");
  if (!d.lugares.length) fallar("falta_lugar");
  const lugares = d.lugares.map((l) => {
    const escrita = sinOrillas(l.red), red = Object.hasOwn(RED, escrita) ? RED[escrita] : escrita, lugar = sinOrillas(l.lugar);
    if (!red || !lugar) fallar("falta_otro");
    return { ...l, red, slug: lugar, medio: l.tipo ?? medioDe(red, d.pagada) };
  });
  const { quienes, repetidos, saltados, personales, escritos } = leerCreadores(d.creadores);
  if (escritos && !quienes.length) fallar("creadores_malos");
  if (quienes.length > TOPE_CREADORES) fallar("muchos_creadores");
  if (quienes.length * lugares.length > TOPE_ENLACES) fallar("muchos_enlaces");
  const enlaces = [], urls = /* @__PURE__ */ new Set();
  for (const q of quienes.length ? quienes : [{ nombre: "", slug: "" }]) for (const l of lugares) {
    const v = [l.red, l.medio, campana, q.slug ? `${q.slug}_${l.slug}` : l.slug], url = conEtiquetas(u, v);
    if (urls.has(url)) {
      repetidos.push([q.nombre, l.nombreRed, l.lugar].filter(Boolean).join(" "));
      continue;
    }
    urls.add(url);
    enlaces.push({ creador: q.nombre, nombreRed: l.nombreRed.trim(), lugar: l.lugar.trim(), v, url });
  }
  return { accion: "utm", enlaces, pagina: u.origin + u.pathname, cuantos: enlaces.length, datos: d, avisos: { completada, ajena: AJENA.test(u.hostname), reemplazadas: partes(u).some(esNuestra), repetidos, saltados, personales } };
}
var segura = (s) => /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
var celda = (s) => `"${segura(s).replace(/"/g, '""')}"`;
var fila = (e) => [e.creador, e.nombreRed, e.lugar, ...e.v, e.url];
function enCsv(h) {
  const [a, b, c, z] = h.datos.columnas;
  return "\uFEFF" + [[a, b, c, ...ETIQUETAS, z], ...h.enlaces.map(fila)].map((f) => f.map(celda).join(h.datos.separador)).join("\r\n") + "\r\n";
}
var paraPegar = (h) => {
  const limpio = (s) => segura(s.replace(/[\t\r\n"]+/g, " ").trim());
  return h.enlaces.map((e) => [...e.creador ? [e.creador] : [], `${e.nombreRed} ${e.lugar}`, e.url].map(limpio).join("	")).join("\n");
};
function leerCsv(s, sep) {
  const filas = [[]];
  let x = "", dentro = false;
  for (let i = s.charCodeAt(0) === 65279 ? 1 : 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) {
      if (c !== '"') x += c;
      else if (s[i + 1] === '"') {
        x += c;
        i++;
      } else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === sep) {
      filas.at(-1).push(x);
      x = "";
    } else if (c === "\n") {
      filas.at(-1).push(x);
      x = "";
      filas.push([]);
    } else if (c !== "\r") x += c;
  }
  return filas.slice(0, -1);
}
function comprobarUtm(csv, h) {
  const filas = leerCsv(csv, h.datos.separador).slice(1), { u } = leerPagina(h.datos.pagina), otros = partes(u).filter((p) => !esNuestra(p)).join("&");
  return filas.length === h.cuantos && h.cuantos === h.enlaces.length && new Set(h.enlaces.map((e) => e.url)).size === h.cuantos && h.enlaces.every((e, i) => {
    const r = comoUrl2(e.url), f = filas[i];
    return !!r && fila(e).every((c, j) => f[j] === segura(c)) && r.origin === u.origin && r.pathname === u.pathname && r.hash === u.hash && partes(r).filter((p) => !esNuestra(p)).join("&") === otros && ETIQUETAS.every((k, j) => {
      const t = r.searchParams.getAll(k);
      return t.length === 1 && !!t[0] && t[0] === e.v[j];
    });
  });
}

// contenido/motores/enlaces/motor.ts
var iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
var motor = {
  precargar: async () => {
    await Promise.all([precargarCarta(), precargarQr()]);
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones;
    if (o.accion === "utm") return hacerUtm(o);
    const { url, carta } = await conFotos(o.base, revisar(o), o.fotos), qr = await hacerQr(url);
    return { accion: "dedicar", url, carta, qr: qr && await diceQr(qr, url) ? qr : null, nombre: o.nombre };
  }, "no_se_pudo"),
  /** La hoja de cálculo, o el enlace en un archivo de texto. */
  armar: (h) => h.accion === "utm" ? new File([enCsv(h)], h.datos.nombre + ".csv", { type: "text/csv" }) : new File([h.url], h.nombre + ".txt", { type: "text/plain" }),
  /** Vuelve a leer lo que se va a entregar y lo compara con lo escrito. */
  comprobar: async (salida, h) => {
    if (h.accion === "utm") {
      const b = new Uint8Array(await salida.arrayBuffer());
      return { completa: b[0] === 239 && b[1] === 187 && b[2] === 191 && comprobarUtm(new TextDecoder().decode(b), h), miniatura: null };
    }
    const url = await salida.text(), r = await leerEnlace(new URL(url).hash), a = h.carta;
    if (url !== h.url || !("carta" in r)) return { completa: false, miniatura: null };
    const c = r.carta, bien = c.para === a.para && c.mensaje === a.mensaje && c.de === a.de && c.cancion === a.cancion && c.estilo === a.estilo && c.fotos.length === a.fotos.length && c.fotos.every((f, i) => iguales(f, a.fotos[i]));
    return { completa: bien && (await Promise.all(c.fotos.map(abre))).every(Boolean), miniatura: null };
  },
  soltar: soltarChicas
};
export {
  abre,
  appDe,
  chicaDe,
  comoBlob,
  conFotos,
  esCarta,
  escribirEnlace,
  leerCancion,
  leerCreadores,
  leerEnlace,
  letras,
  motor,
  paraPegar
};
