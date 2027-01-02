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
async function prepararSvg(file, ancho2) {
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
  const a = Math.min(ancho2, Math.floor(Math.sqrt(TOPE * W / H))), w = Math.max(1, Math.round(a)), h = Math.max(1, Math.floor(a * H / W + 0.5));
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
  const ancho2 = bmp.width, alto = bmp.height;
  const c = document.createElement("canvas");
  c.width = ancho2;
  c.height = alto;
  try {
    const directo = !fondoBlanco && a === "jpg" ? c.getContext("bitmaprenderer") : null;
    if (directo) directo.transferFromImageBitmap(bmp);
    else {
      const x = c.getContext("2d");
      if (!x) return null;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, ancho2, alto);
      x.drawImage(bmp, 0, 0);
    }
    const blob = await new Promise((ok) => a === "png" ? c.toBlob(ok, "image/png") : c.toBlob(ok, "image/jpeg", CALIDAD));
    return blob && blob.size > 0 ? { blob, ancho: ancho2, alto } : null;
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
async function aImagen2(W, H, pintar, tipo = "image/jpeg", q = 0.95) {
  const c = lz(W, H);
  try {
    pintar(cx(c), c);
    return { w: c.width, h: c.height, blob: await aBlob(c, tipo, q) };
  } finally {
    suelta(c);
  }
}

// src/lib/kop/pdf/pdf-lib.ts
var cargarPdfLib = () => import("pdf-lib");
var guardarPdf = async (d) => new Blob([await d.save()], { type: "application/pdf" });

// contenido/motores/tarjeta-de-evento/dibujo.ts
var PAPEL = { carta: [612, 792], a4: [595.28, 841.89] };
var POR_PUNTO = 3;
var medidas = (e) => e.tamano === "historia" ? [1080, 1920] : e.tamano === "cuadrada" ? [1080, 1080] : PAPEL[e.hoja].map((x) => Math.round(x * POR_PUNTO));
var ARRIBA = 250;
var ABAJO = 340;
var NoCabe = class extends Fallo {
  constructor(campo) {
    super("texto_largo");
    this.campo = campo;
  }
};
var rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
var luz = (c) => {
  const [r, g2, b] = rgb(c).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g2 + 0.0722 * b;
};
var contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
var mezcla = (a, b, k) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
function legible(c, fondo) {
  const hacia = luz(fondo) > 0.18 ? "#000000" : "#ffffff";
  let r = c;
  for (let k = 0.08; contraste(r, fondo) < 4.5 && k <= 1; k += 0.08) r = mezcla(c, hacia, k);
  return contraste(r, fondo) < 4.5 ? hacia : r;
}
var sobre = (fondo) => contraste("#1b1b1f", fondo) >= 4.5 ? "#1b1b1f" : contraste("#ffffff", fondo) >= contraste("#000000", fondo) ? "#ffffff" : "#000000";
function tonos(e) {
  const c = /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : "#5b21b6";
  if (e.diseno === "color") {
    const l = sobre(c);
    return { fondo: c, letra: l, suave: l, acento: l, banda: null, placa: "#ffffff" };
  }
  const fondo = e.diseno === "oscuro" ? "#17171b" : "#ffffff", letra = e.diseno === "oscuro" ? "#ffffff" : "#1b1b1f";
  return { fondo, letra, suave: e.diseno === "oscuro" ? "#c9c9d1" : "#55555e", acento: legible(c, fondo), banda: c, placa: e.diseno === "oscuro" ? "#ffffff" : "#f1f1f4" };
}
var ROLES = {
  titulo: [44, 104, 800, 1.1],
  sobre: [28, 38, 700, 1.25],
  sub: [30, 46, 600, 1.28],
  parrafo: [32, 50, 400, 1.36],
  palabra: [26, 33, 700, 1.25],
  valor: [32, 52, 700, 1.24],
  detalle: [26, 34, 500, 1.28],
  nota: [26, 31, 400, 1.35],
  fila: [32, 52, 700, 1.2],
  antes: [28, 40, 500, 1.25],
  ahora: [40, 84, 800, 1.14],
  equipo: [34, 66, 800, 1.14],
  gol: [96, 250, 800, 1.05],
  jugador: [24, 34, 600, 1.15],
  numero: [26, 36, 800, 1.1]
};
var RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
var FUERTE = /[\p{L}]/u;
var ALTA = /[\u0590-\u0fff\u1000-\u109f\u1780-\u17ff]/;
var SIN_ESPACIOS = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;
var NO_EMPIEZA = /^[，。、！？；：）」』】》〉…ー々,.!?;:)\]}»”’]/;
var esRtl = (s) => {
  const m = FUERTE.exec(s);
  return m ? RTL.test(m[0]) : null;
};
var seg;
var letras2 = (s) => {
  if (seg === void 0) seg = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
  return seg ? [...seg.segment(s)].map((x) => x.segment) : Array.from(s);
};
var tamDe = (o, rol) => {
  const [a, b] = ROLES[rol];
  return (o.k <= 1 ? a + (b - a) * o.k : b * o.k) * (o.e === 1 ? 1 : 1.1 + (o.e - 1.1) * Math.min(1, o.k));
};
var pone = (o, rol, tam) => {
  o.x.font = `${ROLES[rol][2]} ${tam}px ${FUENTE}`;
};
function enRenglones(o, s, rol, tam, w) {
  const clave = `${rol}|${tam.toFixed(2)}|${w.toFixed(1)}|${s}`, ya = o.memo.get(clave);
  if (ya) return ya;
  pone(o, rol, tam);
  const mide = (q) => o.x.measureText(q).width, l = [];
  let roto = false;
  for (const p of s.split("\n")) {
    let va = "";
    for (const q of p.split(" ")) {
      const junto = va ? `${va} ${q}` : q;
      if (mide(junto) <= w) {
        va = junto;
        continue;
      }
      const seguido = SIN_ESPACIOS.test(q);
      if (va && !seguido) {
        l.push(va);
        va = "";
        if (mide(q) <= w) {
          va = q;
          continue;
        }
      }
      if (!seguido) roto = true;
      let n = va ? va + " " : "";
      for (const g2 of letras2(q)) {
        if (n && mide(n + g2) > w) {
          const a = letras2(n);
          let pasa = "";
          if (NO_EMPIEZA.test(g2) && a.length > 2) pasa = a.pop();
          l.push(a.join("").trimEnd());
          n = pasa;
        }
        n += g2;
      }
      va = n;
    }
    l.push(va);
  }
  const r = { l, roto };
  o.memo.set(clave, r);
  return r;
}
function texto(o, campo, s, rol, y, { dx = 0, w = o.w - dx, color = o.c.letra, al = "ini", tacha, renglones = 99, tam: fijo } = {}) {
  const piso = ROLES[rol][0] * (o.e === 1 ? 1 : 1.1);
  let tam = fijo ?? tamDe(o, rol), r = enRenglones(o, s, rol, tam, w);
  while ((r.roto || r.l.length > renglones) && tam > piso) {
    tam = Math.max(piso, tam * 0.94);
    r = enRenglones(o, s, rol, tam, w);
  }
  const alto = tam * ROLES[rol][3] * (ALTA.test(s) ? 1.14 : 1), h = alto * r.l.length;
  if (o.pinta) {
    const { x } = o, izq = o.rtl ? o.x0 + o.w - dx - w : o.x0 + dx, lado = al === "centro" ? "center" : al === "ini" !== o.rtl ? "left" : "right", ax = lado === "center" ? izq + w / 2 : lado === "left" ? izq : izq + w;
    pone(o, rol, tam);
    x.fillStyle = color;
    x.textBaseline = "alphabetic";
    x.textAlign = lado;
    const anchos = [];
    r.l.forEach((l, i) => {
      const d = esRtl(l) ?? esRtl(s) ?? o.rtl, by = y + alto * i + alto / 2 + tam * 0.35;
      x.direction = d ? "rtl" : "ltr";
      x.fillText(d ? l.replace(/\+?\d[\d ()/-]{4,}\d/g, "\u2066$&\u2069") : l, ax, by);
      const an2 = x.measureText(l).width;
      anchos.push(an2);
      if (tacha && an2) {
        const g2 = Math.max(2, tam * 0.07);
        x.fillRect(lado === "center" ? ax - an2 / 2 : lado === "left" ? ax : ax - an2, by - tam * 0.29 - g2 / 2, an2, g2);
      }
    });
    const an = Math.max(...anchos);
    o.pinta.push({ campo, s, lineas: r.l, x: lado === "center" ? ax - an / 2 : lado === "left" ? ax : ax - an, y, w: an, h, tam });
    x.direction = "ltr";
    x.textAlign = "left";
  }
  return { h, tam };
}
var ancho = (o, s, rol, tam = tamDe(o, rol)) => {
  pone(o, rol, tam);
  return Math.max(0, ...s.split("\n").map((l) => o.x.measureText(l).width)) + 1;
};
var raya = (o, y) => {
  if (o.pinta) {
    o.x.save();
    o.x.globalAlpha = 0.18;
    o.x.fillStyle = o.c.letra;
    o.x.fillRect(o.x0, y - o.e, o.w, 2 * o.e);
    o.x.restore();
  }
};
var aire = (o, a, b) => (a + (b - a) * Math.min(1, o.k)) * o.e;
function bloque(o, b, y, primero, f, lado, im, mas = 0) {
  const y0 = y, sigue = (campo, s, rol, c) => {
    const r = texto(o, campo, s, rol, y, c);
    y += r.h;
    return r;
  };
  switch (b.t) {
    case "sobre":
      if (!primero) y += aire(o, 10, 20);
      sigue(b.campo, b.s, "sobre", { color: o.c.acento });
      break;
    case "titulo":
      if (!primero) y += aire(o, 4, 10);
      sigue(b.campo, b.s, "titulo");
      y += aire(o, 4, 12);
      break;
    case "sub":
      if (!primero) y += aire(o, 4, 10);
      sigue(b.campo, b.s, "sub", { color: o.c.suave });
      y += aire(o, 2, 8);
      break;
    case "parrafo":
      if (!primero) y += aire(o, 12, 24);
      sigue(b.campo, b.s, "parrafo");
      break;
    case "nota":
      y += aire(o, 12, 24);
      sigue(b.campo, b.s, "nota", { color: o.c.suave });
      break;
    case "dato": {
      if (!primero) {
        y += aire(o, 8, 26);
        raya(o, y);
        y += aire(o, 7, 22);
      }
      if (f.palabra === "arriba") {
        sigue(b.campo + ":", b.palabra, "palabra", { color: o.c.acento });
        y += 4 * o.e;
        sigue(b.campo, b.s, "valor");
        break;
      }
      const a = texto(o, b.campo, b.s, "valor", y, { dx: lado }), baja = (a.tam - tamDe(o, "palabra")) * 0.45, p = texto(o, b.campo + ":", b.palabra, "palabra", y + Math.max(0, baja), { w: lado - 20 * o.e, color: o.c.acento });
      y += Math.max(a.h, p.h + Math.max(0, baja));
      break;
    }
    case "cambio": {
      if (!primero) {
        y += aire(o, 9, 28);
        raya(o, y);
        y += aire(o, 8, 24);
      }
      if (b.palabra) {
        sigue(b.campo + ":", b.palabra, "palabra", { color: o.c.acento });
        y += aire(o, 4, 10);
      }
      if (f.columnas === 2 && b.antes) {
        const sep = 30 * o.e, cw = (o.w - sep) / 2, a = texto(o, b.campo + ":", b.pAntes, "palabra", y, { w: cw, color: o.c.suave }), n = texto(o, b.campo + ":", b.pAhora, "palabra", y, { dx: cw + sep, w: cw }), yy = y + Math.max(a.h, n.h);
        y = yy + Math.max(texto(o, b.campo, b.antes, "antes", yy, { w: cw, tacha: true, color: o.c.suave }).h, texto(o, b.campo, b.ahora, "valor", yy, { dx: cw + sep, w: cw }).h);
        break;
      }
      const w1 = Math.min(o.w * 0.34, Math.max(ancho(o, b.pAntes, "antes"), ancho(o, b.pAhora, "antes")) + 26 * o.e);
      for (const [que, p, s] of [["antes", b.pAntes, b.antes], ["ahora", b.pAhora, b.ahora]]) {
        if (!s) continue;
        const a = texto(o, b.campo, s, que, y, { dx: w1, tacha: que === "antes", color: que === "antes" ? o.c.suave : o.c.letra }), baja = Math.max(0, (a.tam - tamDe(o, "antes")) * 0.5), q = texto(o, b.campo + ":", p, "antes", y + baja, { w: w1 - 12 * o.e, color: que === "antes" ? o.c.suave : o.c.letra });
        y += Math.max(a.h, q.h + baja) + (que === "antes" ? aire(o, 6, 14) : 0);
      }
      break;
    }
    case "lista": {
      if (!primero) y += aire(o, 12, 26);
      if (b.cabeza) {
        raya(o, y);
        y += aire(o, 7, 20);
      }
      const n = f.columnas, sep = n === 2 ? 44 * o.e : 0, cw = (o.w - sep * (n - 1)) / n, hay = b.filas.some((x) => x.der), nums = Math.max(0, ...b.filas.map((x) => x.n ? ancho(o, x.n, "numero") : 0)), wn = nums ? nums + 22 * o.e : 0;
      const wd = hay ? Math.min(cw * 0.52, Math.max(...b.filas.map((x) => Math.max(ancho(o, x.der ?? "", "fila"), Math.min(cw * 0.42, ancho(o, x.derSub ?? "", "detalle")))))) : 0, g2 = hay ? 22 * o.e : 0;
      if (b.cabeza) {
        const a = texto(o, b.campo + ":", b.cabeza[0], "palabra", y, { w: cw - wd - g2, color: o.c.acento }), c = texto(o, b.campo + ":", b.cabeza[1], "palabra", y, { dx: cw - wd, w: wd, al: "fin", color: o.c.acento });
        y += Math.max(a.h, c.h) + 6 * o.e;
      }
      const porCol = Math.ceil(b.filas.length / n), pad = aire(o, 4, 17);
      let fondo = y;
      for (let c = 0; c < n; c++) {
        let yy = y;
        const dx = c * (cw + sep);
        b.filas.slice(c * porCol, (c + 1) * porCol).forEach((r, i) => {
          if (i || !c && !b.cabeza || c) {
            if (o.pinta) {
              o.x.save();
              o.x.globalAlpha = 0.18;
              o.x.fillStyle = o.c.letra;
              o.x.fillRect(o.rtl ? o.x0 + o.w - dx - cw : o.x0 + dx, yy - o.e, cw, 2 * o.e);
              o.x.restore();
            }
          }
          yy += pad;
          const a = texto(o, r.campo, r.izq, "fila", yy, { dx: dx + wn, w: cw - wn - wd - g2 });
          let hi = a.h;
          if (r.n) texto(o, r.campo, r.n, "numero", yy + (tamDe(o, "fila") - tamDe(o, "numero")) * 0.55, { dx, w: wn, color: o.c.acento });
          if (r.izqSub) hi += texto(o, r.campo, r.izqSub, "detalle", yy + hi + 2 * o.e, { dx: dx + wn, w: cw - wn - wd - g2, color: o.c.suave }).h + 2 * o.e;
          let hd = 0;
          if (r.der) hd = texto(o, r.campo, r.der, "fila", yy, { dx: dx + cw - wd, w: wd, al: "fin" }).h;
          if (r.derSub) hd += texto(o, r.campo, r.derSub, "detalle", yy + hd + 2 * o.e, { dx: dx + cw - wd, w: wd, al: "fin", color: o.c.acento }).h + 2 * o.e;
          yy += Math.max(hi, hd) + pad;
        });
        fondo = Math.max(fondo, yy);
      }
      y = fondo;
      break;
    }
    case "marcador": {
      if (!primero) y += aire(o, 14, 34);
      const cen = Math.max(70 * o.e, ancho(o, b.medio, "sub") + 56 * o.e), cw = (o.w - cen) / 2, es = im.escudos ?? [null, null], con = es.some(Boolean), lado2 = aire(o, 130, 250);
      if (con) {
        if (o.pinta) es.forEach((q, i) => {
          const izq = i === 0 !== o.rtl ? o.x0 : o.x0 + cw + cen, cx2 = izq + cw / 2, { x } = o;
          x.fillStyle = o.c.placa;
          x.beginPath();
          x.roundRect(cx2 - lado2 / 2, y, lado2, lado2, lado2 * 0.16);
          x.fill();
          const m = lado2 * 0.1;
          if (q) caber(x, q, cx2 - lado2 / 2 + m, y + m, lado2 - 2 * m, lado2 - 2 * m);
          else {
            x.font = `800 ${lado2 * 0.5}px ${FUENTE}`;
            x.fillStyle = "#1b1b1f";
            x.textAlign = "center";
            x.fillText(letras2(i ? b.b : b.a)[0].toLocaleUpperCase(), cx2, y + lado2 * 0.68);
            x.textAlign = "left";
          }
        });
        y += lado2 + aire(o, 12, 24);
      }
      const t1 = texto({ ...o, pinta: null }, "a", b.a, "equipo", y, { w: cw, renglones: 3 }).tam, t2 = texto({ ...o, pinta: null }, "b", b.b, "equipo", y, { w: cw, renglones: 3 }).tam, tam = Math.min(t1, t2);
      const h1 = texto(o, "a", b.a, "equipo", y, { w: cw, al: "centro", tam }).h, h2 = texto(o, "b", b.b, "equipo", y, { dx: cw + cen, w: cw, al: "centro", tam }).h;
      if (!b.goles) {
        const m = texto({ ...o, pinta: null }, "vs", b.medio, "sub", y, { w: cen }).h;
        texto(o, "vs", b.medio, "sub", y + Math.max(0, (Math.min(h1, h2) - m) / 2), { dx: cw, w: cen, al: "centro", color: o.c.suave });
      }
      y += Math.max(h1, h2);
      if (b.goles) {
        y += aire(o, 2, 10);
        const a = texto(o, "golesA", b.goles[0], "gol", y, { w: cw, al: "centro" }), c = texto(o, "golesB", b.goles[1], "gol", y, { dx: cw + cen, w: cw, al: "centro" });
        if (o.pinta) {
          o.x.fillStyle = o.c.suave;
          o.x.fillRect(o.x0 + o.w / 2 - 22 * o.e, y + a.h / 2 - 4 * o.e, 44 * o.e, 8 * o.e);
        }
        y += Math.max(a.h, c.h);
      }
      break;
    }
    case "cancha": {
      y += aire(o, 14, 26);
      const radio = aire(o, 27, 40), filas = [...b.lineas].reverse(), m = 14 * o.e, nom = (j) => j.nombre, tope = Math.max(...filas.map((l) => l.length)), celda = (l) => (o.w - 2 * m) / Math.max(l.length, tope > 4 ? 1 : 2);
      const sin = { ...o, pinta: null }, tam = Math.min(tamDe(o, "jugador"), ...filas.flatMap((l) => l.filter(nom).map((j) => texto(sin, "j", j.nombre, "jugador", 0, { w: celda(l) - 12 * o.e, renglones: 2 }).tam)));
      const altos = filas.map((l) => 2 * radio + 4 * o.e + Math.max(0, ...l.filter(nom).map((j) => texto(sin, "j", j.nombre, "jugador", 0, { w: celda(l) - 12 * o.e, tam }).h))), pad = 14 * o.e + mas / (filas.length + 1), total = altos.reduce((a, q) => a + q, 0) + pad * (filas.length + 1);
      if (o.pinta) {
        const { x } = o, X0 = o.x0, W = o.w;
        x.save();
        x.fillStyle = o.c.letra;
        x.globalAlpha = 0.06;
        x.beginPath();
        x.roundRect(X0, y, W, total, 18 * o.e);
        x.fill();
        x.globalAlpha = 0.2;
        x.strokeStyle = o.c.letra;
        x.lineWidth = 3 * o.e;
        x.stroke();
        x.beginPath();
        x.rect(X0 + W * 0.24, y + total - altos.at(-1) - pad * 1.5, W * 0.52, altos.at(-1) + pad * 1.5);
        x.rect(X0 + W * 0.3, y, W * 0.4, Math.min(total * 0.06, 60 * o.e));
        x.stroke();
        x.restore();
        let yy = y + pad;
        filas.forEach((l, i) => {
          const cw = celda(l), ini = X0 + (W - cw * l.length) / 2;
          l.forEach((j, q) => {
            const cx2 = ini + cw * (q + 0.5), t = sobre(o.c.acento);
            x.fillStyle = o.c.acento;
            x.beginPath();
            x.arc(cx2, yy + radio, j.n ? radio : radio * 0.55, 0, 7);
            x.fill();
            const p = { ...o, x0: cx2 - cw / 2 + 6 * o.e, w: cw - 12 * o.e };
            if (j.n) {
              const tn = radio * (j.n.length > 2 ? 0.78 : 1);
              texto(p, "jugadores", j.n, "numero", yy + radio - tn * ROLES.numero[3] / 2, { al: "centro", tam: tn, color: t });
            }
            if (j.nombre) texto(p, "jugadores", j.nombre, "jugador", yy + 2 * radio + 4 * o.e, { al: "centro", tam });
          });
          yy += altos[i] + pad;
        });
      }
      y += total;
      break;
    }
  }
  return y - y0;
}
function medir(o, bs, f, im) {
  const palabras = bs.flatMap((b) => b.t === "dato" ? [ancho(o, b.palabra, "palabra")] : []), lado = f.palabra === "lado" && palabras.length ? Math.max(...palabras) + 24 * o.e : 0;
  const altos = bs.map((b, i) => bloque(o, b, 0, !i, f, lado, im));
  return { lado: Math.min(lado, o.w * 0.36), largo: lado > o.w * 0.36, altos, total: altos.reduce((a, b) => a + b, 0) };
}
function pintarTarjeta(x, bs, e, im = {}, rtlPagina = false) {
  const [W, H] = medidas(e), hoja = e.tamano === "hoja", historia = e.tamano === "historia", c = tonos(e), esc = hoja ? W / 1080 : 1;
  const titulo = bs.find((b) => b.t === "titulo"), rtl = (titulo && "s" in titulo ? esRtl(titulo.s) : null) ?? rtlPagina, mx = Math.round(hoja ? 125 : 72), trazos = [];
  liso(x, W, H, c.fondo);
  const foto = im.foto, arriba = historia ? ARRIBA + 10 : hoja ? 150 : foto ? 0 : 74, abajo = H - (historia ? ABAJO + 10 : hoja ? 125 : 58), fMin = foto ? Math.round(historia ? 520 - arriba : (abajo - arriba) * 0.26) : 0, fMax = foto ? (abajo - arriba) * (historia ? 0.52 : 0.46) : 0, fAire = foto ? 34 * esc : 0;
  const cabe2 = abajo - arriba - fMin - fAire, memo = /* @__PURE__ */ new Map(), base = (k) => ({ x, k, e: esc, x0: mx, w: W - 2 * mx, rtl, c, pinta: null, memo });
  const conLista = bs.some((b) => b.t === "lista" && b.filas.length > 5) || bs.filter((b) => b.t === "cambio").length > 1, formas = [{ palabra: "arriba", columnas: 1 }, { palabra: "lado", columnas: 1 }, ...conLista ? [{ palabra: "arriba", columnas: 2 }, { palabra: "lado", columnas: 2 }] : []];
  if (e.tamano === "cuadrada") formas.sort((a, b) => a.columnas - b.columnas || (a.palabra === "lado" ? -1 : 1));
  const PASOS = 28, MAXK = hoja ? 1.5 : 1.35, kDe = (i) => i / PASOS * MAXK;
  const mayor = (f) => {
    const va = (i) => {
      const m2 = medir(base(kDe(i)), bs, f, im);
      return !(f.palabra === "lado" && m2.largo) && m2.total <= cabe2;
    };
    if (!va(0)) return -1;
    let a = 0, b = PASOS + 1;
    while (b - a > 1) {
      const q = a + b >> 1;
      if (va(q)) a = q;
      else b = q;
    }
    return a;
  };
  let mejor = null;
  for (const f of formas) {
    const i = mayor(f);
    if (i >= 0 && (!mejor || i > mejor.i * 1.25)) mejor = { f, i };
    if (mejor && kDe(mejor.i) >= 0.55) break;
  }
  if (!mejor) throw new NoCabe(queAcortar(base(0), bs, formas[0], im, cabe2));
  const o = base(kDe(mejor.i)), m = medir(o, bs, mejor.f, im);
  let sobra = cabe2 - m.total, y = arriba, donde;
  if (foto) {
    const mas = Math.min(Math.max(0, sobra), fMax - fMin);
    sobra -= mas;
    const fh = fMin + mas, fx = hoja ? mx : 0, fy = historia ? 0 : arriba, fw = W - 2 * fx, alto = arriba + fh - fy;
    x.save();
    if (hoja) {
      x.beginPath();
      x.roundRect(fx, fy, fw, alto, 24);
      x.clip();
    }
    liso2(x, fx, fy, fw, alto, c.placa);
    llenar(x, foto, fx, fy, fw, alto, foto.fx, foto.fy);
    x.restore();
    y = arriba + fh + fAire;
    im = { ...im, foto: null };
    donde = { w: fw, h: alto };
  } else if (c.banda) liso2(x, 0, 0, W, historia ? 150 : hoja ? 48 : 24, c.banda);
  const cancha = bs.findIndex((b) => b.t === "cancha"), estira = cancha >= 0 ? Math.min(sobra, 420 * esc) : 0;
  sobra -= estira;
  const entre = bs.length > 1 ? Math.min(sobra / (bs.length + 1), 26 * esc) : 0;
  sobra -= entre * (bs.length - 1);
  y += Math.max(0, sobra) * (foto ? 0.3 : hoja ? 0.25 : 0.45);
  o.pinta = trazos;
  bs.forEach((b, i) => {
    y += bloque(o, b, y, !i, mejor.f, m.lado, im, i === cancha ? estira : 0) + entre;
  });
  return { trazos, tonos: c, foto: donde };
}
var liso2 = (x, a, b, w, h, c) => {
  x.fillStyle = c;
  x.fillRect(a, b, w, h);
};
function queAcortar(o, bs, f, im, cabe2) {
  const m = medir(o, bs, f, im), pasa = m.total - cabe2;
  const l = bs.map((b, i) => ({ campo: "campo" in b ? b.campo : b.a.length > b.b.length ? "a" : "b", alto: m.altos[i], extra: "s" in b ? m.altos[i] - bloque(o, { ...b, s: "." }, 0, !i, f, m.lado, im) : b.t === "cambio" ? m.altos[i] - bloque(o, { ...b, antes: b.antes && ".", ahora: "." }, 0, !i, f, m.lado, im) : 0 }));
  const x = [...l].sort((a, b) => b.extra - a.extra)[0];
  return x.extra >= pasa * 0.5 ? x.campo : [...l].filter((q) => !["competencia", "situacion", "aprox", "igual"].includes(q.campo)).sort((a, b) => b.alto - a.alto)[0]?.campo ?? x.campo;
}
var sinAire = (s) => s.replace(/\s+/g, "");
function revisarTrazos(t, bs, e) {
  const [W, H] = medidas(e), a = e.tamano === "historia" ? ARRIBA : 0, b = e.tamano === "historia" ? H - ABAJO : H;
  for (const q of t) {
    if (sinAire(q.lineas.join("")) !== sinAire(q.s)) return `cortado: ${q.campo}`;
    if (q.x < 0 || q.x + q.w > W + 1 || q.y < a - 1 || q.y + q.h > b + 1) return `por fuera: ${q.campo}`;
  }
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
    const p = t[i], q = t[j];
    if (p.x + p.w > q.x + 1 && q.x + q.w > p.x + 1 && p.y + p.h > q.y + 2 && q.y + q.h > p.y + 2) return `encima: ${p.campo} y ${q.campo}`;
  }
  const hay = new Set(t.map((q) => q.s)), debe = bs.flatMap((x) => x.t === "dato" ? [x.palabra, x.s] : x.t === "cambio" ? [x.palabra, x.antes, x.ahora, x.pAhora, x.antes && x.pAntes] : x.t === "lista" ? x.filas.flatMap((f) => [f.n ?? "", f.izq, f.izqSub ?? "", f.der ?? "", f.derSub ?? ""]) : x.t === "marcador" ? [x.a, x.b, ...x.goles ?? []] : x.t === "cancha" ? x.lineas.flat().flatMap((j) => [j.n, j.nombre]) : [x.s]).filter(Boolean);
  const falta = debe.find((s) => !hay.has(s));
  return falta === void 0 ? null : `no sali\xF3: ${falta.slice(0, 30)}`;
}

// contenido/motores/tarjeta-de-evento/fechas.ts
var DIA = 864e5;
var dos = (n) => String(n).padStart(2, "0");
var pon = (t, v) => t.replace(/\{([A-Z]+)\}/g, (x, k) => v[k] ?? x);
function aUtc(f, h = "00:00") {
  const a = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f), b = /^(\d\d):(\d\d)$/.exec(h);
  if (!a || !b || +a[1] < 1900 || +a[1] > 2200 || +b[1] > 23 || +b[2] > 59) return null;
  const t = Date.UTC(+a[1], +a[2] - 1, +a[3], +b[1], +b[2]);
  return new Date(t).getUTCDate() === +a[3] && new Date(t).getUTCMonth() === +a[2] - 1 ? t : null;
}
var deUtc = (t) => {
  const d = new Date(t);
  return { fecha: `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`, hora: `${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())}` };
};
var masDias = (f, n) => deUtc(aUtc(f) + n * DIA).fecha;
var hoyDe = (ahora2) => {
  const d = new Date(ahora2);
  return { fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, hora: `${dos(d.getHours())}:${dos(d.getMinutes())}` };
};
function regionDe(lang, idiomas) {
  for (const l of idiomas) {
    try {
      const x = new Intl.Locale(l);
      if (x.language === lang.split("-")[0] && x.region && /^[A-Z]{2}$/.test(x.region)) return x.region;
    } catch {
    }
  }
  return null;
}
function relojDe(lang, region) {
  if (lang.startsWith("es") && region !== "ES") return "12";
  try {
    return new Intl.DateTimeFormat(region ? `${lang.split("-")[0]}-${region}` : lang, { hour: "numeric" }).resolvedOptions().hour12 ? "12" : "24";
  } catch {
    return "24";
  }
}
var CON_CARTA = ["US", "CA", "MX", "CO", "CL", "VE", "PH", "GT", "SV", "HN", "NI", "CR", "PA", "DO", "PR"];
var hojaDe = (lang, region) => (region ? CON_CARTA.includes(region) : /^(es|en)\b/.test(lang)) ? "carta" : "a4";
function escritor(lang, reloj, p, ahora2) {
  const hechos = /* @__PURE__ */ new Map();
  const f = (o) => {
    const k = JSON.stringify(o);
    let x = hechos.get(k);
    if (!x) hechos.set(k, x = new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }));
    return x;
  };
  const es = lang.startsWith("es"), ano = hoyDe(ahora2).fecha.slice(0, 4);
  const corre = (s) => es ? s.replace(/^(\p{L}+), /u, "$1 ") : s;
  const dia = (x) => corre(f({ weekday: "long", day: "numeric", month: "long", ...x.slice(0, 4) !== ano ? { year: "numeric" } : {} }).format(aUtc(x)));
  const semana = (x) => f({ weekday: "long" }).format(aUtc(x));
  const corto = (x, ref) => corre(f({ weekday: "long", day: "numeric", ...lang.startsWith("en") || x.slice(0, 7) !== ref.slice(0, 7) ? { month: "long" } : {} }).format(aUtc(x)));
  const cifras = (h) => f(reloj === "12" ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(aUtc("2000-01-01", h)).replace(/\s/g, "\xA0");
  const medianoche = (x, fin = false) => pon(fin ? p.medianocheFin : p.medianoche, { A: semana(masDias(x, -1)), B: semana(x) });
  const hora = (x, h) => h === "00:00" ? medianoche(x) : h === "12:00" && reloj === "12" ? p.mediodia : cifras(h);
  const cuando = (x, ini, fin) => {
    if (!ini) return dia(x);
    if (!fin) return `${dia(x)}, ${hora(x, ini)}`;
    const otro = fin <= ini, d = otro ? masDias(x, 1) : x;
    return `${dia(x)}, ${pon(p.deA, { A: hora(x, ini), B: fin === "00:00" ? medianoche(d, true) : otro ? pon(p.finOtroDia, { A: hora(d, fin), B: semana(d) }) : hora(d, fin) })}`;
  };
  return { dia, semana, corto, cifras, hora, cuando };
}
var relojes = /* @__PURE__ */ new Map();
function relojEn(zona) {
  let x = relojes.get(zona);
  if (x === void 0) {
    try {
      x = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      x = null;
    }
    relojes.set(zona, x);
  }
  return x;
}
var conoce = (zona) => !!relojEn(zona);
function pared(zona, t) {
  const p = Object.fromEntries(relojEn(zona).formatToParts(t).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}
var alla = (zona, t) => deUtc(pared(zona, t));
function instantes(zona, fecha, hora) {
  const u = aUtc(fecha, hora);
  if (u === null) return [];
  const difs = new Set([-DIA, 0, DIA].map((d) => pared(zona, u + d) - (u + d)));
  return [...difs].map((d) => u - d).filter((t) => pared(zona, t) === u).sort((a, b) => a - b);
}
var ENERO = Date.UTC(2027, 0, 15);
var JULIO = Date.UTC(2026, 6, 1);
var TESTIGOS = {
  MX: ["America/Mexico_City", JULIO, -6],
  PY: ["America/Asuncion", JULIO, -3],
  KZ: ["Asia/Almaty", JULIO, 5],
  CU: ["America/Havana", ENERO, -4],
  MA: ["Africa/Casablanca", ENERO, 0],
  EH: ["Africa/El_Aaiun", ENERO, 0],
  "CA/vancouver": ["America/Vancouver", ENERO, -7],
  "CA/calgary": ["America/Edmonton", ENERO, -6],
  "CA/winnipeg": ["America/Winnipeg", ENERO, -5]
};
var reglasViejas = (l) => l.filter(({ p, c }) => {
  const x = TESTIGOS[p] ?? TESTIGOS[`${p}/${c}`];
  return x && conoce(x[0]) && pared(x[0], x[1]) - x[1] !== x[2] * 36e5;
}).map((x) => x.p);

// contenido/motores/tarjeta-de-evento/paises.ts
var MAX_PAISES = 12;
var UNA = "AD:Europe/Andorra AE:Asia/Dubai AF:Asia/Kabul AG:America/Antigua AI:America/Anguilla AL:Europe/Tirane AM:Asia/Yerevan AO:Africa/Luanda AR:America/Argentina/Buenos_Aires AS:Pacific/Pago_Pago AT:Europe/Vienna AW:America/Aruba AX:Europe/Mariehamn AZ:Asia/Baku BA:Europe/Sarajevo BB:America/Barbados BD:Asia/Dhaka BE:Europe/Brussels BF:Africa/Ouagadougou BG:Europe/Sofia BH:Asia/Bahrain BI:Africa/Bujumbura BJ:Africa/Porto-Novo BL:America/St_Barthelemy BM:Atlantic/Bermuda BN:Asia/Brunei BO:America/La_Paz BQ:America/Kralendijk BS:America/Nassau BT:Asia/Thimphu BW:Africa/Gaborone BY:Europe/Minsk BZ:America/Belize CF:Africa/Bangui CG:Africa/Brazzaville CH:Europe/Zurich CI:Africa/Abidjan CK:Pacific/Rarotonga CM:Africa/Douala CN:Asia/Shanghai CO:America/Bogota CR:America/Costa_Rica CU:America/Havana CV:Atlantic/Cape_Verde CW:America/Curacao CY:Asia/Nicosia CZ:Europe/Prague DE:Europe/Berlin DJ:Africa/Djibouti DK:Europe/Copenhagen DM:America/Dominica DO:America/Santo_Domingo DZ:Africa/Algiers EE:Europe/Tallinn EG:Africa/Cairo EH:Africa/El_Aaiun ER:Africa/Asmera ET:Africa/Addis_Ababa FI:Europe/Helsinki FJ:Pacific/Fiji FK:Atlantic/Stanley FO:Atlantic/Faeroe FR:Europe/Paris GA:Africa/Libreville GB:Europe/London GD:America/Grenada GE:Asia/Tbilisi GF:America/Cayenne GG:Europe/Guernsey GH:Africa/Accra GI:Europe/Gibraltar GM:Africa/Banjul GN:Africa/Conakry GP:America/Guadeloupe GQ:Africa/Malabo GR:Europe/Athens GT:America/Guatemala GU:Pacific/Guam GW:Africa/Bissau GY:America/Guyana HK:Asia/Hong_Kong HN:America/Tegucigalpa HR:Europe/Zagreb HT:America/Port-au-Prince HU:Europe/Budapest IE:Europe/Dublin IL:Asia/Jerusalem IM:Europe/Isle_of_Man IN:Asia/Calcutta IQ:Asia/Baghdad IR:Asia/Tehran IS:Atlantic/Reykjavik IT:Europe/Rome JE:Europe/Jersey JM:America/Jamaica JO:Asia/Amman JP:Asia/Tokyo KE:Africa/Nairobi KG:Asia/Bishkek KH:Asia/Phnom_Penh KM:Indian/Comoro KN:America/St_Kitts KP:Asia/Pyongyang KR:Asia/Seoul KW:Asia/Kuwait KY:America/Cayman KZ:Asia/Almaty LA:Asia/Vientiane LB:Asia/Beirut LC:America/St_Lucia LI:Europe/Vaduz LK:Asia/Colombo LR:Africa/Monrovia LS:Africa/Maseru LT:Europe/Vilnius LU:Europe/Luxembourg LV:Europe/Riga LY:Africa/Tripoli MA:Africa/Casablanca MC:Europe/Monaco MD:Europe/Chisinau ME:Europe/Podgorica MF:America/Marigot MG:Indian/Antananarivo MH:Pacific/Majuro MK:Europe/Skopje ML:Africa/Bamako MM:Asia/Rangoon MO:Asia/Macau MP:Pacific/Saipan MQ:America/Martinique MR:Africa/Nouakchott MS:America/Montserrat MT:Europe/Malta MU:Indian/Mauritius MV:Indian/Maldives MW:Africa/Blantyre MY:Asia/Kuala_Lumpur MZ:Africa/Maputo NA:Africa/Windhoek NC:Pacific/Noumea NE:Africa/Niamey NG:Africa/Lagos NI:America/Managua NL:Europe/Amsterdam NO:Europe/Oslo NP:Asia/Katmandu NR:Pacific/Nauru NU:Pacific/Niue OM:Asia/Muscat PA:America/Panama PE:America/Lima PH:Asia/Manila PK:Asia/Karachi PL:Europe/Warsaw PM:America/Miquelon PR:America/Puerto_Rico PS:Asia/Gaza PW:Pacific/Palau PY:America/Asuncion QA:Asia/Qatar RE:Indian/Reunion RO:Europe/Bucharest RS:Europe/Belgrade RW:Africa/Kigali SA:Asia/Riyadh SB:Pacific/Guadalcanal SC:Indian/Mahe SD:Africa/Khartoum SE:Europe/Stockholm SG:Asia/Singapore SH:Atlantic/St_Helena SI:Europe/Ljubljana SK:Europe/Bratislava SL:Africa/Freetown SM:Europe/San_Marino SN:Africa/Dakar SO:Africa/Mogadishu SR:America/Paramaribo SS:Africa/Juba ST:Africa/Sao_Tome SV:America/El_Salvador SX:America/Lower_Princes SY:Asia/Damascus SZ:Africa/Mbabane TC:America/Grand_Turk TD:Africa/Ndjamena TG:Africa/Lome TH:Asia/Bangkok TJ:Asia/Dushanbe TL:Asia/Dili TM:Asia/Ashgabat TN:Africa/Tunis TO:Pacific/Tongatapu TR:Europe/Istanbul TT:America/Port_of_Spain TV:Pacific/Funafuti TW:Asia/Taipei TZ:Africa/Dar_es_Salaam UA:Europe/Kiev UG:Africa/Kampala UY:America/Montevideo UZ:Asia/Tashkent VA:Europe/Vatican VC:America/St_Vincent VE:America/Caracas VG:America/Tortola VI:America/St_Thomas VN:Asia/Saigon VU:Pacific/Efate WS:Pacific/Apia XK:Europe/Belgrade YE:Asia/Aden YT:Indian/Mayotte ZA:Africa/Johannesburg ZM:Africa/Lusaka ZW:Africa/Harare";
var VARIAS = {
  US: "nueva_york:America/New_York miami:America/New_York chicago:America/Chicago houston:America/Chicago denver:America/Denver phoenix:America/Phoenix los_angeles:America/Los_Angeles anchorage:America/Anchorage honolulu:Pacific/Honolulu",
  MX: "ciudad_de_mexico:America/Mexico_City guadalajara:America/Mexico_City monterrey:America/Monterrey cancun:America/Cancun chihuahua:America/Chihuahua ciudad_juarez:America/Ciudad_Juarez hermosillo:America/Hermosillo mazatlan:America/Mazatlan tijuana:America/Tijuana matamoros:America/Matamoros",
  ES: "madrid:Europe/Madrid canarias:Atlantic/Canary",
  CL: "santiago:America/Santiago punta_arenas:America/Punta_Arenas isla_de_pascua:Pacific/Easter",
  EC: "quito:America/Guayaquil galapagos:Pacific/Galapagos",
  BR: "sao_paulo:America/Sao_Paulo fortaleza:America/Fortaleza manaos:America/Manaus cuiaba:America/Cuiaba rio_branco:America/Rio_Branco noronha:America/Noronha",
  CA: "toronto:America/Toronto halifax:America/Halifax st_johns:America/St_Johns winnipeg:America/Winnipeg regina:America/Regina calgary:America/Edmonton vancouver:America/Vancouver",
  AU: "sidney:Australia/Sydney melbourne:Australia/Melbourne brisbane:Australia/Brisbane adelaida:Australia/Adelaide darwin:Australia/Darwin perth:Australia/Perth hobart:Australia/Hobart",
  RU: "moscu:Europe/Moscow kaliningrado:Europe/Kaliningrad samara:Europe/Samara ekaterimburgo:Asia/Yekaterinburg omsk:Asia/Omsk novosibirsk:Asia/Novosibirsk irkutsk:Asia/Irkutsk yakutsk:Asia/Yakutsk vladivostok:Asia/Vladivostok magadan:Asia/Magadan kamchatka:Asia/Kamchatka",
  PT: "lisboa:Europe/Lisbon madeira:Atlantic/Madeira azores:Atlantic/Azores",
  ID: "yakarta:Asia/Jakarta bali:Asia/Makassar jayapura:Asia/Jayapura",
  NZ: "auckland:Pacific/Auckland chatham:Pacific/Chatham",
  MN: "ulan_bator:Asia/Ulaanbaatar hovd:Asia/Hovd",
  CD: "kinsasa:Africa/Kinshasa lubumbashi:Africa/Lubumbashi",
  PG: "port_moresby:Pacific/Port_Moresby bougainville:Pacific/Bougainville",
  GL: "nuuk:America/Godthab qaanaaq:America/Thule danmarkshavn:America/Danmarkshavn",
  PF: "tahiti:Pacific/Tahiti marquesas:Pacific/Marquesas gambier:Pacific/Gambier",
  FM: "pohnpei:Pacific/Ponape chuuk:Pacific/Truk",
  KI: "tarawa:Pacific/Tarawa kiritimati:Pacific/Kiritimati"
};
var partir = (s) => s.split(" ").map((x) => {
  const i = x.indexOf(":");
  return [x.slice(0, i), x.slice(i + 1)];
});
var UNAS = new Map(partir(UNA));
var MUCHAS = new Map(Object.entries(VARIAS).map(([p, s]) => [p, new Map(partir(s))]));
var ciudadesDe = (p) => [...MUCHAS.get(p) ?? []].filter(([, z]) => conoce(z)).map(([c]) => c);
var lugarDe = (p) => ({ p, c: ciudadesDe(p)[0] ?? "" });
var zonaDe = (l) => MUCHAS.get(l.p)?.get(l.c) ?? UNAS.get(l.p);
var esPais = (p) => UNAS.has(p) || MUCHAS.has(p);
var nombres = /* @__PURE__ */ new Map();
function nombrePais(p, lang) {
  let n = nombres.get(lang);
  if (!n) nombres.set(lang, n = new Intl.DisplayNames([lang], { type: "region" }));
  return n.of(p) ?? p;
}
function paises(lang) {
  const o = new Intl.Collator(lang);
  return [...UNAS.keys(), ...MUCHAS.keys()].filter((p) => MUCHAS.has(p) || conoce(UNAS.get(p))).map((p) => ({ p, nombre: nombrePais(p, lang) })).sort((a, b) => o.compare(a.nombre, b.nombre));
}
var CERCA = { es: "CO MX AR ES US PE CL EC VE GT DO CR", en: "US GB CA AU IN IE NZ ZA PH NG DE MX", pt: "BR PT US AO MZ ES GB FR JP" };
var sugeridos = (lang) => (CERCA[lang.split("-")[0]] ?? "US GB DE FR ES IT BR IN JP AU CA MX").split(" ");
var despierto = (hora, desde, hasta) => {
  const m = +hora.slice(0, 2) * 60 + +hora.slice(3);
  return m >= desde * 60 && m <= hasta * 60;
};
function horasBuenas(fecha, origen, destinos, desde, hasta) {
  const z = zonaDe(origen), l = [origen, ...destinos].map((x) => zonaDe(x)), r = [];
  for (let i = 0; i < 24; i++) {
    const hora = `${String(i).padStart(2, "0")}:00`, [t] = instantes(z, fecha, hora);
    if (t !== void 0) r.push({ hora, fuera: l.flatMap((q, k) => despierto(alla(q, t).hora, desde, hasta) ? [] : [k]) });
  }
  const menos = Math.min(...r.map((x) => x.fuera.length));
  return r.filter((x) => x.fuera.length === menos);
}

// contenido/motores/tarjeta-de-evento/ritmo.ts
function leerRitmo(t) {
  const x = t.trim().replace(/[’′']/g, ":").replace(/[”″"]|:+$/g, "").replace(/\s+/g, "");
  let m = /^(\d{1,2}):(\d{1,2})$/.exec(x), s;
  if (m) {
    if (m[2].length < 2 || +m[2] > 59) return null;
    s = +m[1] * 60 + +m[2];
  } else if ((m = /^(\d{1,2})[.,](\d\d)$/.exec(x)) && +m[2] <= 59) return { duda: [`${m[1]}:${m[2]}`, `${m[1]}:${String(Math.round(+m[2] * 0.6)).padStart(2, "0")}`] };
  else if (m = /^(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(x)) s = Number(`${m[1]}.${m[2] ?? 0}`) * 60;
  else return null;
  return s >= 90 && s <= 3600 ? { s } : null;
}
function leerDecimal(t, min, max) {
  const x = t.trim().replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,4})?$/.test(x)) return null;
  const n = Number(x);
  return n >= min && n <= max ? n : null;
}
var tiempo = (distancia, v, bici) => bici ? distancia / v * 3600 : distancia * v;
function salidas(tiempos, p) {
  let sale;
  if (p.manera === "juntos") {
    const meta = p.ancla === "llegada" ? p.hora : p.hora + Math.max(...tiempos) / 60;
    sale = tiempos.map((t) => Math.ceil(meta - t / 60 - 0.5));
  } else {
    const turnos = [...new Set(tiempos)].sort((a, b) => p.empieza === "lento" ? b - a : a - b);
    sale = tiempos.map((t) => p.hora + turnos.indexOf(t) * p.cada);
  }
  return sale.map((s, i) => ({ sale: s, llega: Math.round(s + tiempos[i] / 60) }));
}
var leerJugadores = (t) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
  const m = /^#?(\d{1,3})(?:\s*[.)\-–:]\s*|\s+|$)(.*)$/u.exec(l);
  return m ? { n: m[1], nombre: m[2].trim() } : { n: "", nombre: l };
});
var FORMACIONES = {
  5: ["1-2-1", "2-2", "2-1-1", "1-1-2"],
  6: ["2-2-1", "2-1-2", "1-3-1", "3-1-1"],
  7: ["2-3-1", "3-2-1", "3-1-2", "2-2-2"],
  8: ["3-3-1", "2-3-2", "3-2-2", "2-4-1"],
  9: ["3-3-2", "3-4-1", "2-4-2", "3-2-3"],
  10: ["4-3-2", "4-4-1", "3-4-2", "3-3-3"],
  11: ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "3-4-3", "5-3-2", "4-5-1", "4-1-4-1"]
};
var pide = (f) => f.split("-").reduce((a, b) => a + Number(b), 1);
function enLineas(j, f) {
  let i = 1;
  return [j.slice(0, 1), ...f.split("-").map((x) => j.slice(i, i += Number(x)))];
}

// contenido/motores/tarjeta-de-evento/tarjetas.ts
var WEB = /(?:https?:\/\/|www\.)\S|(?:^|[\s(])[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|co|es|mx|ar|cl|pe|br|uk|io|me|app|page|link|ly|gl|info|edu|gov)(?:\/|[\s),.;]|$)/im;
var junta = (l, con) => l.filter(Boolean).join(con);
var esCifra = (s) => /^\d{1,3}$/.test(s);
function armar(x, c) {
  const r = { bloques: [], falta: [], ojos: [] }, e = escritor(c.lang, c.reloj, c.p, c.ahora);
  const fecha = (f, campo) => {
    if (f && (aUtc(f) === null || f < "1970" || f >= "2100")) {
      r.falta.push({ codigo: "fecha_mala", campo });
      return "";
    }
    return f;
  };
  const falta = (campo, codigo = "falta_dato") => void r.falta.push({ codigo, campo });
  ({ invitacion, paises: paises2, aviso, partido, salidas: lasSalidas })[x.accion](limpio(x.d), r, c, e, fecha, falta);
  if (WEB.test(textos(x.d).join("\n"))) r.ojos.push({ c: "web" });
  return r;
}
var textos = (d) => typeof d === "string" ? [d] : d && typeof d === "object" ? Object.values(d).flatMap(textos) : [];
var INVISIBLES = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u00ad\u200b\u2060\u202a-\u202e\u2066-\u2069\ufeff]/g;
function limpio(d) {
  if (typeof d === "string") return d.replace(INVISIBLES, "").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
  if (Array.isArray(d)) return d.map(limpio);
  return d && typeof d === "object" ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, limpio(v)])) : d;
}
var paso = (f, h, ahora2) => {
  const y = hoyDe(ahora2);
  return !!f && (f < y.fecha || f === y.fecha && !!h && h < y.hora);
};
function invitacion(d, r, { p, ahora: ahora2 }, e, fecha, falta) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), h = fecha(d.confirmaHasta, "confirmaHasta"), cuanto = d.gratis ? p.gratis : d.cuanto;
  if (!d.que && !d.lugar && !d.direccion && !d.quien) return falta("que", "vacio");
  if (d.quien) b.push({ t: "sobre", campo: "quien", s: pon(p.invita, { A: d.quien }) });
  if (d.que) b.push({ t: "titulo", campo: "que", s: d.que });
  else falta("que");
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.cuando(f, d.hora, d.hora && d.fin) });
  else if (!d.fecha) falta("fecha");
  if (d.lugar || d.direccion) b.push({ t: "dato", campo: d.direccion.length > d.lugar.length ? "direccion" : "lugar", palabra: p.donde, s: junta([d.lugar, d.direccion], "\n") });
  else falta("lugar");
  if (cuanto) b.push({ t: "dato", campo: "cuanto", palabra: p.cuanto, s: cuanto });
  const confirma = junta([junta([d.confirmaA, d.confirmaEn], ", "), h && pon(p.hasta, { A: e.dia(h) })], "\n");
  if (confirma) b.push({ t: "dato", campo: d.confirmaA.length > d.confirmaEn.length ? "confirmaA" : "confirmaEn", palabra: d.confirmaA || d.confirmaEn ? p.confirma : p.confirmaSolo, s: confirma });
  if (d.nota) b.push({ t: "dato", campo: "nota", palabra: p.nota, s: d.nota });
  if (paso(f, d.hora, ahora2)) r.ojos.push({ c: "ya_paso" });
  if (!d.hora) r.ojos.push({ c: d.fin ? "fin_sin_hora" : "sin_hora" });
  if (d.hora && d.fin && d.fin === d.hora) r.ojos.push({ c: "misma_hora" });
  if (!cuanto) r.ojos.push({ c: "sin_cuanto" });
  if (!d.confirmaA && !d.confirmaEn) r.ojos.push({ c: "sin_confirmar" });
  if (f && h && h > f) r.ojos.push({ c: "confirma_tarde" });
}
function paises2(d, r, { p, lang, ahora: ahora2 }, e, fecha, falta) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), z = zonaDe(d.origen), nombre = (l) => {
    const n = nombrePais(l.p, lang), c = p.ciudades[l.c];
    return c ? pon(p.lugarCiudad, { A: n, B: c }) : n;
  };
  if (!d.evento && !d.fecha && !d.hora && !d.destinos.length) return falta("fecha", "vacio");
  b.push({ t: "titulo", campo: "evento", s: d.evento || p.horaEvento });
  if (f) b.push({ t: "sub", campo: "fecha", s: e.dia(f) });
  else if (!d.fecha) falta("fecha");
  if (!d.hora) falta("hora");
  if (!d.destinos.length) falta("destinos");
  if (!f || !d.hora || !z) return;
  const [t, otra] = instantes(z, f, d.hora);
  if (t === void 0) return falta("hora", "hora_no_existe");
  const todos = [d.origen, ...d.destinos.slice(0, MAX_PAISES)].map((lugar) => ({ lugar, nombre: nombre(lugar), ...alla(zonaDe(lugar), t) }));
  const grupos = [];
  for (const x of todos) {
    const g2 = d.juntar && grupos.find(([y]) => y.hora === x.hora && y.fecha === x.fecha);
    if (g2) g2.push(x);
    else grupos.push([x]);
  }
  b.push({ t: "lista", campo: "destinos", filas: grupos.map((g2) => {
    const [x] = g2, otro = x.fecha !== f, cero = x.hora === "00:00";
    return { campo: "destinos", izq: g2.map((y) => y.nombre).join(" \xB7 "), der: e.cifras(x.hora), ...cero ? { derSub: otro ? `${e.corto(x.fecha, f)}, ${e.hora(x.fecha, x.hora)}` : e.hora(x.fecha, x.hora) } : otro ? { derSub: e.corto(x.fecha, f) } : {} };
  }) });
  if (otra !== void 0) r.ojos.push({ c: "hora_doble", v: { A: nombre(d.origen) } });
  const dobles = todos.slice(1).filter((x) => instantes(zonaDe(x.lugar), x.fecha, x.hora).length > 1);
  if (dobles.length) r.ojos.push({ c: "hora_doble_alla", v: { A: dobles.map((x) => x.nombre).join(", ") } });
  const viejas = reglasViejas([d.origen, ...d.destinos]);
  if (viejas.length) r.ojos.push({ c: "reglas_viejas", v: { A: [...new Set(viejas)].map((x) => nombrePais(x, lang)).join(", ") } });
  if (t < ahora2) r.ojos.push({ c: "ya_paso" });
  else if (t - ahora2 > 183 * 864e5) r.ojos.push({ c: "muy_lejos" });
}
function cuadran(d) {
  const [t] = instantes(zonaDe(d.origen), d.fecha, d.hora);
  return t !== void 0 && d.destinos.every((l) => {
    const z = zonaDe(l), x = alla(z, t);
    return instantes(z, x.fecha, x.hora).includes(t);
  });
}
function aviso(d, r, { p, ahora: ahora2 }, e, fecha, falta) {
  const b = r.bloques, cambio = d.clase === "cambio", quedan = d.cambios.filter((x) => x.antes || x.ahora);
  if (!d.titulo && !(cambio ? quedan.length || d.motivo : d.texto)) return falta("titulo", "vacio");
  const titulo = () => {
    if (d.titulo) b.push({ t: "titulo", campo: "titulo", s: d.titulo });
    else falta("titulo");
  };
  if (!cambio) {
    titulo();
    if (d.texto) b.push({ t: "parrafo", campo: "texto", s: d.texto });
    const ini = fecha(d.desde, "desde"), fin = d.sinFin ? "" : fecha(d.hasta, "hasta"), hi = ini && d.desdeHora, hf = (fin || ini) && !d.sinFin ? d.hastaHora : "", fecha2 = fin || (hf ? ini : ""), unDia = !!ini && fecha2 === ini;
    if (d.desdeHora && !d.desde) falta("desde");
    else if (d.hastaHora && !d.sinFin && !d.desde && !d.hasta) falta("hasta");
    const noche = unDia && !!hf && (hf === "00:00" || !!hi && !fin && hf <= hi);
    const con = (f, h) => h ? `${e.dia(f)}, ${e.hora(f, h)}` : e.dia(f);
    if (ini && fecha2 && (fecha2 < ini || fin === ini && hi && hf && hf <= hi && !noche)) falta("hasta", "fechas_cruzadas");
    else {
      const s = unDia ? pon(p.unDia, { A: hi && hf ? e.cuando(ini, hi, hf) : hf ? `${e.dia(ini)}, ${pon(p.hastaHora, { A: e.hora(noche ? masDias(ini, 1) : ini, hf) })}` : con(ini, hi) }) : ini && fecha2 ? pon(p.desdeHasta, { A: con(ini, hi), B: con(fecha2, hf) }) : ini ? pon(d.sinFin ? p.desdeNuevo : p.desde, { A: con(ini, hi) }) : fecha2 ? pon(p.hastaEl, { A: con(fecha2, hf) }) : d.sinFin ? p.nuevoAviso : "";
      if (s) b.push({ t: "dato", campo: "desde", palabra: p.aplica, s });
      if (fecha2 && paso(noche ? masDias(fecha2, 1) : fecha2, hf, ahora2)) r.ojos.push({ c: "ya_paso" });
    }
    if (!ini && !fecha2 && !d.sinFin) r.ojos.push({ c: "sin_vigencia" });
    if (d.sinFin && !d.revisa) r.ojos.push({ c: "sin_revisar" });
  } else {
    const suelto = quedan.length === 1 && quedan[0].que !== "otro" ? p.cambioDe[quedan[0].que] : p.cambios;
    b.push({ t: "sobre", campo: "situacion", s: d.situacion === "cambio" ? suelto : d.situacion === "cancelado" ? p.cancelado : p.aplazado });
    titulo();
    if (d.situacion === "cambio") {
      const dice = (x, v, campo) => {
        if (!v) return "";
        if (x.que === "fecha") {
          const f = fecha(v, campo);
          return f && e.dia(f);
        }
        return x.que === "hora" ? v === "00:00" ? p.ceroHoras : e.hora("2000-01-01", v) : v;
      };
      d.cambios.slice(0, 4).forEach((x, i) => {
        if (!x.antes && !x.ahora) return;
        const campo = `cambio${i}`, antes = dice(x, x.antes, campo), ahoraEs = dice(x, x.ahora, campo);
        if (!x.ahora) return falta(campo);
        if (!ahoraEs) return;
        b.push({ t: "cambio", campo, palabra: x.que === "otro" ? x.nombre : p.cosa[x.que], pAntes: p.antes, antes, pAhora: p.ahora, ahora: ahoraEs });
        if (!antes) r.ojos.push({ c: "sin_antes" });
        else if (antes === ahoraEs) r.ojos.push({ c: "igual_que_antes" });
        if (x.que === "fecha" && paso(x.ahora, "", ahora2)) r.ojos.push({ c: "ya_paso" });
      });
      if (!quedan.length) falta("cambio0");
    } else {
      const era = fecha(d.era, "era");
      if (era) b.push({ t: "cambio", campo: "era", palabra: p.cosa.fecha, pAntes: p.antes, antes: e.dia(era), pAhora: p.ahora, ahora: d.situacion === "cancelado" ? p.yaNo : p.sinFecha });
      else b.push({ t: "parrafo", campo: "situacion", s: d.situacion === "cancelado" ? p.yaNo : p.sinFecha });
      if (!d.era) r.ojos.push({ c: "sin_era" });
    }
    if (d.motivo) b.push({ t: "dato", campo: "motivo", palabra: p.motivo, s: d.motivo });
    if (d.igual && d.situacion === "cambio") b.push({ t: "parrafo", campo: "igual", s: p.igual });
  }
  if (d.avisa) b.push({ t: "dato", campo: "avisa", palabra: p.avisa, s: d.avisa });
  if (d.pregunta) b.push({ t: "dato", campo: "pregunta", palabra: p.pregunta, s: d.pregunta });
  const del = fecha(d.fechaAviso, "fechaAviso"), rev = cambio ? "" : fecha(d.revisa, "revisa");
  if (del) b.push({ t: "dato", campo: "fechaAviso", palabra: p.avisoDel, s: e.dia(del) });
  else if (!d.fechaAviso) r.ojos.push({ c: "sin_fecha_aviso" });
  if (rev) b.push({ t: "dato", campo: "revisa", palabra: p.revisa, s: e.dia(rev) });
  if (rev && del && rev < del) r.ojos.push({ c: "revisa_antes" });
}
function partido(d, r, { p, ahora: ahora2 }, e, fecha, falta) {
  const b = r.bloques, f = fecha(d.fecha, "fecha");
  if (!d.a && !d.b && !(d.pieza === "alineacion" && d.jugadores)) return falta("a", "vacio");
  if (d.hora && !d.fecha && d.pieza !== "resultado") falta("fecha");
  b.push({ t: "sobre", campo: "competencia", s: junta([p.piezas[d.pieza], d.competencia], " \xB7 ") });
  if (d.pieza === "alineacion") {
    const nuestro = d[d.equipo], rival = d[d.equipo === "a" ? "b" : "a"], j = leerJugadores(d.jugadores), sup = leerJugadores(d.suplentes), dice = (x) => junta([x.n, x.nombre], " ");
    if (nuestro) b.push({ t: "titulo", campo: d.equipo, s: nuestro });
    else falta(d.equipo);
    const detalle = junta([rival && pon(p.contra, { A: rival }), d.vista === "cancha" ? d.formacion : ""], " \xB7 ");
    if (detalle) b.push({ t: "sub", campo: d.equipo === "a" ? "b" : "a", s: detalle });
    const cu = junta([f && e.cuando(f, d.hora), d.cancha], "\n");
    if (cu) b.push({ t: "sub", campo: "cancha", s: cu });
    if (!j.length) falta("jugadores");
    else if (d.vista === "cancha") {
      if (d.formacion && pide(d.formacion) === j.length) b.push({ t: "cancha", campo: "jugadores", lineas: enLineas(j, d.formacion) });
      else falta("formacion", "formacion_mala");
    } else b.push({ t: "lista", campo: "jugadores", filas: j.map((x) => ({ campo: "jugadores", n: x.n, izq: x.nombre || x.n, ...x.nombre ? {} : { n: "" } })) });
    if (sup.length) b.push({ t: "dato", campo: "suplentes", palabra: p.suplentes, s: sup.map(dice).join(", ") });
    return;
  }
  for (const k of ["a", "b"]) if (!d[k]) falta(k);
  if (!d.a || !d.b) return;
  const fin = d.pieza === "resultado", g2 = [d.golesA, d.golesB];
  if (fin) {
    g2.forEach((x, i) => {
      if (!x) falta(i ? "golesB" : "golesA");
      else if (!esCifra(x)) falta(i ? "golesB" : "golesA", "marcador_malo");
    });
  }
  const bien = fin && g2.every(esCifra), numeros = g2.map((x) => String(Number(x)));
  b.push({ t: "marcador", a: d.a, b: d.b, medio: p.vs, ...bien ? { goles: numeros } : {} });
  if (fin) {
    if (bien && numeros[0] === numeros[1] && (d.penalesA || d.penalesB)) {
      if (!esCifra(d.penalesA) || !esCifra(d.penalesB) || Number(d.penalesA) === Number(d.penalesB)) falta("penalesA", "marcador_malo");
      else b.push({ t: "dato", campo: "penales", palabra: p.penales, s: `${d.a} ${Number(d.penalesA)}, ${d.b} ${Number(d.penalesB)}` });
    }
    for (const [campo, equipo, quien] of [["anotoA", d.a, d.anotoA], ["anotoB", d.b, d.anotoB]]) if (quien) b.push({ t: "dato", campo, palabra: pon(p.anoto, { A: equipo }), s: quien.split("\n").join(", ") });
  }
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.cuando(f, fin ? "" : d.hora) });
  if (d.cancha) b.push({ t: "dato", campo: "cancha", palabra: p.donde, s: d.cancha });
  if (!fin) {
    if (!f) r.ojos.push({ c: "sin_fecha" });
    else if (paso(f, d.hora, ahora2)) r.ojos.push({ c: "ya_paso" });
    if (!d.hora) r.ojos.push({ c: "sin_hora" });
    if (!d.cancha) r.ojos.push({ c: "sin_cancha" });
  }
}
var MAX_GRUPOS = 8;
var MAX = { correr: [0.1, 500], caminar: [0.1, 500], bici: [0.1, 1e3] };
function lasSalidas(d, r, { p, lang, ahora: ahora2 }, e, fecha, falta) {
  const b = r.bloques, f = fecha(d.fecha, "fecha"), bici = d.actividad === "bici", dist = leerDecimal(d.distancia, MAX[d.actividad][0], MAX[d.actividad][1]), gr = d.grupos.slice(0, MAX_GRUPOS).filter((g2) => g2.nombre || g2.ritmo);
  if (!d.distancia && !gr.some((g2) => g2.ritmo) && !d.punto) return falta("distancia", "vacio");
  const num = (n) => new Intl.NumberFormat(lang, { maximumFractionDigits: 3 }).format(n);
  b.push({ t: "titulo", campo: "distancia", s: dist ? pon(p.salida[d.actividad], { A: pon(p.distancia[d.unidad], { N: num(dist) }).replace(" ", "\xA0") }) : p.actividad[d.actividad] });
  if (!d.distancia) falta("distancia");
  else if (!dist) falta("distancia", "distancia_mala");
  if (f) b.push({ t: "dato", campo: "fecha", palabra: p.cuando, s: e.dia(f) });
  if (d.punto) b.push({ t: "dato", campo: "punto", palabra: p.encuentro, s: d.punto });
  let bien = !!dist;
  const v = gr.map((g2) => {
    const i = d.grupos.indexOf(g2), campo = `ritmo${i}`;
    if (!g2.ritmo) {
      falta(campo);
      bien = false;
      return 0;
    }
    if (bici) {
      const n = leerDecimal(g2.ritmo, 3, 90);
      if (n === null) {
        falta(campo, "ritmo_malo");
        bien = false;
      }
      return n ?? 1;
    }
    const x = leerRitmo(g2.ritmo);
    if (x && "s" in x) return x.s;
    falta(campo, x ? "ritmo_dudoso" : "ritmo_malo");
    bien = false;
    return 1;
  });
  if (gr.length < 2) {
    if (!d.grupos.some((g2, i) => !g2.ritmo && r.falta.some((q2) => q2.campo === `ritmo${i}`))) falta(`ritmo${Math.max(0, d.grupos.findIndex((g2) => !g2.ritmo))}`);
    bien = false;
  }
  if (!d.hora) {
    falta("hora");
    bien = false;
  }
  const cada = Number(d.cada);
  if (d.manera === "cada" && !(/^\d{1,3}$/.test(d.cada) && cada >= 1 && cada <= 120)) {
    falta("cada", "minutos_malos");
    bien = false;
  }
  if (!bien) return;
  const h0 = +d.hora.slice(0, 2) * 60 + +d.hora.slice(3), t = v.map((x) => tiempo(dist, x, bici)), q = salidas(t, { manera: d.manera, ancla: d.ancla, hora: h0, cada, empieza: d.empieza });
  const base = f || "2000-01-02", dia = (m) => Math.floor(m / 1440), hora = (m) => {
    const x = (m % 1440 + 1440) % 1440;
    return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
  };
  const otro = (m) => {
    const n = dia(m);
    return !n ? "" : f ? e.corto(new Date(aUtc(base) + n * 864e5).toISOString().slice(0, 10), f) : n === -1 ? p.anterior : n === 1 ? p.siguiente : pon(n < 0 ? p.diasAntes : p.diasDespues, { N: num(Math.abs(n)) });
  };
  const ritmo = (x) => bici ? pon(p.velocidad[d.unidad], { N: num(x) }) : pon(p.ritmo[d.unidad], { N: `${Math.floor(Math.round(x) / 60)}:${String(Math.round(x) % 60).padStart(2, "0")}` });
  const filas = gr.map((g2, i) => ({ sale: q[i].sale, fila: { campo: `ritmo${d.grupos.indexOf(g2)}`, izq: g2.nombre || pon(p.grupoN, { N: num(d.grupos.indexOf(g2) + 1) }), izqSub: `${ritmo(v[i])}, ${pon(p.llega, { A: junta([e.cifras(hora(q[i].llega)), otro(q[i].llega)], ", ") })}`, der: e.cifras(hora(q[i].sale)), ...otro(q[i].sale) ? { derSub: otro(q[i].sale) } : {} } }));
  b.push({ t: "lista", campo: "grupos", cabeza: [p.elGrupo, p.sale], filas: filas.sort((x, y) => x.sale - y.sale).map((x) => x.fila) }, { t: "nota", campo: "aprox", s: p.aprox });
  if (q.some((x) => x.sale < 0)) r.ojos.push({ c: "sale_antes" });
  if (!f) r.ojos.push({ c: "sin_fecha" });
  else if (paso(f, d.hora, ahora2)) r.ojos.push({ c: "ya_paso" });
  if (!d.punto) r.ojos.push({ c: "sin_punto" });
}
function enTexto(bloques) {
  const l = bloques.map((b) => {
    switch (b.t) {
      case "dato":
        return `${b.palabra}: ${b.s}`;
      case "cambio":
        return junta([b.palabra, b.antes && `${b.pAntes}: ${b.antes}`, `${b.pAhora}: ${b.ahora}`], "\n");
      case "marcador":
        return b.goles ? `${b.a} ${b.goles[0]} - ${b.goles[1]} ${b.b}` : `${b.a} ${b.medio} ${b.b}`;
      case "cancha":
        return b.lineas.map((x) => x.map((j) => junta([j.n, j.nombre], " ")).join(", ")).join("\n");
      case "lista":
        return b.filas.map((f) => `${junta([f.n ?? "", f.izq], " ")}${f.der ? `: ${b.cabeza ? `${b.cabeza[1].toLocaleLowerCase()} ` : ""}${f.der}` : ""}${f.derSub ? ` (${f.derSub})` : ""}${f.izqSub ? `, ${f.izqSub}` : ""}`).join("\n");
      default:
        return b.s;
    }
  });
  return l.join("\n\n").replace(/\u00a0/g, " ");
}

// contenido/motores/tarjeta-de-evento/motor.ts
var rtlDe = (lang) => /^(ar|he|fa|ur|ps|sd|ug|yi|dv|ckb)\b/.test(lang);
var motor = {
  precargar: async () => {
    await cargarPdfLib();
  },
  // Como sinLanzar(), y además dice qué campo arreglar.
  convertir: async (_, extra) => {
    const abiertas = [], o = extra.opciones;
    try {
      const { bloques, falta, ojos } = armar(o.x, { lang: o.lang, reloj: o.reloj, p: o.palabras, ahora: o.ahora ?? Date.now() });
      if (falta.length) return { ok: false, codigo: falta[0].codigo, campo: falta[0].campo };
      const abre = async (f, lado) => {
        if (!f) return null;
        const a = await abrirReducida(f, lado);
        abiertas.push(a);
        return a;
      };
      const foto = o.x.accion === "invitacion" ? await abre(o.foto, 2e3) : null, escudos = o.x.accion === "partido" ? [await abre(o.escudos?.[0], 700), await abre(o.escudos?.[1], 700)] : [null, null];
      const [W, H] = medidas(o.estilo), hoja = o.estilo.tamano === "hoja";
      let mal = o.x.accion === "paises" && !cuadran(o.x.d) ? "horas" : null;
      const img = await aImagen2(W, H, (x) => {
        mal ?? (mal = revisarTrazos(pintarTarjeta(x, bloques, o.estilo, { foto: foto && { ...foto, ...o.foco }, escudos }, rtlDe(o.lang)).trazos, bloques, o.estilo));
      }, hoja ? "image/jpeg" : "image/png", 0.95);
      const salida = hoja ? await enHoja(img.blob, o.estilo, bloques) : img.blob;
      return { ok: true, interno: { salida, nombre: `${o.archivo}.${hoja ? "pdf" : "png"}`, w: W, h: H, texto: enTexto(bloques), bloques, ojos, mal, estilo: o.estilo } };
    } catch (e) {
      return { ok: false, codigo: codigoDe(e, "no_se_pudo"), ...e instanceof NoCabe ? { campo: e.campo } : {} };
    } finally {
      suelta(...abiertas.map((a) => a.img));
    }
  },
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** Abre otra vez lo que se va a guardar: que sea una imagen (o un PDF de una hoja con su imagen), con sus medidas, que no esté en blanco y que no falte ningún texto. */
  comprobar: async (f, h) => {
    const img = h.estilo.tamano === "hoja" ? await imagenDe(f, h.estilo) : f, r = img && await reabrir(img);
    return { completa: !!r && r.w === h.w && r.h === h.h && !h.mal && await tieneAlgo(img), miniatura: r?.miniatura ?? null };
  }
};
async function enHoja(jpg, e, bs) {
  const { PDFDocument } = await cargarPdfLib(), d = await PDFDocument.create(), [w, h] = PAPEL[e.hoja], t = bs.find((b) => b.t === "titulo");
  if (t && "s" in t) d.setTitle(t.s.replace(/\n/g, " "));
  d.addPage([w, h]).drawImage(await d.embedJpg(await jpg.arrayBuffer()), { x: 0, y: 0, width: w, height: h });
  return guardarPdf(d);
}
async function imagenDe(f, e) {
  try {
    const { PDFDocument, PDFName, PDFRawStream, PDFDict } = await cargarPdfLib(), d = await PDFDocument.load(await f.arrayBuffer()), [w, h] = PAPEL[e.hoja], p = d.getPage(0), m = p.getSize();
    if (d.getPageCount() !== 1 || Math.abs(m.width - w) > 0.5 || Math.abs(m.height - h) > 0.5) return null;
    const xs = p.node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict), q = xs?.keys().map((k) => xs.lookup(k)).find((v) => v instanceof PDFRawStream);
    return q instanceof PDFRawStream ? new Blob([q.contents], { type: "image/jpeg" }) : null;
  } catch {
    return null;
  }
}
async function tieneAlgo(b) {
  const u = URL.createObjectURL(b), c = lz(108, 108);
  try {
    const x = cx(c);
    x.drawImage(await abrirImagen(u), 0, 0, 108, 108);
    const d = x.getImageData(0, 0, 108, 108).data;
    let a = 255, z = 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1;
      a = Math.min(a, l);
      z = Math.max(z, l);
    }
    return z - a > 30;
  } finally {
    suelta(c);
    URL.revokeObjectURL(u);
  }
}
export {
  FORMACIONES,
  MAX_GRUPOS,
  MAX_PAISES,
  NoCabe,
  aUtc,
  alla,
  armar as armarTarjeta,
  ciudadesDe,
  contraste,
  enTexto,
  esPais,
  escritor,
  hojaDe,
  horasBuenas,
  hoyDe,
  instantes,
  leerJugadores,
  leerRitmo,
  lugarDe,
  masDias,
  medidas,
  mini,
  miniDe,
  motor,
  nombrePais,
  paises,
  pide,
  pintarTarjeta,
  regionDe,
  reglasViejas,
  relojDe,
  salidas,
  sugeridos,
  tiempo,
  tonos,
  zonaDe
};
