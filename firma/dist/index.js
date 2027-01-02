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

// src/lib/kop/firma/limpiar.ts
var mediana = (v, parte) => {
  v.sort((a, b) => a - b);
  return v[Math.floor(v.length * parte)];
};
async function firmaSinFondo(a, { tinta = "original", limpieza = 0.6 } = {}, { ancho = 1600, margen = 0.04 } = {}) {
  const e = Math.min(1, ancho / Math.max(a.w, a.h)), c = lz(Math.max(1, a.w * e), Math.max(1, a.h * e)), x = cx(c, { willReadFrequently: true }), W = c.width, H = c.height, N = W * H;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, W, H);
  x.drawImage(a.img, 0, 0, W, H);
  const I = x.getImageData(0, 0, W, H), d = I.data, L = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  const T = Math.max(12, Math.round(Math.max(W, H) / 40)), gw = Math.ceil(W / T), gh = Math.ceil(H / T), G = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const v = [];
    for (let y = gy * T; y < Math.min(H, gy * T + T); y += 2) for (let q = gx * T; q < Math.min(W, gx * T + T); q += 2) v.push(L[y * W + q]);
    G[gy * gw + gx] = mediana(v, 0.85);
  }
  const og = Float32Array.from(G).sort(), piso = og[Math.floor(og.length * 0.9)] * 0.35;
  const S = G.map((_, i) => {
    const px = i % gw, py = i / gw | 0, v = [];
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      const u = px + k, w = py + j;
      if (u >= 0 && w >= 0 && u < gw && w < gh) v.push(G[w * gw + u]);
    }
    return Math.max(piso, mediana(v, 0.7));
  });
  const papel = (px, py) => {
    const u = Math.min(gw - 1, Math.max(0, px / T - 0.5)), v = Math.min(gh - 1, Math.max(0, py / T - 0.5)), i = u | 0, j = v | 0, fu = u - i, fv = v - j, i1 = Math.min(gw - 1, i + 1), j1 = Math.min(gh - 1, j + 1);
    return (S[j * gw + i] * (1 - fu) + S[j * gw + i1] * fu) * (1 - fv) + (S[j1 * gw + i] * (1 - fu) + S[j1 * gw + i1] * fu) * fv;
  };
  const corte = 0.93 - 0.2 * limpieza, lleno = corte - 0.25, A = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) {
    const i = y * W + q;
    A[i] = Math.min(1, Math.max(0, (corte - L[i] / Math.max(20, papel(q, y))) / (corte - lleno)));
  }
  const V = new Int32Array(N), pila = new Int32Array(N), M = [null];
  for (let i = 0; i < N; i++) {
    if (A[i] <= 0.35 || V[i]) continue;
    const id = M.length, m2 = { n: 0, x0: W, x1: 0, y0: H, y1: 0, borde: 0 };
    let t = 0;
    pila[t++] = i;
    V[i] = id;
    while (t) {
      const p = pila[--t], px = p % W, py = p / W | 0;
      m2.n++;
      if (px < m2.x0) m2.x0 = px;
      if (px > m2.x1) m2.x1 = px;
      if (py < m2.y0) m2.y0 = py;
      if (py > m2.y1) m2.y1 = py;
      if (!px || !py || px === W - 1 || py === H - 1) m2.borde++;
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const u = px + k, w = py + j, r = w * W + u;
        if (u >= 0 && w >= 0 && u < W && w < H && A[r] > 0.35 && !V[r]) {
          V[r] = id;
          pila[t++] = r;
        }
      }
    }
    M.push(m2);
  }
  const vale = M.map((m2) => !!m2 && !(m2.borde > 0.02 * (W + H))), mayor = M.reduce((s, m2, i) => m2 && vale[i] ? Math.max(s, m2.n) : s, 0);
  if (mayor < N * 4e-4) {
    suelta(c);
    fallar("sin_firma");
  }
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  M.forEach((m2, i) => {
    if (m2 && m2.n < Math.max(6, mayor * 6e-3)) vale[i] = false;
    if (m2 && vale[i]) {
      x0 = Math.min(x0, m2.x0);
      x1 = Math.max(x1, m2.x1);
      y0 = Math.min(y0, m2.y0);
      y1 = Math.max(y1, m2.y1);
    }
  });
  const cerca = (i) => {
    if (V[i]) return vale[V[i]];
    const px = i % W, py = i / W | 0;
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      const u = px + k, w = py + j;
      if (u >= 0 && w >= 0 && u < W && w < H) {
        const r = V[w * W + u];
        if (r && vale[r]) return true;
      }
    }
    return false;
  };
  const fijo = tinta === "original" ? null : [1, 3, 5].map((k) => parseInt(tinta.slice(k, k + 2), 16));
  for (let i = 0; i < N; i++) {
    const al = A[i] > 0.02 && cerca(i) ? A[i] : 0, k = i * 4;
    if (al && fijo) for (let n = 0; n < 3; n++) d[k + n] = fijo[n];
    else if (al) {
      const p = papel(i % W, i / W | 0);
      for (let n = 0; n < 3; n++) d[k + n] = Math.max(0, Math.min(255, (d[k + n] - p * (1 - al)) / al));
    }
    d[k + 3] = Math.round(al * 255);
  }
  x.putImageData(I, 0, 0);
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * margen) + 2, sx = Math.max(0, x0 - m), sy = Math.max(0, y0 - m), sw = Math.min(W, x1 + m + 1) - sx, sh = Math.min(H, y1 + m + 1) - sy, o = lz(sw, sh);
  cx(o).drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
  suelta(c);
  return { blob: await aBlob(o, "image/png"), lienzo: o, w: sw, h: sh, nombre: nom(a.f, "-sin-fondo.png") };
}
async function entrePesos(fuente, { min = 0, max, w, h }) {
  if (!(max >= 2e3) || min >= max) fallar("opcion_mala");
  const fija = !!(w && h);
  const pintar = (k) => {
    const c = lz(Math.max(1, fija ? w : fuente.w * k), Math.max(1, fija ? h : fuente.h * k)), x = cx(c), s = Math.min(c.width / fuente.w, c.height / fuente.h), dw = fuente.w * s, dh = fuente.h * s;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(fuente.img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    return c;
  };
  const jpg = (c, q) => aBlob(c, "image/jpeg", q);
  let e = fija ? 1 : Math.min(1, 1200 / fuente.w), agrandada = false;
  for (let v = 0; v < 24; v++) {
    const c = pintar(e), cw = c.width, ch = c.height;
    let b = await jpg(c, 1);
    if (b.size > max) {
      let lo = 0.3, hi = 1;
      b = await jpg(c, lo);
      if (b.size <= max) for (let k = 0; k < 7; k++) {
        const q = (lo + hi) / 2, t = await jpg(c, q);
        if (t.size <= max) {
          b = t;
          lo = q;
        } else hi = q;
      }
    }
    suelta(c);
    if (b.size > max) {
      if (fija) fallar("no_baja_mas");
      e *= Math.max(0.5, Math.min(0.9, Math.sqrt(max / b.size)));
      if (fuente.w * e < 60) fallar("no_baja_mas");
      continue;
    }
    if (b.size < min) {
      if (!fija && !agrandada && fuente.w * e < 1600) {
        agrandada = true;
        const t = pintar(e * Math.min(2.5, Math.sqrt(min / b.size * 1.3))), g2 = await jpg(t, 1), r = { blob: g2, w: t.width, h: t.height };
        suelta(t);
        if (g2.size >= min && g2.size <= max) return r;
      }
      b = await rellenarJpg(b, Math.min(max, min + 200));
      if (b.size > max || b.size < min) fallar("no_baja_mas");
    }
    return { blob: b, w: cw, h: ch };
  }
  return fallar("no_baja_mas");
}
async function rellenarJpg(b, meta) {
  const u = new Uint8Array(await b.arrayBuffer()), en = u[2] === 255 && u[3] === 224 ? 4 + (u[4] << 8 | u[5]) : 2, t = [];
  for (let r = meta - u.length; r > 0; r -= 65e3) {
    const n = Math.min(65e3, Math.max(4, r)), s = new Uint8Array(n).fill(32);
    s.set([255, 254, n - 2 >> 8, n - 2 & 255]);
    t.push(s);
  }
  return new Blob([u.subarray(0, en), ...t, u.subarray(en)], { type: "image/jpeg" });
}

// src/lib/kop/firma/motor.ts
async function limpiar(a, o) {
  const pedida = o.limpieza ?? 0.6;
  for (const l of [pedida, pedida * 0.5, 0]) try {
    return { ...await firmaSinFondo(a, { ...o, limpieza: l }), limpieza: l };
  } catch (e) {
    if (!(e instanceof Fallo) || e.message !== "sin_firma" || l === 0) throw e;
  }
  return fallar("sin_firma");
}
async function conTransparencia(b) {
  const f = await abrirReducida(new File([b], "x.png", { type: "image/png" }), 300);
  try {
    const d = cx(f.img, { willReadFrequently: true }).getImageData(0, 0, f.w, f.h).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 10) n++;
    return n > f.w * f.h / 10;
  } finally {
    suelta(f.img);
  }
}
var ultimas = [];
var motor = {
  precargar: () => precargar(),
  soltar: () => {
    suelta(...ultimas);
    ultimas = [];
    soltarFotos();
  },
  mirar: async (f) => {
    const r = await sinLanzar(() => mirarFoto(f), "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), base = await abrirReducida(archivo, 1600);
    if (o.accion === "limpiar") {
      ultimas.push(base.img);
      const { lienzo: lienzo2, limpieza, ...r } = await limpiar(base, o);
      suelta(lienzo2);
      return { ...r, accion: o.accion, limpieza, base };
    }
    let l = null;
    try {
      if (o.papel) l = await limpiar(base, o.papel);
      return { ...await entrePesos(l ? { img: l.lienzo, w: l.w, h: l.h } : base, o), accion: o.accion, nombre: nom(archivo, "-firma.jpg"), min: o.min ?? 0, max: o.max };
    } finally {
      suelta(base.img, l?.lienzo);
    }
  }, "no_se_pudo"),
  // Al cambiar la tinta o la limpieza se vuelve a limpiar desde la foto. Si con esa limpieza no queda nada, se deja la de antes.
  armar: async (h, o) => {
    const pide = h.pide = JSON.stringify(o);
    if (o.accion === "limpiar" && h.base?.w && h.hecha !== void 0 && h.hecha !== pide) {
      try {
        const { lienzo: lienzo2, ...r } = await limpiar(h.base, o);
        suelta(lienzo2);
        if (h.pide === pide) Object.assign(h, r);
      } catch (e_) {
        apuntar(e_);
      }
    }
    if (h.pide === pide) h.hecha = pide;
    return new File([h.blob], h.nombre, { type: h.blob.type });
  },
  // Se vuelve a abrir: mide lo que debe y, según el caso, no tiene fondo o pesa lo que piden.
  comprobar: async (salida, h) => {
    const r = await reabrir(salida), mide = !!r && r.w === h.w && r.h === h.h;
    return { completa: mide && (h.accion === "limpiar" ? await conTransparencia(salida) : salida.size >= h.min && salida.size <= h.max), miniatura: r?.miniatura ?? null };
  }
};
export {
  limpiar,
  motor
};
