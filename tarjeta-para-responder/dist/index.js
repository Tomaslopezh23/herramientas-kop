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
function llenar(x, a, dx, dy, dw, dh, fx = 0.5, fy = 0.5, zoom = 1) {
  const e = Math.max(dw / a.w, dh / a.h) * zoom, sw = dw / e, sh = dh / e;
  x.drawImage(a.img, (a.w - sw) * fx, (a.h - sh) * fy, sw, sh, dx, dy, dw, dh);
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

// contenido/motores/tarjeta-para-responder/letras.ts
var INVISIBLES = /[\u0000-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff\ufffe\uffff]/g;
var medios = (s) => Array.from(s).filter((c) => {
  const n = c.codePointAt(0);
  return n < 55296 || n > 57343;
}).join("");
function limpio(s) {
  const t = medios(s.replace(INVISIBLES, "")).replace(/[\s\u0085]+/g, " ").trim();
  return /[^\p{C}\p{Z}\p{M}\u115f\u1160\u2800\u3164\uffa0]/u.test(t) ? t : "";
}
var hace = (granularity) => {
  try {
    return new Intl.Segmenter(void 0, { granularity });
  } catch {
    return null;
  }
};
var porLetra;
var porPalabra;
var PEGADA = /^[\p{M}\u200c\u200d\ufe0e\ufe0f\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]$/u;
var BANDERA = /^[\u{1f1e6}-\u{1f1ff}]$/u;
function aMano(s) {
  const r = [];
  for (const c of Array.from(s)) {
    const u = r[r.length - 1];
    if (u !== void 0 && (PEGADA.test(c) || u.endsWith("\u200D") || BANDERA.test(c) && BANDERA.test(u))) r[r.length - 1] = u + c;
    else r.push(c);
  }
  return r;
}
function letras2(s) {
  if (porLetra === void 0) porLetra = hace("grapheme");
  return porLetra ? Array.from(porLetra.segment(s), (x) => x.segment) : aMano(s);
}
var cuantas = (s) => letras2(s).length;
var alReves = (s) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(s);
var SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
var ABRE = /^[\p{Ps}\p{Pi}¿¡]+$/u;
function pedazos(texto2) {
  const r = [];
  for (const q of texto2.split(" ")) {
    if (!SIN_ESPACIOS.test(q)) {
      r.push({ t: q, antes: r.length ? " " : "" });
      continue;
    }
    if (porPalabra === void 0) porPalabra = hace("word");
    let primero = true, abre = "";
    for (const { segment: s, isWordLike } of porPalabra ? porPalabra.segment(q) : letras2(q).map((segment) => ({ segment, isWordLike: !/^[\p{P}ー]$/u.test(segment) }))) {
      if (ABRE.test(s)) {
        abre += s;
        continue;
      }
      if (!primero && !isWordLike && !abre) {
        r[r.length - 1].t += s;
        continue;
      }
      r.push({ t: abre + s, antes: primero && r.length ? " " : "" });
      primero = false;
      abre = "";
    }
    if (abre) {
      if (primero) r.push({ t: abre, antes: r.length ? " " : "" });
      else r[r.length - 1].t += abre;
    }
  }
  return r;
}
function renglones(ps, w, ancho, partir) {
  const r = [];
  let l = "", antes = "";
  const baja = (sigue) => {
    r.push({ t: l, antes });
    l = "";
    antes = sigue;
  };
  for (const p of ps) {
    if (l) {
      const s = l + p.antes + p.t;
      if (ancho(s) <= w) {
        l = s;
        continue;
      }
      baja(p.antes);
    } else antes = p.antes;
    if (ancho(p.t) <= w) {
      l = p.t;
      continue;
    }
    if (!partir) return null;
    for (const c of letras2(p.t)) {
      if (l && ancho(l + c) > w) baja("");
      l += c;
    }
  }
  if (l) baja("");
  return r;
}

// contenido/motores/tarjeta-para-responder/datos.ts
var TOPES = { pregunta: 90, op: 40, pie: 50, nombre: 50, dia: 45, regla: 70, nom: 60, de: 40, para: 30, porque: 120 };
var MAX_OPCIONES = 4;
var MAX_LISTA = 5;
var DIAS = 7;
var LETRAS = ["A", "B", "C", "D"];
var topeDe = (campo) => TOPES[campo.replace(/\d+$/, "")] ?? Infinity;
var pon = (t, v) => t.replace(/\{([A-Z]+)\}/g, (x, k) => k in v ? String(v[k]) : x);
function enlaceDe(s) {
  const t = limpio(s), malo = { codigo: "enlace_malo" };
  if (!t) return null;
  const suelto = t.replace(/([\p{L}\p{N}])(https?:\/\/)/giu, "$1 $2").replace(/[,;|]+(https?:\/\/)/gi, " $1"), sin = (x) => {
    x = x.replace(/[.,;:!?…'"»”’\]}>]+$/u, "");
    for (let sobran = Math.min(20, x.split(")").length - x.split("(").length); sobran > 0 && x.endsWith(")"); sobran--) x = x.slice(0, -1).replace(/[.,;:!?…]+$/u, "");
    return x;
  };
  let hay = [...suelto.matchAll(/(^|[^\p{L}\p{N}=&?/%#])(https?:\/\/[^\s<>"«»“”]+)/giu)].map((m) => sin(m[2])), completo = false;
  if (!hay.length) {
    if (/:\/\/|^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t)) return malo;
    const solo = !t.includes(" ");
    hay = t.split(" ").map((x) => sin(x.replace(/^[("'«“¡¿[]+/u, ""))).filter((x) => /^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+(:\d+)?([/?#]\S*)?$/u.test(x) && (solo || /^www\./i.test(x) || x.includes("/"))).filter((x) => x.includes("/") || !/\.(mp3|mp4|m4a|wav|pdf|jpe?g|png|docx?|txt)$/i.test(x)).map((x) => "https://" + x);
    completo = true;
  }
  const distintos = [...new Set(hay)];
  if (distintos.length > 1) return { codigo: "dos_enlaces" };
  if (!distintos.length) return malo;
  try {
    const u = new URL(distintos[0]), casa = u.hostname;
    if (!/^https?:$/.test(u.protocol) || !/^(?:[^.]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(casa) && !/^\d+\.\d+\.\d+\.\d+$/.test(casa) || completo && /^[\d.]+$/.test(casa)) return malo;
    return { url: distintos[0], completo };
  } catch {
    return malo;
  }
}
function ordenar(d) {
  if (d.accion === "encuesta") return {
    accion: d.accion,
    pregunta: limpio(d.pregunta),
    pie: limpio(d.pie),
    opciones: d.opciones.slice(0, MAX_OPCIONES).map((o, i) => ({ campo: "op" + i, letra: "", texto: limpio(o.texto), foto: o.foto ?? null })).filter((o) => o.texto || o.foto).map((o, i) => ({ ...o, letra: LETRAS[i] }))
  };
  if (d.accion === "reto") {
    const dias = Array.from({ length: DIAS }, (_, i) => ({ campo: "dia" + i, n: i + 1, texto: limpio(d.dias[i]?.texto ?? ""), hecho: !!d.dias[i]?.hecho }));
    return { accion: d.accion, nombre: limpio(d.nombre), dias, hechos: dias.filter((x) => x.hecho).length, regla: limpio(d.regla) };
  }
  const lista = d.lista.slice(0, MAX_LISTA).map((x, i) => {
    const e = enlaceDe(x.enlace);
    return { campo: "nom" + i, i, nombre: limpio(x.nombre), de: limpio(x.de), enlace: e && "url" in e ? e.url : "" };
  }).filter((x) => x.nombre || x.de || limpio(d.lista[x.i].enlace));
  return { accion: d.accion, lista, para: limpio(d.para), porque: limpio(d.porque), pedir: d.pedir, foto: d.foto ?? null, qr: d.qr && lista.length === 1 ? lista[0].enlace : "" };
}
function revisar(d) {
  const l = ordenar(d), largo = (campos) => {
    const x = campos.find(([c, t]) => cuantas(t) > topeDe(c));
    return x ? { codigo: "texto_largo", campo: x[0] } : null;
  };
  if (l.accion === "encuesta") {
    if (!l.pregunta && !l.opciones.length) return { codigo: "vacio", campo: "pregunta" };
    if (!l.pregunta) return { codigo: "falta_pregunta", campo: "pregunta" };
    if (l.opciones.length < 2) {
      const i = d.opciones.findIndex((o) => !limpio(o.texto) && !o.foto);
      return { codigo: "faltan_opciones", campo: "op" + Math.max(0, i) };
    }
    return largo([["pregunta", l.pregunta], ...l.opciones.map((o) => [o.campo, o.texto]), ["pie", l.pie]]);
  }
  if (l.accion === "reto") {
    const dia = l.dias.find((x) => !x.texto);
    if (!l.nombre && l.dias.every((x) => !x.texto)) return { codigo: "vacio", campo: "nombre" };
    if (!l.nombre) return { codigo: "falta_nombre", campo: "nombre" };
    if (dia) return { codigo: "falta_dia", campo: dia.campo };
    return largo([["nombre", l.nombre], ...l.dias.map((x) => [x.campo, x.texto]), ["regla", l.regla]]);
  }
  if (!l.lista.length) return { codigo: "vacio", campo: "nom0" };
  const sin = l.lista.find((x) => !x.nombre);
  if (sin) return { codigo: "falta_nombre", campo: sin.campo };
  for (const x of l.lista) {
    const e = enlaceDe(d.lista[x.i].enlace);
    if (e && "codigo" in e) return { codigo: e.codigo, campo: "enl" + x.i };
  }
  return largo([...l.lista.flatMap((x) => [[x.campo, x.nombre], ["de" + x.i, x.de]]), ["para", l.para], ["porque", l.porque]]);
}
function repetidas(d) {
  const l = d.opciones.map((o) => limpio(o.texto).normalize("NFKC").toLowerCase()).filter(Boolean);
  return new Set(l).size < l.length;
}
function dichos(l, r) {
  const v = l.accion === "encuesta" ? [["pregunta", l.pregunta], ...l.opciones.flatMap((o) => [["letra" + o.campo.slice(2), o.letra], [o.campo, o.texto]]), ["pie", l.pie]] : l.accion === "reto" ? [["nombre", l.nombre], ["avance", l.hechos ? pon(r.avance, { N: l.hechos, T: DIAS }) : ""], ...l.dias.flatMap((x) => [["rot" + (x.n - 1), pon(r.dia, { N: x.n })], [x.campo, x.texto]]), ["regla", l.regla]] : [["para", l.para ? pon(r.para, { NOMBRE: l.para }) : r.recomiendo], ...l.lista.flatMap((x, i) => [["num" + x.i, l.lista.length > 1 ? String(i + 1) : ""], [x.campo, x.nombre], ["de" + x.i, x.de]]), ["porque", l.porque], ["pedir", l.pedir ? r.pedir : ""], ["escanea", l.qr ? r.escanea : ""]];
  return v.filter(([, t]) => t).map(([campo, t]) => ({ campo, texto: limpio(t) }));
}
function mensaje(d, r) {
  const l = ordenar(d), partes = [];
  if (l.accion === "encuesta") partes.push(l.pregunta, l.opciones.map((o) => `${o.letra}. ${o.texto || r.soloFoto}`).join("\n"), l.pie);
  else if (l.accion === "reto") partes.push([l.nombre, l.hechos ? pon(r.avance, { N: l.hechos, T: DIAS }) : ""].filter(Boolean).join("\n"), l.dias.map((x) => `${x.hecho ? "\u2705 " : ""}${pon(r.dia, { N: x.n })}: ${x.texto}`).join("\n"), l.regla);
  else partes.push(l.para ? pon(r.para, { NOMBRE: l.para }) : r.recomiendo, ...l.lista.map((x, i) => [(l.lista.length > 1 ? `${i + 1}. ` : "") + x.nombre, x.de, x.enlace].filter(Boolean).join("\n")), l.porque, l.pedir ? r.pedir : "");
  return partes.filter(Boolean).join("\n\n");
}

// contenido/motores/tarjeta-para-responder/qr.ts
var cargarQr = () => import("qrcode-generator").then((m) => m.default);
var cargarLector = () => import("jsqr").then((m) => m.default);
var precargarQr = async () => {
  await Promise.all([cargarQr(), cargarLector()]);
};
var bytesDe = (s) => new TextEncoder().encode(s);
var MAX_CUADROS = 85;
var MARGEN = 4;
var LADO = 320;
var MIN_PX = 6;
async function cuadrosDe(texto2) {
  const bytes = bytesDe(texto2);
  if (bytes.length > 600) fallar("enlace_largo");
  const qr = await cargarQr(), hace2 = (nivel) => {
    const q2 = qr(0, nivel), antes = qr.stringToBytes;
    qr.stringToBytes = () => [...bytes];
    try {
      q2.addData(texto2, "Byte");
      q2.make();
    } finally {
      qr.stringToBytes = antes;
    }
    return q2;
  };
  let q = hace2("M");
  if (q.getModuleCount() > MAX_CUADROS) q = hace2("L");
  const n = q.getModuleCount();
  if (n > MAX_CUADROS) fallar("enlace_largo");
  const px = Math.max(MIN_PX, Math.ceil(LADO / (n + MARGEN * 2)));
  return { n, px, lado: px * (n + MARGEN * 2), negro: (f, c) => q.isDark(f, c) };
}
function pintarQr(x, q, X, Y) {
  x.fillStyle = "#ffffff";
  x.fillRect(X, Y, q.lado, q.lado);
  x.fillStyle = "#000000";
  const o = MARGEN * q.px;
  for (let i = 0; i < q.n; i++) for (let j = 0; j < q.n; j++) {
    const d = j;
    while (j < q.n && q.negro(i, j)) j++;
    if (j > d) x.fillRect(X + o + d * q.px, Y + o + i * q.px, (j - d) * q.px, q.px);
  }
}
async function dice(img, w, h, texto2) {
  const leer2 = await cargarLector(), va = bytesDe(texto2);
  for (const e of [1, 0.5]) {
    const c = lienzo(Math.round(w * e), Math.round(h * e));
    try {
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return false;
      x.imageSmoothingQuality = "high";
      x.drawImage(img, 0, 0, c.width, c.height);
      const r = leer2(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" });
      if (!r || r.binaryData.length !== va.length || !va.every((v, i) => v === r.binaryData[i])) return false;
    } finally {
      soltarLienzo(c);
    }
  }
  return true;
}

// contenido/motores/tarjeta-para-responder/dibujo.ts
var FORMAS = { historia: { w: 1080, h: 1920, arriba: 250, abajo: 340 }, chat: { w: 1080, h: 1350, arriba: 64, abajo: 64 } };
var TEMAS = {
  noche: { fondo: "#17171b", tinta: "#ffffff", caja: "#2b2b33", letra: "#ffffff", vivo: "#ffd84d", enVivo: "#17171b", sobre: "#ffd84d" },
  crema: { fondo: "#fff1e0", tinta: "#3a2415", caja: "#ffffff", letra: "#3a2415", vivo: "#b93815", enVivo: "#ffffff", sobre: "#b93815" },
  violeta: { fondo: "#4c1d95", tinta: "#ffffff", caja: "#ffffff", letra: "#2e1065", vivo: "#fcd34d", enVivo: "#2e1065", sobre: "#fcd34d" },
  verde: { fondo: "#d9f2e3", tinta: "#0b3b2a", caja: "#ffffff", letra: "#0b3b2a", vivo: "#0f6b4a", enVivo: "#ffffff", sobre: "#0f6b4a" }
};
var MINIMO = 32;
var LADO2 = 72;
var ENORME = 2e3;
var NoCabe = class extends Fallo {
  constructor(codigo, campo) {
    super(codigo);
    this.campo = campo;
  }
};
var regla = null;
var medidor = () => regla || (regla = cx(lz(4, 4)));
var poner = (x, letra, rtl) => {
  x.font = letra;
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.direction = rtl ? "rtl" : "ltr";
};
function mide(x, s) {
  const m = x.measureText(s);
  return { izq: Math.max(0, m.actualBoundingBoxLeft || 0), der: Math.max(m.width, m.actualBoundingBoxRight || 0), asc: m.actualBoundingBoxAscent || 0, desc: m.actualBoundingBoxDescent || 0 };
}
var Mesa = class {
  constructor(k, partir) {
    this.k = k;
    this.partir = partir;
    this.mal = false;
    this.todos = [];
    this.x = medidor();
  }
  /** Una separación: se encoge menos que la letra. */
  g(v) {
    return Math.round(v * Math.max(0.5, this.k));
  }
  /** `parejo`: renglones de largo parecido, sin una palabra sola al final. */
  t(campo, texto2, base, peso, w, parejo = false) {
    const x = this.x, tam = Math.max(MINIMO, Math.round(base * this.k)), letra = `${peso} ${tam}px ${FUENTE}`, rtl = alReves(texto2);
    poner(x, letra, rtl);
    const ancho = (s) => {
      const m = mide(x, s);
      return m.izq + m.der;
    }, ps = texto2 ? pedazos(texto2) : [];
    let r = renglones(ps, w, ancho, this.partir);
    if (parejo && r && r.length > 1) for (let a = w * 0.45, b2 = w, i = 0; i < 6; i++) {
      const q = (a + b2) / 2, z = renglones(ps, q, ancho, false);
      if (z && z.length <= r.length) {
        r = z;
        b2 = q;
      } else a = q;
    }
    if (!r) this.mal = true;
    const l = (r ?? []).map((q) => ({ ...q, ...mide(x, q.t) })), asc = Math.max(tam * 0.74, ...l.map((q) => q.asc)), desc = Math.max(tam * 0.22, ...l.map((q) => q.desc)), lh = Math.max(tam * 1.18, asc + desc + tam * 0.06);
    const b = { campo, texto: texto2, letra, rtl, l, asc, desc, lh, w, alto: l.length ? asc + desc + (l.length - 1) * lh : 0, ancho: Math.max(0, ...l.map((q) => q.izq + q.der)) };
    if (l.length) this.todos.push(b);
    return b;
  }
};
function resolver(alto, intento, conFoto) {
  const prueba = (k, partir) => {
    const m = new Mesa(k, partir), r = intento(m);
    return { m, r, va: !m.mal && r.alto <= alto };
  };
  for (let k = 1; k > 0.6; k -= 0.04) {
    const p2 = prueba(k, false);
    if (p2.va) return p2.r;
  }
  for (let k = 1; k > 0.2; k -= 0.04) {
    const p2 = prueba(k, true);
    if (p2.va) return p2.r;
  }
  const p = prueba(0, true);
  if (p.va) return p.r;
  throw new NoCabe(conFoto ? "no_cabe" : "texto_largo", p.m.todos.filter((b) => !/^(letra|rot|num|avance|escanea|pedir)/.test(b.campo)).sort((a, b) => b.alto - a.alto)[0]?.campo ?? "");
}
function planear(l, r, forma, color, qr) {
  const F = FORMAS[forma], C = TEMAS[color], W = F.w - LADO2 * 2, alto = F.h - F.arriba - F.abajo, pasos = [], trazos = [], marcos = {}, chulos = [];
  const principal = l.accion === "encuesta" ? l.pregunta || l.opciones[0]?.texto : l.accion === "reto" ? l.nombre : l.lista[0]?.nombre, rtl = alReves(principal || "");
  const dice2 = (campo) => rot.get(campo) ?? "", rot = new Map(dichos(l, r).map((d) => [d.campo, d.texto])), enorme = [...rot].find(([, t]) => t.length > ENORME);
  if (enorme) throw new NoCabe("texto_largo", enorme[0]);
  let barra = 0, lugarQr = null;
  const lado = (x, w) => rtl ? F.w - x - w : x;
  const caja = (x, y, w, h, fondo, radio = 32) => pasos.push((c) => {
    c.fillStyle = fondo;
    c.beginPath();
    c.roundRect(lado(x, w), y, w, h, radio);
    c.fill();
  });
  const pon2 = (b, x, y, w, h, tinta, centro = false) => {
    const X0 = lado(x, w), y0 = y + (h - b.alto) / 2 + b.asc;
    b.l.forEach((q, i) => {
      const a = q.izq + q.der, px = (centro ? X0 + (w - a) / 2 : rtl ? X0 + w - a : X0) + q.izq, base = y0 + i * b.lh;
      trazos.push({ campo: b.campo, t: q.t, antes: q.antes, tam: parseInt(b.letra.split(" ")[1]), tinta: [px - q.izq, base - q.asc, px + q.der, base + q.desc], caja: [X0, y, X0 + w, y + h] });
      pasos.push((c) => {
        poner(c, b.letra, b.rtl);
        c.fillStyle = tinta;
        c.fillText(q.t, px, base);
      });
    });
  };
  const redondo = (b, x, y, d) => {
    caja(x, y, d, d, C.vivo, d / 2);
    pon2(b, x, y, d, d, C.enVivo, true);
  };
  const foto = (campo, p, x, y, w, h, radios = 32) => {
    const X0 = lado(x, w);
    marcos[campo] = { x: X0, y, w, h };
    pasos.push((c) => {
      c.save();
      c.beginPath();
      c.roundRect(X0, y, w, h, radios);
      c.clip();
      c.fillStyle = C.caja;
      c.fill();
      llenar(c, p.img, X0, y, w, h, p.fx, p.fy);
      c.restore();
    });
  };
  const chulo = (x, y, d, tinta) => {
    const X0 = lado(x, d);
    pasos.push((c) => {
      c.strokeStyle = tinta;
      c.lineWidth = d * 0.17;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(X0 + d * 0.14, y + d * 0.54);
      c.lineTo(X0 + d * 0.4, y + d * 0.78);
      c.lineTo(X0 + d * 0.86, y + d * 0.24);
      c.stroke();
    });
  };
  const pila = (v) => {
    const q = v.filter((z) => !!z && z.h > 0), total = q.reduce((s, z, i) => s + z.h + (i ? z.antes ?? 0 : 0), 0);
    return { alto: total, arma: (y, libre) => {
      const puede = q.reduce((s, z) => s + (z.crece ?? 0), 0), usa = Math.min(libre, puede), resto = libre - usa, aire = q.length > 1 ? Math.min(resto / (q.length + 1), 40) : 0;
      y += (resto - aire * (q.length - 1)) / 2;
      q.forEach((z, i) => {
        const h = z.h + (puede ? usa * (z.crece ?? 0) / puede : 0);
        y += i ? (z.antes ?? 0) + aire : 0;
        z.pinta(y, h);
        y += h;
      });
    } };
  };
  const texto2 = (b, tinta, antes = 0) => ({ h: b.alto, antes, pinta: (y, h) => pon2(b, LADO2, y, W, h, tinta, true) });
  const encuesta = (e) => (m) => {
    const P = m.t("pregunta", e.pregunta, 96, 800, W, true), pie = m.t("pie", e.pie, 48, 700, W), n = e.opciones.length, badge = Math.max(72, m.g(96)), letra = (o, d) => {
      const b = m.t("letra" + o.campo.slice(2), o.letra, d * 0.56 / Math.max(m.k, 0.01), 800, d);
      return b;
    };
    if (!e.opciones.some((o) => o.foto)) {
      const pad = m.g(28), filas2 = e.opciones.map((o) => ({ b: m.t(o.campo, o.texto, 62, 700, W - badge - pad * 3), a: letra(o, badge) })), h2 = Math.max(badge + pad * 2, ...filas2.map((f) => f.b.alto + pad * 2)), gap2 = m.g(26);
      return pila([texto2(P, C.tinta), n > 0 && { h: n * h2 + (n - 1) * gap2, antes: m.g(64), crece: n * 64, pinta: (y, alto2) => {
        const hh = (alto2 - (n - 1) * gap2) / n;
        filas2.forEach((f, i) => {
          const yy = y + i * (hh + gap2);
          caja(LADO2, yy, W, hh, C.caja, 36);
          redondo(f.a, LADO2 + pad, yy + (hh - badge) / 2, badge);
          pon2(f.b, LADO2 + badge + pad * 2, yy, W - badge - pad * 3, hh, C.letra);
        });
      } }, texto2(pie, C.sobre, m.g(60))]);
    }
    const gap = 24, cols = n === 2 && forma === "historia" ? 1 : 2, filas = Math.ceil(n / cols), ancho = (i) => cols === 1 || n % 2 && i === n - 1 ? W : (W - gap) / 2;
    const celdas = e.opciones.map((o, i) => ({ o, w: ancho(i), b: m.t(o.campo, o.texto, 50, 700, ancho(i) - 48, true), a: letra(o, o.foto ? 84 : 130) })), banda = (f) => {
      const a = Math.max(...celdas.filter((_, i) => Math.floor(i / cols) === f).map((c) => c.b.alto));
      return a ? a + 36 : 0;
    };
    const bandas = Array.from({ length: filas }, (_, f) => banda(f)), minimo = 190, h = filas * minimo + bandas.reduce((s, v) => s + v, 0) + (filas - 1) * gap;
    return pila([texto2(P, C.tinta), { h, antes: m.g(48), crece: filas * 460, pinta: (y, alto2) => {
      const fh = (alto2 - bandas.reduce((s, v) => s + v, 0) - (filas - 1) * gap) / filas;
      let yy = y;
      for (let f = 0; f < filas; f++) {
        celdas.forEach((c, i) => {
          if (Math.floor(i / cols) !== f) return;
          const x = LADO2 + i % cols * ((W - gap) / 2 + gap), todo = fh + bandas[f], ph = c.b.alto ? fh : todo, r2 = c.b.alto ? [32, 32, 0, 0] : 32;
          caja(x, yy, c.w, todo, C.caja);
          if (c.o.foto) {
            foto(c.o.campo, c.o.foto, x, yy, c.w, ph, r2);
            caja(x + 14, yy + 14, 92, 92, C.enVivo, 46);
            redondo(c.a, x + 18, yy + 18, 84);
          } else {
            const X0 = lado(x, c.w), y1 = yy;
            pasos.push((q) => {
              q.fillStyle = C.vivo;
              q.beginPath();
              q.roundRect(X0, y1, c.w, ph, r2);
              q.fill();
            });
            pon2(c.a, x, yy, c.w, ph, C.enVivo, true);
          }
          if (c.b.alto) pon2(c.b, x + 24, yy + fh, c.w - 48, bandas[f], C.letra, true);
        });
        yy += fh + bandas[f] + gap;
      }
    } }, texto2(pie, C.sobre, m.g(44))]);
  };
  const reto = (e) => (m) => {
    const T = m.t("nombre", e.nombre, 90, 800, W, true), va2 = m.t("avance", dice2("avance"), 46, 800, W), regla2 = m.t("regla", e.regla, 42, 600, W, true), rots = e.dias.map((d) => m.t("rot" + (d.n - 1), dice2("rot" + (d.n - 1)), 36, 700, 300));
    const ch = e.hechos ? 34 : 0, pw = Math.max(...rots.map((b) => b.ancho)) + 44 + (ch ? ch + 14 : 0), pad = m.g(18), filas = e.dias.map((d) => m.t(d.campo, d.texto, 48, 600, W - pw - pad * 2 - 28)), h = Math.max(...filas.map((b) => b.alto), rots[0].alto + 30) + pad * 2, gap = 14;
    return pila([
      texto2(T, C.tinta),
      texto2(va2, C.sobre, m.g(30)),
      e.hechos > 0 && { h: 16, antes: m.g(20), pinta: (y) => {
        const s = (W - 6 * 10) / DIAS;
        e.dias.forEach((d, i) => {
          if (d.hecho) barra++;
          caja(LADO2 + i * (s + 10), y, s, 16, d.hecho ? C.vivo : color === "violeta" ? "#7c5bb8" : C.caja, 8);
        });
      } },
      { h: DIAS * h + (DIAS - 1) * gap, antes: m.g(44), crece: DIAS * 34, pinta: (y, alto2) => {
        const hh = (alto2 - (DIAS - 1) * gap) / DIAS, ph = Math.min(hh - 20, rots[0].alto + 40);
        e.dias.forEach((d, i) => {
          const yy = y + i * (hh + gap), py = yy + (hh - ph) / 2;
          caja(LADO2, yy, W, hh, C.caja, 26);
          if (d.hecho) {
            chulos.push(d.n);
            caja(LADO2 + pad, py, pw, ph, C.vivo, ph / 2);
            chulo(LADO2 + pad + 20, py + (ph - ch) / 2, ch, C.enVivo);
          }
          pon2(rots[i], LADO2 + pad + (ch ? ch + 34 : 22), py, pw - (ch ? ch + 54 : 44) + 0.5, ph, d.hecho ? C.enVivo : color === "violeta" ? C.letra : C.sobre, !ch);
          pon2(filas[i], LADO2 + pad + pw + (d.hecho || ch ? 24 : 6), yy, W - pw - pad * 2 - (d.hecho || ch ? 24 : 6), hh, C.letra);
        });
      } },
      texto2(regla2, C.tinta, m.g(44))
    ]);
  };
  const recomendar = (e) => (m) => {
    const varios = e.lista.length > 1, K = m.t("para", dice2("para"), 48, 700, W), pad = m.g(40), Q = m.t("porque", e.porque, varios ? 44 : 50, 600, W - pad * 2, true), A = m.t("pedir", dice2("pedir"), 52, 800, W), f = e.foto;
    const laFoto = f && { h: varios ? 220 : 260, antes: m.g(36), crece: 440, pinta: (y, h) => foto("foto", f, LADO2, y, W, h) };
    const porque = Q.alto > 0 && { h: Q.alto + pad * 2, antes: m.g(44), pinta: (y, h) => {
      caja(LADO2, y, W, h, C.caja, 36);
      pon2(Q, LADO2 + pad, y, W - pad * 2, h, C.letra, true);
    } };
    if (varios) {
      const d = Math.max(58, m.g(76)), p = m.g(24), w = W - d - p * 3, filas = e.lista.map((x2) => ({ a: m.t("num" + x2.i, dice2("num" + x2.i), d * 0.52 / Math.max(m.k, 0.01), 800, d), b: m.t(x2.campo, x2.nombre, 52, 700, w), c: m.t("de" + x2.i, x2.de, 40, 500, w) }));
      return pila([texto2(K, C.sobre), laFoto, ...filas.map((q, i) => {
        const junto = q.b.alto && q.c.alto ? 12 : 0, alto2 = q.b.alto + q.c.alto + junto;
        return { h: Math.max(d, alto2) + p * 2, antes: i ? 16 : m.g(36), crece: 36, pinta: (y, h) => {
          const y0 = y + (h - alto2) / 2;
          caja(LADO2, y, W, h, C.caja, 30);
          redondo(q.a, LADO2 + p, y + (h - d) / 2, d);
          pon2(q.b, LADO2 + d + p * 2, y0, w, q.b.alto, C.letra);
          pon2(q.c, LADO2 + d + p * 2, y0 + q.b.alto + junto, w, q.c.alto, C.letra);
        } };
      }), porque, texto2(A, C.sobre, m.g(44))]);
    }
    const x = e.lista[0], N = m.t(x?.campo ?? "nom0", x?.nombre ?? "", 110, 800, W, true), D = m.t("de" + (x?.i ?? 0), x?.de ?? "", 56, 500, W), S = e.qr && qr ? m.t("escanea", dice2("escanea"), 40, 600, W - qr.lado - 48, true) : null;
    return pila([texto2(K, C.sobre), laFoto, texto2(N, C.tinta, m.g(36)), texto2(D, C.tinta, m.g(24)), porque, texto2(A, C.sobre, m.g(44)), S && qr && { h: qr.lado, antes: m.g(44), pinta: (y) => {
      const total = qr.lado + 48 + S.ancho + 1, x0 = Math.round((F.w - total) / 2), par = (v) => Math.round(v / 2) * 2, X0 = par(lado(x0, qr.lado)), Y0 = par(y);
      lugarQr = { x: X0, y: Y0, w: qr.lado, h: qr.lado };
      pasos.push((c) => pintarQr(c, qr, X0, Y0));
      pon2(S, x0 + qr.lado + 48, y, S.ancho + 1, qr.lado, C.tinta);
    } }]);
  };
  const conFoto = l.accion === "encuesta" ? l.opciones.some((o) => o.foto) : l.accion === "recomendar" && !!l.foto;
  const va = resolver(alto, l.accion === "encuesta" ? encuesta(l) : l.accion === "reto" ? reto(l) : recomendar(l), conFoto);
  va.arma(F.arriba, alto - va.alto);
  return { w: F.w, h: F.h, trazos, marcos, chulos, tramos: barra, qr: lugarQr, pinta: (x) => {
    liso(x, F.w, F.h, C.fondo);
    for (const p of pasos) p(x);
  } };
}
function cuadra(p, l, r, forma) {
  const F = FORMAS[forma], va = /* @__PURE__ */ new Map(), pide = dichos(l, r);
  for (const t of p.trazos) {
    const [a, b, c, d] = t.tinta, [e, f, g2, h] = t.caja;
    if (a < e - 1 || b < f - 1 || c > g2 + 1 || d > h + 1 || b < F.arriba - 1 || d > F.h - F.abajo + 1 || a < 0 || c > F.w || t.tam < MINIMO) return false;
    va.set(t.campo, (va.get(t.campo) ?? "") + t.antes + t.t);
  }
  return va.size === pide.length && pide.every((x) => va.get(x.campo) === x.texto) && (l.accion !== "reto" || p.chulos.length === l.hechos && p.tramos === l.hechos && l.dias.every((x) => x.hecho === p.chulos.includes(x.n)));
}

// contenido/motores/tarjeta-para-responder/guardado.ts
var LLAVE = "kop:reto-de-7-dias";
var texto = (v) => typeof v === "string" ? v.slice(0, 600) : "";
function leerReto() {
  try {
    const d = JSON.parse(localStorage.getItem(LLAVE) ?? "null");
    if (!d || d.v !== 1 || !Array.isArray(d.dias) || d.dias.length !== DIAS) return null;
    const dias = d.dias.map((x) => {
      const y = x && typeof x === "object" ? x : {};
      return { texto: texto(y.texto), hecho: y.hecho === true };
    });
    const reto = { accion: "reto", nombre: texto(d.nombre), dias, regla: texto(d.regla) };
    if (!reto.nombre && dias.every((x) => !x.texto)) return null;
    return { reto, forma: Object.keys(FORMAS).includes(d.forma) ? d.forma : "historia", color: Object.keys(TEMAS).includes(d.color) ? d.color : "noche" };
  } catch {
    return null;
  }
}
var serie = ({ reto, forma, color }) => JSON.stringify({ v: 1, nombre: reto.nombre, dias: reto.dias, regla: reto.regla, forma, color });
function otroReto(x) {
  try {
    return localStorage.getItem(LLAVE) === serie(x) ? null : leerReto();
  } catch {
    return null;
  }
}
function guardarReto(x) {
  const s = serie(x);
  try {
    localStorage.setItem(LLAVE, s);
    return localStorage.getItem(LLAVE) === s;
  } catch {
    return false;
  }
}
function borrarReto() {
  try {
    localStorage.removeItem(LLAVE);
  } catch {
  }
}

// contenido/motores/tarjeta-para-responder/motor.ts
var LADO_FOTO = 1440;
var abrirFoto = (f) => sinLanzar(() => abrirReducida(f, LADO_FOTO), "no_se_pudo");
var soltarFoto = (f) => {
  if (f.img instanceof HTMLCanvasElement) soltarLienzo(f.img);
};
var nombreDe = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
function seVe(img) {
  const c = lienzo(54, Math.round(54 * img.naturalHeight / img.naturalWidth));
  try {
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) n++;
    return d[3] === 255 && n > 20;
  } finally {
    soltarLienzo(c);
  }
}
var motor = {
  precargar: precargarQr,
  convertir: (_, extra) => sinLanzar(async () => {
    const { datos, rotulos, forma, color, nombre } = extra.opciones, falta = revisar(datos);
    if (falta) fallar(falta.codigo);
    const l = ordenar(datos), enlace = l.accion === "recomendar" ? l.qr : "", p = planear(l, rotulos, forma, color, enlace ? await cuadrosDe(enlace) : null);
    if (!cuadra(p, l, rotulos, forma) || !!enlace !== !!p.qr) fallar("no_se_pudo");
    const conFoto = Object.keys(p.marcos).length > 0, r = await aImagen2(p.w, p.h, p.pinta, conFoto ? "image/jpeg" : "image/png", 0.92);
    return { salida: r.blob, nombre: nombreDe(nombre) + (conFoto ? ".jpg" : ".png"), w: p.w, h: p.h, enlace, chulos: p.chulos.length };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** La abre otra vez: mide lo que debe, se ve algo y el código, si lleva, dice exactamente el enlace. */
  comprobar: async (salida, h) => {
    const url = URL.createObjectURL(salida);
    try {
      const img = await abrirImagen(url);
      return { completa: salida.size > 0 && img.naturalWidth === h.w && img.naturalHeight === h.h && seVe(img) && (!h.enlace || await dice(img, h.w, h.h, h.enlace)), miniatura: null };
    } catch {
      return { completa: false, miniatura: null };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
};
export {
  FORMAS,
  MINIMO,
  NoCabe,
  TEMAS,
  aMano,
  abrirFoto,
  borrarReto,
  cuadra,
  cuadrosDe,
  cuantas,
  dichos,
  enlaceDe,
  guardarReto,
  leerReto,
  letras2 as letras,
  limpio,
  llenar,
  mensaje,
  motor,
  ordenar,
  otroReto,
  planear,
  repetidas,
  revisar,
  soltarFoto,
  topeDe
};
