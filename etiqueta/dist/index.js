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

// src/lib/kop/fotos-a-pdf/armar.ts
var letras2 = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
function jpgLimpio(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), partes = [b.subarray(0, 2)];
  let o = 2, orientacion = 1;
  while (o + 4 <= b.length && b[o] === 255) {
    const m = b[o + 1];
    if (m === 255) {
      o++;
      continue;
    }
    if (m === 218) break;
    const n = v.getUint16(o + 2), seg = b.subarray(o, o + 2 + n);
    if (m === 225 && letras2(seg, 4, 4) === "Exif") {
      try {
        const t = o + 10, le = v.getUint16(t) === 18761, d = t + v.getUint32(t + 4, le);
        for (let i = 0, c = v.getUint16(d, le); i < c; i++) if (v.getUint16(d + 2 + i * 12, le) === 274) orientacion = v.getUint16(d + 10 + i * 12, le);
      } catch (e_) {
        apuntar(e_);
      }
    }
    const icc = m === 226 && letras2(seg, 4, 11) === "ICC_PROFILE";
    if (!(m === 254 || m >= 225 && m <= 239 && m !== 238 && !icc)) partes.push(seg);
    o += 2 + n;
  }
  partes.push(b.subarray(o));
  const r = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let q = 0;
  for (const p of partes) {
    r.set(p, q);
    q += p.length;
  }
  return { bytes: r, orientacion: orientacion >= 1 && orientacion <= 8 ? orientacion : 1 };
}
var HOJAS = { carta: [612, 792], a4: [595.28, 841.89] };
async function fotosAPdf(fotos, { hoja = "carta", margen = 24, heicAJpg, avance } = {}) {
  const { PDFDocument, degrees } = await cargarPdfLib();
  const pdf = await PDFDocument.create({ updateMetadata: false });
  let i = 0;
  for (const f of fotos) {
    if (!f.size) fallar("vacio");
    let b = new Uint8Array(await f.arrayBuffer());
    if (letras2(b, 4, 4) === "ftyp" && !/avi[fs]/.test(letras2(b, 8, 24))) {
      if (!heicAJpg) fallar("no_compatible");
      b = new Uint8Array(await (await heicAJpg(f)).arrayBuffer());
    }
    const redibujar = async () => pdf.embedJpg(await (await convertirImagen(new File([b], f.name, { type: f.type }), { a: "jpg" })).blob.arrayBuffer());
    let img, o = 1;
    if (b[0] === 255 && b[1] === 216) {
      const l = jpgLimpio(b);
      o = l.orientacion;
      if ([2, 4, 5, 7].includes(o)) {
        o = 1;
        img = await redibujar();
      } else try {
        img = await pdf.embedJpg(l.bytes);
      } catch (e_) {
        apuntar(e_);
        img = null;
      }
    } else if (b[0] === 137) {
      try {
        img = await pdf.embedPng(b);
        await img.embed();
      } catch (e_) {
        apuntar(e_);
        img = null;
      }
    } else img = await redibujar();
    if (!img) img = await redibujar();
    await img.embed();
    const gira = { 1: 0, 3: 180, 6: 90, 8: 270 }[o], acostada = gira % 180 !== 0;
    const w = acostada ? img.height : img.width, h = acostada ? img.width : img.height;
    const P = hoja === "foto" ? [w * 72 / 150, h * 72 / 150] : [...HOJAS[hoja]], m = hoja === "foto" ? 0 : margen;
    if (hoja !== "foto" && w > h) P.reverse();
    const e = Math.min((P[0] - 2 * m) / w, (P[1] - 2 * m) / h), aw = w * e, ah = h * e, x = (P[0] - aw) / 2, y = (P[1] - ah) / 2;
    const pos = { 0: { x, y }, 90: { x, y: y + ah }, 180: { x: x + aw, y: y + ah }, 270: { x: x + aw, y } }[gira];
    pdf.addPage(P).drawImage(img, { ...pos, width: img.width * e, height: img.height * e, rotate: degrees(-gira) });
    avance?.(++i / fotos.length);
  }
  return guardarPdf(pdf);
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
function soltarPdfs() {
  for (const p of abiertos.values()) p.then((a) => a.tarea.destroy()).catch(() => void 0);
  abiertos.clear();
}
async function medidas(f) {
  const { doc } = await abrirPdf(f), r = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), v = p.getViewport({ scale: 1 });
    r.push({ ancho: v.width, alto: v.height });
    p.cleanup();
  }
  return r;
}
var cola = Promise.resolve();
var enFila = (f) => {
  const p = cola.then(f, f);
  cola = p.catch(() => void 0);
  return p;
};
var enLienzo = (f, n, o, usar) => enFila(async () => {
  if (o.vigente && !o.vigente()) return null;
  const { doc } = await abrirPdf(f), p = await doc.getPage(n);
  const uno = p.getViewport({ scale: 1 });
  let e = o.ancho ? o.ancho / uno.width : o.escala ?? 1;
  if (uno.width * uno.height * e * e > TOPE) e = Math.sqrt(TOPE / (uno.width * uno.height)) * 0.999;
  const v = p.getViewport({ scale: e }), c = lienzo(Math.max(1, Math.round(v.width)), Math.max(1, Math.round(v.height)));
  try {
    const x = c.getContext("2d");
    if (!x || c.width * c.height > TOPE / 2 && !pinta(x, c.width, c.height)) return fallar("imagen_grande");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    await p.render({ canvasContext: x, canvas: c, viewport: v }).promise;
    return await usar(c);
  } finally {
    soltarLienzo(c);
    p.cleanup();
  }
});

// src/lib/kop/etiqueta/recortar.ts
function bloques(c, { hueco = 0.035, minimo = 0.05 } = {}) {
  const W = c.width, H = c.height, d = cx(c, { willReadFrequently: true }).getImageData(0, 0, W, H).data, T = new Uint8Array(W * H), R = [];
  for (let i = 0; i < W * H; i++) T[i] = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 690 ? 1 : 0;
  const ajusta = ([x0, y0, x1, y1]) => {
    let a = x1, b = y1, u = x0 - 1, v = y0 - 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (T[y * W + x]) {
      if (x < a) a = x;
      if (x > u) u = x;
      if (y < b) b = y;
      if (y > v) v = y;
    }
    return u >= a ? [a, b, u, v] : null;
  };
  const vacia = (eje, p, [x0, y0, x1, y1]) => {
    if (eje) {
      for (let x = x0; x <= x1; x++) if (T[p * W + x]) return false;
    } else for (let y = y0; y <= y1; y++) if (T[y * W + p]) return false;
    return true;
  };
  const corta = (q, n) => {
    const k = ajusta(q);
    if (!k) return;
    const [x0, y0, x1, y1] = k;
    let mejor = null;
    if (n < 4) for (const eje of [0, 1]) {
      const [a, z] = eje ? [y0, y1] : [x0, x1];
      let ini = null;
      for (let p = a; p <= z; p++) {
        if (vacia(eje, p, k)) ini ?? (ini = p);
        else if (ini !== null) {
          const g2 = (p - ini) / (eje ? H : W);
          if (g2 > hueco && (!mejor || g2 > mejor.g)) mejor = { g: g2, eje, en: p + ini >> 1 };
          ini = null;
        }
      }
    }
    if (!mejor) {
      R.push([x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H]);
      return;
    }
    const m = mejor.en;
    if (mejor.eje) {
      corta([x0, y0, x1, m], n + 1);
      corta([x0, m + 1, x1, y1], n + 1);
    } else {
      corta([x0, y0, m, y1], n + 1);
      corta([m + 1, y0, x1, y1], n + 1);
    }
  };
  corta([0, 0, W - 1, H - 1], 0);
  const grandes = R.filter(([a, b, u, v]) => (u - a) * (v - b) >= minimo);
  if (grandes.length || !R.length) return grandes;
  return [R.reduce((s, r) => [Math.min(s[0], r[0]), Math.min(s[1], r[1]), Math.max(s[2], r[2]), Math.max(s[3], r[3])])];
}
var MM = 72 / 25.4;
async function etiquetas(pdfs, cortes, { ancho = 101.6, alto = 152.4, margen = 2 } = {}, avance) {
  if (!cortes.length) fallar("hoja_vacia");
  if (!(ancho >= 20 && alto >= 20 && ancho <= 1e3 && alto <= 1e3)) fallar("opcion_mala");
  const { PDFDocument, degrees } = await cargarPdfLib(), d = await PDFDocument.create({ updateMetadata: false }), W = ancho * MM, H = alto * MM, m = margen * MM;
  let abierto = null;
  for (const [i, { de, pagina, caja: [x0, y0, x1, y1] }] of cortes.entries()) {
    if (abierto?.de !== de) abierto = { de, s: await abrir2(pdfs[de]) };
    const p = abierto.s.getPage(pagina), b = p.getCropBox(), r = (p.getRotation().angle % 360 + 360) % 360;
    const k = r === 0 ? [x0, 1 - y1, x1, 1 - y0] : r === 90 ? [y0, x0, y1, x1] : r === 180 ? [1 - x1, y0, 1 - x0, y1] : [1 - y1, 1 - x1, 1 - y0, 1 - x0];
    const e = await d.embedPage(p, { left: b.x + b.width * k[0], bottom: b.y + b.height * k[1], right: b.x + b.width * k[2], top: b.y + b.height * k[3] }), q = d.addPage([W, H]);
    const vw = r % 180 ? e.height : e.width, vh = r % 180 ? e.width : e.height, giro = vw > vh !== W > H && Math.abs(vw / vh - 1) > 0.08, t = (360 - r + (giro ? 90 : 0)) % 360;
    const fw = t % 180 ? e.height : e.width, fh = t % 180 ? e.width : e.height, z = Math.min((W - 2 * m) / fw, (H - 2 * m) / fh), X = (W - fw * z) / 2, Y = (H - fh * z) / 2;
    q.drawPage(e, { xScale: z, yScale: z, rotate: degrees(t), x: X + (t === 90 || t === 180 ? fw * z : 0), y: Y + (t === 180 || t === 270 ? fh * z : 0) });
    avance?.((i + 1) / cortes.length);
  }
  return { blob: await guardarPdf(d), paginas: cortes.length, W, H };
}

// src/lib/kop/etiqueta/motor.ts
var esPdf = async (f) => new TextDecoder("latin1").decode(await f.slice(0, 1024).arrayBuffer()).includes("%PDF-") || /\.pdf$/i.test(f.name) || f.type === "application/pdf";
var conAire = ([a, b, c, d]) => [Math.max(0, a - 4e-3), Math.max(0, b - 4e-3), Math.min(1, c + 4e-3), Math.min(1, d + 4e-3)].map((v) => +v.toFixed(4));
var motor = {
  precargar: async () => {
    await Promise.all([cargarPdfLib(), precargarPdfjs(), precargar()]);
  },
  soltar: () => {
    soltarPdfs();
    soltarFotos();
  },
  mirar: async (f) => {
    const pdf = await esPdf(f);
    const r = await sinLanzar(async () => {
      if (pdf) {
        const paginas = await medidas(f), cajas2 = [];
        for (let n = 1; n <= paginas.length; n++) cajas2.push((await enLienzo(f, n, { ancho: 700 }, (c2) => bloques(c2)) ?? []).map(conAire));
        return { paginas, cajas: cajas2, foto: false };
      }
      const v = await mirarFoto(f), m = await miniDe(f), c = lz(700, Math.max(1, 700 * m.h / m.w)), x = cx(c);
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(m.img, 0, 0, c.width, c.height);
      const b = bloques(c);
      suelta(c);
      return { ...v, paginas: [{ ancho: m.real.w, alto: m.real.h }], cajas: [b.length ? b.map(conAire) : [[0, 0, 1, 1]]], foto: true };
    }, pdf ? "pdf_ilegible" : "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const todos = extra?.archivos ?? [archivo], pdfs = [], o = extra.opciones;
    for (const f of todos) pdfs.push(await esPdf(f) ? f : await fotosAPdf([f], { hoja: "foto", heicAJpg: blobDe }));
    return { ...await etiquetas(pdfs, o.cortes, o, extra?.avance), nombre: nom(archivo, "-etiqueta.pdf") };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir: una página por etiqueta, y cada una con la medida del rollo.
  comprobar: async (salida, h) => {
    try {
      const P = (await abrir2(salida)).getPages();
      return { completa: P.length === h.paginas && P.every((p) => Math.abs(p.getWidth() - h.W) < 0.1 && Math.abs(p.getHeight() - h.H) < 0.1), miniatura: null };
    } catch (e_) {
      apuntar(e_);
      return { completa: false, miniatura: null };
    }
  }
};
export {
  motor
};
