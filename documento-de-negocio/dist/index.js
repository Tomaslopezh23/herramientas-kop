var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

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
var letras = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
var esSvg = (f) => /svg/i.test(f.type) || /\.svg$/i.test(f.name);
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
var conocida = (f, b) => letras(b, 8, 4) === "WEBP" || b[0] === 137 || b[0] === 255 && b[1] === 216 || letras(b, 0, 3) === "GIF" || letras(b, 0, 2) === "BM" || letras(b, 4, 4) === "ftyp" && /avi[fs]/.test(letras(b, 8, 24)) || /\.(webp|avif|png|jpe?g|jfif|jpe|jif|gif|bmp)$/i.test(f.name);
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
      throw new Fallo(/avif/i.test(file.type + file.name) || /avi[fs]/.test(letras(ini, 8, 24)) ? "avif_no_compatible" : esSvg(file) || conocida(file, ini) ? "danado" : "no_compatible");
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
    const otra2 = !heif && (esJpeg || /^image\//.test(archivo.type) || /\.(png|webp|gif|bmp|avif|tiff?)$/i.test(archivo.name));
    if (!heif && !otra2) return { ok: false, codigo: "no_compatible" };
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
var limpiaNombre = (s) => s.replace(/[\\/:*?"<>|#&]/g, "").trim();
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

// src/lib/kop/pdf/pdfjs.ts
var VERSION_PDFJS = "6.5.438";
var recursos = { base: `/kop/pdfjs-${VERSION_PDFJS}/` };
var pdfjs = null;
var cargar = () => pdfjs || (pdfjs = import("pdfjs-dist/legacy/build/pdf.min.mjs").then((m) => {
  const js = m;
  js.GlobalWorkerOptions.workerSrc = recursos.base + "pdf.worker.min.mjs";
  return js;
}).catch((e) => {
  pdfjs = null;
  throw e;
}));
var SIN_INTERNET = [
  "pdf.worker.min.mjs",
  "wasm/openjpeg.wasm",
  "wasm/jbig2.wasm",
  "wasm/qcms_bg.wasm",
  ...[
    "FoxitDingbats.pfb",
    "FoxitFixed.pfb",
    "FoxitFixedBold.pfb",
    "FoxitSerif.pfb",
    "FoxitSerifBold.pfb",
    "FoxitSerifItalic.pfb",
    "FoxitSymbol.pfb",
    "LiberationSans-Regular.ttf",
    "LiberationSans-Bold.ttf",
    "LiberationSans-Italic.ttf"
  ].map((f) => "standard_fonts/" + f)
];
async function precargarPdfjs() {
  await cargar();
  await Promise.all(SIN_INTERNET.map((f) => fetch(recursos.base + f).then((r) => r.arrayBuffer()).catch(() => void 0)));
}
var abiertos = /* @__PURE__ */ new Map();
function abrirPdf(f) {
  const ya = abiertos.get(f);
  if (ya) return ya;
  const p = (async () => {
    if (!f.size) fallar("vacio");
    const js = await cargar();
    const tarea = js.getDocument({
      data: new Uint8Array(await f.arrayBuffer()),
      isEvalSupported: false,
      enableXfa: false,
      verbosity: 0,
      wasmUrl: recursos.base + "wasm/",
      standardFontDataUrl: recursos.base + "standard_fonts/",
      cMapUrl: recursos.base + "cmaps/",
      iccUrl: recursos.base + "iccs/"
    });
    tarea.onPassword = () => {
      tarea.destroy();
    };
    try {
      return { doc: await tarea.promise, tarea };
    } catch (e) {
      void tarea.destroy();
      return fallar(/password|destroyed/i.test(`${e?.name} ${e?.message}`) ? "con_contrasena" : "pdf_ilegible");
    }
  })();
  abiertos.set(f, p);
  p.catch(() => abiertos.delete(f));
  return p;
}
function soltarPdf(f) {
  abiertos.get(f)?.then((a) => a.tarea.destroy()).catch(() => void 0);
  abiertos.delete(f);
}
var cola = Promise.resolve();

// contenido/motores/documento-de-negocio/numeros.ts
var B0 = BigInt(0);
var B1 = BigInt(1);
var B2 = BigInt(2);
var B10 = BigInt(10);
var B15 = BigInt(15);
var B100 = BigInt(100);
var B1000 = BigInt(1e3);
var CERO = { n: B0, d: 0 };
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
var num = (entera, parte2 = "") => corto(BigInt((entera || "0") + parte2), parte2.length);
var INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g;
var ESPACIO = /[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]+/g;
var LETRAS = "US|RD|C|R|S\\/\\.?|Bs\\.?|Q|L|kr\\.?|K\u010D|z\u0142|Ft|USD|EUR|GBP|COP|MXN|ARS|CLP|PEN|BRL|UYU|PYG|BOB|CRC|GTQ|HNL|NIO|PAB|DOP|CUP|VES|CAD|AUD|NZD|CHF|JPY|CNY|INR|PHP|IDR|TRY|PLN|CZK|HUF|RON|SEK|NOK|DKK|VND|KRW|ZAR|NGN|KES|MAD|AED|SAR|ILS|UAH|RUB";
var ANTES = new RegExp(`^(?:${LETRAS})\\s*(?=[\\d.,])`);
var DESPUES = new RegExp(`\\s*(?:${LETRAS})$`);
function leer2(s, miles = "") {
  let t = s.replace(INVISIBLE, "").replace(/[٠-٩]/g, (c2) => String(c2.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, (c2) => String(c2.charCodeAt(0) - 1776)).replace(/[０-９]/g, (c2) => String(c2.charCodeAt(0) - 65296)).replace(/٫/g, ",").replace(/٬/g, "'").replace(ESPACIO, " ").trim();
  if (!t) return { que: "vacio" };
  t = t.replace(/\p{Sc}/gu, " ").trim();
  t = t.replace(ANTES, "").replace(DESPUES, "").trim();
  if (!/^[\d.,' ’´`]+$/.test(t) || !/\d/.test(t)) return { que: "mal" };
  let junto3 = false;
  if (/[ '’´`]/.test(t)) {
    if (!/^\d{1,3}(?:[ '’´`.,]\d{3})*(?:[.,]\d*)?$/.test(t)) return { que: "mal" };
    const m = t.search(/[.,]/), u = Math.max(t.lastIndexOf(" "), ...["'", "\u2019", "\xB4", "`"].map((c2) => t.lastIndexOf(c2)));
    if (m >= 0 && m < u) return { que: "mal" };
    t = t.replace(/[ '’´`]/g, "");
    junto3 = true;
  }
  const p = t.split(".").length - 1, c = t.split(",").length - 1, bien = (v) => v.d > DECIMALES || String(v.n / diez(v.d)).length > ENTEROS ? { que: "largo" } : { que: "bien", v };
  const grupos = (x, signo2) => {
    const g2 = x.split(signo2);
    return /^\d{1,3}$/.test(g2[0]) && g2.slice(1).every((y, i) => (i === g2.length - 2 ? /^\d{3}$/ : /^\d{2,3}$/).test(y)) ? g2.join("") : null;
  };
  if (!p && !c) return bien(num(t));
  if (p && c) {
    const d = t.lastIndexOf(".") > t.lastIndexOf(",") ? "." : ",", m = d === "." ? "," : ".";
    if (t.split(d).length !== 2) return { que: "mal" };
    const [e2, f2] = t.split(d), g2 = e2.includes(m) ? grupos(e2, m) : null;
    return g2 === null || f2.includes(m) ? { que: "mal" } : bien(num(g2, f2));
  }
  const signo = p ? "." : ",";
  if (p + c > 1) {
    const g2 = grupos(t, signo);
    return g2 === null ? { que: "mal" } : bien(num(g2));
  }
  const [e, f] = t.split(signo);
  if (f.length === 3 && e && !/^0/.test(e) && (junto3 || e.length <= 3)) {
    const a = num(e + f), b = num(e, f);
    if (String(a.n).length > ENTEROS) return { que: "largo" };
    if (!miles) return { que: "dudoso", miles: a, decimal: b, signo };
    return miles === signo ? { que: "bien", v: a, otra: { v: b, texto: e + signo + (f.replace(/0+$/, "").length === 3 ? f + "0" : f.replace(/0+$/, "") || "0") } } : { que: "bien", v: b, otra: { v: a, texto: e + f } };
  }
  return bien(num(e, f));
}
function leerCantidad(s, miles, o = {}) {
  let t = s.replace(INVISIBLE, "").trim(), menos = false, por = 0;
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
    const m = t.match(/\s*(k|mil|m|mill\.?|millón|millones|million)$/i);
    if (m && m.index) {
      por = /^(k|mil)$/i.test(m[1]) ? 3 : 6;
      t = t.slice(0, m.index);
    }
  }
  const r = leer2(t, miles), x = (v) => corto(v.n * diez(por) * (menos ? -B1 : B1), v.d), pasa = (v) => String(v.n / diez(v.d)).length + por > ENTEROS + 3;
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
function releer(s, e) {
  const t = s.replace(/[^\d.,'’-]/g, "").replace(/^(-?)[.,]+/, "$1").replace(/[.,]+$/, "").split(e.miles).join(""), m = t.match(e.coma === "," ? /^(-?)(\d+)(?:,(\d+))?$/ : /^(-?)(\d+)(?:\.(\d+))?$/);
  if (!m) return null;
  const v = num(m[2], m[3]);
  return m[1] ? { n: -v.n, d: v.d } : v;
}
var PAIS = { USD: "US", EUR: "ES", COP: "CO", MXN: "MX", ARS: "AR", CLP: "CL", PEN: "PE", BRL: "BR", GBP: "GB", BOB: "BO", CRC: "CR", DOP: "DO", GTQ: "GT", HNL: "HN", NIO: "NI", PAB: "PA", PYG: "PY", UYU: "UY", VES: "VE", CAD: "CA", AUD: "AU" };
var ENTERAS = ["COP", "CLP", "PYG", "CRC"];
var DIBUJA = /^[\x20-\x7e\u00a2-\u00a5čłр€₣₤₦₩₪₫₱₹₺₼₽]+$/;
function monedaDe(codigo, lang, miles) {
  const local = `${lang.split("-")[0]}-${PAIS[codigo] ?? ""}`.replace(/-$/, "");
  let signo = codigo, antes = true, hueco = "\xA0", dec = 2;
  try {
    const p = new Intl.NumberFormat(local, { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol" }), x = p.formatToParts(1), i = x.findIndex((y) => y.type === "currency"), j = x.findIndex((y) => y.type === "integer");
    dec = p.resolvedOptions().maximumFractionDigits ?? 2;
    signo = x[i].value;
    antes = i < j;
    hueco = x.some((y, k) => y.type === "literal" && /\s/.test(y.value) && k > Math.min(i, j) && k < Math.max(i, j + 3)) ? "\xA0" : "";
  } catch {
  }
  if (!DIBUJA.test(signo)) signo = codigo;
  if (/[A-Za-z]$/.test(signo) && antes) hueco = "\xA0";
  return { codigo, dec: ENTERAS.includes(codigo) ? 0 : dec, signo, antes, hueco, estilo: estiloDe(local, miles) };
}
var plata = (v, m, min) => {
  const s = escribir(v, m.estilo, min);
  return m.antes ? m.signo + m.hueco + s : s + m.hueco + m.signo;
};

// contenido/motores/documento-de-negocio/cuentas.ts
var TOPE2 = B10 ** B15;
var parte = (x, p) => redondo(x * p.n, B100 * diez(p.d));
function cuentas(p) {
  const importes = p.renglones.map((r) => {
    const d = r.cantidad.d + r.precio.d, x = r.cantidad.n * r.precio.n;
    return d <= p.D ? x * diez(p.D - d) : redondo(x, diez(d - p.D));
  });
  const suma2 = importes.reduce((a, b) => a + b, B0), q = p.descuento, descuento = !q ? B0 : "valor" in q ? enUnidades(q.valor, p.D) : parte(suma2, q.porcentaje);
  if (suma2 > TOPE2 * diez(p.D)) fallar("numero_largo");
  if (descuento > suma2) fallar("descuento_mayor");
  const grupos = [];
  importes.forEach((x, i) => {
    const t = p.renglones[i].tasa, g2 = grupos.find((y) => y.tasa.n * diez(t.d) === t.n * diez(y.tasa.d));
    if (g2) g2.base += x;
    else grupos.push({ tasa: t, base: x, impuesto: B0, resto: B0 });
  });
  if (descuento) {
    let falta = descuento;
    for (const g2 of grupos) {
      const x = descuento * g2.base, d = x / suma2;
      g2.resto = x % suma2;
      g2.base -= d;
      falta -= d;
    }
    for (const g2 of [...grupos].sort((a, b) => a.resto === b.resto ? 0 : a.resto > b.resto ? -1 : 1)) {
      if (!falta) break;
      g2.base--;
      falta--;
    }
  }
  for (const g2 of grupos) g2.impuesto = p.impuesto === "no" ? B0 : p.impuesto === "suma" ? parte(g2.base, g2.tasa) : redondo(g2.base * g2.tasa.n, B100 * diez(g2.tasa.d) + g2.tasa.n);
  const rebajado = suma2 - descuento, total = p.impuesto === "suma" ? grupos.reduce((a, g2) => a + g2.impuesto, rebajado) : rebajado, anticipo = p.anticipo ? parte(total, p.anticipo) : null;
  return { importes, suma: suma2, descuento, rebajado, grupos: grupos.map(({ tasa, base, impuesto }) => ({ tasa, base, impuesto })), total, anticipo, saldo: anticipo === null ? null : total - anticipo };
}

// src/lib/kop/documento/medidas-letra.ts
function aBytes(base64) {
  const crudo = atob(base64);
  const b = new Uint8Array(crudo.length);
  for (let i = 0; i < crudo.length; i++) b[i] = crudo.charCodeAt(i);
  return b;
}
function leerMedidas(base64) {
  const b = aBytes(base64);
  const u16 = (o) => b[o] << 8 | b[o + 1];
  const i16 = (o) => {
    const v = u16(o);
    return v > 32767 ? v - 65536 : v;
  };
  const u32 = (o) => (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
  const tablas = {};
  const cuantas = u16(4);
  for (let i = 0; i < cuantas; i++) {
    const o = 12 + i * 16;
    tablas[String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3])] = u32(o + 8);
  }
  const head = tablas["head"], hhea = tablas["hhea"], hmtx = tablas["hmtx"], cmap = tablas["cmap"];
  if (head === void 0 || hhea === void 0 || hmtx === void 0 || cmap === void 0) throw new Error("ttf");
  const porCuadro = u16(head + 18) || 1e3;
  const sube = i16(hhea + 4) / porCuadro;
  const baja = -i16(hhea + 6) / porCuadro;
  const conAncho = u16(hhea + 34);
  const avance = (glifo2) => u16(hmtx + 4 * Math.min(glifo2, conAncho - 1));
  let t12 = -1, t4 = -1;
  const subtablas = u16(cmap + 2);
  for (let i = 0; i < subtablas; i++) {
    const o = cmap + 4 + i * 8;
    const donde = cmap + u32(o + 4);
    const formato = u16(donde);
    if (formato === 12) t12 = donde;
    else if (formato === 4 && (t4 < 0 || u16(o) === 3)) t4 = donde;
  }
  function glifo(cp) {
    if (t12 >= 0) {
      const grupos = u32(t12 + 12);
      let a = 0, z = grupos - 1;
      while (a <= z) {
        const m = a + z >> 1, o = t12 + 16 + m * 12;
        if (cp < u32(o)) z = m - 1;
        else if (cp > u32(o + 4)) a = m + 1;
        else return u32(o + 8) + (cp - u32(o));
      }
      return 0;
    }
    if (t4 >= 0 && cp <= 65535) {
      const segmentos = u16(t4 + 6) >> 1;
      const fin = t4 + 14, inicio = fin + segmentos * 2 + 2, delta = inicio + segmentos * 2, rango = delta + segmentos * 2;
      for (let i = 0; i < segmentos; i++) {
        if (cp > u16(fin + i * 2)) continue;
        const desde = u16(inicio + i * 2);
        if (cp < desde) return 0;
        const r = u16(rango + i * 2);
        if (!r) return cp + u16(delta + i * 2) & 65535;
        const g2 = u16(rango + i * 2 + r + (cp - desde) * 2);
        return g2 ? g2 + u16(delta + i * 2) & 65535 : 0;
      }
    }
    return 0;
  }
  const sabidos = /* @__PURE__ */ new Map();
  const anchoDe = (cp) => {
    let a = sabidos.get(cp);
    if (a === void 0) {
      a = avance(glifo(cp)) / porCuadro;
      sabidos.set(cp, a);
    }
    return a;
  };
  return {
    sube,
    baja,
    ancho(texto, tamano) {
      let total = 0;
      for (const letra of texto) total += anchoDe(letra.codePointAt(0) || 0);
      return total * tamano;
    }
  };
}

// src/lib/kop/archivos.ts
function rellenar(texto, vars) {
  let t = texto;
  for (const [k, v] of Object.entries(vars)) {
    const llave = `{${k}}`;
    t = t.includes(llave) ? t.split(llave).join(String(v)) : t.replace(k, () => String(v));
  }
  return t;
}

// contenido/motores/documento-de-negocio/letra.ts
var RANGOS = "20-7e,a0-17f,18f,192,1a0-1a1,1af-1b0,1f0,1fa-1ff,218-21b,237,259,2bc,2c6-2c7,2c9,2d8-2dd,2f3,300-301,303,309,30f,323,384-38a,38c,38e-3a1,3a3-3ce,3d1-3d2,3d6,400-486,488-513,1e00-1e01,1e3e-1e3f,1e80-1e85,1e9e,1ea0-1ef9,2010-2011,2013-2015,2017-201e,2020-2022,2025-2027,2030,2032-2033,2039-203a,203c,2044,2070,2074-208e,20a3-20a4,20a6-20ac,20b1,20b9-20ba,20bc-20bd,2105,2113,2116,2122,2126,212e,215b-215e,2202,2206,220f,2211-2212,221a,221e,222b,2248,2260,2264-2265,25a0,25ca-25cb,25cf".split(",").map((r) => r.split("-").map((x) => parseInt(x, 16))).map(([a, b = a]) => [a, b]);
var dibuja = (cp) => {
  let a = 0, z = RANGOS.length - 1;
  while (a <= z) {
    const m = a + z >> 1;
    if (cp < RANGOS[m][0]) z = m - 1;
    else if (cp > RANGOS[m][1]) a = m + 1;
    else return true;
  }
  return false;
};
var limpio = (s) => s.normalize("NFC").replace(/\r\n?|[\u2028\u2029\v\f]/g, "\n").replace(/[\t\u2000-\u200a\u202f\u205f\u3000]/g, " ").replace(/[\u0000-\u0009\u000e-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff]/g, "").replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
function noDibuja(s) {
  const t = s.normalize("NFC"), Seg = Intl.Segmenter, piezas = Seg ? [...new Seg(void 0, { granularity: "grapheme" }).segment(t)].map((x) => x.segment) : [...t];
  return [...new Set(piezas.filter((p) => [...limpio(p)].some((c) => c !== "\n" && !dibuja(c.codePointAt(0)))))];
}
function sinEso(s) {
  let t = s.normalize("NFC");
  for (const x of noDibuja(t)) t = t.split(x).join("");
  return t.replace(/ {2,}/g, " ").trim();
}
var canal = (v) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
var rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
var hex = (l) => "#" + l.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
var luz = (c) => {
  const [r, g2, b] = rgb(c).map(canal);
  return 0.2126 * r + 0.7152 * g2 + 0.0722 * b;
};
var contraste = (a, b) => {
  const x = luz(a), y = luz(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
var esColor = (c) => /^#[0-9a-f]{6}$/i.test(c);
var encima = (c) => contraste(c, "#ffffff") >= 4.5 ? "#ffffff" : "#1a1a1a";
function legible(c) {
  let x = rgb(c);
  for (let i = 0; i < 40 && contraste(hex(x), "#ffffff") < 4.5; i++) x = x.map((v) => v * 0.93);
  return hex(x);
}
var claro = (c, cuanto = 0.9) => hex(rgb(c).map((v) => v + (255 - v) * cuanto));
function enlace(s) {
  const t = limpio(s);
  if (!t || /\s/.test(t)) return null;
  const conEsquema = /^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^/?#]*\.[^/?#]*:\d/.test(t), e = conEsquema ? t : /^[^@/]+@[^@/]+\.[^@/]+$/.test(t) ? "mailto:" + t : "https://" + t;
  try {
    const u = new URL(e);
    if (!["http:", "https:", "mailto:", "tel:"].includes(u.protocol)) return null;
    if (/^http/.test(u.protocol) && (!/^[^.]+(\.[^.]+)+$/.test(u.hostname) || /^[\d.]+$/.test(u.hostname) || u.username)) return null;
    if (u.protocol === "mailto:" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(decodeURIComponent(u.pathname))) return null;
    if (u.protocol === "tel:" && !/^\+?[\d().-]{5,25}$/.test(u.pathname)) return null;
    return { va: u.href, dice: t.replace(/^(https?:\/\/|mailto:|tel:)/i, "").replace(/\/$/, "") };
  } catch {
    return null;
  }
}

// contenido/motores/documento-de-negocio/pdf.ts
var taller = null;
var cargarTaller = () => taller || (taller = (async () => {
  const de = (x) => x.default ?? x, [m, r] = await Promise.all([import("pdfmake/build/pdfmake"), import("pdfmake/build/fonts/Roboto")]);
  const pdfmake = de(m), letra = de(r), b64 = (n) => {
    const v = letra.vfs[n];
    return typeof v === "string" ? v : v.data;
  };
  pdfmake.addFontContainer(letra);
  pdfmake.setUrlAccessPolicy?.(() => false);
  pdfmake.setLocalAccessPolicy?.(() => false);
  return { pdfmake, normal: leerMedidas(b64("Roboto-Regular.ttf")), fuerte: leerMedidas(b64("Roboto-Medium.ttf")) };
})().catch((e) => {
  taller = null;
  throw e;
}));
var junto = (s) => limpio(s).split("\n").length <= 20;
var GRIS = "#5f6368";
var TINTA = "#1f1f1f";
var RAYA = "#dadce0";
var MARGEN = 46;
var ABAJO = 54;
var HOJAS = { carta: { width: 612, height: 792 }, a4: { width: 595.28, height: 841.89 } };
var Papel = class {
  constructor(taller2, hoja, color, t) {
    this.taller = taller2;
    this.hoja = hoja;
    this.t = t;
    /** Todo lo que se escribió, en orden: al comprobar tiene que estar en el PDF. */
    this.escrito = [];
    this.sumas = [];
    this.imagenes = 0;
    this.ancho = HOJAS[hoja].width - MARGEN * 2;
    this.alto = HOJAS[hoja].height - MARGEN - ABAJO;
    this.color = color;
    this.encima = encima(color);
    this.acento = legible(color);
    this.claro = claro(color);
  }
  x(s, mas3 = {}) {
    const text = limpio(s);
    if (text) this.escrito.push(text);
    return { text, ...mas3 };
  }
  /** Lo que mide un texto, con un pelo de más. */
  mide(s, tam, fuerte = false) {
    return Math.max(0, ...limpio(s).split("\n").map((l) => (fuerte ? this.taller.fuerte : this.taller.normal).ancho(l, tam))) * 1.01 + 0.5;
  }
  /** El tamaño con que cabe en una línea. */
  cabe(s, tam, ancho, min = 7, fuerte = true) {
    let x = tam;
    while (x > min && this.mide(s, x, fuerte) > ancho) x -= 0.5;
    return x;
  }
  imagen(i, w, h, mas3 = {}) {
    const e = Math.min(w / i.w, h / i.h);
    this.imagenes++;
    return { image: i.url, width: i.w * e, height: i.h * e, ...mas3 };
  }
  titulo(s, mas3 = {}) {
    return this.x(s, { fontSize: 12.5, bold: true, color: this.acento, margin: [0, 14, 0, 4], ...mas3 });
  }
  /** Un título con lo suyo: si es corto, no se separan. */
  seccion(titulo, texto) {
    const s = limpio(texto);
    return s ? [{ stack: [this.titulo(titulo), this.x(s)], unbreakable: s.length < 900 && s.split("\n").length < 14 }] : [];
  }
  /** Una lista de piezas de a `n` por fila, sin partir ninguna. */
  rejilla(l, n, hueco = 12) {
    const w = (this.ancho - hueco * (n - 1)) / n, body = [];
    for (let i = 0; i < l.length; i += n) body.push(Array.from({ length: n }, (_, k) => ({ stack: l[i + k] ? [l[i + k]] : [], margin: [0, 0, k < n - 1 ? hueco : 0, 10] })));
    return { table: { widths: Array.from({ length: n }, (_, k) => w + (k < n - 1 ? hueco : 0)), body, dontBreakRows: true }, layout: SIN };
  }
  /**
   * Una tabla con encabezado que se repite. Cada fila es una tabla de una fila con los mismos anchos: así la última puede llevar los
   * totales pegados y pasan juntos a la hoja siguiente.
   */
  tabla(cols, encabezado, filas, o) {
    const fila = (celdas, cabeza = false) => ({
      table: { widths: cols.map((c) => c.ancho - 12), body: [celdas.map((c, i) => ({ alignment: cols[i].derecha ? "right" : "left", ...c }))], dontBreakRows: true },
      layout: { hLineWidth: (i) => cabeza || i === 0 ? 0 : 0.6, vLineWidth: () => 0, hLineColor: () => RAYA, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 4.5, paddingBottom: () => 4.5 }
    });
    const body = [[fila(encabezado.map((e) => this.x(e, { bold: true, fontSize: Math.min(9, o.tam), color: this.encima })), true)]];
    Object.assign(body[0][0], { fillColor: this.color });
    filas.forEach((f, i) => body.push([i === filas.length - 1 && o.pegado ? { stack: [fila(f), o.pegado] } : fila(f)]));
    return { table: { widths: [this.ancho], headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, body }, layout: SIN, fontSize: o.tam };
  }
  async listo(content, o) {
    const pie = limpio(o.titulo);
    return this.taller.pdfmake.createPdf({
      pageSize: HOJAS[this.hoja],
      pageMargins: [MARGEN, MARGEN, MARGEN, ABAJO],
      language: o.lang,
      info: { title: pie, creator: " ", producer: " " },
      defaultStyle: { font: "Roboto", fontSize: 10, lineHeight: 1.2, color: TINTA },
      content,
      ...o.arriba ? { background: (n) => n === 1 ? o.arriba : null } : {},
      footer: (n, de) => de > 1 ? { text: `${pie} \xB7 ${rellenar(this.t.pagina, { A: n, B: de })}`, fontSize: 8, color: GRIS, alignment: "center", margin: [MARGEN, 22, MARGEN, 0] } : null
    }).getBlob();
  }
};
var SIN = { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 };
async function papel(hoja, color, t) {
  let x;
  try {
    x = await cargarTaller();
  } catch (e) {
    return fallar("carga", e);
  }
  return new Papel(x, hoja, color, t);
}

// contenido/motores/documento-de-negocio/comprobar.ts
async function trozos(f) {
  const { doc } = await abrirPdf(f), lista = [];
  let dentro = true;
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), c = await p.getTextContent(), ancho = p.view[2];
    for (const i of c.items) if ("str" in i && i.str && i.transform[5] > ABAJO - 4) {
      lista.push({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, pagina: n });
      if (i.str.trim() && (i.transform[4] < 0 || i.transform[4] + i.width > ancho || i.transform[5] > p.view[3])) dentro = false;
    }
    p.cleanup();
  }
  return { paginas: doc.numPages, lista, dentro };
}
var junto2 = (s) => s.normalize("NFKC").replace(/[\s\u00a0]+/g, "");
var igual = (a, b) => !!a && !!b && a.n * diez(b.d) === b.n * diez(a.d);
function dicenLoMismo(lista, escrito) {
  const todo = junto2(lista.map((x) => x.s).join(""));
  return escrito.every((s) => todo.includes(junto2(s)));
}
var sumanBien = (sumas, e) => sumas.every((s) => {
  const l = s.partes.map((p) => releer(p, e));
  if (l.some((x) => !x)) return false;
  const d = Math.max(0, ...l.map((x) => x.d));
  return igual({ n: l.reduce((a, x) => a + x.n * diez(d - x.d), B0), d }, releer(s.total, e));
});
function cuadra(lista, L, r) {
  const lineas = [];
  for (const t of lista) {
    const l = lineas.find((x) => x[0].pagina === t.pagina && Math.abs(x[0].y - t.y) < 1.5);
    if (l) l.push(t);
    else lineas.push([t]);
  }
  lineas.sort((a2, b) => a2[0].pagina - b[0].pagina || b[0].y - a2[0].y);
  const e = L.moneda.estilo, en = (l, c2) => c2 ? l.filter((t) => t.x >= c2[0] - 1 && t.x + t.w <= c2[1] + 1).sort((a2, b) => a2.x - b.x).map((t) => t.s).join("") : "", cifra = (s) => /\d/.test(s) ? releer(s, e) : null;
  const filas = [];
  let ultima = -1;
  lineas.forEach((l, i) => {
    if (filas.length === L.filas.length) return;
    const cantidad = cifra(en(l, r.cantidad)), precio = r.precio ? cifra(en(l, r.precio)) : CERO, tasa = r.tasa ? cifra(en(l, r.tasa)) : L.cuenta?.grupos[0]?.tasa ?? CERO, importe = en(l, r.importe);
    if (!cantidad || !precio || !tasa || r.importe && !cifra(importe)) return;
    filas.push({ cantidad, precio, tasa, importe });
    ultima = i;
  });
  if (filas.length !== L.filas.length) return false;
  if (!L.precios || !L.cuenta) return !L.precios;
  const leidos = lineas.slice(ultima + 1).map((l) => en(l, r.totales)).filter((s) => cifra(s)).slice(0, L.totales.length);
  if (leidos.length !== L.totales.length) return false;
  const c = cuentas({ renglones: filas, impuesto: L.impuesto, descuento: L.descuento, anticipo: L.anticipo, D: L.D }), D = L.D, es = (s, n) => igual(cifra(s.replace(/^-/, "")), { n, d: D });
  let g2 = 0;
  const debe = L.totales.map((t) => t.que === "suma" ? c.suma : t.que === "descuento" ? c.descuento : t.que === "rebajado" ? c.rebajado : t.que === "total" ? c.total : t.que === "anticipo" ? c.anticipo : t.que === "saldo" ? c.saldo : c.grupos[g2++]?.impuesto ?? -B1);
  const a = (q) => {
    const i = L.totales.findIndex((t) => t.que === q);
    return i < 0 ? null : cifra(leidos[i]);
  }, menos = a("anticipo"), saldo = a("saldo"), total = a("total");
  return filas.every((f, i) => es(f.importe, c.importes[i])) && debe.every((n, i) => es(leidos[i].replace(/^.*?-/, ""), n) && junto2(leidos[i]) === junto2(L.totales[i].valor)) && (!menos || !saldo || igual({ n: menos.n * diez(D - menos.d) + saldo.n * diez(D - saldo.d), d: D }, total));
}
async function abrirYLeer(f, usar) {
  try {
    return usar(await trozos(f));
  } catch (e) {
    soltarPdf(f);
    throw e;
  }
}

// contenido/motores/documento-de-negocio/fechas.ts
var fechas_exports = {};
__export(fechas_exports, {
  corta: () => corta,
  delMes: () => delMes,
  esDia: () => esDia,
  hoy: () => hoy,
  larga: () => larga,
  mas: () => mas,
  mesPasado: () => mesPasado,
  meses: () => meses
});
var dos = (n) => String(n).padStart(2, "0");
var hoy = (d = /* @__PURE__ */ new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
var utc = (dia) => {
  const m = dia.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};
var aDia = (d) => d.toISOString().slice(0, 10);
var esDia = (dia) => {
  const d = utc(dia);
  return !!d && !Number.isNaN(+d) && aDia(d) === dia && d.getUTCFullYear() >= 1900;
};
var mas = (dia, n) => {
  const d = utc(dia);
  d.setUTCDate(d.getUTCDate() + n);
  return aDia(d);
};
var larga = (dia, lang) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utc(dia));
var corta = (dia, lang) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(utc(dia));
var delMes = (mes, lang) => new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(utc(mes + "-01"));
var meses = (lang) => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, i, 15))));
var mesPasado = (d = /* @__PURE__ */ new Date()) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth() - 1, 1));
  return aDia(x).slice(0, 7);
};

// contenido/motores/documento-de-negocio/problemas.ts
var ES_NUMERO = /(?:^|\.)(?:cantidad|tasa|descuento|anticipo|valor|sin|con|todo|antes(?:Sin|Con|Todo)|vis|alcance|inter|clics|invertido|usos|ventas)$|^renglones\.\d+\.precio$/;
var LINEAS = 25;
var DE = { mal: "numero_malo", largo: "numero_largo", dudoso: "numero_dudoso" };
var Revision = class {
  constructor(miles) {
    this.miles = miles;
    this.lista = [];
  }
  pon(codigo, ruta, que) {
    if (!this.lista.some((p) => p.ruta === ruta)) this.lista.push({ codigo, ruta, que });
  }
  de(r, ruta) {
    if (r.que === "bien") return r.v;
    if (r.que !== "vacio") this.pon(DE[r.que], ruta);
    return null;
  }
  /** Null: vacío, o no se entiende (y quedó anotado). */
  num(s, ruta) {
    return this.de(leer2(s, this.miles), ruta);
  }
  porcentaje(s, ruta, max = 100) {
    const v = this.num(s.replace(/\s*%\s*$/, ""), ruta);
    if (v && v.n > BigInt(max) * B10 ** BigInt(v.d)) {
      this.pon(ruta === "descuento" ? "descuento_mayor" : "porcentaje_malo", ruta);
      return null;
    }
    return v;
  }
  /** Un número de redes, entero. */
  entero(s, ruta, signo = false) {
    const v = this.de(leerCantidad(s, this.miles, { signo }), ruta);
    if (v?.d) {
      this.pon("numero_malo", ruta);
      return null;
    }
    return v;
  }
  cantidad(s, ruta) {
    const r = leerCantidad(s, this.miles, { porcentaje: true }), v = this.de(r, ruta);
    return v && { v, porcentaje: !!r.porcentaje };
  }
  dia(s, ruta, desde) {
    if (!s) return "";
    if (!esDia(s)) {
      this.pon("fecha_mala", ruta);
      return "";
    }
    if (desde && s < desde) this.pon("fecha_antes", ruta);
    return s;
  }
  enlace(s, ruta) {
    if (!limpio(s)) return null;
    const e = enlace(s);
    if (!e) this.pon("enlace_malo", ruta);
    return e;
  }
  /** Todos los textos del documento: que se puedan dibujar. */
  letras(x, ruta = "") {
    if (typeof x === "string") {
      if (ES_NUMERO.test(ruta) || /^data:/.test(x)) return;
      const q = noDibuja(x);
      if (q.length) this.pon("letra_no", ruta, q);
    } else if (Array.isArray(x)) x.forEach((y, i) => this.letras(y, `${ruta}.${i}`));
    else if (x && typeof x === "object" && !("url" in x)) for (const [k, v] of Object.entries(x)) this.letras(v, ruta ? `${ruta}.${k}` : k);
  }
};
var hayAlgo = (x, base) => typeof x === "string" ? !!limpio(x) && x !== base : Array.isArray(x) ? x.some((y) => hayAlgo(y, Array.isArray(base) ? base[0] : void 0)) : !!x && typeof x === "object" ? Object.entries(x).some(([k, v]) => k !== "id" && hayAlgo(v, base?.[k])) : false;

// contenido/motores/documento-de-negocio/modelo.ts
var COMUN = { color: "#1e3a8a", hoja: "carta", miles: "", moneda: "USD", notas: "", logo: null };
var RENGLON = { id: 0, descripcion: "", cantidad: "1", unidad: "", precio: "", tasa: "" };
var NEGOCIO = {
  ...COMUN,
  presupuesto: false,
  emisor: { nombre: "", idNombre: "", idValor: "", telefono: "", correo: "", direccion: "" },
  cliente: { nombre: "", datos: "" },
  numero: "001",
  fecha: "",
  renglones: [RENGLON],
  impuesto: "no",
  impuestoNombre: "",
  tasa: "",
  descuentoClase: "porcentaje",
  descuento: "",
  anticipo: "",
  vence: "15",
  venceFecha: "",
  incluye: "",
  entrega: "",
  pago: "",
  sinPrecios: false,
  entregaFecha: "",
  entregaLugar: "",
  cotizacion: "",
  autoriza: "",
  firma: null
};
var QUES = ["seguidores", "alcance", "visualizaciones", "interacciones", "otro"];
var NUMERO = { id: 0, que: "seguidores", otro: "", valor: "", origen: "", dias: "", visto: "" };
var RED = { id: 0, red: "", usuario: "", numeros: [NUMERO] };
var TRABAJO = { id: 0, tema: "", propio: false, nombre: "", hiciste: "", enlace: "", resultado: "" };
var OFERTA = { id: 0, que: "", precio: "" };
var ENLACE = { id: 0, enlace: "" };
var FOTO = { id: 0, img: null, pie: "" };
var MEDIA = {
  ...COMUN,
  nombre: "",
  usuario: "",
  tema: "",
  presentacion: "",
  redes: [RED],
  edades: "",
  paises: "",
  ciudades: "",
  trabajos: [TRABAJO],
  fotos: [FOTO],
  ofrece: [OFERTA],
  correo: "",
  telefono: "",
  enlaces: [ENLACE],
  conColor: false
};
var METRICAS = ["vis", "alcance", "inter", "clics", "nuevos"];
var SUMABLES = ["vis", "inter", "clics"];
var MEDIDA = { junto: false, sin: "", con: "", todo: "", antesSin: "", antesCon: "", antesTodo: "" };
var REDMES = { id: 0, red: "", vis: MEDIDA, alcance: MEDIDA, inter: MEDIDA, clics: MEDIDA, nuevos: MEDIDA, invertido: "" };
var MEJOR = { id: 0, que: "", red: "", enlace: "", porque: "", img: null };
var PUBLICACION = { id: 0, red: "", formato: "", fecha: "", enlace: "", anuncios: "sin", vis: "", alcance: "", inter: "", clics: "" };
var INFORME = {
  ...COMUN,
  campana: false,
  cliente: "",
  autor: "",
  mes: "",
  comparar: false,
  redes: [REDMES],
  mejores: [MEJOR],
  hizo: "",
  aprendio: "",
  sigue: "",
  nombreCampana: "",
  publicaciones: [PUBLICACION],
  invertido: "",
  cupon: "",
  usos: "",
  ventas: "",
  capturas: [FOTO]
};
var MUESTRA = { cotizacion: NEGOCIO, orden: NEGOCIO, "media-kit": MEDIA, informe: INFORME };
var TOPES = { renglones: 200, redes: 8, numeros: 6, trabajos: 30, fotos: 6, ofrece: 12, enlaces: 6, mejores: 6, publicaciones: 40, capturas: 12 };
var VACIAS = ["trabajos", "fotos", "ofrece", "enlaces", "mejores", "capturas"];
function alCambiarMiles(d, antes, nuevo, ruta = "") {
  if (!antes || antes === nuevo) return [];
  if (typeof d === "string") {
    const r = ES_NUMERO.test(ruta) ? leerCantidad(d, nuevo, { signo: true, porcentaje: true }) : null;
    return r?.que === "bien" && r.otra ? [[ruta, r.otra.texto]] : [];
  }
  return d && typeof d === "object" ? Object.entries(d).flatMap(([k, v]) => alCambiarMiles(v, antes, nuevo, ruta ? `${ruta}.${k}` : k)) : [];
}
var cuenta = 0;
var nuevoId = () => ++cuenta;
var copia = (x) => Array.isArray(x) ? x.map(copia) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "id" ? nuevoId() : copia(v)])) : x;
function vacio(a, moneda = "USD", hoja = "carta") {
  const d = copia(MUESTRA[a]);
  for (const k of VACIAS) if (k in d) d[k] = [];
  d.moneda = moneda;
  d.hoja = hoja;
  if ("fecha" in d) d.fecha = hoy();
  if ("mes" in d) d.mes = mesPasado();
  return d;
}
var ELEGIBLES = {
  hoja: ["carta", "a4"],
  miles: ["", ".", ","],
  impuesto: ["no", "suma", "incluido"],
  descuentoClase: ["porcentaje", "valor"],
  vence: ["7", "15", "30", "otra"],
  que: QUES,
  anuncios: ["sin", "con", "no"]
};
var esImagen = (x) => {
  const i = x;
  return !!i && typeof i === "object" && typeof i.url === "string" && /^data:image\/(png|jpeg);base64,/.test(i.url) && i.w > 0 && i.h > 0;
};
var IMAGENES = ["logo", "firma", "img"];
var FORMAS = { color: esColor, mes: (x) => /^\d{4}-(0[1-9]|1[0-2])$/.test(x), moneda: (x) => /^[A-Z]{3}$/.test(x) };
function sano(m, x, clave = "", base = m) {
  if (IMAGENES.includes(clave)) return esImagen(x) ? { url: x.url, w: x.w, h: x.h } : null;
  if (Array.isArray(m)) return Array.isArray(x) ? x.slice(0, TOPES[clave] ?? 50).filter((e2) => e2 && typeof e2 === "object").map((e2) => sano(m[0], e2)) : base;
  if (m && typeof m === "object") {
    const o = x && typeof x === "object" ? x : {}, b = base ?? m;
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, k === "id" ? nuevoId() : k in o ? sano(v, o[k], k, b[k]) : b[k]]));
  }
  const e = clave === "que" && typeof m === "string" && !QUES.includes(m) ? null : ELEGIBLES[clave];
  return typeof x === typeof m && (!e || e.includes(x)) && (!FORMAS[clave] || FORMAS[clave](x)) ? typeof x === "string" ? x.slice(0, 3e3) : x : base;
}
var siguiente = (n) => {
  const m = n.match(/^([\s\S]*?)(\d+)(\D*)$/);
  return m ? m[1] + String(BigInt(m[2]) + B1).padStart(m[2].length, "0") + m[3] : n ? n + "-2" : "";
};
function otra(a, d) {
  const n = vacio(a, d.moneda, d.hoja);
  if (a === "cotizacion" || a === "orden") {
    const x2 = d, y2 = n;
    return { ...y2, color: x2.color, miles: x2.miles, notas: x2.notas, logo: x2.logo, presupuesto: x2.presupuesto, emisor: x2.emisor, numero: siguiente(x2.numero), impuesto: x2.impuesto, impuestoNombre: x2.impuestoNombre, tasa: x2.tasa, vence: x2.vence === "otra" ? "15" : x2.vence, anticipo: x2.anticipo, incluye: a === "orden" ? x2.incluye : "", entrega: x2.entrega, pago: x2.pago, sinPrecios: x2.sinPrecios, entregaLugar: x2.entregaLugar, autoriza: x2.autoriza, firma: x2.firma };
  }
  if (a === "media-kit") return copia(d);
  const x = d, y = n;
  return { ...y, color: x.color, miles: x.miles, logo: x.logo, campana: x.campana, cliente: x.cliente, autor: x.autor, comparar: x.comparar, redes: x.redes.map((r) => ({ ...copia(REDMES), red: r.red })) };
}
function paraGuardar(a, d) {
  if (a === "cotizacion" || a === "orden") {
    const x2 = d;
    return { ...otra(a, d), numero: x2.numero, firma: null, renglones: void 0, cliente: void 0, fecha: void 0 };
  }
  const sin = (l) => l.map((e) => ({ ...e, img: null }));
  if (a === "media-kit") return { ...d, fotos: [] };
  const x = d;
  return { ...x, mejores: sin(x.mejores), capturas: [] };
}

// contenido/motores/documento-de-negocio/informe.ts
var mas2 = (a, b) => {
  const d = Math.max(a.d, b.d), p = (x) => x.n * B10 ** BigInt(d - x.d);
  return { n: p(a) + p(b), d };
};
var suma = (l) => l.length && l.every(Boolean) ? l.reduce(mas2) : null;
var CAMPOS = ["vis", "alcance", "inter", "clics"];
function cambio(x, t, e) {
  if (!x.antes) return "";
  const antes = rellenar(t.antes, { N: escribir(x.antes, e) }), d = Math.max(x.v.d, x.antes.d), u = (y) => y.n * B10 ** BigInt(d - y.d), dif = u(x.v) - u(x.antes), base = u(x.antes), abs = dif < B0 ? -dif : dif, signo = dif > B0 ? "+" : dif < B0 ? "-" : "";
  if (!dif) return `${antes}
${t.igual}`;
  const cuanto = signo + escribir({ n: abs, d }, e);
  if (base <= B0) return `${antes}
${cuanto}`;
  const decimas = redondo(abs * B1000, base), p = decimas === B0 ? t.casiNada : signo + rellenar(t.pct, { N: escribir(decimas < B100 ? { n: decimas, d: 1 } : { n: redondo(abs * B100, base), d: 0 }, e) });
  return `${antes}
${cuanto} (${p})`;
}
function leerInforme(d, t, lang) {
  const R = new Revision(d.miles), moneda = monedaDe(d.moneda, lang, d.miles), vacios = { redes: [], total: [], publicaciones: [] };
  const sale = { problemas: R.lista, moneda, ...vacios, invertido: null, mejores: [], usos: null, ventas: null };
  if (!limpio(d.cliente)) R.pon("falta_nombre", "cliente");
  if (!d.campana) {
    d.redes.forEach((r, i) => {
      const medidas = METRICAS.flatMap((que) => {
        const m = r[que], q = `redes.${i}.${que}.`, signo = que === "nuevos", lee = (k, a) => {
          const v2 = R.entero(m[k], q + k, signo), antes = d.comparar ? R.entero(m[a], q + a, signo) : null;
          return v2 && { v: v2, antes };
        };
        if (m.junto) {
          const todo = lee("todo", "antesTodo");
          return todo ? [{ que, junto: true, sin: null, con: null, todo }] : [];
        }
        const sin = lee("sin", "antesSin"), con4 = lee("con", "antesCon");
        if (!sin && !con4) return [];
        const v = SUMABLES.includes(que) ? suma([sin?.v ?? null, con4?.v ?? null]) : null;
        return [{ que, junto: false, sin, con: con4, todo: v && { v, antes: suma([sin.antes, con4.antes]) } }];
      });
      const invertido = R.num(r.invertido, `redes.${i}.invertido`), algo = medidas.length || invertido;
      if (!limpio(r.red) && algo) R.pon("falta_red", `redes.${i}.red`);
      if (limpio(r.red) && algo) sale.redes.push({ red: limpio(r.red), medidas, invertido });
    });
    if (!sale.redes.length && !R.lista.some((p) => p.ruta.startsWith("redes"))) R.pon("falta_numero", d.redes.length ? `redes.0.${limpio(d.redes[0].red) ? d.redes[0].vis.junto ? "vis.todo" : "vis.sin" : "red"}` : "redes");
    if (sale.redes.length > 1) for (const que of SUMABLES) {
      const l = sale.redes.map((r) => r.medidas.find((m) => m.que === que)), junta = (k) => {
        const v = suma(l.map((m) => m?.[k]?.v ?? null));
        return v && { v, antes: suma(l.map((m) => m?.[k]?.antes ?? null)) };
      }, todo = junta("todo");
      if (todo) {
        const separado = l.every((m) => m && !m.junto);
        sale.total.push({ que, junto: !separado, sin: separado ? junta("sin") : null, con: separado ? junta("con") : null, todo });
      }
    }
    if (sale.redes.length > 1) sale.invertido = suma(sale.redes.map((r) => r.invertido));
    d.mejores.forEach((m, i) => {
      if (!hayAlgo({ ...m, img: null }, MEJOR) && !m.img) return;
      if (!limpio(m.que)) R.pon("falta_titulo", `mejores.${i}.que`);
      sale.mejores.push({ i, enlace: R.enlace(m.enlace, `mejores.${i}.enlace`) });
    });
  } else {
    d.publicaciones.forEach((p, i) => {
      if (!hayAlgo({ ...p, anuncios: "" }, PUBLICACION)) return;
      const q = `publicaciones.${i}.`;
      if (!limpio(p.red)) R.pon("falta_red", q + "red");
      sale.publicaciones.push({ red: limpio(p.red), formato: limpio(p.formato), fecha: R.dia(p.fecha, q + "fecha"), enlace: R.enlace(p.enlace, q + "enlace"), anuncios: p.anuncios, n: Object.fromEntries(CAMPOS.map((k) => [k, R.entero(p[k], q + k)])) });
    });
    if (!sale.publicaciones.length) R.pon("falta_red", d.publicaciones.length ? "publicaciones.0.red" : "publicaciones");
    sale.invertido = R.num(d.invertido, "invertido");
    sale.ventas = R.num(d.ventas, "ventas");
    sale.usos = R.entero(d.usos, "usos");
  }
  R.letras(d.campana ? { ...d, redes: [], mejores: [], hizo: "", aprendio: "", sigue: "", autor: d.autor } : { ...d, publicaciones: [], capturas: [], cupon: "", nombreCampana: "" });
  return sale;
}
var con = (l) => l.filter(Boolean);
async function hojaInforme(d, L, lang, t) {
  const P = await papel(d.hoja, d.color, t), e = L.moneda.estilo, N = (v) => escribir(v, e), $ = (v) => plata(v, L.moneda, v.d ? Math.max(2, L.moneda.dec) : L.moneda.dec), gris = { color: GRIS, fontSize: 8.5 };
  const titulo = d.campana ? t.tituloCampana : t.tituloInforme, sub = d.campana ? limpio(d.nombreCampana) : d.mes ? delMes(d.mes, lang) : "", mayus = sub && !d.campana ? sub[0].toLocaleUpperCase(lang) + sub.slice(1) : sub;
  const cabeza = { columns: con([{ width: P.ancho - (d.logo ? 186 : 0), stack: con([
    P.x(titulo, { bold: true, fontSize: P.cabe(titulo, 22, P.ancho - (d.logo ? 190 : 0), 13), color: P.acento, lineHeight: 1.1 }),
    mayus && P.x(mayus, { fontSize: 13, bold: true, margin: [0, 2, 0, 0] }),
    { text: con([P.x(t.para, { color: GRIS }), { text: "  " }, P.x(d.cliente, { bold: true })]), margin: [0, 8, 0, 0] },
    limpio(d.autor) && { text: [P.x(t.preparo, { color: GRIS }), { text: "  " }, P.x(d.autor)] }
  ]) }, d.logo && { width: 170, stack: [P.imagen(d.logo, 170, 70, { alignment: "right" })] }]), columnGap: 16 };
  const raya = { canvas: [{ type: "line", x1: 0, y1: 0, x2: P.ancho, y2: 0, lineWidth: 1.5, lineColor: d.color }], margin: [0, 12, 0, 0] };
  const content = [cabeza, raya];
  const apunta = (partes, total) => P.sumas.push({ partes: partes.map((x) => N(x)), total: N(total) });
  if (!d.campana) {
    content.push(...P.seccion(t.hizo, d.hizo));
    const celda = (x, fuerte = false) => x ? { stack: con([P.x(N(x.v), { bold: fuerte, fontSize: P.cabe(N(x.v), 11, 100, 7), noWrap: true }), x.antes && P.x(cambio(x, t, e), { ...gris, fontSize: 7.5 })]) } : { text: "" };
    const tablaDe = (medidas, rotulo, ayuda, pegado) => {
      const separa = medidas.some((m) => !m.junto), n = separa ? 3 : 1, w = separa ? 112 : 170, cols = [{ ancho: P.ancho - w * n }, ...Array.from({ length: n }, () => ({ ancho: w, derecha: true }))];
      const filas = medidas.map((m) => {
        const nombre = { stack: con([P.x(t.metricas[m.que], { bold: true }), ayuda && P.x(t.explica[m.que], gris), m.junto && P.x(t.noSeparado, gris)]) };
        if (!separa) return [nombre, celda(m.todo, true)];
        if (m.junto) return [nombre, { text: "" }, { text: "" }, celda(m.todo, true)];
        if (m.todo && m.sin && m.con) apunta([m.sin.v, m.con.v], m.todo.v);
        return [nombre, celda(m.sin), celda(m.con), m.todo ? celda(m.todo, true) : SUMABLES.includes(m.que) ? { text: "" } : P.x(t.noSeSuma, gris)];
      });
      return P.tabla(cols, [rotulo, ...separa ? [t.sinAnuncios, t.conAnuncios, t.enTotal] : [t.valor]], filas, { tam: 10, pegado });
    };
    const vistas = /* @__PURE__ */ new Set();
    L.redes.forEach((r, i) => {
      const inv = r.invertido ? { text: [P.x(t.invertido, { color: GRIS }), { text: "  " }, P.x($(r.invertido), { bold: true })], margin: [6, 8, 0, 0] } : null, nueva = r.medidas.some((m) => !vistas.has(m.que));
      r.medidas.forEach((m) => vistas.add(m.que));
      if (i === 0) content.push(P.titulo(t.losNumeros, { margin: [0, 18, 0, 2], headlineLevel: 1 }));
      content.push({ margin: [0, 8, 0, 6], ...r.medidas.length ? tablaDe(r.medidas, r.red, nueva, inv) : { stack: con([P.x(r.red, { bold: true }), inv]) } });
    });
    if (L.total.length || L.invertido) {
      for (const m of L.total) {
        const l = L.redes.map((r) => r.medidas.find((x) => x.que === m.que));
        apunta(l.map((x) => x.todo.v), m.todo.v);
        if (m.sin && m.con) {
          apunta(l.map((x) => x.sin.v), m.sin.v);
          apunta(l.map((x) => x.con.v), m.con.v);
        }
      }
      if (L.invertido) P.sumas.push({ partes: L.redes.map((r) => $(r.invertido)), total: $(L.invertido) });
      const inv = L.invertido ? { text: [P.x(t.invertidoTotal, { color: GRIS }), { text: "  " }, P.x($(L.invertido), { bold: true })], margin: [6, 8, 0, 0] } : null;
      content.push({ margin: [0, 8, 0, 6], ...L.total.length ? tablaDe(L.total, t.todasLasRedes, false, inv) : { stack: con([inv]) } });
    }
    if (L.redes.length > 1 && L.redes.some((r) => r.medidas.some((m) => m.que === "alcance")) || L.redes.some((r) => r.medidas.some((m) => m.que === "alcance" && !m.junto))) content.push(P.x(t.porQueAlcance, { ...gris, margin: [0, 2, 0, 0] }));
    L.mejores.forEach(({ i, enlace: enlace2 }, k) => {
      const m = d.mejores[i], texto = con([P.x([limpio(m.que), limpio(m.red)].filter(Boolean).join(" \xB7 "), { bold: true, fontSize: 11 }), limpio(m.porque) && P.x(m.porque, { margin: [0, 3, 0, 0] }), enlace2 && P.x(enlace2.dice, { ...gris, link: enlace2.va, decoration: "underline", margin: [0, 3, 0, 0] })]);
      content.push({ unbreakable: junto(m.porque), stack: con([k === 0 && P.titulo(t.mejores), { columns: con([m.img && { width: 110, stack: [P.imagen(m.img, 110, 140)] }, { width: P.ancho - (m.img ? 124 : 0), stack: texto }]), columnGap: 14, margin: [0, 0, 0, 12] }]) });
    });
    content.push(...P.seccion(t.aprendio, d.aprendio), ...P.seccion(t.sigue, d.sigue), ...P.seccion(t.notas, d.notas));
  } else {
    const hay = CAMPOS.filter((k) => L.publicaciones.some((p) => p.n[k])), w = 78, cols = [{ ancho: P.ancho - w * hay.length }, ...hay.map(() => ({ ancho: w, derecha: true }))], cuenta2 = (v) => v ? P.x(N(v), { fontSize: P.cabe(N(v), 10, w - 12, 6, false), noWrap: true }) : { text: "" };
    const filas = L.publicaciones.map((p) => [{ stack: con([P.x([p.red, p.formato].filter(Boolean).join(" \xB7 "), { bold: true }), P.x([p.fecha && corta(p.fecha, lang), p.anuncios === "sin" ? t.sinAnuncios : p.anuncios === "con" ? t.conAnuncios : t.noSeparado].filter(Boolean).join(" \xB7 "), gris), p.enlace && P.x(p.enlace.dice, { ...gris, link: p.enlace.va, decoration: "underline" })]) }, ...hay.map((k) => cuenta2(p.n[k]))]);
    const todas = L.publicaciones, varias = todas.length > 1, sinA = todas.filter((p) => p.anuncios === "sin"), conA = todas.filter((p) => p.anuncios === "con"), suman = hay.filter((k) => k !== "alcance" && suma(todas.map((p) => p.n[k])));
    const filaTotal = (dice, l, fuerte) => [P.x(dice, { bold: fuerte }), ...hay.map((k) => {
      if (k === "alcance") return fuerte ? P.x(t.noSeSuma, gris) : { text: "" };
      const v = suma(l.map((p) => p.n[k]));
      if (!v || !fuerte && !suman.includes(k)) return { text: "" };
      apunta(l.map((p) => p.n[k]), v);
      return { ...cuenta2(v), bold: fuerte };
    })];
    const totales = varias && suman.length ? [...sinA.length && conA.length && sinA.length + conA.length === todas.length ? [filaTotal(t.sinAnuncios, sinA, false), filaTotal(t.conAnuncios, conA, false)] : [], filaTotal(t.total, todas, true)] : [];
    const pegado = totales.length ? { table: { widths: cols.map((c) => c.ancho - 12), body: totales.map((f) => f.map((c, i) => ({ alignment: cols[i].derecha ? "right" : "left", ...c }))) }, layout: { hLineWidth: (i) => i === 0 ? 1.2 : 0, vLineWidth: () => 0, hLineColor: () => d.color, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 5, paddingBottom: () => 3, fillColor: () => P.claro } } : null;
    if (todas.length) content.push(P.titulo(rellenar(todas.length === 1 ? t.unaPublicacion : t.publicaciones, { N: todas.length }), { headlineLevel: 1 }), P.tabla(cols, [t.publicacion, ...hay.map((k) => t.metricas[k])], filas, { tam: 10, pegado }));
    if (hay.length) content.push({ stack: hay.map((k) => ({ text: con([P.x(t.metricas[k] + ":", { bold: true }), { text: " " }, P.x(t.explica[k])]) })), ...gris, margin: [0, 10, 0, 0] });
    if (hay.includes("alcance") && varias) content.push(P.x(t.porQueAlcance, { ...gris, margin: [0, 4, 0, 0] }));
    const datos = [[t.invertido, L.invertido && $(L.invertido)], [t.cupon, limpio(d.cupon)], [t.usos, L.usos && N(L.usos)], [t.ventas, L.ventas && $(L.ventas)]].filter(([, v]) => v).map(([k, v]) => ({ stack: [P.x(k, gris), P.x(v, { bold: true, fontSize: P.cabe(v, 14, P.ancho / 4 - 12, 7) })] }));
    if (datos.length) content.push({ unbreakable: true, stack: [P.titulo(t.ademas), P.rejilla(datos, 4)] });
    content.push(...P.seccion(t.comentario, d.notas));
    const capturas = d.capturas.filter((c) => c.img).map((c) => ({ stack: con([P.imagen(c.img, (P.ancho - 24) / 3, 300), limpio(c.pie) && P.x(c.pie, { ...gris, margin: [0, 3, 0, 0] })]) }));
    for (let i = 0; i < capturas.length; i += 3) content.push({ unbreakable: true, stack: con([i === 0 && P.titulo(t.capturas), P.rejilla(capturas.slice(i, i + 3), 3)]) });
  }
  const pdf = await P.listo(content, { titulo: [titulo, mayus].filter(Boolean).join(" \xB7 "), lang });
  return { pdf, papel: P };
}

// contenido/motores/documento-de-negocio/hoja-negocio.ts
var con2 = (l) => l.filter(Boolean);
function logoDe(P, i, w = 170, h = 64) {
  return i ? [P.imagen(i, w, h, { margin: [0, 0, 0, 8] })] : [];
}
async function hojaNegocio(a, d, L, lang, t) {
  const P = await papel(d.hoja, d.color, t), orden = a === "orden", titulo = orden ? t.tituloOrden : d.presupuesto ? t.tituloPresupuesto : t.tituloCotizacion, e = d.emisor, numero = limpio(d.numero);
  const gris = { color: GRIS, fontSize: 9 }, dato = (rotulo, valor, mas3 = {}) => !!limpio(valor) && { text: [P.x(rotulo, { color: GRIS }), { text: "  " }, P.x(valor, { bold: true })], margin: [0, 0, 0, 2], ...mas3 };
  const correo = enlace(e.correo);
  const mios = con2([
    limpio(e.idValor) && P.x([limpio(e.idNombre), limpio(e.idValor)].filter(Boolean).join(" "), gris),
    limpio(e.telefono) && P.x(e.telefono, gris),
    limpio(e.correo) && P.x(e.correo, { ...gris, ...correo?.va.startsWith("mailto:") ? { link: correo.va } : {} }),
    limpio(e.direccion) && P.x(e.direccion, gris)
  ]);
  const izquierda = [...logoDe(P, d.logo), ...orden && d.logo ? [] : [P.x(e.nombre, { bold: true, fontSize: 13 })], ...orden ? [] : mios];
  const mitad = P.ancho * 0.52, tamTitulo = P.cabe(titulo, 22, P.ancho - mitad - 10, 12);
  const derecha = con2([
    P.x(titulo, { bold: true, fontSize: tamTitulo, color: P.acento, margin: [0, 0, 0, 6] }),
    dato(t.numero, numero),
    d.fecha && dato(t.fecha, larga(d.fecha, lang)),
    L.vence && dato(t.vence, larga(L.vence, lang)),
    orden && dato(t.segun, d.cotizacion)
  ]);
  const cabeza = { columns: [{ width: mitad, stack: izquierda }, { width: P.ancho - mitad - 10, stack: derecha, alignment: "right" }], columnGap: 10 };
  const raya = { canvas: [{ type: "line", x1: 0, y1: 0, x2: P.ancho, y2: 0, lineWidth: 1.5, lineColor: d.color }], margin: [0, 12, 0, 14] };
  const bloque = (rotulo, l) => ({ stack: [P.x(rotulo, { fontSize: 9, bold: true, color: P.acento, margin: [0, 0, 0, 2] }), ...l] });
  const cliente = con2([limpio(d.cliente.nombre) && P.x(d.cliente.nombre, { bold: true, fontSize: 11 }), limpio(d.cliente.datos) && P.x(d.cliente.datos, gris)]);
  const entrega = orden ? con2([d.entregaFecha && P.x(larga(d.entregaFecha, lang), { bold: true }), limpio(d.entregaLugar) && P.x(d.entregaLugar)]) : [];
  const partes = orden ? con2([bloque(t.compra, [P.x(e.nombre, { bold: true, fontSize: 11 }), ...mios]), cliente.length > 0 && bloque(t.vende, cliente), entrega.length > 0 && bloque(t.entregar, entrega)]) : cliente.length ? [bloque(t.para, cliente)] : [];
  const unidades = L.filas.some((f) => f.unidad);
  let tam = 10, cols = [];
  for (; ; tam -= 0.5) {
    const fila = (k, rotulo, max = 400) => ({ k, rotulo, ancho: 12 + Math.min(max, Math.max(...rotulo.split(" ").map((x2) => P.mide(x2, Math.min(9, tam), true)), ...L.filas.map((f) => P.mide(f[k], tam)))) });
    cols = [fila("cantidad", t.cantidad), ...unidades ? [fila("unidad", t.unidad, 70)] : [], ...L.precios ? [fila("precio", t.precio), ...L.varias ? [fila("tasa", limpio(d.impuestoNombre) || t.impuesto, 70)] : [], fila("importe", t.importe)] : []];
    const queda = P.ancho - cols.reduce((x2, c) => x2 + c.ancho, 0);
    if (queda >= 170 || tam <= 6.5) {
      cols.unshift({ k: "descripcion", rotulo: t.descripcion, ancho: Math.max(queda, 60) });
      break;
    }
  }
  const anchos = cols.map((c) => ({ ancho: c.ancho, derecha: c.k !== "descripcion" && c.k !== "unidad" }));
  const encabezado = cols.map((c) => c.rotulo);
  const cuerpo = [];
  for (const f of L.filas) cuerpo.push(cols.map((c) => P.x(String(f[c.k]), c.k === "descripcion" || c.k === "unidad" ? {} : { noWrap: true })));
  let pegado = null, valores = 0;
  if (L.totales.length) {
    const tamano = (x2) => x2.fuerte ? 12.5 : 10, todo = Math.min(P.ancho, 300);
    valores = Math.max(...L.totales.map((x2) => P.mide(x2.valor, tamano(x2), x2.fuerte))) + 14;
    const fuerte = L.totales.findIndex((x2) => x2.fuerte);
    pegado = { margin: [P.ancho - Math.max(todo, valores + 120), 10, 0, 0], table: { widths: [Math.max(todo, valores + 120) - valores - 14, valores - 14], dontBreakRows: true, body: L.totales.map((x2) => {
      const s = { fontSize: tamano(x2), bold: !!x2.fuerte, ...x2.fuerte ? { color: P.encima } : {} };
      return [{ stack: con2([P.x(x2.dice, s), x2.nota && P.x(x2.nota, { fontSize: 8.5, color: GRIS })]) }, P.x(x2.valor, { ...s, alignment: "right", noWrap: true })];
    }) }, layout: { ...SIN, vLineWidth: (i) => i === 1 ? 0.6 : 0, vLineColor: (_, __, i) => i === fuerte ? d.color : "#ffffff", paddingLeft: () => 7, paddingRight: () => 7, paddingTop: (i) => i === fuerte ? 6 : 3, paddingBottom: (i) => i === fuerte ? 6 : 3, fillColor: (i) => i === fuerte ? d.color : null } };
  }
  const tabla = P.tabla(anchos, encabezado, cuerpo, { tam, pegado });
  const firma = limpio(d.autoriza), firmar = orden ? [{ unbreakable: true, margin: [0, 30, 0, 0], stack: con2([d.firma ? P.imagen(d.firma, 190, 70) : { text: " ", margin: [0, 26, 0, 0] }, { canvas: [{ type: "line", x1: 0, y1: 0, x2: 220, y2: 0, lineWidth: 0.8, lineColor: "#8a8d91" }], margin: [0, 2, 0, 4] }, firma && P.x(firma, { bold: true }), P.x(t.autoriza, gris)]) }] : [];
  const textos = [[t.incluyeTitulo, orden ? "" : d.incluye], [t.entregaTitulo, orden ? "" : d.entrega], [t.pagoTitulo, d.pago], [t.notas, d.notas]].filter(([, x2]) => limpio(x2)), cortas = textos.length > 1 && textos.every(([, x2]) => x2.length <= 220 && x2.split("\n").length < 7);
  const secciones = textos.flatMap(([k, x2]) => P.seccion(k, x2)), condiciones = cortas ? [P.rejilla(secciones, 2, 20)] : secciones;
  const content = [
    cabeza,
    raya,
    ...partes.length ? [{ columns: partes.map((x2) => ({ width: (P.ancho - 16 * (partes.length - 1)) / partes.length, ...x2 })), columnGap: 16, margin: [0, 0, 0, 16] }] : [],
    tabla,
    ...condiciones,
    ...firmar
  ];
  const pdf = await P.listo(content, { titulo: `${titulo} ${numero}`.trim(), lang });
  let x = 46;
  const borde = {};
  for (const c of cols) {
    borde[c.k] = [x, x + c.ancho];
    x += c.ancho;
  }
  return { pdf, papel: P, rejas: { cantidad: borde.cantidad, precio: borde.precio ?? null, tasa: borde.tasa ?? null, importe: borde.importe ?? null, totales: L.totales.length ? [46 + P.ancho - valores, 46 + P.ancho] : null } };
}

// contenido/motores/documento-de-negocio/imagenes.ts
var LADO = { logo: 700, foto: 1400 };
var cola2 = Promise.resolve();
var enFila = (f) => {
  const p = cola2.then(f, f);
  cola2 = p.catch(() => void 0);
  return p;
};
var aUrl = (b) => new Promise((si, no) => {
  const r = new FileReader();
  r.onload = () => si(String(r.result));
  r.onerror = () => no(r.error);
  r.readAsDataURL(b);
});
function transparente(c) {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}
async function deLienzo(c) {
  const w = c.width, h = c.height, hueco = transparente(c);
  try {
    return { url: await aUrl(await aBlob(c, hueco ? "image/png" : "image/jpeg", 0.88)), w, h };
  } finally {
    suelta(c);
  }
}
var reducir = (f, para) => enFila(async () => deLienzo((await abrirReducida(f, LADO[para])).img));
var recortar = (i, forma, lado, redonda = false) => enFila(async () => {
  const img = await abrirImagen(i.url), sw = Math.min(i.w, i.h * forma), sh = sw / forma, e = Math.min(1, lado / Math.max(sw, sh)), c = lienzo(Math.max(1, Math.round(sw * e)), Math.max(1, Math.round(sh * e))), x = c.getContext("2d");
  if (redonda) {
    x.beginPath();
    x.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) / 2, 0, Math.PI * 2);
    x.clip();
  }
  x.drawImage(img, (i.w - sw) / 2, (i.h - sh) * 0.35, sw, sh, 0, 0, c.width, c.height);
  return deLienzo(c);
});

// contenido/motores/documento-de-negocio/media-kit.ts
function leerMedia(d, t, lang) {
  const R = new Revision(d.miles), e = estiloDe(lang, d.miles), sinOrigen = [], temas = [];
  if (!limpio(d.nombre)) R.pon("falta_nombre", "nombre");
  const redes = d.redes.flatMap((r, i) => {
    const q = `redes.${i}.`, cifras = r.numeros.flatMap((n, k) => {
      const p = `${q}numeros.${k}.`;
      if (!hayAlgo({ ...n, que: "" }, NUMERO)) return [];
      if (!limpio(n.valor)) {
        R.pon("falta_numero", p + "valor");
        return [];
      }
      if (n.que === "otro" && !limpio(n.otro)) R.pon("falta_titulo", p + "otro");
      const v = R.cantidad(n.valor, p + "valor"), visto = R.dia(n.visto, p + "visto");
      if (!v) return [];
      if (!limpio(n.origen) || !visto) sinOrigen.push(p + (limpio(n.origen) ? "visto" : "origen"));
      const s = escribir(v.v, e);
      return [{ que: n.que === "otro" ? limpio(n.otro) : t.numeros[n.que], valor: v.porcentaje ? rellenar(t.pct, { N: s }) : s, origen: limpio(n.origen), dias: limpio(n.dias), visto: visto && corta(visto, lang) }];
    });
    if (!limpio(r.red) && (cifras.length || limpio(r.usuario))) R.pon("falta_red", q + "red");
    return limpio(r.red) ? [{ red: limpio(r.red), usuario: limpio(r.usuario), cifras }] : [];
  });
  d.trabajos.forEach((w, i) => {
    if (!hayAlgo({ ...w, propio: false }, TRABAJO)) return;
    const q = `trabajos.${i}.`;
    if (!limpio(w.nombre)) R.pon("falta_titulo", q + "nombre");
    const tema = limpio(w.tema), g2 = temas.find((x) => x.tema.toLowerCase() === tema.toLowerCase()) ?? (temas.push({ tema, trabajos: [] }), temas.at(-1));
    g2.trabajos.push({ nombre: limpio(w.nombre), propio: w.propio, hiciste: limpio(w.hiciste), resultado: limpio(w.resultado), enlace: R.enlace(w.enlace, q + "enlace") });
  });
  temas.sort((a, b) => Number(!a.tema) - Number(!b.tema));
  d.ofrece.forEach((o, i) => {
    if (hayAlgo(o, OFERTA) && !limpio(o.que)) R.pon("falta_titulo", `ofrece.${i}.que`);
  });
  const enlaces = d.enlaces.flatMap((x, i) => hayAlgo(x, ENLACE) ? R.enlace(x.enlace, `enlaces.${i}.enlace`) ?? [] : []);
  if (limpio(d.correo) && !enlace(d.correo)?.va.startsWith("mailto:")) R.pon("enlace_malo", "correo");
  R.letras({ ...d, redes: d.redes.map((r) => ({ ...r, numeros: r.numeros.map((n) => n.que === "otro" ? n : { ...n, otro: "" }) })) });
  return { problemas: R.lista, sinOrigen, redes, temas, enlaces };
}
var con3 = (l) => l.filter(Boolean);
async function hojaMedia(d, L, lang, t) {
  const P = await papel(d.hoja, d.color, t), color = d.conColor, sobre = color ? P.encima : void 0, foto = d.logo ? await recortar(d.logo, 1, 420, true) : null;
  const anchoTexto = P.ancho - (foto ? 130 : 0), nombre = limpio(d.nombre), gris = { color: GRIS, fontSize: 9 };
  const cabezaTexto = con3([
    P.x(nombre, { bold: true, fontSize: P.cabe(nombre, 28, anchoTexto, 15), color: sobre ?? P.acento, lineHeight: 1.05 }),
    limpio(d.usuario) && P.x(d.usuario, { fontSize: 12, color: sobre ?? GRIS, margin: [0, 3, 0, 0] }),
    limpio(d.tema) && P.x(d.tema, { fontSize: 12, bold: true, color: sobre, margin: [0, 5, 0, 0] })
  ]);
  const cabeza = { columns: con3([foto && { width: 112, stack: [P.imagen(foto, 112, 112)] }, { width: anchoTexto, stack: cabezaTexto, margin: [0, foto ? 16 : 0, 0, 0] }]), columnGap: 18 };
  const arriba = color ? { margin: [-MARGEN, -MARGEN, -MARGEN, 0], table: { widths: [P.ancho + MARGEN * 2], body: [[{ ...cabeza, margin: [MARGEN, 30, MARGEN, 26], fillColor: d.color }]] }, layout: SIN } : cabeza;
  const cifra = (c) => {
    const w = (P.ancho - 24) / 3 - (color ? 20 : 0), origen = [c.origen, c.dias, c.visto && rellenar(t.visto, { F: c.visto })].filter(Boolean).join(" \xB7 ");
    const s = con3([P.x(c.valor, { fontSize: P.cabe(c.valor, 22, w, 9), bold: true, color: P.acento, lineHeight: 1.05 }), P.x(c.que, { bold: true }), origen && P.x(origen, { fontSize: 7.5, color: GRIS, lineHeight: 1.15, margin: [0, 2, 0, 0] })]);
    return color ? { table: { widths: ["*"], body: [[{ stack: s, fillColor: P.claro, margin: [10, 9, 10, 9] }]] }, layout: SIN } : { stack: s };
  };
  const redes = L.redes.flatMap((r) => {
    const rotulo = { text: con3([P.x(r.red, { bold: true, fontSize: 11.5 }), r.usuario && { text: "  " }, r.usuario && P.x(r.usuario, gris)]), margin: [0, 6, 0, 6] };
    const filas = [];
    for (let i = 0; i < r.cifras.length; i += 3) filas.push(P.rejilla(r.cifras.slice(i, i + 3).map(cifra), 3));
    return [{ stack: [rotulo, ...filas.slice(0, 1)], unbreakable: true }, ...filas.slice(1)];
  });
  const pega = (titulo, l) => l.length ? [{ stack: [P.titulo(titulo), l[0]], unbreakable: l[0].unbreakable !== false }, ...l.slice(1)] : [];
  const publico = [[t.edades, d.edades], [t.paises, d.paises], [t.ciudades, d.ciudades]].filter(([, v]) => limpio(v)).map(([k, v]) => ({ stack: [P.x(k, { ...gris, bold: true }), P.x(v)] }));
  const trabajos = L.temas.flatMap((g2) => g2.trabajos.map((w, i) => ({ unbreakable: junto(w.hiciste), margin: [0, 0, 0, 10], stack: con3([
    i === 0 && g2.tema && P.x(g2.tema, { bold: true, fontSize: 11.5, margin: [0, 4, 0, 4] }),
    { text: con3([P.x(w.nombre, { bold: true }), w.propio && { text: "  " }, w.propio && P.x(t.propio, { ...gris })]) },
    w.hiciste && P.x(w.hiciste),
    w.resultado && P.x(w.resultado, { color: P.acento }),
    w.enlace && P.x(w.enlace.dice, { fontSize: 9, link: w.enlace.va, decoration: "underline", color: GRIS })
  ]) })));
  const formas = d.fotos.filter((f) => f.img).map((f) => f.img.w / f.img.h).sort((a, b) => a - b), forma = Math.min(1.5, Math.max(0.7, formas[formas.length >> 1] ?? 1)), n = formas.length === 4 || formas.length === 2 ? 2 : 3, fotos = [];
  for (const f of d.fotos) if (f.img) {
    const i = await recortar(f.img, forma, 900), w = (P.ancho - 12 * (n - 1)) / n;
    fotos.push(P.imagen(i, w, Math.min(w / forma, 300)));
  }
  const filasFotos = [];
  for (let i = 0; i < fotos.length; i += n) filasFotos.push(P.rejilla(fotos.slice(i, i + n), n));
  const ofrece = d.ofrece.filter((o) => limpio(o.que)).map((o) => ({ columns: con3([{ width: limpio(o.precio) ? P.ancho * 0.65 - 12 : P.ancho, ...P.x(o.que) }, limpio(o.precio) && { width: P.ancho * 0.35, ...P.x(o.precio, { bold: true, alignment: "right" }) }]), columnGap: 12, margin: [0, 0, 0, 6] }));
  const correo = enlace(d.correo), tel = limpio(d.telefono), cifras = tel.replace(/[^\d+]/g, ""), telefono = /^\+?[\d\s().-]+$/.test(tel) && cifras.length <= 16 ? enlace("tel:" + cifras) : null;
  const contacto = con3([correo && P.x(limpio(d.correo), { link: correo.va, color: P.acento, decoration: "underline" }), tel && P.x(tel, telefono ? { link: telefono.va, color: P.acento } : {}), ...L.enlaces.map((e) => P.x(e.dice, { link: e.va, color: P.acento, decoration: "underline" }))]).map((x) => ({ ...x, margin: [0, 0, 0, 3] }));
  const content = [
    arriba,
    ...limpio(d.presentacion) ? [P.x(d.presentacion, { margin: [0, 16, 0, 0], fontSize: 11, lineHeight: 1.35 })] : [],
    ...pega(t.misNumeros, redes),
    ...pega(t.publico, !publico.length ? [] : [d.edades, d.paises, d.ciudades].every(junto) ? [P.rejilla(publico, 3)] : [{ stack: publico, unbreakable: false }]),
    ...pega(t.trabajos, trabajos),
    ...pega(t.fotos, filasFotos),
    ...pega(t.ofrezco, ofrece),
    ...contacto.length ? [{ stack: [P.titulo(t.contacto), ...contacto], unbreakable: true }] : [],
    ...P.seccion(t.notas, d.notas)
  ];
  return { pdf: await P.listo(content, { titulo: `${t.tituloMedia} \xB7 ${nombre}`, lang }), papel: P };
}

// contenido/motores/documento-de-negocio/negocio.ts
var usada = (r) => !!(limpio(r.descripcion) || limpio(r.precio) || limpio(r.unidad) || limpio(r.tasa) || limpio(r.cantidad) && limpio(r.cantidad) !== "1");
var diaVence = (d) => d.vence === "otra" ? d.venceFecha : d.fecha ? mas(d.fecha, Number(d.vence)) : "";
function leerNegocio(a, d, t, lang) {
  const R = new Revision(d.miles), m = monedaDe(d.moneda, lang, d.miles), precios = !(a === "orden" && d.sinPrecios), impuesto = precios ? d.impuesto : "no", pct = (v) => rellenar(t.pct, { N: escribir(v, m.estilo) });
  if (!limpio(d.emisor.nombre)) R.pon("falta_nombre", "emisor.nombre");
  const tasaDe = impuesto === "no" ? CERO : R.porcentaje(d.tasa, "tasa"), leidos = [];
  if (impuesto !== "no" && !limpio(d.tasa)) R.pon("falta_porcentaje", "tasa");
  d.renglones.forEach((r, i) => {
    if (!usada(r)) return;
    const q2 = `renglones.${i}.`, cantidad = R.num(r.cantidad, q2 + "cantidad"), precio = precios ? R.num(r.precio, q2 + "precio") : CERO, suya = impuesto === "no" || !limpio(r.tasa) ? tasaDe : R.porcentaje(r.tasa, q2 + "tasa");
    if (!limpio(r.descripcion)) R.pon("falta_descripcion", q2 + "descripcion");
    if (limpio(r.descripcion).split("\n").length > LINEAS) R.pon("texto_alto", q2 + "descripcion");
    if (!limpio(r.cantidad) || cantidad?.n === B0) R.pon("falta_cantidad", q2 + "cantidad");
    if (precios && !limpio(r.precio)) R.pon("falta_precio", q2 + "precio");
    if (cantidad && precio) leidos.push({ i, cantidad, precio, tasa: suya ?? CERO });
  });
  if (!d.renglones.some(usada)) R.pon("falta_renglon", d.renglones.length ? "renglones.0.descripcion" : "renglones");
  const q = precios && limpio(d.descuento) ? d.descuentoClase === "porcentaje" ? R.porcentaje(d.descuento, "descuento") : R.num(d.descuento, "descuento") : null, descuento = q && q.n ? d.descuentoClase === "porcentaje" ? { porcentaje: q } : { valor: q } : null;
  const ant = precios && limpio(d.anticipo) ? R.porcentaje(d.anticipo, "anticipo") : null, anticipo = ant && ant.n ? ant : null;
  const fecha = R.dia(d.fecha, "fecha"), vence = a === "orden" ? "" : d.vence === "otra" ? R.dia(d.venceFecha, "venceFecha", fecha) : fecha && diaVence({ ...d, fecha });
  if (a !== "orden" && !vence) R.pon("fecha_mala", d.vence === "otra" ? "venceFecha" : "fecha");
  if (a === "orden") R.dia(d.entregaFecha, "entregaFecha", fecha);
  const escritos = Math.max(0, ...leidos.map((r) => r.precio.d), descuento && "valor" in descuento ? descuento.valor.d : 0), D = m.dec < 2 && escritos ? 2 : m.dec;
  let cuenta2 = null;
  if (precios && leidos.length) try {
    cuenta2 = cuentas({ renglones: leidos, impuesto, descuento, anticipo, D });
  } catch (e) {
    const c = codigoDe(e, "numero_largo");
    R.pon(c, c === "descuento_mayor" ? "descuento" : `renglones.${leidos[0].i}.precio`);
  }
  R.letras(impuesto === "no" ? { ...d, impuestoNombre: "" } : d);
  const $ = (n) => plata({ n, d: D }, m, D), varias = impuesto !== "no" && new Set(leidos.map((r) => escribir(r.tasa, m.estilo))).size > 1;
  const filas = leidos.map((r, k) => ({ i: r.i, descripcion: limpio(d.renglones[r.i].descripcion), cantidad: escribir(r.cantidad, m.estilo), unidad: limpio(d.renglones[r.i].unidad), precio: precios ? plata(r.precio, m, D) : "", tasa: varias ? pct(r.tasa) : "", importe: cuenta2 ? $(cuenta2.importes[k]) : "" }));
  const nombre = limpio(d.impuestoNombre) || t.impuesto, totales = [];
  if (cuenta2) {
    const c = cuenta2, desc = c.descuento > B0;
    if (desc || impuesto === "suma") totales.push({ que: "suma", dice: t.subtotal, valor: $(c.suma) });
    if (desc) totales.push({ que: "descuento", dice: t.descuento + (descuento && "porcentaje" in descuento ? " " + pct(descuento.porcentaje) : ""), valor: "-" + $(c.descuento) });
    if (desc && impuesto === "suma") totales.push({ que: "rebajado", dice: t.conDescuento, valor: $(c.rebajado) });
    const grupos = (que, dice) => c.grupos.forEach((g2) => totales.push({ que, dice: rellenar(dice, { NOMBRE: nombre, P: pct(g2.tasa) }), nota: varias ? rellenar(t.sobre, { V: $(g2.base) }) : void 0, valor: $(g2.impuesto) }));
    if (impuesto === "suma") grupos("impuesto", "{NOMBRE} {P}");
    totales.push({ que: "total", dice: `${t.total} (${m.codigo})`, valor: $(c.total), fuerte: true });
    if (impuesto === "incluido") grupos("incluye", t.incluye);
    if (c.anticipo !== null) totales.push({ que: "anticipo", dice: `${t.anticipo} ${pct(anticipo)}`, valor: $(c.anticipo) }, { que: "saldo", dice: t.saldo, valor: $(c.saldo) });
  }
  return { problemas: R.lista, filas, totales, cuenta: cuenta2, moneda: m, D, varias, vence: vence || "", precios, impuesto, descuento, anticipo };
}

// contenido/motores/documento-de-negocio/motor.ts
function revisar({ accion: a, d, t, lang }) {
  if (!hayAlgo({ ...d, moneda: "", fecha: "", mes: "", hoja: "", color: "" }, MUESTRA[a]) && !("logo" in d && d.logo)) return { problemas: [{ codigo: "vacio", ruta: a === "informe" ? "cliente" : a === "media-kit" ? "nombre" : "emisor.nombre" }], sinOrigen: [] };
  if (a === "media-kit") return leerMedia(d, t, lang);
  return { problemas: a === "informe" ? leerInforme(d, t, lang).problemas : leerNegocio(a, d, t, lang).problemas, sinOrigen: [] };
}
var nombreDe = (partes) => limpiaNombre(partes.map((x) => limpio(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "")).filter(Boolean).join("-").slice(0, 80)) + ".pdf";
var motor = {
  precargar: async () => {
    await Promise.all([cargarTaller(), precargarPdfjs()]);
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones, { accion: a, d, t, lang } = o, p = revisar(o).problemas[0];
    if (p) fallar(p.codigo);
    const hecho = (x, nombre, estilo, tabla = null) => ({ pdf: x.pdf, nombre, escrito: x.papel.escrito, sumas: x.papel.sumas, estilo, tabla, imagenes: x.papel.imagenes });
    if (a === "media-kit") {
      const m = d;
      return hecho(await hojaMedia(m, leerMedia(m, t, lang), lang, t), nombreDe([t.archivos.deMedia, m.nombre]), estiloDe(lang, m.miles));
    }
    if (a === "informe") {
      const i = d, L2 = leerInforme(i, t, lang);
      return hecho(await hojaInforme(i, L2, lang, t), nombreDe([t.archivos.deInforme, i.cliente, i.campana ? i.nombreCampana : i.mes]), L2.moneda.estilo);
    }
    const n = d, L = leerNegocio(a, n, t, lang), h = await hojaNegocio(a, n, L, lang, t);
    return hecho(h, nombreDe([a === "orden" ? t.archivos.deOrden : n.presupuesto ? t.archivos.dePresupuesto : t.archivos.deCotizacion, n.numero]), L.moneda.estilo, { L, rejas: h.rejas });
  }, "no_se_pudo"),
  armar: (h) => new File([h.pdf], h.nombre, { type: "application/pdf" }),
  /** Lo vuelve a abrir: está todo lo que se escribió, y las cuentas, hechas otra vez desde el papel, dan lo mismo. */
  comprobar: async (salida, h) => {
    try {
      return { completa: await abrirYLeer(salida, ({ paginas, lista, dentro }) => paginas > 0 && dentro && dicenLoMismo(lista, h.escrito) && sumanBien(h.sumas, h.estilo) && (!h.tabla || cuadra(lista, h.tabla.L, h.tabla.rejas))), miniatura: null };
    } catch {
      return { completa: false, miniatura: null };
    }
  }
};
export {
  MUESTRA,
  alCambiarMiles,
  contraste,
  cuentas,
  dibuja,
  encima,
  enlace,
  escribir,
  estiloDe,
  fechas_exports as fechas,
  leer2 as leer,
  leerCantidad,
  leerInforme,
  leerNegocio,
  legible,
  monedaDe,
  motor,
  noDibuja,
  otra,
  paraGuardar,
  plata,
  reducir,
  releer,
  revisar,
  sano,
  siguiente,
  sinEso,
  soltarPdf,
  vacio
};
