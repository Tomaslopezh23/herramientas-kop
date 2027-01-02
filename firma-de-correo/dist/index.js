var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/lib/kop/rastro.ts
function apuntar(e) {
  const { causas } = rastro();
  if (causas.some((c) => "e" in c && c.e === e)) return;
  causas.push({ en: ahora(), e });
  if (causas.length > 12) causas.shift();
}
var CLAVE, g, rastro, ahora;
var init_rastro = __esm({
  "src/lib/kop/rastro.ts"() {
    "use strict";
    CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
    g = globalThis;
    rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
    ahora = () => Math.round(performance.now());
  }
});

// src/lib/kop/fallo.ts
async function sinLanzar(f, otro) {
  try {
    return { ok: true, interno: await f() };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e, otro) };
  }
}
var Fallo, fallar, codigoDe;
var init_fallo = __esm({
  "src/lib/kop/fallo.ts"() {
    "use strict";
    init_rastro();
    Fallo = class extends Error {
      /** `porque`: el error que lo causó. */
      constructor(codigo, porque) {
        super(codigo);
        this.name = "Fallo";
        if (porque !== void 0) this.cause = porque;
      }
    };
    fallar = (codigo, porque) => {
      throw new Fallo(codigo, porque);
    };
    codigoDe = (e, otro) => {
      apuntar(e);
      return e instanceof Fallo ? e.message : otro;
    };
  }
});

// src/lib/kop/lienzo.ts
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
var TOPE2, lienzo, soltarLienzo, aBlob;
var init_lienzo = __esm({
  "src/lib/kop/lienzo.ts"() {
    "use strict";
    init_rastro();
    init_fallo();
    TOPE2 = 16777216;
    lienzo = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c;
    };
    soltarLienzo = (c) => {
      c.width = c.height = 0;
    };
    aBlob = (c, tipo, calidad) => new Promise((ok, no) => c.toBlob((b) => b?.size ? ok(b) : no(new Fallo("imagen_grande")), tipo, calidad));
  }
});

// src/lib/kop/convertir-imagen/convertir.ts
async function entero(f, ini) {
  const v = (b, le, i = 0) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(i, le);
  if (letras(ini, 0, 4) === "RIFF") return v(ini, true, 4) + 8 <= f.size;
  if (ini[0] === 137) return /IEND/.test(await f.slice(-64).text());
  if (letras(ini, 4, 4) === "ftyp") {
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
  const a = Math.min(ancho, Math.floor(Math.sqrt(TOPE2 * W / H))), w = Math.max(1, Math.round(a)), h = Math.max(1, Math.floor(a * H / W + 0.5));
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
      throw new Fallo(/avif/i.test(file.type + file.name) || /avi[fs]/.test(letras(ini, 8, 24)) ? "avif_no_compatible" : esSvg(file) || conocida(file, ini) ? "danado" : "no_compatible");
    }
    w || (w = img.naturalWidth);
    h || (h = img.naturalHeight);
    if (!w || !h) fallar("danado");
    if (soloMirar) return { blob: file, w, h };
    if (tal) return { blob: new Blob([file], { type: "image/jpeg" }), w, h, identico: true };
    if (w * h > TOPE2 * 4) fallar("imagen_grande");
    c = lienzo(w, h);
    const x = c.getContext("2d");
    if (!x || w * h > TOPE2 && !pinta(x, w, h)) throw new Fallo("imagen_grande");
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
var letras, esSvg, conocida;
var init_convertir = __esm({
  "src/lib/kop/convertir-imagen/convertir.ts"() {
    "use strict";
    init_rastro();
    init_fallo();
    init_lienzo();
    letras = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
    esSvg = (f) => /svg/i.test(f.type) || /\.svg$/i.test(f.name);
    conocida = (f, b) => letras(b, 8, 4) === "WEBP" || b[0] === 137 || b[0] === 255 && b[1] === 216 || letras(b, 0, 3) === "GIF" || letras(b, 0, 2) === "BM" || letras(b, 4, 4) === "ftyp" && /avi[fs]/.test(letras(b, 8, 24)) || /\.(webp|avif|png|jpe?g|jfif|jpe|jif|gif|bmp)$/i.test(f.name);
  }
});

// src/lib/kop/heic/exif.ts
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
    const leer3 = async (ini, fin) => new Uint8Array(await archivo.slice(ini, fin).arrayBuffer());
    let p = 0;
    for (let vueltas = 0; vueltas < 16 && p + 8 <= archivo.size; vueltas++) {
      const cab = await leer3(p, p + 16);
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
        const meta = await leer3(p + ccab, p + tam);
        const u = ubicarExif(meta);
        if (!u) return null;
        const item = u.enIdat ?? await leer3(u.ini, u.ini + u.largo);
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
var LATIN, ASCII, esTiff, EXIF_ID, esExif;
var init_exif = __esm({
  "src/lib/kop/heic/exif.ts"() {
    "use strict";
    init_rastro();
    LATIN = new TextDecoder("latin1");
    ASCII = (b, i, n) => LATIN.decode(b.subarray(i, i + n));
    esTiff = (t) => t.length >= 8 && (t[0] === 73 && t[1] === 73 && t[2] === 42 && t[3] === 0 || t[0] === 77 && t[1] === 77 && t[2] === 0 && t[3] === 42);
    EXIF_ID = [69, 120, 105, 102, 0, 0];
    esExif = (b, s) => s.marca === 225 && s.fin - s.ini >= 10 && EXIF_ID.every((x, i) => b[s.ini + 4 + i] === x);
  }
});

// src/lib/kop/heic/convertir.ts
async function cabeceraJpeg(b) {
  for (const n of [64 * 1024, 1024 * 1024, 8 * 1024 * 1024]) {
    const cab = await leer2(b, 0, Math.min(n, b.size));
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
async function convertir(archivo, a = "jpg") {
  try {
    const cab = await leer2(archivo, 0, 64);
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
        const cab2 = await leer2(blob, 0, 64 * 1024), m = a === "png" ? medidasPng(cab2) : medidasJpeg(cab2);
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
    const cabecera = a === "png" ? await leer2(jpg.blob, 0, CABECERA_PNG) : await cabeceraJpeg(jpg.blob);
    if (!cabecera) return { ok: false, codigo: "no_se_pudo" };
    const tiff = heif ? await exifDeHeif(archivo) : esJpeg ? exifDeJpeg(await cabeceraJpeg(archivo) ?? new Uint8Array()) : null;
    return { ok: true, base: jpg.blob, cabecera, tiff, ancho: jpg.ancho, alto: jpg.alto, yaEraJpg: false, a, via, comprobable, nombre: nombreNuevo(archivo.name, a), fecha };
  } catch (e_) {
    apuntar(e_);
    return { ok: false, codigo: "no_se_pudo" };
  }
}
var CALIDAD, heicTo, cargarHeicTo, heic2any, cargarHeic2any, leer2, nombreNuevo, CABECERA_PNG, medidasPng, CRC;
var init_convertir2 = __esm({
  "src/lib/kop/heic/convertir.ts"() {
    "use strict";
    init_rastro();
    init_exif();
    CALIDAD = 0.92;
    heicTo = null;
    cargarHeicTo = () => heicTo || (heicTo = import("heic-to").then((m) => m.heicTo).catch((e) => {
      heicTo = null;
      throw e;
    }));
    heic2any = null;
    cargarHeic2any = () => heic2any || (heic2any = import("heic2any").then((m) => m.default).catch((e) => {
      heic2any = null;
      throw e;
    }));
    leer2 = async (b, ini, fin) => new Uint8Array(await b.slice(ini, fin).arrayBuffer());
    nombreNuevo = (n, a) => (n.replace(/\.[^.\\/]+$/, "") || "foto") + "." + a;
    CABECERA_PNG = 33;
    medidasPng = (b) => b.length >= CABECERA_PNG && b[0] === 137 && b[1] === 80 ? { ancho: new DataView(b.buffer, b.byteOffset).getUint32(16), alto: new DataView(b.buffer, b.byteOffset).getUint32(20) } : null;
    CRC = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      return c >>> 0;
    });
  }
});

// src/lib/kop/fotos.ts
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
var lz, suelta, cx, nom, listas;
var init_fotos = __esm({
  "src/lib/kop/fotos.ts"() {
    "use strict";
    init_convertir();
    init_fallo();
    init_convertir2();
    init_exif();
    init_lienzo();
    lz = (w, h) => {
      w = Math.round(w);
      h = Math.round(h);
      return w < 1 || h < 1 || w * h > TOPE2 ? fallar("imagen_grande") : lienzo(w, h);
    };
    suelta = (...cs) => cs.forEach((c) => c && soltarLienzo(c));
    cx = (c, o) => {
      const x = c.getContext("2d", o);
      if (!x) throw new Fallo("imagen_grande");
      x.imageSmoothingQuality = "high";
      return x;
    };
    nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;
    listas = /* @__PURE__ */ new WeakMap();
  }
});

// contenido/motores/firma-de-correo/logo.ts
var logo_exports = {};
__export(logo_exports, {
  CABE: () => CABE,
  hacerLogo: () => hacerLogo
});
var CABE, claros, hacerLogo;
var init_logo = __esm({
  "contenido/motores/firma-de-correo/logo.ts"() {
    "use strict";
    init_fotos();
    init_fallo();
    init_lienzo();
    CABE = [300, 100];
    claros = (x, w, h) => {
      const d = x.getImageData(0, 0, w, h).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
      return n;
    };
    hacerLogo = (f, fin) => sinLanzar(async () => {
      const a = await abrir(f), e = Math.min(1, CABE[0] / a.w, CABE[1] / a.h), w = Math.max(1, Math.round(a.w * e)), h = Math.max(1, Math.round(a.h * e));
      let k = 1;
      while (k < 8 && w * k * 2 <= a.w && h * k * 2 <= a.h) k *= 2;
      let c = lz(w * k, h * k);
      cx(c).drawImage(a.img, 0, 0, c.width, c.height);
      for (; k > 1; k /= 2) {
        const d = lz(c.width / 2, c.height / 2);
        cx(d).drawImage(c, 0, 0, d.width, d.height);
        suelta(c);
        c = d;
      }
      const antes = claros(cx(c), w, h), b = await aBlob(c, "image/png");
      suelta(c);
      const u = URL.createObjectURL(b);
      try {
        const img = await abrirImagen(u), v = lz(w, h);
        cx(v).drawImage(img, 0, 0);
        const bien = b.type === "image/png" && img.naturalWidth === w && img.naturalHeight === h && claros(cx(v), w, h) === antes;
        suelta(v);
        if (!bien) fallar("no_se_pudo");
      } finally {
        URL.revokeObjectURL(u);
      }
      return { archivo: new File([b], nom(f, fin + ".png"), { type: "image/png" }), w, h };
    }, "no_se_pudo");
  }
});

// contenido/motores/firma-de-correo/motor.ts
init_fallo();

// contenido/motores/firma-de-correo/firma.ts
var TEXTOS_DE = ["nombre", "cargo", "empresa", "telefono", "correo", "web", "direccion", "frase"];
var VACIA = {
  nombre: "",
  cargo: "",
  empresa: "",
  telefono: "",
  correo: "",
  web: "",
  direccion: "",
  frase: "",
  enlaces: [{ tipo: "instagram", valor: "", nombre: "" }, { tipo: "linkedin", valor: "", nombre: "" }, { tipo: "whatsapp", valor: "", nombre: "" }],
  diseno: "linea",
  color: "#1e3a8a"
};
var TOPE = 5e3;
var CONTRASTE = 3;
var CORREO = /^[^\s@/:,;<>()"]+@(?:[^\s@/:.,;<>()"]+\.)+[^\s@/:.,;<>()"]{2,}$/;
var limpio = (s) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => x.length > 1 ? x : "").replace(/[\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "").replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, " ").trim();
var escapar = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var esRtl = (s) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(s);
var cifras = (s) => s.normalize("NFKC").replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) & 15));
function numeroDe(escrito) {
  const s = cifras(limpio(escrito)).replace(/\b24\s*(?:[/x]\s*7|h(?:oras|ours|rs?)?)\b.*$/i, "").trim();
  if (/^[*#]|^(?:e?xt|interno|anexo)/i.test(s)) return null;
  const desde = s.replace(/^[^\d+(]*/, ""), parte = /^\(?\s*\+?[\d\s().\-\u2010-\u2015\u2212]*/.exec(desde)[0], resto = desde.slice(parte.length);
  if (/^\p{L}/u.test(resto) && /[\d.\-\u2010-\u2015]$/.test(parte) && !/^(x|e?xt|int|an)/i.test(resto)) return null;
  const mas = /^\(?\s*\+/.test(parte), cuenta = (x) => (mas ? x.replace(/\(0\)/g, "") : x).replace(/\D/g, "");
  const trozos = parte.split(/\s+[-\u2010-\u2015]\s+/).map(cuenta), n = trozos.length > 1 && trozos.every((x) => x.length >= 7) ? trozos[0] : cuenta(parte);
  if (n.length < 7 && /^[^\p{L}\d]*\d/u.test(resto)) return null;
  return n.length < 3 || n.length > 15 ? null : { mas, n };
}
function paginaDe(escrito) {
  const s = limpio(escrito), con = /^https?:\/\//i.test(s), todo = con ? s : "https://" + s.replace(/^\/+/, "");
  if (!s || /\s\S*:\/\//.test(s)) return null;
  let u;
  try {
    u = new URL(todo);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(u.hostname)) return null;
  return /^[\x21-\x7e]+$/.test(todo) ? todo : u.href;
}
var SITIOS = [[/instagram\.com|instagr\.am/, "Instagram"], [/linkedin\.com|lnkd\.in/, "LinkedIn"], [/wa\.me|whatsapp\.com|wa\.link/, "WhatsApp"], [/facebook\.com|fb\.com/, "Facebook"], [/tiktok\.com/, "TikTok"], [/youtube\.com|youtu\.be/, "YouTube"], [/x\.com|twitter\.com/, "X"], [/github\.com/, "GitHub"], [/behance\.net/, "Behance"], [/t\.me/, "Telegram"]];
var deSitio = (u) => {
  const h = new URL(u).hostname.replace(/^www\./, "");
  return SITIOS.find(([r]) => new RegExp(`^(?:[a-z-]+\\.)*(?:${r.source})$`).test(h))?.[1] ?? h;
};
var NOMBRE = { instagram: "Instagram", linkedin: "LinkedIn", whatsapp: "WhatsApp" };
var DE_NADIE = { instagram: /^\/(?:p|reels?|stories|explore)?$|^\/(?:accounts|direct)(?:\/|$)/i, linkedin: /^\/(?:in|company|school|feed|mynetwork|messaging|notifications)?$|^\/in\/me$/i, whatsapp: /^\/$/ };
function enlaceDe({ tipo, valor, nombre }) {
  const s = limpio(valor);
  if (tipo === "instagram") {
    const u2 = /^@?([\w.]{1,30})$/.exec(s)?.[1];
    if (u2 && (s[0] === "@" || !(/^www\./i.test(u2) || SITIOS.some(([r]) => new RegExp(`^(?:[a-z-]+\\.)*(?:${r.source})$`, "i").test(u2))))) return { ve: NOMBRE.instagram, va: "https://www.instagram.com/" + u2 };
  }
  if (tipo === "linkedin") {
    const u2 = /^(?:@|\/?(in|company|school)\/)?([\p{L}\p{N}_-]+)\/?$/u.exec(s);
    if (u2) return { ve: NOMBRE.linkedin, va: `https://www.linkedin.com/${u2[1] ?? "in"}/${encodeURIComponent(u2[2])}` };
  }
  if (tipo === "whatsapp") {
    const [, suyo, sigue = ""] = /^(?:https?:\/\/)?(?:www\.)?wa\.me\/(\+?[\d\s().-]+|(?:\+|%2b|%20|[\d().-])+)\/?(\?.*)?$/i.exec(s) ?? [];
    if (suyo || !/\.(me|com|link)\b/i.test(s)) {
      const t = numeroDe(suyo ? decodeURIComponent(suyo) : s), n = t?.n.replace(/^00/, "") ?? "", va2 = n.length < 7 ? null : paginaDe("https://wa.me/" + n + sigue);
      if (!t || !va2) return null;
      return { ve: NOMBRE.whatsapp, va: va2, ...(t.mas || t.n.startsWith("00") || n.length > 11) && n[0] !== "0" ? {} : { que: "sin_pais" } };
    }
  }
  let va = paginaDe(s);
  if (!va) return null;
  const sitio = deSitio(va);
  if (tipo === "otro") return { ve: limpio(nombre) || sitio, va };
  const u = new URL(va);
  if (sitio !== NOMBRE[tipo]) return { ve: sitio, va, que: "otro_sitio" };
  if (!u.search || tipo !== "whatsapp") {
    if (DE_NADIE[tipo].test(u.pathname.replace(/(.)\/+$/, "$1"))) return null;
  }
  if (tipo !== "whatsapp") va = u.origin + u.pathname;
  return { ve: NOMBRE[tipo], va };
}
function contrasteBlanco(color) {
  const [r, g2, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g2 + 0.0722 * b + 0.05);
}
var estaVacia = (d) => TEXTOS_DE.every((k) => !limpio(d[k])) && d.enlaces.every((e) => !limpio(e.valor));
function hacer(d) {
  const c = Object.fromEntries(TEXTOS_DE.map((k) => [k, limpio(d[k])])), avisos = [];
  const color = /^#[\da-f]{6}$/i.test(d.color) ? d.color : VACIA.color, rtl = esRtl(c.nombre || c.cargo || c.empresa || c.frase);
  if (contrasteBlanco(color) < CONTRASTE) avisos.push({ campo: "color", que: "color_claro" });
  const tel = numeroDe(c.telefono), correoBien = CORREO.test(c.correo), web = paginaDe(c.web);
  if (c.telefono && !tel) avisos.push({ campo: "telefono", que: "telefono_sin_enlace" });
  if (c.correo && !correoBien) avisos.push({ campo: "correo", que: "correo_malo" });
  if (c.web && !web) avisos.push({ campo: "web", que: "web_mala" });
  const contacto = [
    { ve: c.telefono, va: tel ? `tel:${tel.mas ? "+" : ""}${tel.n}` : void 0, ltr: true },
    { ve: c.correo, va: correoBien ? "mailto:" + encodeURI(c.correo).replace(/[?&#]/g, encodeURIComponent) : void 0, ltr: true },
    { ve: c.web, va: web ?? void 0, ltr: true }
  ].filter((x) => x.ve);
  const enlaces = [];
  d.enlaces.forEach((e, i) => {
    if (!limpio(e.valor)) return;
    const r = enlaceDe(e), que = r ? r.que : "enlace_malo";
    if (que) avisos.push({ campo: "enlace" + i, que });
    if (r) enlaces.push({ ve: r.ve, va: r.va, solo: `${r.ve}: ${r.va}` });
  });
  const van = [], lineas = [], divs = [];
  const linea = (trozos, estilo = {}) => {
    const hay = trozos.filter((x) => x.ve);
    if (!hay.length) return;
    const { px = 13, tinta = "#333333", negrita, aire = 0 } = estilo;
    const pinta2 = (x) => {
      const dir = rtl && x.ltr ? ' dir="ltr"' : "";
      if (!x.va) return dir ? `<span${dir}>${escapar(x.ve)}</span>` : escapar(x.ve);
      van.push(x.va);
      return `<a href="${escapar(x.va)}"${dir} style="color:${color};text-decoration:none">${escapar(x.ve)}</a>`;
    };
    divs.push(`<div style="margin:0;padding:${aire}px 0 0;font-family:Arial,sans-serif;font-size:${px}px;line-height:${Math.round(px * 1.45)}px;color:${tinta}${negrita ? ";font-weight:bold" : ""}">${hay.map(pinta2).join(" \xB7 ")}</div>`);
    if (hay.some((x) => x.solo)) lineas.push(...hay.map((x) => x.solo ?? x.ve));
    else lineas.push(hay.map((x) => x.ve).join(" \xB7 "));
  };
  linea([{ ve: c.nombre }], { px: 16, tinta: color, negrita: true });
  linea([{ ve: c.cargo }, { ve: c.empresa }]);
  if (d.diseno === "linea") contacto.forEach((x, i) => linea([x], { aire: i ? 0 : 6 }));
  else linea(contacto, { aire: 4 });
  linea([{ ve: c.direccion }], { tinta: "#555555" });
  linea(enlaces, { aire: 6 });
  linea([{ ve: c.frase }], { px: 12, tinta: "#555555", aire: 6 });
  const lado = rtl ? "right" : "left", celda = d.diseno === "linea" ? `border-${lado}:3px solid ${color};padding:2px ${rtl ? "12px 2px 0" : "0 2px 12px"}` : "padding:0";
  const html = `<table${rtl ? ' dir="rtl"' : ""} cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;max-width:520px"><tbody><tr><td style="${celda};text-align:${lado};vertical-align:top;word-break:break-word">${divs.join("")}</td></tr></tbody></table>`;
  return { html, texto: lineas.join("\n"), avisos, web: web && web !== c.web ? web : null, van };
}
var DEJA = { TABLE: ["dir", "cellpadding", "cellspacing", "border", "style"], TBODY: [], TR: [], TD: ["style"], DIV: ["style"], SPAN: ["dir"], A: ["href", "dir", "style"] };
function estaBien(html, texto2, d) {
  const b = new DOMParser().parseFromString(html, "text/html").body, todos = [...b.querySelectorAll("*")], dice = [...b.querySelectorAll("div")].map((x) => x.textContent ?? "");
  if (html.length > TOPE || !todos.length || todos.some((e) => !DEJA[e.tagName] || [...e.attributes].some((a2) => !DEJA[e.tagName].includes(a2.name) || /url\(|expression/i.test(a2.name === "style" ? a2.value : "")))) return false;
  const a = [...b.querySelectorAll("a")], tras = (ve) => a.filter((x) => x.textContent === ve).map((x) => x.getAttribute("href") ?? "");
  if (a.some((x) => !/^(https?:\/\/|mailto:|tel:\+?\d+$)/i.test(x.getAttribute("href") ?? ""))) return false;
  if (TEXTOS_DE.some((k) => {
    const v = limpio(d[k]);
    return v && !(dice.some((x) => x.includes(v)) && texto2.includes(v));
  })) return false;
  const tel = numeroDe(d.telefono), web = paginaDe(d.web);
  if (limpio(d.telefono) && tel && !tras(limpio(d.telefono)).includes(`tel:${tel.mas ? "+" : ""}${tel.n}`)) return false;
  if (web && !tras(limpio(d.web)).includes(web)) return false;
  if (d.enlaces.some((e) => {
    const r = limpio(e.valor) ? enlaceDe(e) : null;
    return r && !(tras(r.ve).includes(r.va) && texto2.includes(r.va));
  })) return false;
  return dice.every((x) => x.trim());
}

// contenido/motores/firma-de-correo/guardado.ts
init_rastro();
var LLAVE = "kop:firma-de-correo";
var TIPOS = ["instagram", "linkedin", "whatsapp", "otro"];
var texto = (v) => typeof v === "string" ? v.slice(0, 2e3) : "";
function leer() {
  try {
    const d = JSON.parse(localStorage.getItem(LLAVE) ?? "null");
    if (!d || d.v !== 1) return null;
    const l = Array.isArray(d.enlaces) ? d.enlaces : [], r = {
      ...VACIA,
      ...Object.fromEntries(TEXTOS_DE.map((k) => [k, texto(d[k])])),
      enlaces: VACIA.enlaces.map((e, i) => {
        const x = l[i] && typeof l[i] === "object" ? l[i] : {};
        return { tipo: TIPOS.includes(x.tipo) ? x.tipo : e.tipo, valor: texto(x.valor), nombre: texto(x.nombre) };
      }),
      diseno: d.diseno === "sencilla" ? "sencilla" : "linea",
      color: typeof d.color === "string" && /^#[\da-f]{6}$/i.test(d.color) ? d.color : VACIA.color
    };
    return estaVacia(r) ? null : r;
  } catch (e) {
    apuntar(e);
    return null;
  }
}
function guardarDatos(d) {
  try {
    if (estaVacia(d)) {
      localStorage.removeItem(LLAVE);
      return true;
    }
    const s = JSON.stringify({ v: 1, ...d });
    localStorage.setItem(LLAVE, s);
    return localStorage.getItem(LLAVE) === s;
  } catch (e) {
    apuntar(e);
    return false;
  }
}
function borrarDatos() {
  try {
    localStorage.removeItem(LLAVE);
  } catch (e) {
    apuntar(e);
  }
}

// contenido/motores/firma-de-correo/motor.ts
var cargarLogo = () => Promise.resolve().then(() => (init_logo(), logo_exports));
function falta(d, f) {
  if (estaVacia(d)) return "vacio";
  if (!limpio(d.nombre)) return "falta_nombre";
  if (f.html.length > TOPE) return "texto_largo";
  return estaBien(f.html, f.texto, d) ? null : "no_se_pudo";
}
var motor = {
  precargar: async () => {
    await cargarLogo();
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const d = extra.opciones, f = hacer(d), q = falta(d, f);
    if (q) fallar(q);
    return { ...f, datos: d };
  }, "no_se_pudo"),
  /** Lo que se copia, como archivo: solo para revisarlo. A la persona no se le da. */
  armar: (h) => new File([h.html], "firma.html", { type: "text/html" }),
  comprobar: async (salida, h) => ({ completa: estaBien(await salida.text(), h.texto, h.datos), miniatura: null })
};
export {
  LLAVE,
  TOPE,
  VACIA,
  borrarDatos,
  cargarLogo,
  contrasteBlanco,
  enlaceDe,
  estaBien,
  estaVacia,
  falta,
  guardarDatos,
  hacer,
  leer,
  limpio,
  motor,
  numeroDe,
  paginaDe
};
