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

// src/lib/kop/pdf/pdf-lib.ts
var cargarPdfLib = () => import("pdf-lib");
async function abrir2(f) {
  const { PDFDocument } = await cargarPdfLib();
  if (!f.size) fallar("vacio");
  let d;
  try {
    d = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    d.getPageCount();
  } catch (e) {
    return fallar(/encrypt/i.test(String(e)) ? "con_contrasena" : "pdf_ilegible", e);
  }
  return d.getPageCount() ? d : fallar("pdf_ilegible");
}
var guardarPdf = async (d) => new Blob([await d.save()], { type: "application/pdf" });
async function tienePaginas(salida, n) {
  try {
    return (await abrir2(salida)).getPageCount() === n;
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}

// src/lib/kop/fotos-con-precio/tarjeta.ts
var TEMAS = { claro: ["#ffffff", "#1b1b1f", "#1b1b1f", "#ffffff"], oscuro: ["#17171b", "#ffffff", "#ffffff", "#17171b"], color: ["#fff4e8", "#3a2415", "#d9480f", "#ffffff"] };
function pintarTarjeta(x, a, { nombre = "", precio = "", detalle = "", antes = "", prop = "4:5", tema = "claro", pie = "" }) {
  const [W, H] = medida(prop), [f, t, pf, pt] = TEMAS[tema] ?? TEMAS.claro, historia = prop === "9:16", top = historia ? 250 : 0, fin = historia ? 340 : 0;
  const banda = Math.round((H - top - fin) * 0.24), fh = H - top - fin - banda, y = top + fh, izq = 48, pw = precio ? 430 : 0, tw = W - izq * 2 - pw - (pw ? 24 : 0);
  liso(x, W, H, f);
  llenar(x, a, 0, top, W, fh, a.fx, a.fy);
  if (nombre.trim()) textoEnCaja(x, nombre, izq - 20, y + 20, tw + 20, detalle ? banda * 0.55 : banda - 40, { color: t, max: 64, min: 22, al: "left" });
  if (detalle.trim()) textoEnCaja(x, detalle, izq - 20, y + 20 + banda * 0.55, tw + 20, banda * 0.45 - 40, { color: t, max: 36, min: 18, peso: 400, al: "left" });
  let tam = null;
  if (precio.trim()) {
    const ph = antes ? banda * 0.55 : banda * 0.62, px = W - izq - pw, py = y + (banda - ph) / 2 + (antes ? 26 : 0);
    x.fillStyle = pf;
    x.beginPath();
    x.roundRect(px, py, pw, ph, 28);
    x.fill();
    let s = 110;
    for (; s > 24; s -= 2) {
      x.font = `800 ${s}px ${FUENTE}`;
      if (x.measureText(precio).width <= pw - 48 && s <= ph * 0.72) break;
    }
    if (x.measureText(precio).width > pw - 24) fallar("texto_largo");
    x.fillStyle = pt;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(precio, px + pw / 2, py + ph / 2 + s * 0.04);
    tam = s;
    if (antes.trim()) {
      let k = 38;
      for (; k > 20; k -= 2) {
        x.font = `500 ${k}px ${FUENTE}`;
        if (x.measureText(antes).width <= pw) break;
      }
      const yy = py - 28, q = x.measureText(antes).width;
      if (q > pw) fallar("texto_largo");
      x.fillStyle = t;
      x.fillText(antes, px + pw / 2, yy);
      x.fillRect(px + pw / 2 - q / 2 - 4, yy - 2, q + 8, 4);
    }
    x.textAlign = "left";
  }
  if (pie.trim() && historia) textoEnCaja(x, pie, 80, H - fin + 40, W - 160, 120, { color: t, max: 48, peso: 600 });
  return tam;
}
var seLee = (tam) => tam === null || tam * 130 / 1080 >= 8;
async function tarjetaPrecio(a, d) {
  const [W, H] = medida(d.prop ?? "4:5");
  let tam = null, chica = "";
  const r = await aImagen2(W, H, (x, c) => {
    tam = pintarTarjeta(x, a, d);
    chica = enChico(c, 135, 135 * H / W);
  }, "image/jpeg", 0.94);
  const fin = { "9:16": "historia", "4:5": "publicacion" }[d.prop ?? "4:5"] ?? "tarjeta";
  return { ...r, nombre: `${limpiaNombre(d.nombre ?? "") || nom(a.f, "")}-${fin}.jpg`, chica, precioSeLee: seLee(tam) };
}
async function textoPng(d, t, wpt, hpt, { max = 14, ...o }, tachado = false) {
  const k = 4, c = lz(wpt * k, hpt * k);
  try {
    const x = cx(c), r = textoEnCaja(x, t, 0, 0, c.width, c.height, { min: 5 * k, ...o, max: max * k });
    if (tachado) {
      const q = x.measureText(t).width;
      x.fillRect((c.width - q) / 2 - 8, r.y0 + r.tam * 0.5, q + 16, k);
    }
    return await d.embedPng(await (await aBlob(c, "image/png")).arrayBuffer());
  } finally {
    suelta(c);
  }
}
var FILAS = { 1: 2, 2: 3, 3: 4 };
async function catalogo(items, { titulo = "", contacto = "", columnas = 2, hoja = "carta" } = {}, avance) {
  const { PDFDocument } = await cargarPdfLib();
  if (!items.length) fallar("vacio");
  const d = await PDFDocument.create(), [W, H] = hoja === "a4" ? [595.28, 841.89] : [612, 792], m = 36, cab = titulo.trim() ? 52 : 0, g2 = 14, fil = FILAS[columnas] ?? fallar("opcion_mala");
  const detalles = items.some((x) => x.detalle?.trim()), pie = detalles ? 62 : 46, cw = (W - 2 * m - g2 * (columnas - 1)) / columnas, ch = (H - 2 * m - cab - 22 - g2 * (fil - 1)) / fil, porHoja = columnas * fil;
  d.setTitle(titulo.trim() || "Cat\xE1logo");
  let p = d.addPage([W, H]);
  for (const [i, it] of items.entries()) {
    const k = i % porHoja;
    if (!k) {
      if (i) p = d.addPage([W, H]);
      if (cab) p.drawImage(await textoPng(d, titulo, W - 2 * m, 40, { color: "#1b1b1f", max: 26 }), { x: m, y: H - m - 40, width: W - 2 * m, height: 40 });
      if (contacto.trim()) p.drawImage(await textoPng(d, contacto, W - 2 * m, 18, { color: "#555", max: 10, peso: 500 }), { x: m, y: m - 14, width: W - 2 * m, height: 18 });
    }
    const X0 = m + k % columnas * (cw + g2), Y = H - m - cab - Math.floor(k / columnas) * (ch + g2), fh = ch - pie, e = 3, c = lz(cw * e, fh * e);
    try {
      const x = cx(c);
      liso(x, c.width, c.height, "#f4f4f5");
      caber(x, await it.foto(), 0, 0, c.width, c.height);
      p.drawImage(await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.88)).arrayBuffer()), { x: X0, y: Y - fh, width: cw, height: fh });
    } finally {
      suelta(c);
    }
    if (it.nombre?.trim()) p.drawImage(await textoPng(d, it.nombre, cw, 24, { color: "#1b1b1f", max: 12, peso: 600 }), { x: X0, y: Y - fh - 25, width: cw, height: 24 });
    const con = it.antes?.trim() && it.precio?.trim() ? cw / 2 : cw;
    if (con < cw) p.drawImage(await textoPng(d, it.antes, con, 20, { color: "#777", max: 11, peso: 500 }, true), { x: X0, y: Y - fh - 46, width: con, height: 20 });
    if (it.precio?.trim()) p.drawImage(await textoPng(d, it.precio, con, 20, { color: "#1b1b1f", max: 15 }), { x: X0 + cw - con, y: Y - fh - 46, width: con, height: 20 });
    if (it.detalle?.trim()) p.drawImage(await textoPng(d, it.detalle, cw, 16, { color: "#555", max: 9, peso: 400 }), { x: X0, y: Y - fh - 62, width: cw, height: 16 });
    avance?.((i + 1) / items.length);
  }
  return { blob: await guardarPdf(d), paginas: d.getPageCount(), nombre: "catalogo.pdf" };
}

// src/lib/kop/fotos-con-precio/motor.ts
var hechas = /* @__PURE__ */ new WeakMap();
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
var numeros = /* @__PURE__ */ new WeakMap();
var sigue = 0;
var numero = (f) => numeros.get(f) ?? (numeros.set(f, ++sigue), sigue);
var motor = {
  precargar: () => {
    precargar();
    void cargarPdfLib();
  },
  soltar: () => {
    ultima = null;
    hechas = /* @__PURE__ */ new WeakMap();
    soltarFotos();
  },
  mirar: async (f) => {
    const r = await sinLanzar(() => mirarFoto(f), "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), fotos = extra?.archivos ?? [archivo];
    const suyas = hechas.get(archivo) ?? hechas.set(archivo, /* @__PURE__ */ new Map()).get(archivo), clave = JSON.stringify([o, o.sale === "catalogo" ? fotos.map(numero) : 0]), ya = suyas.get(clave);
    if (ya) return { ...ya, igual: true };
    const h = o.sale === "tarjeta" ? await tarjetaPrecio({ ...await grande(archivo), fx: o.datos.fx, fy: o.datos.fy }, o.datos) : await catalogo(o.items.map((it, i) => ({ ...it, foto: () => miniDe(fotos[i]) })), o.catalogo, extra?.avance);
    suyas.set(clave, h);
    return h;
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => {
    if (h.paginas) return { completa: await tienePaginas(salida, h.paginas), miniatura: null };
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  }
};
export {
  motor
};
