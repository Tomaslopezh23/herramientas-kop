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
async function miniaturaDe(de, w, h, tipo = "image/jpeg") {
  const mw = Math.max(1, Math.min(360, Math.round(w))), mh = Math.max(1, Math.round(h * mw / w)), c = lienzo(mw, mh);
  try {
    c.getContext("2d").drawImage(de, 0, 0, mw, mh);
    return URL.createObjectURL(await aBlob(c, tipo, 0.82));
  } catch (e_) {
    apuntar(e_);
    return null;
  } finally {
    soltarLienzo(c);
  }
}
async function abrirImagen(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
async function reabrir(b) {
  const url = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(url), w = img.naturalWidth, h = img.naturalHeight;
    return w && h ? { w, h, miniatura: await miniaturaDe(img, w, h, b.type === "image/png" ? "image/png" : "image/jpeg") } : null;
  } catch (e_) {
    apuntar(e_);
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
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
function precargar() {
  cargarHeicTo().catch(() => void 0);
}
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
var PROP = { "1:1": [1080, 1080], "4:5": [1080, 1350], "3:4": [1080, 1440], "9:16": [1080, 1920], "1.91:1": [1080, 566] };
var medida = (p) => PROP[p] ?? fallar("opcion_mala");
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
var nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;
var limpiaNombre = (s) => s.replace(/[\\/:*?"<>|#&]/g, "").trim();
function cabe(w, h, max = 1) {
  const e = Math.min(max, 1, Math.sqrt(TOPE / (w * h)));
  return e === 1 ? { w, h, e } : { w: Math.max(1, Math.floor(w * e)), h: Math.max(1, Math.floor(h * e)), e };
}
var listas = /* @__PURE__ */ new WeakMap();
var minis = /* @__PURE__ */ new WeakMap();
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
async function miniDe(f) {
  const ya = minis.get(f);
  if (ya) return ya;
  const r = await abrirReducida(f, 1e3), claro = conHueco(f), b = await aBlob(r.img, claro ? "image/png" : "image/jpeg", 0.86);
  suelta(r.img);
  const u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u), m = { img, w: img.naturalWidth, h: img.naturalHeight, f, real: r.real };
    minis.set(f, m);
    return m;
  } finally {
    setTimeout(() => URL.revokeObjectURL(u), 0);
  }
}
var mini = (f) => minis.get(f) ?? null;
async function mirarFoto(f) {
  const m = await miniDe(f), e = 360 / Math.max(m.w, m.h, 360), c = lz(m.w * e, m.h * e);
  cx(c).drawImage(m.img, 0, 0, c.width, c.height);
  try {
    return { url: URL.createObjectURL(await aBlob(c, conHueco(f) ? "image/png" : "image/jpeg", 0.82)) };
  } finally {
    suelta(c);
  }
}
var soltarFotos = () => {
  listas = /* @__PURE__ */ new WeakMap();
};
var conHueco = (f) => /png|webp|gif|svg/i.test(f.type) || /\.(png|webp|gif|svg)$/i.test(f.name);
function llenar(x, a, dx, dy, dw, dh, fx = 0.5, fy = 0.5, zoom = 1) {
  const e = Math.max(dw / a.w, dh / a.h) * zoom, sw = dw / e, sh = dh / e;
  x.drawImage(a.img, (a.w - sw) * fx, (a.h - sh) * fy, sw, sh, dx, dy, dw, dh);
}
function caber(x, a, dx, dy, dw, dh) {
  const e = Math.min(dw / a.w, dh / a.h), w = a.w * e, h = a.h * e;
  x.drawImage(a.img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}
var liso = (x, W, H, color) => {
  x.fillStyle = color;
  x.fillRect(0, 0, W, H);
};
function fondoDe(x, a, W, H, fondo) {
  if (fondo !== "borroso") return liso(x, W, H, fondo);
  let c = lz(32, Math.max(8, Math.round(32 * H / W)));
  const p = cx(c);
  liso(p, c.width, c.height, "#fff");
  llenar(p, a, 0, 0, c.width, c.height);
  for (const k of [4, 12]) {
    const d = lz(32 * k, Math.round(32 * k * H / W));
    cx(d).drawImage(c, 0, 0, d.width, d.height);
    suelta(c);
    c = d;
  }
  x.drawImage(c, 0, 0, W, H);
  liso(x, W, H, "rgba(0,0,0,.18)");
  suelta(c);
}
var FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function lineas(x, t, ancho) {
  const r = [];
  for (const p of String(t).split("\n")) {
    let l = "";
    for (const q of p.split(/\s+/).filter(Boolean)) {
      if (x.measureText(q).width > ancho) {
        if (l) {
          r.push(l);
          l = "";
        }
        for (const ch of Array.from(q)) {
          if (l && x.measureText(l + ch).width > ancho) {
            r.push(l);
            l = "";
          }
          l += ch;
        }
        continue;
      }
      const s = l ? l + " " + q : q;
      if (x.measureText(s).width > ancho) {
        r.push(l);
        l = q;
      } else l = s;
    }
    r.push(l);
  }
  return r;
}
function textoEnCaja(x, t, dx, dy, w, h, { color = "#fff", placa, max = 100, min = 22, peso = 800, y = 0.5, al = "center" } = {}) {
  let s = max, L = [];
  for (; s >= min; s -= 2) {
    x.font = `${peso} ${s}px ${FUENTE}`;
    L = lineas(x, t, w - s * 0.8);
    if (L.length * s * 1.18 <= h) break;
  }
  if (s < min) fallar("texto_largo");
  const lh = s * 1.18, H = L.length * lh, y0 = dy + (h - H) * y, an = Math.max(...L.map((l) => x.measureText(l).width));
  if (placa) {
    const bw = an + s * 0.8, bx = al === "center" ? dx + (w - bw) / 2 : dx;
    x.fillStyle = placa;
    x.beginPath();
    x.roundRect(bx, y0 - s * 0.25, bw, H + s * 0.4, s * 0.3);
    x.fill();
  }
  x.fillStyle = color;
  x.textBaseline = "top";
  x.textAlign = al;
  L.forEach((l, i) => x.fillText(l, al === "center" ? dx + w / 2 : dx + 20, y0 + i * lh));
  x.textAlign = "left";
  return { tam: s, alto: H, y0 };
}
async function aImagen2(W, H, pintar, tipo = "image/jpeg", q = 0.95) {
  const c = lz(W, H);
  try {
    pintar(cx(c), c);
    return { w: c.width, h: c.height, blob: await aBlob(c, tipo, q) };
  } finally {
    suelta(c);
  }
}
function enChico(c, w, h, o = {}) {
  const m = lz(w, h), y = cx(m);
  if (o.circulo) {
    y.beginPath();
    y.arc(w / 2, h / 2, w / 2, 0, 7);
    y.clip();
  }
  y.drawImage(c, o.sx ?? 0, o.sy ?? 0, o.sw ?? c.width, o.sh ?? c.height, 0, 0, w, h);
  const u = o.circulo ? m.toDataURL() : m.toDataURL("image/jpeg", 0.85);
  suelta(m);
  return u;
}

// src/lib/kop/ajustar-foto/ajustar.ts
function lugar(a, W, H, modo, fx, fy) {
  const todo = modo === "completa", e = todo ? Math.min(W / a.w, H / a.h) : Math.max(W / a.w, H / a.h), w = a.w * e, h = a.h * e;
  return { e, w, h, ox: todo ? (W - w) / 2 : (W - w) * fx, oy: todo ? (H - h) / 2 : (H - h) * fy };
}
function pintarLamina(x, a, i, { n, prop = "4:5", modo = "recortar", fondo = "#ffffff", fx = 0.5, fy = 0.5 }) {
  const [pw, ph] = medida(prop), g2 = lugar(a, pw * n, ph, modo, fx, fy);
  liso(x, pw, ph, modo === "completa" ? fondo === "borroso" ? "#111" : fondo : "#ffffff");
  x.drawImage(a.img, g2.ox - i * pw, g2.oy, g2.w, g2.h);
}
var seAgranda = (a, o) => {
  const [pw, ph] = medida(o.prop ?? "4:5");
  return lugar(a.real, pw * o.n, ph, o.modo ?? "recortar", 0, 0).e > 1.05;
};
async function lamina(a, i, o) {
  if (!(o.n >= 2 && o.n <= 20)) fallar("opcion_mala");
  const [pw, ph] = medida(o.prop ?? "4:5");
  return { n: i + 1, ...await aImagen2(pw, ph, (x) => pintarLamina(x, a, i, o)), nombre: nom(a.f, `-${String(i + 1).padStart(2, "0")}.jpg`), ampliada: seAgranda(a, o) };
}
function lugarDe(subir, filas) {
  const k = 3 * filas - subir;
  return { columna: k % 3, fila: Math.floor(k / 3) };
}
function pintarPieza(x, a, subir, { filas, prop = "3:4", fx = 0.5, fy = 0.5 }) {
  const [pw, ph] = medida(prop), { columna, fila } = lugarDe(subir, filas), g2 = lugar(a, pw * 3, ph * filas, "recortar", fx, fy);
  liso(x, pw, ph, "#ffffff");
  x.drawImage(a.img, g2.ox - columna * pw, g2.oy - fila * ph, g2.w, g2.h);
}
async function pieza(a, subir, o) {
  if (!(o.filas >= 1 && o.filas <= 6)) fallar("opcion_mala");
  const [pw, ph] = medida(o.prop ?? "3:4");
  return { subir, ...lugarDe(subir, o.filas), ...await aImagen2(pw, ph, (x) => pintarPieza(x, a, subir, o)), nombre: nom(a.f, `-subir-${String(subir).padStart(2, "0")}.jpg`) };
}
function pintarCompleta(x, a, { prop = "4:5", fondo = "#ffffff", margen = 0 }) {
  const [W, H] = medida(prop), m = Math.round(W * margen);
  fondoDe(x, a, W, H, fondo);
  caber(x, a, m, m, W - 2 * m, H - 2 * m);
}
var perdida = (a, prop = "4:5") => {
  const [W, H] = medida(prop), r = a.w / a.h, q = W / H;
  return Math.round(100 * (1 - Math.min(r, q) / Math.max(r, q)));
};
async function completa(a, o = {}) {
  const [W, H] = medida(o.prop ?? "4:5");
  return { ...await aImagen2(W, H, (x) => pintarCompleta(x, a, o)), nombre: nom(a.f, "-completa.jpg"), perdida: perdida(a, o.prop) };
}
function pintarPerfil(x, a, { zoom = 1, fx = 0.5, fy = 0.5, fondo = "#ffffff", transparente = false, lado = 1080 }) {
  if (transparente) {
    x.beginPath();
    x.arc(lado / 2, lado / 2, lado / 2, 0, 7);
    x.clip();
  }
  const e = Math.max(lado / a.w, lado / a.h) * zoom, w = a.w * e, h = a.h * e;
  if (!(transparente && zoom >= 1)) liso(x, lado, lado, fondo);
  x.drawImage(a.img, (lado - w) * fx, (lado - h) * fy, w, h);
}
async function perfil(a, o = {}) {
  const lado = o.lado ?? 1080;
  let chicas = [];
  const r = await aImagen2(lado, lado, (x, c) => {
    pintarPerfil(x, a, o);
    chicas = [150, 77, 32].map((t) => ({ t, u: enChico(c, t, t, { circulo: true }) }));
  }, o.transparente ? "image/png" : "image/jpeg");
  return { ...r, nombre: nom(a.f, o.transparente ? "-circulo.png" : "-perfil.jpg"), chicas };
}
var CELDA = 270;
var CALLE = 4;
var medidaVista = (n) => [CELDA * 3 + CALLE * 2, Math.ceil(n / 3) * (CELDA * 4 / 3 + CALLE) - CALLE];
async function vistaPerfil(cuantas, foto) {
  const [W, H] = medidaVista(cuantas), c = lz(W, H), x = cx(c), h = CELDA * 4 / 3;
  try {
    liso(x, W, H, "#ffffff");
    for (let i = 0; i < cuantas; i++) llenar(x, await foto(i), i % 3 * (CELDA + CALLE), Math.floor(i / 3) * (h + CALLE), CELDA, h);
    return { w: W, h: H, blob: await aBlob(c, "image/jpeg", 0.92), nombre: "perfil.jpg" };
  } finally {
    suelta(c);
  }
}
function pintarPortada(x, a, { titulo = "", color = "#ffffff", placa = "rgba(0,0,0,.55)", fx = 0.5, fy = 0.5, y = 0.45 }) {
  const W = 1080, H = 1920, m = (H - 1440) / 2;
  liso(x, W, H, "#ffffff");
  llenar(x, a, 0, 0, W, H, fx, fy);
  if (titulo.trim()) textoEnCaja(x, titulo, 90, m + 60, W - 180, 1440 - 120, { color, placa, max: 120, y });
}
async function portadaReel(a, o = {}) {
  let enPerfil = "";
  const r = await aImagen2(1080, 1920, (x, c) => {
    pintarPortada(x, a, o);
    enPerfil = enChico(c, 270, 360, { sy: 240, sh: 1440 });
  });
  return { ...r, nombre: nom(a.f, "-portada.jpg"), enPerfil };
}
function pintarDestacada(x, it, { fondo = "#F3E8DC", tinta = "#2B2320", conNombre = false }) {
  const W = 1080, H = 1920;
  liso(x, W, H, fondo);
  if (it.foto) return llenar(x, it.foto, 0, (H - W) / 2, W, W);
  x.fillStyle = tinta;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `400 ${conNombre ? 300 : 380}px ${FUENTE}`;
  if (it.icono) x.fillText(it.icono, W / 2, H / 2 - (conNombre ? 70 : 0));
  if ((conNombre || !it.icono) && it.nombre.trim()) textoEnCaja(x, it.nombre, W / 2 - 300, it.icono ? H / 2 + 110 : H / 2 - 160, 600, it.icono ? 140 : 320, { color: tinta, max: it.icono ? 100 : 170 });
}
async function destacada(it, i, o = {}) {
  let circulo = "";
  const r = await aImagen2(1080, 1920, (x, c) => {
    pintarDestacada(x, it, o);
    circulo = enChico(c, 154, 154, { sy: 420, sh: 1080, circulo: true });
  }, "image/png");
  return { n: i + 1, ...r, nombre: `${String(i + 1).padStart(2, "0")}-${limpiaNombre(it.nombre) || "destacada"}.png`, circulo };
}
var COLLAGES = {
  2: { filas: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]], columnas: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  3: { "una-y-dos": [[0, 0, 1, 0.56], [0, 0.56, 0.5, 0.44], [0.5, 0.56, 0.5, 0.44]], filas: [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]] },
  4: { cuadros: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]], "una-y-tres": [[0, 0, 1, 0.6], [0, 0.6, 1 / 3, 0.4], [1 / 3, 0.6, 1 / 3, 0.4], [2 / 3, 0.6, 1 / 3, 0.4]] },
  5: { mixto: [[0, 0, 0.5, 0.4], [0.5, 0, 0.5, 0.4], [0, 0.4, 1, 0.3], [0, 0.7, 0.5, 0.3], [0.5, 0.7, 0.5, 0.3]] },
  6: { cuadros: [0, 1, 2].flatMap((f) => [0, 1].map((c) => [c * 0.5, f / 3, 0.5, 1 / 3])) }
};
function huecos(n, { prop = "9:16", plantilla, espacio: g2 = 16 }) {
  const P = COLLAGES[n] ?? fallar("cantidad"), q = P[plantilla ?? ""] ?? Object.values(P)[0], [W, H] = medida(prop), iw = W - g2, ih = H - g2;
  return q.map(([a, b, w, h]) => ({ x: g2 + a * iw, y: g2 + b * ih, w: w * iw - g2, h: h * ih - g2 }));
}
function pintarCollage(x, fotos, o = {}) {
  const [W, H] = medida(o.prop ?? "9:16"), q = huecos(fotos.length, o);
  liso(x, W, H, o.fondo ?? "#ffffff");
  q.forEach((r, i) => {
    x.save();
    x.beginPath();
    x.roundRect(r.x, r.y, r.w, r.h, o.redondo ?? 0);
    x.clip();
    llenar(x, fotos[i], r.x, r.y, r.w, r.h, fotos[i].fx, fotos[i].fy);
    x.restore();
  });
}
async function collage(fotos, o = {}) {
  if (!COLLAGES[fotos.length]) fallar("cantidad");
  const [W, H] = medida(o.prop ?? "9:16");
  return { ...await aImagen2(W, H, (x) => pintarCollage(x, fotos, o), "image/jpeg", 0.94), nombre: "collage.jpg" };
}
var TIRA = [591, 1772];
function pintarTira(x, fotos, { fondo = "#ffffff", tinta = "#222222", pie = "", bn = false }, k = 1) {
  const [W, H] = TIRA, m = 34, zona = 150, n = fotos.length, fh = (H - zona - m * (n + 0.5)) / n;
  liso(x, W, H, fondo);
  fotos.forEach((f, i) => {
    const y = m + i * (fh + m);
    llenar(x, f, m, y, W - 2 * m, fh, f.fx, f.fy);
    if (!bn) return;
    const px = Math.ceil(m * k), py = Math.ceil(y * k), d = x.getImageData(px, py, Math.max(1, Math.floor((W - 2 * m) * k)), Math.max(1, Math.floor(fh * k))), p = d.data;
    for (let j = 0; j < p.length; j += 4) p[j] = p[j + 1] = p[j + 2] = Math.min(255, (0.3 * p[j] + 0.59 * p[j + 1] + 0.11 * p[j + 2] - 128) * 1.12 + 132);
    x.putImageData(d, px, py);
  });
  if (pie.trim()) textoEnCaja(x, pie, m, H - zona, W - 2 * m, zona - 20, { color: tinta, max: 52, min: 16, peso: 600 });
}
async function tira(fotos, o = {}) {
  if (fotos.length < 2 || fotos.length > 4) fallar("cantidad");
  const [W, H] = TIRA, una = lz(W, H);
  try {
    pintarTira(cx(una), fotos, o);
    if (!o.doble) return { w: W, h: H, blob: await aBlob(una, "image/jpeg", 0.95), nombre: "tira.jpg" };
    return { ...await aImagen2(W * 2, H, (y) => {
      y.drawImage(una, 0, 0);
      y.drawImage(una, W, 0);
      y.strokeStyle = "rgba(128,128,128,.5)";
      y.setLineDash([12, 12]);
      y.beginPath();
      y.moveTo(W, 0);
      y.lineTo(W, H);
      y.stroke();
    }), nombre: "tira-doble.jpg" };
  } finally {
    suelta(una);
  }
}
async function esquinasVacias(b) {
  const i = await createImageBitmap(b), c = lz(8, 8), x = cx(c);
  x.drawImage(i, 0, 0, 8, 8, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data;
  i.close();
  suelta(c);
  return d.every((v, k) => k % 4 !== 3 || v === 0);
}

// src/lib/kop/ajustar-foto/motor.ts
var ultima = null;
var grande = (f) => {
  if (ultima?.f !== f) {
    ultima = { f, a: abrir(f) };
    ultima.a.catch(() => {
      ultima = null;
    });
  }
  return ultima.a;
};
async function hacer(archivo, o, archivos) {
  switch (o.accion) {
    case "carrusel":
      return { accion: o.accion, ...await lamina(await grande(archivo), o.i, o) };
    case "cuadricula":
      return { accion: o.accion, ...await pieza(await grande(archivo), o.subir, o) };
    case "completa":
      return { accion: o.accion, ...await completa(await abrir(archivo), o) };
    case "perfil": {
      const a = await grande(archivo), c = await perfil(a, { ...o, transparente: true });
      return { accion: o.accion, ...await perfil(a, o), otro: new File([c.blob], c.nombre, { type: "image/png" }) };
    }
    case "vista-perfil":
      return { accion: o.accion, ...await vistaPerfil(archivos.length, (i) => mini(archivos[i]) ?? abrir(archivos[i])) };
    case "portada-reel":
      return { accion: o.accion, ...await portadaReel(await grande(archivo), o) };
    case "destacadas":
      return { accion: o.accion, ...await destacada({ nombre: o.nombre, icono: o.icono, foto: o.conFoto ? await abrir(archivo) : null }, o.i, o) };
    case "collage":
    case "tira": {
      const fotos = [];
      try {
        for (const [i, f] of archivos.entries()) fotos.push({ ...await abrirReducida(f, o.accion === "tira" ? 1400 : 2400), ...o.focos?.[i] });
        if (o.accion === "collage") return { accion: o.accion, ...await collage(fotos, o) };
        const dos = await tira(fotos, { ...o, doble: true });
        return { accion: o.accion, ...await tira(fotos, o), otro: new File([dos.blob], dos.nombre, { type: "image/jpeg" }) };
      } finally {
        suelta(...fotos.map((f) => f.img));
      }
    }
  }
}
var motor = {
  precargar: () => precargar(),
  soltar: () => {
    ultima = null;
    soltarFotos();
  },
  mirar: async (f) => {
    const r = await sinLanzar(() => mirarFoto(f), "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => hacer(archivo, extra?.opciones ?? fallar("opcion_mala"), extra?.archivos ?? [archivo]), "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  // Se vuelve a abrir la imagen que salió: tiene que medir lo que se prometió. El círculo, además, sin nada en las esquinas.
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    let bien = !!r && r.w === h.w && r.h === h.h;
    if (bien && h.otro) {
      const c = await reabrir(h.otro);
      if (c?.miniatura) URL.revokeObjectURL(c.miniatura);
      bien = !!c && c.h === h.h && (h.accion === "tira" ? c.w === 2 * h.w : c.w === h.w && await esquinasVacias(h.otro));
    }
    return { completa: bien, miniatura: r?.miniatura ?? null };
  }
};
export {
  motor
};
