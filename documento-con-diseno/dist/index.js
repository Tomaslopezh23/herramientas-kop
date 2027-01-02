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
      const id2 = vi === 2 ? v.getUint16(p2) : v.getUint32(p2);
      p2 += vi === 2 ? 2 : 4;
      p2 += 2;
      if (ASCII(meta, p2, 4) === "Exif") {
        idExif = id2;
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
    const id2 = ver < 2 ? v.getUint16(p) : v.getUint32(p);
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
      } else if (id2 === idExif) return null;
    }
    if (id2 !== idExif) continue;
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
var conHueco = (f) => /png|webp|gif|svg/i.test(f.type) || /\.(png|webp|gif|svg)$/i.test(f.name);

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

// src/lib/kop/archivos.ts
function rellenar(texto, vars) {
  let t = texto;
  for (const [k, v] of Object.entries(vars)) {
    const llave = `{${k}}`;
    t = t.includes(llave) ? t.split(llave).join(String(v)) : t.replace(k, () => String(v));
  }
  return t;
}

// contenido/motores/documento-con-diseno/datos.ts
var TOPES = { platos: 300, sedes: 6, noticias: 4, fechas: 6, dias: 3, horas: 20, personas: 4, invitados: 12, hojas: 60 };
var ultimo = 0;
var nuevoId = () => ++ultimo;
var PLATO = () => ({ id: nuevoId(), nombre: "", precio: "", detalle: "" });
var SECCION = () => ({ id: nuevoId(), nombre: "", platos: [PLATO()] });
var SEDE = () => ({ id: nuevoId(), nombre: "", direccion: "", horario: "", telefono: "", sin: [], precios: {} });
var NOTICIA = () => ({ id: nuevoId(), titulo: "", texto: "", quien: "", foto: null });
var FECHA = () => ({ id: nuevoId(), dia: "", que: "" });
var HORA = () => ({ id: nuevoId(), hora: "", que: "", lugar: "", llegar: "" });
var DIA = () => ({ id: nuevoId(), dia: "", horas: [HORA(), HORA()] });
var PERSONA = () => ({ id: nuevoId(), nombre: "", telefono: "" });
var INVITADO = () => ({ id: nuevoId(), nombre: "", recoge: "", hora: "", donde: "", telefono: "" });
var vacio = {
  menu: () => ({ nombre: "", secciones: [SECCION()], pie: "", sedes: [] }),
  receta: () => ({ titulo: "", porciones: "", tiempo: "", ingredientes: "", pasos: "", nota: "", foto: null }),
  boletin: () => ({ nombre: "", fecha: "", noticias: [NOTICIA()], fechas: [FECHA()], saludo: "" }),
  reencuentro: () => ({ nombre: "", dias: [DIA()], llevar: "", personas: [PERSONA()], invitados: [] })
};
var hayAlgo = (d) => typeof d === "string" ? !!d.trim() : d instanceof Blob ? true : Array.isArray(d) ? d.some(hayAlgo) : !!d && typeof d === "object" && Object.entries(d).some(([k, v]) => k !== "id" && hayAlgo(v));
var txt = (x) => typeof x === "string" ? x.slice(0, 2e4) : "";
var obj = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
var lista = (x, n, f) => Array.isArray(x) ? x.slice(0, n).map((y) => f(obj(y))) : [];
var id = (x) => {
  const n = typeof x === "number" && Number.isSafeInteger(x) && x > 0 && x < 1e9 ? x : nuevoId();
  ultimo = Math.max(ultimo, n);
  return n;
};
function revivir(accion, guardado) {
  const g2 = obj(guardado), o = (l, si) => l.length ? l : [si()];
  const hace = {
    menu: () => {
      let quedan = 1e3;
      const secciones = lista(g2.secciones, 100, (s) => {
        const platos = lista(s.platos, quedan, (p) => ({ id: id(p.id), nombre: txt(p.nombre), precio: txt(p.precio), detalle: txt(p.detalle) }));
        quedan -= platos.length;
        return { id: id(s.id), nombre: txt(s.nombre), platos };
      });
      return { nombre: txt(g2.nombre), secciones: o(secciones, SECCION), pie: txt(g2.pie), sedes: lista(g2.sedes, TOPES.sedes, (s) => ({ id: id(s.id), nombre: txt(s.nombre), direccion: txt(s.direccion), horario: txt(s.horario), telefono: txt(s.telefono), sin: Array.isArray(s.sin) ? s.sin.filter((x) => typeof x === "number") : [], precios: Object.fromEntries(Object.entries(obj(s.precios)).filter(([k, v]) => /^\d+$/.test(k) && typeof v === "string")) })) };
    },
    receta: () => ({ titulo: txt(g2.titulo), porciones: txt(g2.porciones), tiempo: txt(g2.tiempo), ingredientes: txt(g2.ingredientes), pasos: txt(g2.pasos), nota: txt(g2.nota), foto: null }),
    boletin: () => ({ nombre: txt(g2.nombre), fecha: txt(g2.fecha), noticias: o(lista(g2.noticias, TOPES.noticias, (n) => ({ id: id(n.id), titulo: txt(n.titulo), texto: txt(n.texto), quien: txt(n.quien), foto: null })), NOTICIA), fechas: lista(g2.fechas, TOPES.fechas, (f) => ({ id: id(f.id), dia: txt(f.dia), que: txt(f.que) })), saludo: txt(g2.saludo) }),
    reencuentro: () => ({
      nombre: txt(g2.nombre),
      llevar: txt(g2.llevar),
      dias: o(lista(g2.dias, TOPES.dias, (d) => ({ id: id(d.id), dia: txt(d.dia), horas: lista(d.horas, TOPES.horas, (h) => ({ id: id(h.id), hora: txt(h.hora), que: txt(h.que), lugar: txt(h.lugar), llegar: txt(h.llegar) })) })), DIA),
      personas: lista(g2.personas, TOPES.personas, (p) => ({ id: id(p.id), nombre: txt(p.nombre), telefono: txt(p.telefono) })),
      invitados: lista(g2.invitados, TOPES.invitados, (i) => ({ id: id(i.id), nombre: txt(i.nombre), recoge: txt(i.recoge), hora: txt(i.hora), donde: txt(i.donde), telefono: txt(i.telefono) }))
    })
  };
  return hace[accion]();
}
var limpio = (s) => Array.from(String(s ?? "").replace(/\r\n?|[\u2028\u2029\v\f]/g, "\n").replace(/\t/g, " ")).filter((c) => c === "\n" || !/[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u2060\ufeff\u202a-\u202e\u2066-\u2069]/.test(c) && !/^[\ud800-\udfff]$/.test(c)).join("").trim();
var corrido = (s) => limpio(s).replace(/\s*\n\s*/g, " ");
var VINETA = /^\s*(?:[•●○◦▪▫■□☐☑✓✔▢·‣⁃∙➢➤*–—-]\ufe0f?)\s*(?=\S)/u;
var sinVineta = (s) => {
  let r = s.replace(/^\s+/, "");
  if (!/^[-–—]\d/.test(r)) r = r.replace(VINETA, "");
  return r.replace(/^(?:\d\ufe0f?\u20e3|[①-⑳])\s*(?=\S)/u, "").replace(/^(?:\d{1,2}\s?[.)][-–]?\s*(?=\p{L})|\d{1,2}\s?[.)][-–]?\s+(?=\S)|\d{1,2}[°º]\.?\s+(?![CFcf]\b|d[ií]a)(?=\S))/u, "").trim();
};
var sinPaso = (s) => sinVineta(s.replace(/^\s*\d{1,2}\s?[-–]\s*(?=\p{Lu})/u, "").replace(/^\s*(?:[Pp]aso|PASO|[Ss]tep|STEP)\s*\d{1,2}\s+(?=\p{Lu})/u, "").replace(/^\s*(?:paso|step)\s*(?:n[.°º]\s*)?\d{1,2}\s*(?:[:.)–—-]+\s*|$)/i, "")).replace(/^\d{1,2}\s?[.):°º-]*$/, "");
var renglones = (t, pasos2 = false) => limpio(t).split("\n").map(pasos2 ? sinPaso : sinVineta).filter(Boolean).map((s) => ({ s, sub: /:$/.test(s) && s.length <= 60 }));
function fechaDicha(iso, lang) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso);
  return m ? new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date(+m[1], +m[2] - 1, +m[3], 12)) : "";
}
function minutos(s) {
  const t = limpio(s).toLowerCase().replace(/[\u00a0\u202f]/g, " ").replace(/\s*(?:h|hs|hrs|horas)\.?$/, ""), r = /^(\d{1,2})(?:[:.](\d\d))?\s*(a\.?\s?m\.?|p\.?\s?m\.?|m\.?)?$/.exec(t);
  if (!r) return null;
  const h = +r[1], min = +(r[2] ?? 0), x = r[3]?.[0];
  if (min > 59 || h > 23 || x && (h < 1 || h > 12) || x === "m" && h !== 12) return null;
  return { m: (x === "a" ? h % 12 : x === "p" ? h % 12 + 12 : x === "m" ? 12 : h) * 60 + min, dice: !!x };
}
function enOrden(l) {
  const m = l.map((x) => minutos(x.hora));
  if (!m.length || m.some((x) => !x)) return l;
  const todos = m;
  if (!todos.every((x) => x.dice) && !(todos.every((x) => !x.dice) && todos.some((x) => x.m >= 13 * 60))) return l;
  const baja = todos.flatMap((x, i) => i && x.m < todos[i - 1].m ? [i] : []);
  if (baja.length === 1 && todos[baja[0] - 1].m >= 18 * 60 && todos[todos.length - 1].m < 5 * 60) return l;
  return l.map((x, i) => [x, todos[i].m, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
}
var cifras = (s) => s.replace(/\D/g, "").length;

// contenido/motores/documento-con-diseno/letras.ts
var MARGEN = 28.35;
var ALTO = 1.28;
var FAMILIAS = { sencilla: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', clasica: 'Georgia, "Times New Roman", "Noto Serif", serif' };
var fuente = (t, p, e, f) => `${p} ${+(t * e).toFixed(2)}px ${FAMILIAS[f]}`;
var esRtl = (s) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(s);
var NB = "\xA0";
var unir = (s) => s.replace(/\+?\(?\d[\d ().–-]{5,}\d/g, (m) => {
  const n = m.replace(/\D/g, "").length;
  return n >= 7 && n <= 15 ? m.replace(/ /g, NB) : m;
}).replace(/(\d) (?=\d{1,2}\/\d|[¼-¾⅐-⅞])/g, "$1" + NB).replace(/(\d) (?=[ap]\.? ?m\b)/gi, "$1" + NB).replace(/([$€£¥₡₲₱]) (?=\d)/g, "$1" + NB);
var letras2 = (s) => {
  const S = Intl.Segmenter;
  return S ? Array.from(new S(void 0, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s);
};
var Pluma = class {
  constructor(x, e, familia) {
    this.x = x;
    this.e = e;
    this.familia = familia;
    this.ya = /* @__PURE__ */ new Map();
    this.puesta = "";
  }
  ancho(s, t, p) {
    const f = fuente(t, p, this.e, this.familia), k = f + "|" + s;
    let a = this.ya.get(k);
    if (a === void 0) {
      if (this.puesta !== f) {
        this.x.font = f;
        this.puesta = f;
      }
      a = this.x.measureText(s).width / this.e;
      this.ya.set(k, a);
    }
    return a;
  }
  /** En renglones. `w` puede cambiar en cada uno (al lado de una foto). Una palabra que no cabe sola se parte; nada se sale. */
  partir(texto, t, p, w) {
    const r = [], de = (i) => typeof w === "number" ? w : w(i), cabe2 = (s) => this.ancho(s, t, p) <= de(r.length);
    for (const par2 of unir(texto).split("\n")) {
      let l = "";
      const pone = (q, sep) => {
        if (cabe2(l ? l + sep + q : q)) {
          l = l ? l + sep + q : q;
          return;
        }
        if (l) {
          r.push(l);
          l = "";
          if (cabe2(q)) {
            l = q;
            return;
          }
        }
        if (q.includes(NB)) {
          q.split(NB).filter(Boolean).forEach((z) => pone(z, " "));
          return;
        }
        for (const c of letras2(q)) {
          if (l && !cabe2(l + c)) {
            r.push(l);
            l = "";
          }
          l += c;
        }
      };
      par2.split(/[^\S\u00a0\u202f]+/).filter(Boolean).forEach((q) => pone(q, " "));
      r.push(l);
    }
    return r;
  }
};
var altoDe = (l) => l.reduce((a, f, i) => a + f.h + (i ? f.antes ?? 0 : 0), 0);
function poner(P, c, k, s, x, y, w, { t, p = 400, c: color = "tinta", al = "izq", rtl = esRtl(s) }) {
  if (!s) return;
  const a = P.ancho(s, t, p), der = al === "der" || al === "izq" && rtl;
  c.textos.push({ k, s, x: al === "centro" ? x + (w - a) / 2 : der ? x + w - a : x, y: y + t * ((ALTO - 1) / 2 + 0.82), w: a, t, p, c: color, rtl });
}
function parrafo(P, k, s, w, e) {
  const dx = e.dx ?? 0, de = e.anchoDe ?? (() => w - dx), L = P.partir(s, e.t, e.p ?? 400, de);
  const sin = (x) => x.replace(/\s+/g, "").length, pars = s.split("\n");
  let q = 0, van = 0;
  const rtl = L.map((l) => {
    while (q < pars.length - 1 && van >= sin(pars[q])) {
      q++;
      van = 0;
    }
    van += sin(l);
    return esRtl(pars[q]);
  });
  return L.map((l, i) => ({
    h: e.t * (l ? ALTO : 0.6),
    ...i ? {} : { antes: e.antes, aire: e.aire },
    junto: i === L.length - 1 ? !!e.junto : L.length <= 4 || !i || i === L.length - 2,
    pinta: (c, x, y) => poner(P, c, k, l, x + dx, y, de(i), { ...e, rtl: rtl[i] })
  }));
}
function titulo(P, k, s, w, max, min, e) {
  let t = Math.max(max, min);
  const p = e.p ?? 800;
  for (; t > min; t--) if (unir(s).split(/\s+/).every((q) => P.ancho(q, t, p) <= w) && P.partir(s, t, p, w).length <= 2) break;
  return parrafo(P, k, s, w, { ...e, t: Math.max(t, min), p });
}
function repartir(l, alto) {
  const r = [[]];
  let y = 0;
  for (let i = 0; i < l.length; ) {
    let j = i;
    while (j < l.length - 1 && l[j].junto) j++;
    const va = r[r.length - 1], bloque = l.slice(i, j + 1), h = altoDe(bloque) + (va.length ? bloque[0].antes ?? 0 : 0);
    if (y + h <= alto(r.length - 1) + 0.01) {
      va.push(...bloque);
      y += h;
      i = j + 1;
      continue;
    }
    if (va.length) {
      r.push([]);
      y = 0;
      continue;
    }
    for (const f of bloque) {
      const col = r[r.length - 1], hf = f.h + (col.length ? f.antes ?? 0 : 0);
      if (col.length && y + hf > alto(r.length - 1) + 0.01) {
        r.push([f]);
        y = f.h;
      } else {
        col.push(f);
        y += hf;
      }
    }
    i = j + 1;
  }
  return r;
}
function colocar(c, l, x, y, extra = 0) {
  l.forEach((f, i) => {
    if (i) y += (f.antes ?? 0) + (f.aire ? extra : 0);
    f.pinta?.(c, x, y);
    y += f.h;
  });
  return y;
}
function paginar(M) {
  const { w, h, m } = M, cols = M.cols ?? 1, entre = M.entre ?? 24, sep = M.sep ?? 14, alPie = M.pie?.length ? altoDe(M.pie) + sep : 0, r = [];
  const ancho = M.anchoCol * cols + entre * (cols - 1), x0 = (w - ancho) / 2;
  for (const g2 of M.grupos) {
    if (!g2.length) continue;
    const primera = r.length, cabDe = (i) => primera + i ? M.cabSig ?? [] : M.cab, altoCab = (i) => {
      const a = altoDe(cabDe(i));
      return a ? a + sep : 0;
    };
    const libre = (i) => h - m.t - m.b - alPie - altoCab(i), alto = (col2) => libre(Math.floor(col2 / cols));
    if (Math.min(libre(0), libre(1)) < (h - m.t - m.b) * 0.3) return null;
    const col = repartir(g2, alto), n = Math.ceil(col.length / cols);
    for (let i = 0; i < n; i++) {
      let mias = col.slice(i * cols, i * cols + cols);
      if (cols > 1 && i === n - 1) {
        const todo = mias.flat();
        let a = 0, b = libre(i);
        for (let v = 0; v < 12; v++) {
          const z = (a + b) / 2;
          if (repartir(todo, () => z).length <= cols) b = z;
          else a = z;
        }
        mias = repartir(todo, () => b);
      }
      const c = { w, h, m: Math.min(m.l, m.t, m.b), doc: M.doc, textos: [], rayas: [], fotos: [] }, usado = Math.max(...mias.map(altoDe)), sobra = libre(i) - usado;
      const aires = mias[0].filter((f, q) => q && f.aire).length, extra = cols === 1 && n === 1 && aires ? Math.min(M.aire ?? 0, sobra * 0.7 / aires) : 0;
      const dy = n === 1 && M.grupos.length === 1 ? Math.min(M.baja ?? 0, Math.max(0, sobra - extra * aires) * 0.3) : 0;
      const y = m.t + altoCab(i) + dy;
      colocar(c, cabDe(i), x0, m.t + dy);
      mias.forEach((l, q) => colocar(c, l, x0 + q * (M.anchoCol + entre), y, extra));
      if (M.pie?.length) {
        const antes = c.textos.length;
        colocar(c, M.pie, x0, h - m.b - altoDe(M.pie));
        if (r.length) c.textos.slice(antes).forEach((t) => t.k = "");
      }
      r.push(c);
    }
  }
  return r;
}
function mejor(tamanos, f) {
  const l = [...tamanos].sort((a2, b2) => a2 - b2), min = f(l[0]);
  let r = min, a = 0, b = l.length - 1;
  while (a < b) {
    const q = Math.ceil((a + b) / 2), x = f(l[q]);
    if (x.n <= min.n) {
      r = x;
      a = q;
    } else b = q - 1;
  }
  return r;
}

// contenido/motores/documento-con-diseno/componer.ts
var HOJAS = { carta: [612, 792], a4: [595.28, 841.89] };
var COLORES = { negro: ["#1b1b1f", "#f5f5f4"], violeta: ["#5b21b6", "#f6f2fe"], azul: ["#1e3a8a", "#eff4ff"], verde: ["#14532d", "#eef8f1"], rojo: ["#991b1b", "#fdf2f1"], cafe: ["#5b3413", "#fbf5ec"] };
var MINIMOS = { menu: { hoja: [11, 14], media: [11, 13], bolsillo: [9, 11] }, receta: { tarjeta: [9, 11], hoja: [16, 18], historia: [36, 44] }, boletin: [16, 16], reencuentro: [16, 20] };
var MAXIMOS = { menu: { hoja: [18, 22], media: [15, 18], bolsillo: [13, 15] }, receta: { tarjeta: [13, 15], hoja: [20, 24], historia: [52, 60] }, boletin: [16, 18], reencuentro: [18, 22] };
var LIBRE = { arriba: 0.14, abajo: 0.2 };
var CM = 72 / 2.54;
var TARJETA = [15 * CM, 10 * CM];
function conPluma(e, f, usar) {
  const c = lienzo(4, 4);
  try {
    return usar(new Pluma(c.getContext("2d") ?? fallar("no_se_pudo"), e, f));
  } finally {
    soltarLienzo(c);
  }
}
var pasos = (a, b, salto = 1) => {
  const r = [];
  for (let t = a; t <= b + 1e-3; t += salto) r.push(t);
  return r;
};
var par = (l, grande) => l[grande ? 1 : 0];
var raya = (w, h, c, antes = 0) => ({ h, antes, pinta: (k, x, y) => k.rayas.push({ x, y, w, h, c }) });
var rayita = (w, antes) => ({ h: 2, antes, pinta: (k, x, y) => k.rayas.push({ x: x + (w - 44) / 2, y, w: 44, h: 2, c: "color" }) });
var encabezado = (P, k, s, w, t, antes) => [
  ...parrafo(P, k, s, w, { t: t * 1.25, p: 700, c: "color", antes, aire: true, junto: true }),
  { ...raya(w, Math.max(0.8, t * 0.045), "color", t * 0.1), junto: true },
  { h: t * 0.35, junto: true }
];
var LARGO = () => fallar("texto_largo");
function losMenus(d, avisos) {
  const sedes = d.sedes.filter((s) => hayAlgo({ ...s, sin: [] })), una = (s) => {
    const doc = {}, va = (k, v, varias = false) => {
      const x = varias ? limpio(v) : corrido(v);
      if (x) doc[k] = x;
      return x;
    };
    const con2 = (l2) => l2.map(([k, v, n]) => [k, va(k, v, n)]).filter(([, v]) => v);
    return {
      doc,
      arriba: con2([["nombre", d.nombre], ...s ? [["sede", s.nombre], ["direccion", s.direccion]] : []]),
      secciones: d.secciones.map((q) => ({ q, platos: q.platos.filter((p) => corrido(p.nombre) && !s?.sin.includes(p.id)) })).filter((x) => x.platos.length).map(({ q, platos: platos2 }) => ({
        k: `s${q.id}`,
        nombre: va(`s${q.id}`, q.nombre),
        platos: platos2.map((p) => ({ k: `p${p.id}`, nombre: va(`p${p.id}`, p.nombre), precio: va(`p${p.id}.precio`, s?.precios[p.id]?.trim() ? s.precios[p.id] : p.precio), detalle: va(`p${p.id}.detalle`, p.detalle) }))
      })),
      abajo: con2([...s ? [["horario", s.horario], ["telefono", s.telefono]] : [], ["pie", d.pie, true]])
    };
  };
  const platos = d.secciones.flatMap((s) => s.platos);
  d.secciones.filter((s) => corrido(s.nombre) && !s.platos.some((p) => corrido(p.nombre))).forEach((s) => avisos.push({ c: "sede_vacia", v: corrido(s.nombre) }));
  if (platos.some((p) => !corrido(p.nombre) && (corrido(p.precio) || corrido(p.detalle)))) fallar("falta_plato");
  if (!platos.some((p) => corrido(p.nombre))) fallar("vacio");
  if (platos.length > TOPES.platos) fallar("muchos_platos");
  if (sedes.some((s) => !corrido(s.nombre))) fallar("falta_sede");
  if (!sedes.length) {
    const n = platos.filter((p) => corrido(p.nombre) && !corrido(p.precio)).length;
    if (n) avisos.push({ c: "sin_precio", n });
    return [una()];
  }
  const l = sedes.slice(0, TOPES.sedes).map((s) => ({ s, m: una(s) })), con = l.filter((x) => x.m.secciones.length);
  l.filter((x) => !x.m.secciones.length).forEach((x) => avisos.push({ c: "sede_vacia", v: corrido(x.s.nombre) }));
  if (!con.length) fallar("sin_platos");
  const sin = new Set(con.flatMap((x) => x.m.secciones.flatMap((q) => q.platos.filter((p) => !p.precio).map((p) => p.k)))).size;
  if (sin) avisos.push({ c: "sin_precio", n: sin });
  return con.map((x) => x.m);
}
function plato(P, p, w, t, tDetalle, antes) {
  const aire = t * 0.7, pw = p.precio ? P.ancho(p.precio, t, 700) : 0, al = pw > 0 && pw <= w * 0.5, wn = al ? w - pw - aire * 2 : w;
  const L = P.partir(p.nombre, t, 600, wn), r = L.map((s, i) => ({
    h: t * ALTO,
    junto: true,
    ...i ? {} : { antes },
    pinta: (c, x, y) => {
      poner(P, c, p.k, s, x, y, wn, { t, p: 600, rtl: esRtl(p.nombre) });
      if (!al || i < L.length - 1) return;
      const fin = c.textos[c.textos.length - 1], a = Math.max(x, fin.x + fin.w) + t * 0.35, b = x + w - pw - t * 0.35;
      if (b - a > t) c.rayas.push({ x: a, y: y + t * ((ALTO - 1) / 2 + 0.78), w: b - a, h: t * 0.08, c: "linea", puntos: true });
      poner(P, c, p.k + ".precio", p.precio, x, y, w, { t, p: 700, al: "der" });
    }
  }));
  if (pw && !al) r.push(...parrafo(P, p.k + ".precio", p.precio, w, { t, p: 700, al: "der", junto: true }));
  if (p.detalle) r.push(...parrafo(P, p.k + ".detalle", p.detalle, w, { t: tDetalle, c: "gris" }));
  r[r.length - 1] = { ...r[r.length - 1], junto: false };
  return r;
}
function carasMenu(P, u, doc, sale, [W, H], grande) {
  const min = par(MINIMOS.menu[sale], grande), max = par(MAXIMOS.menu[sale], grande), w = sale === "hoja" ? W : sale === "media" ? H / 2 : W / 2, h = sale === "hoja" ? H : sale === "media" ? W : H / 2;
  const l = sale === "hoja" ? 42 : 30, b = sale === "hoja" ? 40 : 30, tope = { hoja: 36, media: 26, bolsillo: 21 }[sale];
  const con = (cols, t) => {
    const todo = w - l * 2, entre = 30, ancho = cols > 1 ? (todo - entre) / 2 : Math.min(todo, 430), cabW = cols > 1 ? todo : ancho, td = Math.max(min, Math.round(t * 0.86 * 2) / 2);
    const cab = u.arriba.flatMap(([k, s], i) => k === "direccion" ? parrafo(P, k, s, cabW, { t: td, c: "gris", al: "centro", antes: 2, junto: true }) : titulo(P, k, s, cabW, i ? Math.max(t * 1.3, tope * 0.6) : tope, t * 1.2, { c: i ? "tinta" : "color", al: "centro", p: i ? 700 : 800 }));
    if (cab.length) cab.push(rayita(cabW, t * 0.5));
    const pie = u.abajo.flatMap(([k, s]) => parrafo(P, k, s, cabW, { t: td, al: "centro" }));
    if (pie.length) pie.unshift({ ...raya(cabW, 0.8, "linea") }, { h: 5 });
    const filas = u.secciones.flatMap((s, i) => [...s.nombre ? encabezado(P, s.k, s.nombre, ancho, t, i ? t * 1.1 : 0) : [], ...s.platos.flatMap((p, j) => plato(P, p, ancho, t, td, j ? t * 0.38 : s.nombre ? 0 : t * 1.1))]);
    const caras = paginar({ w, h, m: { t: b, b, l }, doc, cab, pie, grupos: [filas], cols, anchoCol: ancho, entre, aire: t * 1.6, baja: 60 }) ?? LARGO();
    return { caras, n: caras.length, t };
  };
  const una = mejor(pasos(min, max), (t) => con(1, t));
  if (sale !== "hoja") return una;
  const dos = mejor(pasos(min, max - 2), (t) => con(2, t));
  return dos.n < una.n || dos.n === una.n && dos.t > una.t + 1 ? dos : una;
}
var enLugar = (m, w, h) => {
  const e = Math.min(w / m.w, h / m.h);
  return { w: m.w * e, h: m.h * e };
};
function carasReceta(P, d, sale, [W, H], grande, L, medidas2) {
  const ing = renglones(d.ingredientes), pas = renglones(d.pasos, true), doc = {}, va = (k, v) => {
    if (v) doc[k] = v;
    return v;
  };
  if (!ing.length && !pas.length) fallar("vacio");
  const tit = va("titulo", corrido(d.titulo)), nota = va("nota", limpio(d.nota)), datos = [["porciones", d.porciones, L.porciones], ["tiempo", d.tiempo, L.tiempo]].map(([k, v, n]) => [k, corrido(v) && va(k, `${n}: ${corrido(v)}`)]).filter(([, v]) => v);
  ing.forEach((x, i) => va(`i${i}`, x.s));
  pas.forEach((x, i) => va(`n${i}`, x.s));
  const min = par(MINIMOS.receta[sale], grande), max = par(MAXIMOS.receta[sale], grande), [w, h] = sale === "tarjeta" ? TARJETA : sale === "historia" ? [1080, 1920] : [W, H];
  const m = sale === "tarjeta" ? { t: 17, b: 15, l: 20 } : sale === "historia" ? { t: Math.round(1920 * LIBRE.arriba), b: Math.round(1920 * LIBRE.abajo), l: 84 } : { t: 40, b: 40, l: 46 };
  const todo = w - m.l * 2, tope = { tarjeta: 21, hoja: 36, historia: 92 }[sale];
  const con = (t) => {
    const cab = [], punto = t * 0.24, dx = t * 1.05;
    if (tit) cab.push(...titulo(P, "titulo", tit, todo, tope, t * 1.2, { c: "color" }));
    if (datos.length) {
      const junto = datos.map(([, v]) => v), anchos = junto.map((v) => P.ancho(v, t, 600)), caben = anchos.reduce((a2, b2) => a2 + b2, 0) + (junto.length - 1) * t * 1.6 <= todo;
      if (caben) cab.push({ h: t * ALTO, antes: t * 0.1, pinta: (c, x, y) => {
        let q = x;
        datos.forEach(([k, v], i) => {
          poner(P, c, k, v, q, y, anchos[i], { t, p: 600, c: "gris" });
          q += anchos[i] + t * 1.6;
        });
      } });
      else datos.forEach(([k, v]) => cab.push(...parrafo(P, k, v, todo, { t, p: 600, c: "gris" })));
    }
    if (cab.length) cab.push(raya(todo, sale === "historia" ? 3 : 1, "color", t * 0.3));
    const cabSig = tit ? [...parrafo(P, "", P.partir(tit, t, 700, todo)[0], todo, { t, p: 700, c: "color" }), raya(todo, sale === "historia" ? 2 : 0.8, "linea", t * 0.15)] : [];
    const libre = h - m.t - m.b - altoDe(cab) - 34, dosCol = sale === "tarjeta" && !d.foto && ing.length > 6, entre = 22;
    let wl = todo, foto = [], alta = 0;
    if (d.foto && libre > 0) {
      const f = d.foto, q = medidas2(f), arriba = sale === "historia", z = enLugar(q, todo * (arriba ? 1 : 0.4), Math.min(libre, arriba ? 560 : sale === "hoja" ? 250 : 1e9));
      if (arriba) foto = [{ h: z.h, pinta: (c, x, y) => c.fotos.push({ f, x: x + (todo - z.w) / 2, y, ...z }) }];
      else {
        wl = todo - z.w - t * 1.2;
        alta = z.h;
        foto = [{ h: 0, junto: true, pinta: (c, x, y) => c.fotos.push({ f, x: x + todo - z.w, y, ...z }) }];
      }
    }
    const lado = (l) => {
      const a2 = altoDe(l);
      return alta > a2 ? [...l, { h: alta - a2 }] : l;
    };
    const sub = (k, s, ww) => parrafo(P, k, s, ww, { t, p: 700, antes: t * 0.5, junto: true });
    const wi = dosCol ? (todo - entre) / 2 : wl, A = ing.length ? [...encabezado(P, "", L.ingredientes, wi, t, t), ...ing.flatMap((x, i) => {
      if (x.sub) return sub(`i${i}`, x.s, wi);
      const l = parrafo(P, `i${i}`, x.s, wi, { t, dx, antes: t * 0.14 }), pinta2 = l[0].pinta;
      l[0].pinta = (c, X, y) => {
        c.rayas.push({ x: X + t * 0.22, y: y + t * (ALTO / 2) - punto / 2 + t * 0.06, w: punto, h: punto, c: "color", redonda: true });
        pinta2?.(c, X, y);
      };
      return l;
    })] : [];
    let n = 0;
    const wp = ing.length ? todo : wl, cuantos = pas.filter((x) => !x.sub).length, num = P.ancho(`${cuantos}.`, t, 700) + t * 0.45, B = pas.length ? [...encabezado(P, "", L.preparacion, wp, t, t * 1.1), ...pas.flatMap((x, i) => {
      if (x.sub) return sub(`n${i}`, x.s, wp);
      const s = `${++n}.`, l = parrafo(P, `n${i}`, x.s, wp, { t, dx: num, antes: t * 0.34 }), pinta2 = l[0].pinta;
      l[0].pinta = (c, X, y) => {
        poner(P, c, "", s, X, y, num, { t, p: 700, c: "color" });
        pinta2?.(c, X, y);
      };
      return l;
    })] : [];
    const N = nota ? [...parrafo(P, "", L.nota, todo, { t, p: 700, c: "color", antes: t * 0.9, junto: true }), ...parrafo(P, "nota", nota, todo, { t })] : [];
    const primero = (ing.length ? A : B)[0];
    if (alta) {
      primero.antes = 0;
      primero.aire = false;
    }
    const a = ing.length ? lado(A) : A, b = ing.length ? B : lado(B);
    const grupos = sale === "tarjeta" && ing.length && pas.length ? [[...foto, ...a], [...b, ...N]] : [[...foto, ...a, ...b, ...N]];
    const uno = (g2, cols, arr, ww) => paginar({ w, h, m, doc: 0, cab: arr, cabSig, grupos: g2, cols, anchoCol: ww, entre, sep: sale === "historia" ? 34 : 14, aire: t * 1.2, baja: sale === "historia" ? 200 : 0 }) ?? LARGO();
    const caras = dosCol ? [...uno([pas.length ? grupos[0] : [...A]], 2, cab, wi), ...pas.length ? uno([grupos[1]], 1, cabSig, todo) : N.length ? uno([N], 1, cabSig, todo) : []] : uno(grupos, 1, cab, todo);
    return { caras, n: caras.length, t };
  };
  return { ...mejor(pasos(min, max, sale === "historia" ? 2 : 1), con), doc };
}
function caraBoletin(P, d, [w, h], t, altoFoto, L, medidas2) {
  const m = { t: 34, b: 32, l: 38 }, todo = w - m.l * 2, doc = {}, va = (k, v) => {
    if (v) doc[k] = v;
    return v;
  };
  const nombre = va("nombre", corrido(d.nombre)), fecha = va("fecha", corrido(d.fecha)), cab = [];
  if (nombre) cab.push(...titulo(P, "nombre", nombre, todo, 38, t * 1.25, { c: "color", al: "centro" }));
  if (fecha) cab.push(...parrafo(P, "fecha", fecha, todo, { t, p: 600, al: "centro" }));
  if (cab.length) cab.push(raya(todo, 2, "color", 4));
  const filas = [];
  d.noticias.filter((x) => hayAlgo(x)).forEach((x, i) => {
    const tit = va(`t${i}`, corrido(x.titulo)), texto = va(`x${i}`, limpio(x.texto)), quien = corrido(x.quien) && va(`q${i}`, rellenar(L.cuenta, { NOMBRE: corrido(x.quien) }));
    const z = x.foto ? enLugar(medidas2(x.foto), todo * 0.44, altoFoto) : null, angosto = z ? todo - z.w - 14 : todo, l = [];
    let y = 0;
    const suma = (k, s, tt, p, c) => {
      const y0 = y, g2 = parrafo(P, k, s, todo, { t: tt, p, c, anchoDe: (j) => z && y0 + j * tt * ALTO < z.h + 9 ? angosto : todo });
      g2.forEach((f) => {
        f.junto = true;
      });
      l.push(...g2);
      y += altoDe(g2);
    };
    if (tit) suma(`t${i}`, tit, t * 1.25, 700, "tinta");
    if (texto) suma(`x${i}`, texto, t, 400, "tinta");
    if (quien) suma(`q${i}`, quien, t, 600, "gris");
    if (z && y < z.h + 3) l.push({ h: z.h + 3 - y });
    if (!l.length) return;
    const pinta2 = l[0].pinta;
    l[0] = { ...l[0], antes: t * 0.8, aire: true, pinta: (c, X, Y) => {
      if (z && x.foto) c.fotos.push({ f: x.foto, x: X + todo - z.w, y: Y + 3, ...z });
      pinta2?.(c, X, Y);
    } };
    l[l.length - 1] = { ...l[l.length - 1], junto: false };
    filas.push(...l);
  });
  const fechas = d.fechas.filter((x) => hayAlgo(x)).map((x, i) => ({ i, dia: va(`d${i}`, corrido(x.dia)), que: va(`f${i}`, corrido(x.que)) }));
  if (fechas.length) {
    filas.push(...encabezado(P, "", L.fechas, todo, t, t * 0.9));
    const col = Math.min(todo * 0.42, Math.max(...fechas.map((x) => P.ancho(x.dia, t, 700)))), dx = col ? col + t * 0.8 : 0;
    fechas.forEach((x) => filas.push(...enDos(parrafo(P, `d${x.i}`, x.dia, col || 1, { t, p: 700, c: "color" }), parrafo(P, `f${x.i}`, x.que, todo, { t, dx }), t, t * 0.1)));
  }
  const saludo = va("saludo", limpio(d.saludo));
  if (saludo) filas.push(...parrafo(P, "saludo", saludo, todo, { t, p: 600, c: "color", al: "centro", antes: t * 0.8, aire: true }));
  if (!filas.length) fallar("vacio");
  const caras = paginar({ w, h, m, doc: 0, cab, grupos: [filas], anchoCol: todo, aire: 26, baja: 30 }) ?? LARGO();
  return { caras, doc };
}
function enDos(a, b, t, antes, extra = {}) {
  const n = Math.max(a.length, b.length), r = [];
  for (let i = 0; i < n; i++) r.push({ h: Math.max(a[i]?.h ?? 0, b[i]?.h ?? 0), antes: Math.max(i ? 0 : antes, b[i]?.antes ?? 0), ...i ? {} : extra, junto: i < n - 1 && (n <= 7 || !!b[i]?.junto || !!a[i]?.junto), pinta: (c, x, y) => {
    a[i]?.pinta?.(c, x, y);
    b[i]?.pinta?.(c, x, y);
  } });
  return r.length ? r : [{ h: t * 0.2 }];
}
var ALTOS = [250, 210, 175, 145, 120, 95, 75];
function boletin(P, d, hoja, grande, L, medidas2) {
  const fotos = d.noticias.some((x) => x.foto);
  for (let t = par(MAXIMOS.boletin, grande); t >= MINIMOS.boletin[0]; t--) for (const a of fotos ? ALTOS : [0]) {
    const r = caraBoletin(P, d, hoja, t, a, L, medidas2);
    if (r.caras.length === 1) return { ...r, t };
  }
  return null;
}
function sobrante(o, medidas2) {
  return conPluma(300 / 72, o.estilo.letra, (P) => {
    const hoja = HOJAS[o.estilo.hoja], cabe2 = (d2) => {
      try {
        return caraBoletin(P, d2, hoja, MINIMOS.boletin[0], ALTOS[ALTOS.length - 1], o.letreros, medidas2).caras.length === 1;
      } catch (e) {
        return e.message === "vacio";
      }
    };
    const d = o.datos, l = d.noticias.map((x) => limpio(x.texto).split(/\s+/).filter(Boolean)), total = l.reduce((a2, x) => a2 + x.length, 0);
    const sin = (k) => {
      const n = l.map((x) => x.length);
      for (let i = 0; i < k; i++) n[n.indexOf(Math.max(...n))]--;
      return { ...d, noticias: d.noticias.map((x, i) => ({ ...x, texto: l[i].slice(0, n[i]).join(" ") })) };
    };
    const fotos = d.noticias.some((x) => x.foto), sinFotos = fotos && cabe2({ ...d, noticias: d.noticias.map((x) => ({ ...x, foto: null })) });
    if (!total || !cabe2(sin(total))) return { palabras: 0, ni: true, sinFotos };
    let a = 0, b = total;
    while (b - a > 1) {
      const q = a + b >> 1;
      if (cabe2(sin(q))) b = q;
      else a = q;
    }
    return { palabras: b, ni: false, sinFotos };
  });
}
function carasReencuentro(P, d, inv, doc, [w, h], grande, L) {
  const docu = {}, va = (k, v) => {
    if (v) docu[k] = v;
    return v;
  }, m = { t: 36, b: 34, l: 40 }, todo = w - m.l * 2;
  const nombre = va("nombre", corrido(d.nombre)), quien = inv ? va("quien", rellenar(L.para, { NOMBRE: corrido(inv.nombre) })) : "";
  const suyo = inv ? [["recoge", inv.recoge, L.recoge], ["hora", inv.hora, L.hora], ["donde", inv.donde, L.donde], ["tel", inv.telefono, L.suTelefono]].map(([k, v, n]) => ({ k, n, v: va("inv." + k, corrido(v)) })).filter((x) => x.v) : [];
  const personas = d.personas.filter((p) => hayAlgo(p)).map((p, i) => ({ i, nombre: va(`a${i}`, corrido(p.nombre)), tel: va(`a${i}.tel`, corrido(p.telefono)) }));
  const dias = d.dias.map((q, i) => ({ i, dia: corrido(q.dia), horas: enOrden(q.horas.filter((x) => hayAlgo(x))) })).filter((q) => q.dia || q.horas.length).map((q) => ({ ...q, dia: va(`d${q.i}`, q.dia), horas: q.horas.map((x, j) => ({ k: `d${q.i}.${j}`, hora: va(`d${q.i}.${j}.hora`, corrido(x.hora)), que: va(`d${q.i}.${j}.que`, corrido(x.que)), lugar: va(`d${q.i}.${j}.lugar`, corrido(x.lugar)), llegar: va(`d${q.i}.${j}.llegar`, limpio(x.llegar)) })) }));
  const llevar = renglones(d.llevar);
  llevar.forEach((x, i) => va(`l${i}`, x.s));
  if (!dias.length && !personas.length && !llevar.length) fallar("vacio");
  const min = par(MINIMOS.reencuentro, grande), max = par(MAXIMOS.reencuentro, grande);
  const con = (t) => {
    const tel = (k, s, ww, x0, al) => {
      let q = t * 1.35;
      while (q > min && P.ancho(s, q, 800) > ww) q -= 0.5;
      q = Math.max(q, min);
      if (P.ancho(s, q, 800) > ww) LARGO();
      return { h: q * ALTO, pinta: (c, x, y) => poner(P, c, k, s, x + x0, y, ww, { t: q, p: 800, al }) };
    };
    const cab = nombre ? [...titulo(P, "nombre", nombre, todo, quien ? 26 : 34, t * 1.15, { c: "color" })] : [];
    if (quien) cab.push(...titulo(P, "quien", quien, todo, 32, t * 1.15, { c: "tinta" }));
    if (cab.length) cab.push(raya(todo, 2, "color", 3));
    const chico = [quien, nombre].filter(Boolean).join(" \xB7 "), cabSig = chico ? [...parrafo(P, "", P.partir(chico, t, 700, todo)[0], todo, { t, p: 700, c: "color" }), raya(todo, 0.8, "linea", 2)] : [];
    const f = [];
    if (suyo.length) {
      const col = Math.min(todo * 0.4, Math.max(...suyo.map((x) => P.ancho(x.n, t, 400)))), dx = col + t * 0.8;
      suyo.forEach((x) => f.push(...enDos(parrafo(P, "", x.n, col, { t, c: "gris" }), x.k === "tel" ? [tel("inv.tel", x.v, todo - dx, dx, "izq")] : parrafo(P, "inv." + x.k, x.v, todo, { t: t * 1.1, p: 700, dx }), t, t * 0.1)));
    }
    if (personas.length) {
      f.push(...encabezado(P, "", L.llamar, todo, t, t * 0.9));
      personas.forEach((p) => {
        const a = p.nombre ? P.ancho(p.nombre, t, 600) : 0, at = p.tel ? P.ancho(p.tel, t * 1.35, 800) : 0;
        if (a && at && a + at + t <= todo) {
          const q = tel(`a${p.i}.tel`, p.tel, at + 1, todo - at - 1, "der");
          f.push({ h: q.h, antes: t * 0.1, pinta: (c, x, y) => {
            poner(P, c, `a${p.i}`, p.nombre, x, y + t * 0.24, a, { t, p: 600 });
            q.pinta?.(c, x, y);
          } });
          return;
        }
        if (p.nombre) f.push(...parrafo(P, `a${p.i}`, p.nombre, todo, { t, p: 600, antes: t * 0.2, junto: !!p.tel }));
        if (p.tel) f.push(tel(`a${p.i}.tel`, p.tel, todo, 0, "izq"));
      });
    }
    dias.forEach((q) => {
      if (q.dia) f.push(...encabezado(P, `d${q.i}`, q.dia, todo, t, t * 0.9));
      const col = Math.min(todo * 0.3, Math.max(0, ...q.horas.map((x) => P.ancho(x.hora, t, 700)))), dx = col ? col + t * 0.8 : 0;
      q.horas.forEach((x, j) => {
        const b = [...x.que ? parrafo(P, x.k + ".que", x.que, todo, { t, p: 700, dx, junto: !!(x.lugar || x.llegar) }) : [], ...x.lugar ? parrafo(P, x.k + ".lugar", x.lugar, todo, { t, dx, junto: !!x.llegar }) : [], ...x.llegar ? parrafo(P, x.k + ".llegar", x.llegar, todo, { t, dx, c: "gris" }) : []];
        f.push(...enDos(x.hora ? parrafo(P, x.k + ".hora", x.hora, col, { t, p: 700, c: "color" }) : [], b, t, j || !q.dia ? t * 0.5 : 0));
      });
    });
    if (llevar.length) {
      f.push(...encabezado(P, "", L.llevar, todo, t, t * 0.9));
      llevar.forEach((x, i) => {
        const l = parrafo(P, `l${i}`, x.s, todo, { t, dx: x.sub ? 0 : t, p: x.sub ? 700 : 400, antes: t * 0.05, junto: x.sub }), pinta2 = l[0].pinta;
        if (!x.sub) l[0].pinta = (c, X, y) => {
          c.rayas.push({ x: X + t * 0.2, y: y + t * 0.58, w: t * 0.24, h: t * 0.24, c: "color", redonda: true });
          pinta2?.(c, X, y);
        };
        f.push(...l);
      });
    }
    const caras = paginar({ w, h, m, doc, cab, cabSig, grupos: [f], anchoCol: todo, aire: t, baja: 20 }) ?? LARGO();
    return { caras, n: caras.length, t };
  };
  return { ...mejor(pasos(min, max), con), doc: docu };
}
function dorso(P, de, s, t) {
  const c = { ...de, textos: [], rayas: [], fotos: [] }, w = c.w - 80, l = titulo(P, "", s, w, 30, t, { c: "color", al: "centro" });
  colocar(c, l, 40, (c.h - altoDe(l)) / 2);
  return c;
}
var corte = (x, y, w, h) => ({ x: w < h ? x - w / 2 : x, y: h < w ? y - h / 2 : y, w, h, c: "linea" });
function imponer(caras, sale, [W, H]) {
  const g2 = 0.6, L = 13, M = MARGEN;
  if (sale === "bolsillo") {
    const cortes = [corte(W / 2, M, g2, L), corte(W / 2, H - M - L, g2, L), corte(M, H / 2, L, g2), corte(W - M - L, H / 2, L, g2), corte(W / 2, H / 2 - L / 2, g2, L), corte(W / 2 - L / 2, H / 2, L, g2)];
    return { w: W, h: H, copias: 4, hojas: caras.map((c) => ({ puestos: [[0, 0], [W / 2, 0], [0, H / 2], [W / 2, H / 2]].map(([x, y]) => ({ c, x, y })), cortes })) };
  }
  if (sale === "media") return { w: H, h: W, copias: 2, hojas: caras.map((c) => ({ puestos: [{ c, x: 0, y: 0 }, { c, x: H / 2, y: 0 }], cortes: [corte(H / 2, M, g2, L), corte(H / 2, W - M - L, g2, L)] })) };
  if (sale === "tarjeta") {
    const [w, h] = TARJETA, x = (W - w) / 2, sep = 30, y0 = (H - h * 2 - sep) / 2, ys = [y0, y0 + h + sep];
    const cortes = ys.flatMap((y) => [y, y + h].flatMap((yy) => [corte(x - 4 - L, yy, L, g2), corte(x + w + 4, yy, L, g2)]).concat([x, x + w].flatMap((xx) => [corte(xx, y - 3 - 10, g2, 10), corte(xx, y + h + 3, g2, 10)])));
    return { w: W, h: H, copias: 2, hojas: caras.map((c) => ({ puestos: ys.map((y) => ({ c, x, y })), cortes })) };
  }
  return { w: caras[0].w, h: caras[0].h, copias: 1, hojas: caras.map((c) => ({ puestos: [{ c, x: 0, y: 0 }], cortes: [] })) };
}
function componer(o, medidas2) {
  const { estilo } = o, hoja = HOJAS[estilo.hoja] ?? fallar("opcion_mala"), historia = o.accion === "receta" && estilo.sale === "historia", e = historia ? 1 : 300 / 72, avisos = [];
  return conPluma(e, estilo.letra, (P) => {
    let grupos, minimo, sale = "hoja";
    if (o.accion === "menu") {
      const d = o.datos, s = sale = estilo.sale === "media" || estilo.sale === "bolsillo" ? estilo.sale : "hoja";
      minimo = par(MINIMOS.menu[s], estilo.grande);
      grupos = losMenus(d, avisos).map((u, i) => {
        const r2 = carasMenu(P, u, i, s, hoja, estilo.grande);
        return { ...r2, doc: u.doc, nombre: [u.doc.nombre, u.doc.sede].filter(Boolean).join(" \xB7 ") };
      });
    } else if (o.accion === "receta") {
      const s = sale = estilo.sale === "hoja" || estilo.sale === "historia" ? estilo.sale : "tarjeta";
      minimo = par(MINIMOS.receta[s], estilo.grande);
      grupos = [{ ...carasReceta(P, o.datos, s, hoja, estilo.grande, o.letreros, medidas2), nombre: "" }];
    } else if (o.accion === "boletin") {
      minimo = MINIMOS.boletin[0];
      const r2 = boletin(P, o.datos, hoja, estilo.grande, o.letreros, medidas2) ?? fallar("no_cabe");
      if (estilo.grande && r2.t < MAXIMOS.boletin[1]) avisos.push({ c: "letra_bajo", n: r2.t });
      grupos = [{ ...r2, nombre: "" }];
    } else {
      const d = o.datos, inv = d.invitados.filter((x) => hayAlgo(x)).slice(0, TOPES.invitados);
      minimo = par(MINIMOS.reencuentro, estilo.grande);
      if (inv.some((x) => !corrido(x.nombre))) fallar("falta_invitado");
      grupos = (inv.length ? inv : [null]).map((x, i) => {
        const r2 = carasReencuentro(P, d, x, i, hoja, estilo.grande, o.letreros);
        return { ...r2, nombre: [r2.doc.quien, r2.doc.nombre].filter(Boolean).join(" \xB7 ") };
      });
      [...d.personas, ...inv].forEach((x) => {
        const n = cifras(x.telefono);
        if (n > 3 && n < 7) avisos.push({ c: "telefono_corto", v: corrido(x.nombre) || corrido(x.telefono) });
      });
    }
    const porDoc = Math.max(...grupos.map((g2) => g2.caras.length)), tam = Math.min(...grupos.map((g2) => g2.t));
    const caras = grupos.flatMap((g2) => grupos.length > 1 && porDoc > 1 && g2.caras.length % 2 && g2.nombre ? [...g2.caras, dorso(P, g2.caras[0], g2.nombre, minimo)] : g2.caras);
    if (caras.length > TOPES.hojas) fallar("muchas_hojas");
    if (porDoc > 2 && (sale === "media" || sale === "bolsillo" || sale === "tarjeta") && !historia) avisos.push({ c: "muchas_caras", n: porDoc });
    if (historia && caras.length > 1) caras.forEach((c, i) => poner(P, c, "", `${i + 1}/${caras.length}`, c.m, 1920 * LIBRE.arriba - minimo * 1.6, 1080 - c.m * 2, { t: minimo, p: 700, c: "gris", al: "der" }));
    const r = imponer(caras, historia ? "historia" : sale, hoja);
    return { tipo: historia ? "jpg" : "pdf", w: r.w, h: r.h, e, estilo, hojas: r.hojas, caras, docs: grupos.map((g2) => g2.doc), tam, minimo, porDoc, voltear: porDoc > 1 && !historia ? sale === "media" ? "corto" : "largo" : null, copias: r.copias, conFoto: caras.some((c) => c.fotos.length), avisos };
  });
}

// contenido/motores/documento-con-diseno/comprobar.ts
var sinEspacios = (s) => s.replace(/\s+/g, "");
function revisarPlan(plan) {
  const mal = [], orilla = plan.tipo === "jpg" ? 60 : Math.min(MARGEN, ...plan.caras.map((c) => c.m));
  plan.docs.forEach((doc, i) => {
    const dicho = {};
    plan.caras.filter((c) => c.doc === i).forEach((c) => c.textos.forEach((t) => {
      if (t.k) dicho[t.k] = (dicho[t.k] ?? "") + t.s;
    }));
    for (const k of /* @__PURE__ */ new Set([...Object.keys(doc), ...Object.keys(dicho)])) if (sinEspacios(doc[k] ?? "") !== sinEspacios(dicho[k] ?? "")) mal.push(`falta o cambia ${i}:${k}`);
  });
  plan.caras.forEach((c, i) => {
    const l = [...c.textos.map((t) => ({ x: t.x, y: t.y - t.t * 0.8, w: t.w, h: t.t })), ...c.fotos];
    c.textos.forEach((t) => {
      if (t.t < plan.minimo - 0.01) mal.push(`letra de ${t.t} en la cara ${i}`);
    });
    l.forEach((a, j) => {
      if (a.x < orilla - 0.5 || a.y < orilla - 0.5 || a.x + a.w > c.w - orilla + 0.5 || a.y + a.h > c.h - orilla + 0.5) mal.push(`se sale en la cara ${i}`);
      for (let k = j + 1; k < l.length; k++) {
        const b = l[k];
        if (a.x + 0.3 < b.x + b.w && b.x + 0.3 < a.x + a.w && a.y + 0.3 < b.y + b.h && b.y + 0.3 < a.y + a.h) {
          mal.push(`se pisan en la cara ${i}`);
          break;
        }
      }
    });
    if (!c.textos.length) mal.push(`cara ${i} vac\xEDa`);
  });
  if (plan.tipo === "pdf") plan.hojas.forEach((h, i) => h.puestos.forEach(({ c, x, y }) => c.textos.forEach((t) => {
    if (x + t.x < MARGEN - 0.5 || x + t.x + t.w > plan.w - MARGEN + 0.5 || y + t.y - t.t * 0.8 < MARGEN - 0.5 || y + t.y + t.t * 0.2 > plan.h - MARGEN + 0.5) mal.push(`fuera de lo que imprime, hoja ${i}`);
  })));
  return [...new Set(mal)];
}
var TABLA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function trozo(tipo, datos) {
  const r = new Uint8Array(datos.length + 12), v = new DataView(r.buffer);
  v.setUint32(0, datos.length);
  for (let i = 0; i < 4; i++) r[4 + i] = tipo.charCodeAt(i);
  r.set(datos, 8);
  let c = 4294967295;
  for (let i = 4; i < r.length - 4; i++) c = TABLA[(c ^ r[i]) & 255] ^ c >>> 8;
  v.setUint32(r.length - 4, (c ^ 4294967295) >>> 0);
  return r;
}
function png(w, h, canales, datos) {
  const c = new Uint8Array(13), v = new DataView(c.buffer);
  v.setUint32(0, w);
  v.setUint32(4, h);
  c[8] = 8;
  c[9] = canales === 1 ? 0 : 2;
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", c), trozo("IDAT", datos), trozo("IEND", new Uint8Array(0))], { type: "image/png" });
}
async function conTinta(b, plan, hoja) {
  const u = URL.createObjectURL(b), k = plan.tipo === "jpg" ? 0.5 : 1;
  let c = null;
  try {
    const img = await abrirImagen(u);
    if (img.naturalWidth !== Math.round(plan.w * plan.e) || img.naturalHeight !== Math.round(plan.h * plan.e)) return false;
    c = lz(plan.w * k, plan.h * k);
    const x = cx(c, { willReadFrequently: true, alpha: false }), W = c.width, H = c.height;
    x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, fondo = Math.min(d[0], d[1], d[2]);
    const hay = (X, Y, w, h) => {
      for (let j = Math.max(0, Math.floor(Y)); j < Math.min(H, Math.ceil(Y + h)); j++) for (let i = Math.max(0, Math.floor(X)); i < Math.min(W, Math.ceil(X + w)); i++) {
        const q = (j * W + i) * 4;
        if (Math.min(d[q], d[q + 1], d[q + 2]) < fondo - 24) return true;
      }
      return false;
    };
    return hoja.puestos.every(({ c: cara, x: dx, y: dy }) => cara.textos.every((t) => !/[\p{L}\p{N}]/u.test(t.s) || hay((dx + t.x) * k, (dy + t.y - t.t * 0.8) * k, t.w * k, t.t * k)));
  } catch {
    return false;
  } finally {
    suelta(c);
    URL.revokeObjectURL(u);
  }
}
async function revisarArchivos(archivos, plan) {
  if (plan.tipo === "jpg") {
    if (archivos.length !== plan.hojas.length) return false;
    for (const [i, h] of plan.hojas.entries()) if (!await conTinta(archivos[i], plan, h)) return false;
    return true;
  }
  try {
    const { PDFName, PDFDict, PDFRawStream, PDFNumber } = await cargarPdfLib(), d = await abrir2(archivos[0]);
    if (archivos.length !== 1 || d.getPageCount() !== plan.hojas.length) return false;
    for (const [i, h] of plan.hojas.entries()) {
      const p = d.getPage(i), { width, height } = p.getSize();
      if (Math.abs(width - plan.w) > 0.02 || Math.abs(height - plan.h) > 0.02) return false;
      const s = p.node.Resources()?.lookup(PDFName.of("XObject"), PDFDict).lookup(PDFName.of("Hoja"));
      if (!(s instanceof PDFRawStream)) return false;
      const n = (k) => s.dict.lookup(PDFName.of(k), PDFNumber).asNumber(), jpg = s.dict.lookup(PDFName.of("Filter")) === PDFName.of("DCTDecode"), gris = s.dict.lookup(PDFName.of("ColorSpace")) === PDFName.of("DeviceGray");
      if (!await conTinta(jpg ? new Blob([s.contents], { type: "image/jpeg" }) : png(n("Width"), n("Height"), gris ? 1 : 3, s.contents), plan, h)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

// contenido/motores/documento-con-diseno/pintar.ts
import { zlibSync } from "fflate";
var TINTAS = { tinta: "#1b1b1f", gris: "#4a4a52", linea: "#a3a3ad" };
function rayar(x, r, color) {
  x.fillStyle = r.c === "color" ? color : TINTAS[r.c];
  if (r.puntos) {
    const d = r.h, paso = d * 3.4;
    for (let q = r.x + (r.w - d) % paso; q <= r.x + r.w - d; q += paso) {
      x.beginPath();
      x.arc(q + d / 2, r.y, d / 2, 0, 7);
      x.fill();
    }
    return;
  }
  if (r.redonda) {
    x.beginPath();
    x.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, 7);
    x.fill();
    return;
  }
  x.fillRect(r.x, r.y, r.w, r.h);
}
function pintarHoja(x, plan, hoja, foto) {
  const [color, claro] = COLORES[plan.estilo.color] ?? COLORES.negro, e = plan.e;
  x.fillStyle = plan.tipo === "jpg" ? claro : "#ffffff";
  x.fillRect(0, 0, plan.w, plan.h);
  hoja.cortes.forEach((r) => rayar(x, r, color));
  for (const { c, x: dx, y: dy } of hoja.puestos) {
    x.save();
    x.translate(dx, dy);
    c.rayas.forEach((r) => rayar(x, r, color));
    for (const f of c.fotos) {
      const a = foto(f.f);
      if (a) {
        x.fillStyle = "#ffffff";
        x.fillRect(f.x, f.y, f.w, f.h);
        x.drawImage(a.img, f.x, f.y, f.w, f.h);
      }
    }
    x.scale(1 / e, 1 / e);
    x.textBaseline = "alphabetic";
    x.textAlign = "left";
    for (const t of c.textos) {
      x.font = fuente(t.t, t.p, e, plan.estilo.letra);
      x.fillStyle = t.c === "color" ? color : TINTAS[t.c];
      x.direction = t.rtl ? "rtl" : "ltr";
      x.fillText(t.s, t.x * e, t.y * e);
    }
    x.restore();
  }
}
var abrirFotos = async (fotos) => {
  for (const f of fotos) if (f) {
    if (!f.size) fallar("danado");
    await miniDe(f);
  }
};
async function dibujar(plan, hoja, usar) {
  const fotos = /* @__PURE__ */ new Map(), W = Math.round(plan.w * plan.e), H = Math.round(plan.h * plan.e);
  let c = null;
  try {
    for (const { c: cara } of hoja.puestos) for (const f of cara.fotos) if (!fotos.has(f.f)) fotos.set(f.f, await abrirReducida(f.f, Math.max(8, Math.ceil(Math.max(f.w, f.h) * plan.e))));
    c = lz(W, H);
    const x = cx(c, { alpha: false });
    if (!pinta(x, W, H)) fallar("imagen_grande");
    x.scale(W / plan.w, H / plan.h);
    pintarHoja(x, plan, hoja, (f) => fotos.get(f) ?? null);
    return await usar(c);
  } finally {
    suelta(c, ...[...fotos.values()].map((f) => f.img));
  }
}
var FIRMA = [137, 80, 78, 71, 13, 10, 26, 10];
function crudoDePng(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (FIRMA.some((x, i) => b[i] !== x)) return null;
  const w = v.getUint32(16), h = v.getUint32(20), canales = { 0: 1, 2: 3 }[b[25]];
  if (b[24] !== 8 || !canales || b[28]) return null;
  const partes = [];
  for (let p = 8; p + 12 <= b.length; ) {
    const n = v.getUint32(p), tipo = String.fromCharCode(...b.subarray(p + 4, p + 8));
    if (tipo === "IDAT") partes.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const datos = new Uint8Array(partes.reduce((a, x) => a + x.length, 0));
  let q = 0;
  for (const x of partes) {
    datos.set(x, q);
    q += x.length;
  }
  return q ? { w, h, datos, canales } : null;
}
function crudoDeLienzo(c) {
  const x = c.getContext("2d"), w = c.width, h = c.height, fila = w * 3 + 1, r = new Uint8Array(fila * h);
  for (let y = 0; y < h; y += 128) {
    const n = Math.min(128, h - y), d = x.getImageData(0, y, w, n).data;
    for (let j = 0; j < n; j++) for (let i = 0, a = j * w * 4, q = (y + j) * fila + 1; i < w; i++, a += 4) {
      r[q++] = d[a];
      r[q++] = d[a + 1];
      r[q++] = d[a + 2];
    }
  }
  return { w, h, datos: zlibSync(r, { level: 4 }), canales: 3 };
}
async function crudo(c) {
  return crudoDePng(new Uint8Array(await (await aBlob(c, "image/png")).arrayBuffer())) ?? crudoDeLienzo(c);
}
async function hacer(plan, titulo2, avance) {
  const n = plan.hojas.length;
  if (plan.tipo === "jpg") {
    const r = [];
    for (const [i, h] of plan.hojas.entries()) {
      r.push(await dibujar(plan, h, (c) => aBlob(c, "image/jpeg", 0.93)));
      avance?.((i + 1) / n);
    }
    return r;
  }
  const L = await cargarPdfLib(), d = await L.PDFDocument.create();
  if (titulo2) d.setTitle(titulo2);
  for (const [i, h] of plan.hojas.entries()) {
    const p = d.addPage([plan.w, plan.h]), foto = h.puestos.some((q) => q.c.fotos.length);
    await dibujar(plan, h, async (c) => {
      let ref;
      if (foto) {
        const im = await d.embedJpg(await (await aBlob(c, "image/jpeg", 0.93)).arrayBuffer());
        await im.embed();
        ref = im.ref;
      } else {
        const z = await crudo(c);
        ref = d.context.register(d.context.stream(z.datos, { Type: "XObject", Subtype: "Image", Width: z.w, Height: z.h, ColorSpace: z.canales === 1 ? "DeviceGray" : "DeviceRGB", BitsPerComponent: 8, Filter: "FlateDecode", DecodeParms: { Predictor: 15, Colors: z.canales, BitsPerComponent: 8, Columns: z.w } }));
      }
      p.node.setXObject(L.PDFName.of("Hoja"), ref);
      p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(plan.w, 0, 0, plan.h, 0, 0), L.drawObject("Hoja"), L.popGraphicsState());
    });
    avance?.((i + 1) / n);
  }
  return [await guardarPdf(d)];
}

// contenido/motores/documento-con-diseno/leer.ts
var MONEDA = "(?:(?:US|MX|RD|AR|CO|CL|R|C|B/?|S/?)?\\.?\\$|[\u20AC\xA3\xA5\u20A1\u20B2\u20B1\u20B9]|S/\\.?|B/\\.?|Bs\\.?|Gs\\.?|USD|COP|MXN|EUR|PEN|CLP|ARS|Q(?=\\d))";
var CIFRA = "(?:\\d{1,3}(?:[ \\u00a0\\u202f]000)+|\\d+(?:[.,'\u2019]\\d+)*)";
var DETRAS = "(?:\\s?(?:\u20AC|\\$|\xA3|USD|COP|MXN|EUR|PEN|CLP|ARS|pesos|soles|euros|d[o\xF3]lares|dollars|Bs|k|mil))?(?:,-|\\.-|/-)?(?:\\s?(?:c/u|ea\\.?))?";
var UNO = `(?:${MONEDA}\\s?\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+(?![\\d.,])|(?:${MONEDA}\\s?)?${CIFRA})${DETRAS}`;
var AL_FINAL = new RegExp(`(^|[\\s.\u2026\xB7_:|)\\]*-])(${UNO}(?:\\s?/\\s?${UNO})*)$`, "i");
var SOLO = new RegExp(`^${UNO}(?:\\s?/\\s?${UNO})*$`, "i");
var CON_MONEDA = new RegExp(`${MONEDA}\\s?\\d|\\d\\s?(?:\u20AC|\\$|\xA3|USD|COP|MXN|EUR|pesos|soles|euros)`, "i");
var sinRelleno = (s) => s.replace(/(?:\s*(?:\.{2,}|…|_{2,}|[-–—=:|·→➜➡])\s*|[.…·_ ]{3,}|\s)+$/u, "").trim();
function esPrecio(s) {
  const t = s.trim();
  return SOLO.test(t) && !fraccion(t) && !telefono(t);
}
var fraccion = (s) => /^\d\s?\/\s?\d{1,2}$/.test(s);
var telefono = (s) => s.includes("/") ? s.split("/").some(telefono) : !CON_MONEDA.test(s) && !/^\d{1,3}(?:[.,' \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?$/.test(s) && s.replace(/\D/g, "").length >= 7;
var conForma = (s) => CON_MONEDA.test(s) || /\d[.,'’ \u00a0\u202f]\d{3}(?!\d)|\d[.,]\d{2}$/.test(s);
var RANGO = new RegExp(`(^|[\\s.\u2026\xB7_:|)\\]*-])(${UNO})\\s?[-\u2013]\\s?$`, "i");
function partirPrecio(renglon) {
  const s = renglon.trim(), no = { nombre: s, precio: "" }, m = AL_FINAL.exec(s);
  if (!m) return no;
  const precio = m[2], antes = s.slice(0, m.index + m[1].length), cola = /[\d\s().+-]*$/.exec(antes)?.[0] ?? "";
  if (fraccion(precio) || /\d[:/]$/.test(antes)) return no;
  const r = /\d\s?[-–]\s?$/.test(antes) ? RANGO.exec(antes) : null;
  if (r && conForma(r[2]) && conForma(precio)) return { nombre: sinRelleno(s.slice(0, r.index + r[1].length)), precio: s.slice(r.index + r[1].length) };
  if (/\d\s?[-–]\s?$/.test(antes) && !conForma(precio) && precio.replace(/\D/g, "").length < 4) return no;
  if (!CON_MONEDA.test(precio) && /\d/.test(cola) && telefono(cola + precio) && !/\d{1,3}[.,']\d{3}/.test(precio)) return no;
  if (telefono(precio)) return no;
  return { nombre: sinRelleno(antes), precio };
}
var describe = (s) => /^[(\p{Ll}]/u.test(s) || /^(?:con|acompañad|incluye|served|with|includes|comes|de|en|servid[oa]s?|rellen[oa]s?)\b/iu.test(s) || s.length > 45 || (s.match(/,/g)?.length ?? 0) > 1;
var COLUMNA = /^(?:platos?|productos?|nombre|[ií]tems?|descripci[oó]n|detalles?|precios?|valor|secci[oó]n|categor[ií]a|dish|name|products?|description|price|category|section)$/i;
function leerMenu(texto) {
  const crudos = texto.replace(/\r\n?/g, "\n").split("\n").map((l2) => l2.split("	").map((c) => limpio(c)).filter(Boolean).join("	"));
  const suelto = (x) => !!x && !x.precio && !x.titulo && !x.detalle && !CON_MONEDA.test(x.nombre);
  const l = [];
  const vistos = crudos.map((c) => partirPrecio(c.replace(/\t/g, " ")).precio).filter(Boolean), escritos = vistos.filter(conForma).length, cortos = vistos.filter((p) => /^\d{1,2}$/.test(p)).length, miles = vistos.filter((p) => /\d[.,'’ \u00a0\u202f]\d{3}(?!\d)|\d{4}/.test(p)).length, raros = escritos > cortos || miles > 0 && miles >= cortos;
  const parte = (s) => {
    const p = partirPrecio(s);
    return raros && /^\d{1,2}$/.test(p.precio) ? { nombre: s.trim(), precio: "" } : p;
  };
  let grupo = 0, hueco = true;
  for (const c of crudos) {
    if (!c.trim()) {
      hueco = true;
      continue;
    }
    if (/^[-–—=_*|:\s.]+$/.test(c)) {
      hueco = true;
      continue;
    }
    if (hueco) {
      grupo++;
      hueco = false;
    }
    const marca = /^\s*#{1,6}\s+(.+)$/.exec(c), negrita = /^\s*\*\*(.+?)\*\*:?\s*$/.exec(c);
    if (marca) {
      l.push({ nombre: marca[1].trim(), precio: "", detalle: "", titulo: true, grupo });
      continue;
    }
    const s = sinVineta((negrita?.[1] ?? c).replace(/\*\*/g, "")), col = s.split(/\t|\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
    if (!col.length || !l.length && col.length > 1 && col.every((x) => COLUMNA.test(x))) continue;
    const q = col.length > 1 ? col.findIndex((x, i) => i > 0 && esPrecio(x)) : -1;
    if (q > 0) {
      l.push({ nombre: col[0], precio: col[q], detalle: col.filter((_, i) => i && i !== q).join(" \xB7 "), titulo: false, grupo });
      continue;
    }
    if (col.length > 1) {
      const u = parte(col[col.length - 1]);
      l.push({ nombre: col[0], precio: u.precio, detalle: [...col.slice(1, -1), u.nombre].filter(Boolean).join(" \xB7 "), titulo: false, grupo });
      continue;
    }
    const previo = l[l.length - 1], dueno = l[l.length - 2];
    if (esPrecio(s) && suelto(previo) && suelto(dueno) && dueno.grupo === grupo && previo.grupo === grupo && /^(?:con|de|en|incluye|acompañad[oa]s?|servid[oa]s?|rellen[oa]s?|with|served)\b|,.*,/iu.test(previo.nombre)) {
      dueno.precio = s;
      dueno.detalle = previo.nombre;
      l.pop();
      continue;
    }
    if (esPrecio(s) && previo && !previo.precio && !previo.titulo) {
      previo.precio = s;
      continue;
    }
    const p = parte(s), dosPuntos = !p.precio && /[^:]:$/.test(s);
    l.push({ nombre: p.nombre, precio: p.precio, detalle: "", titulo: !!negrita && !p.precio || dosPuntos, grupo });
    if (dosPuntos) l[l.length - 1].nombre = s.replace(/\s*:$/, "");
  }
  const r = { nombre: "", secciones: [], platos: 0, conPrecio: 0 }, hayPrecios = l.some((x) => x.precio), grupos = new Set(l.map((x) => x.grupo)).size;
  let desde = 0;
  if (l.length > 2 && suelto(l[0]) && (l[1].grupo !== l[0].grupo || hayPrecios && (l[1].titulo || suelto(l[1]) && !!l[2].precio))) {
    r.nombre = l[0].nombre;
    desde = 1;
  }
  let antesTitulo = false;
  const seccion = (nombre) => {
    r.secciones.push({ nombre, platos: [] });
    antesTitulo = true;
  };
  for (let i = desde; i < l.length; i++) {
    const x = l[i], sig = l[i + 1], ant = i > desde ? l[i - 1] : void 0, platos = r.secciones[r.secciones.length - 1]?.platos;
    if (x.titulo) {
      seccion(x.nombre);
      continue;
    }
    if (suelto(x)) {
      const arriba = platos?.[platos.length - 1];
      if (arriba && ant?.grupo === x.grupo && (ant.precio || arriba.detalle) && describe(x.nombre)) {
        arriba.detalle = arriba.detalle ? arriba.detalle + " " + x.nombre : x.nombre;
        continue;
      }
      const abre = ant?.grupo !== x.grupo;
      if (!antesTitulo && sig && !sig.titulo && (hayPrecios ? !!sig.precio || abre && sig.grupo === x.grupo : grupos > 1 && abre && sig.grupo === x.grupo)) {
        seccion(x.nombre);
        continue;
      }
    }
    if (!r.secciones.length) r.secciones.push({ nombre: "", platos: [] });
    r.secciones[r.secciones.length - 1].platos.push({ nombre: x.nombre, precio: x.precio, detalle: x.detalle });
    antesTitulo = false;
    r.platos++;
    if (x.precio) r.conPrecio++;
  }
  return r;
}
var TITULOS = [
  ["ingredientes", /^(?:ingredientes|ingredients|what you(?:'|’)ll need)\b/i],
  ["pasos", /^(?:preparaci[oó]n|instrucciones|pasos|procedimiento|elaboraci[oó]n|modo de (?:preparaci[oó]n|hacerlo|preparo)|c[oó]mo (?:se hace|hacerl[oa]|prepararl[oa])|directions|method|instructions|steps|preparation|how to make(?: it)?)\b/i],
  ["nota", /^(?:notas?|consejos?|tips?|notes?)\b/i]
];
function leerReceta(texto) {
  const r = { titulo: "", porciones: "", tiempo: "", ingredientes: "", pasos: "", nota: "", sinTitulos: false };
  const l = limpio(texto).split("\n").map((x) => x.replace(/^\s*#{1,6}\s+/, "").replace(/\*\*/g, "").trim()).filter(Boolean);
  const partes = { antes: [], ingredientes: [], pasos: [], nota: [] };
  let va = "antes";
  for (const x of l) {
    const t = TITULOS.find(([, re]) => {
      const m2 = re.exec(x);
      return m2 && /^\s*(?:\([^)]*\)|(?:para|de|del|for) [^:]{1,40}|paso a paso)?\s*(?::|$)/i.test(x.slice(m2[0].length));
    });
    if (!t && va === "ingredientes" && /^(?:paso|step)\s*1\b/i.test(x)) va = "pasos";
    if (!t) {
      partes[va].push(x);
      continue;
    }
    va = t[0];
    const resto = x.slice(t[1].exec(x)[0].length), m = /^\s*(\([^)]*\)|(?:para|de|del|for) [^:]{1,40})?(?:\s*paso a paso)?\s*:?\s*(.*)$/i.exec(resto);
    if (m[1]) {
      const p = m[1].replace(/^\(|\)$/g, "").trim();
      if (/\d/.test(p) && !r.porciones && va === "ingredientes") r.porciones = p.replace(/^(?:para|for)\s+/i, "");
      else partes[va].push(p[0].toUpperCase() + p.slice(1) + ":");
    }
    if (m[2]) partes[va].push(m[2]);
  }
  if (!partes.ingredientes.length && !partes.pasos.length) return { ...r, pasos: l.map(sinPaso).filter(Boolean).join("\n"), sinTitulos: true };
  const suelto = [];
  partes.antes.forEach((x, i) => {
    const p = /^(?:porciones|raciones|comensales|rinde(?: para)?|para|servings|serves|yield|makes)\s*:?\s*(.*\d.*)$/i.exec(x), t = /^(?:tiempo(?: total| de (?:preparaci[oó]n|cocci[oó]n))?|duraci[oó]n|(?:total |prep |cook )?time)\s*:?\s*(.*\d.*)$/i.exec(x);
    if (p && !r.porciones) r.porciones = p[1];
    else if (t && !r.tiempo) r.tiempo = t[1];
    else if (!i) r.titulo = x;
    else suelto.push(x);
  });
  return { ...r, ingredientes: partes.ingredientes.map(sinVineta).join("\n"), pasos: partes.pasos.map(sinPaso).filter(Boolean).join("\n"), nota: [...suelto, ...partes.nota].join("\n") };
}

// contenido/motores/documento-con-diseno/motor.ts
var fotosDe = (o) => (o.accion === "receta" ? [o.datos.foto] : o.accion === "boletin" ? o.datos.noticias.map((n) => n.foto) : []).filter((f) => !!f);
var medidas = (f) => mini(f) ?? fallar("danado");
var motor = {
  precargar: async () => {
    await cargarPdfLib();
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones;
    await abrirFotos(fotosDe(o));
    const plan = componer(o, medidas), titulo2 = plan.docs[0][o.accion === "receta" ? "titulo" : "nombre"] ?? "", l = await hacer(plan, titulo2, extra.avance);
    return { plan, archivos: l.map((b, i) => new File([b], `${o.nombre}${l.length > 1 ? `-${i + 1}` : ""}.${plan.tipo}`, { type: b.type })) };
  }, "no_se_pudo"),
  armar: (h) => h.archivos[0],
  /** El sello sale solo si está todo lo escrito y el archivo, abierto otra vez, lo muestra. Con una historia de varias partes, todas. */
  comprobar: async (salida, h) => ({ completa: !revisarPlan(h.plan).length && await revisarArchivos([salida, ...h.archivos.slice(1)], h.plan), miniatura: null })
};
export {
  COLORES,
  DIA,
  FECHA,
  HOJAS,
  HORA,
  INVITADO,
  MINIMOS,
  NOTICIA,
  PERSONA,
  PLATO,
  SECCION,
  SEDE,
  TOPES,
  abrirFotos,
  cifras,
  componer,
  corrido,
  crudoDeLienzo,
  crudoDePng,
  enOrden,
  esPrecio,
  fechaDicha,
  fotosDe,
  hayAlgo,
  leerMenu,
  leerReceta,
  limpio,
  medidas,
  minutos,
  mirarFoto,
  motor,
  nuevoId,
  partirPrecio,
  pintarHoja,
  renglones,
  revisarArchivos,
  revisarPlan,
  revivir,
  sinPaso,
  sinVineta,
  sobrante,
  vacio
};
