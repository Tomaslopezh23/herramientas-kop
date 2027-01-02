// src/lib/kop/rastro.ts
var CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
var g = globalThis;
var rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
var ahora = () => Math.round(performance.now());
var sigue = () => {
  rastro().senal = ahora();
};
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
var soltarFotos = () => {
  listas = /* @__PURE__ */ new WeakMap();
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

// contenido/motores/colores/color.ts
var LINEAL = Float64Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
var aByte = (v) => {
  const c = v <= 31308e-7 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(c * 255)));
};
var hexDe = (n) => "#" + n.toString(16).padStart(6, "0").toUpperCase();
var numeroDe = (hex) => parseInt(hex.slice(1), 16);
var partes = (n) => [n >> 16, n >> 8 & 255, n & 255];
var rgbDe = (hex) => partes(numeroDe(hex)).join(", ");
function labDe(n) {
  const r = LINEAL[n >> 16], g2 = LINEAL[n >> 8 & 255], b = LINEAL[n & 255];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g2 + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g2 + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g2 + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function deLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const c = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return c.some((v) => v < -5e-4 || v > 1.0005) ? null : aByte(c[0]) << 16 | aByte(c[1]) << 8 | aByte(c[2]);
}
var lejos = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

// contenido/motores/colores/paleta.ts
var PUNTOS = 25e4;
var FRANJA = 256;
var ANCHO = 32e3;
var VISIBLE = 26;
var IGUALES = 0.045;
var MINIMO = 8e-3;
var LISO = 0.4;
var FINO = 1e-3;
var OTRO = 0.13;
var BORDE = 0.06;
var VIVO = 0.1;
var RESERVA = 0.15;
async function contar(a, avance) {
  const { w, h } = a, paso = Math.max(1, Math.ceil(Math.sqrt(w * h / PUNTOS))), firmes = /* @__PURE__ */ new Map(), todos = /* @__PURE__ */ new Map();
  if (w > ANCHO) fallar("imagen_grande");
  const lugar = (qx, qy) => {
    let k = Math.imul(qx + 1, 2654435761) ^ Math.imul(qy + 1, 2246822507);
    k = Math.imul(k ^ k >>> 15, 739982445);
    k = Math.imul(k ^ k >>> 12, 695872825);
    return (k ^ k >>> 15) >>> 0;
  };
  const c = lz(w, Math.min(h, FRANJA + 4)), x = cx(c, { willReadFrequently: true });
  let nFirmes = 0, nTodos = 0;
  try {
    for (let y0 = 0; y0 < h; y0 += FRANJA) {
      const top = Math.max(0, y0 - 2), fin = Math.min(h, y0 + FRANJA), alto = Math.min(h, fin + 2) - top;
      x.clearRect(0, 0, w, c.height);
      x.drawImage(a.img, 0, top, w, alto, 0, 0, w, alto);
      const d = x.getImageData(0, 0, w, alto).data;
      const dist = (i, j) => {
        const p = d[i + 3] / 255, q = d[j + 3] / 255;
        return Math.hypot(d[i] * p - d[j] * q, d[i + 1] * p - d[j + 1] * q, d[i + 2] * p - d[j + 2] * q, d[i + 3] - d[j + 3]);
      };
      const enMedio = (i, m, n) => {
        const t = dist(m, n);
        if (t < 40) return false;
        const p = dist(i, m), q = dist(i, n);
        return p > 8 && q > 8 && p + q < t * 1.05;
      };
      for (let cy = Math.floor(y0 / paso); cy * paso < fin; cy++) for (let qx = 0; qx * paso < w; qx++) {
        const k0 = lugar(qx, cy), px = qx * paso + k0 % paso, y = cy * paso + (k0 >>> 12) % paso;
        if (px >= w || y < y0 || y >= fin) continue;
        const i = ((y - top) * w + px) * 4;
        if (d[i + 3] < VISIBLE) continue;
        const n = d[i] << 16 | d[i + 1] << 8 | d[i + 2];
        todos.set(n, (todos.get(n) ?? 0) + 1);
        nTodos++;
        let borde = false;
        for (let k = 1; k <= 2 && !borde; k++) borde = px >= k && px + k < w && enMedio(i, i - 4 * k, i + 4 * k) || y >= k && y + k < h && enMedio(i, i - 4 * k * w, i + 4 * k * w);
        if (!borde) {
          firmes.set(n, (firmes.get(n) ?? 0) + 1);
          nFirmes++;
        }
      }
      avance?.(fin / h);
      sigue();
      await new Promise((r) => setTimeout(r));
    }
  } finally {
    suelta(c);
  }
  return nFirmes < nTodos * 0.05 ? todos : firmes;
}
var medio = (ms) => {
  const n = ms.reduce((s, m) => s + m.n, 0), de = (k) => ms.reduce((s, m) => s + m.lab[k] * m.n, 0) / n;
  return [de(0), de(1), de(2)];
};
var juntar = (ms) => ({ n: ms.reduce((s, m) => s + m.n, 0), lab: medio(ms), son: ms.flatMap((m) => m.son) });
var masCerca = (p, l) => {
  let i = 0, d = Infinity;
  l.forEach((q, k) => {
    const e = lejos(p, q.lab);
    if (e < d) {
      d = e;
      i = k;
    }
  });
  return { i, d };
};
var separa = (p, q) => lejos(p, q) * Math.min(1, Math.max(p[0], q[0]) / 0.25) ** 2;
function deLaRecta(p, a, b) {
  const v = b.map((x, i) => x - a[i]), k = Math.max(0, Math.min(1, v.reduce((s, x, i) => s + x * (p[i] - a[i]), 0) / (v.reduce((s, x) => s + x * x, 0) || 1)));
  return lejos(p, [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k]);
}
function finos(hay, resto, total) {
  const fondo = hay.reduce((p, q) => q.n > p.n ? q : p), l = [...hay], pueden = resto.filter((g2) => g2.n >= Math.max(8, total * FINO));
  for (; ; ) {
    let va = null, mejor = 0;
    for (const g2 of pueden) {
      const d = Math.min(...l.map((x) => separa(g2.lab, x.lab))), p = g2.n * d ** 2;
      if (p > mejor && d >= OTRO && !l.some((a) => a !== fondo && deLaRecta(g2.lab, fondo.lab, a.lab) < BORDE)) {
        mejor = p;
        va = g2;
      }
    }
    if (!va) return l;
    l.push(va);
  }
}
function suyo(m) {
  const [n, veces] = m.son.reduce((a, b) => b[1] > a[1] || b[1] === a[1] && b[0] < a[0] ? b : a);
  if (veces >= m.n * 0.08) return n;
  return m.son.map(([c, v]) => ({ c, v, d: lejos(labDe(c), m.lab) })).reduce((a, b) => b.d < a.d || b.d === a.d && (b.v > a.v || b.v === a.v && b.c < a.c) ? b : a).c;
}
async function mirarColores(a, avance) {
  const cuenta = await contar(a, avance), cubos = /* @__PURE__ */ new Map();
  if (!cuenta.size) return [];
  for (const [n, v] of cuenta) {
    const [r, g2, b] = partes(n), k = r >> 3 << 10 | g2 >> 3 << 5 | b >> 3, l2 = labDe(n);
    let m = cubos.get(k);
    if (!m) cubos.set(k, m = { n: 0, lab: l2, son: [], s: [0, 0, 0] });
    m.n += v;
    m.son.push([n, v]);
    l2.forEach((q, i) => {
      m.s[i] += q * v;
    });
  }
  const ms = [...cubos].sort(([p], [q]) => p - q).map(([, m]) => ({ n: m.n, son: m.son, lab: [m.s[0] / m.n, m.s[1] / m.n, m.s[2] / m.n] }));
  const cerca = ms.map(() => Infinity);
  let centros = [], van = [];
  for (let k = 0; k < 28; k++) {
    let i = 0, mejor = -1;
    ms.forEach((m, j) => {
      const p = k ? m.n * cerca[j] ** 2 : m.n;
      if (p > mejor) {
        mejor = p;
        i = j;
      }
    });
    if (k && mejor <= 0) break;
    centros.push({ lab: ms[i].lab });
    ms.forEach((m, j) => {
      cerca[j] = Math.min(cerca[j], lejos(m.lab, ms[i].lab));
    });
  }
  let grupos = [];
  for (let v = 0; v < 12; v++) {
    const ahora2 = ms.map((m) => masCerca(m.lab, centros).i);
    if (v && ahora2.every((x, i) => x === van[i])) break;
    van = ahora2;
    grupos = centros.map((_, i) => ms.filter((_m, j) => van[j] === i)).filter((l2) => l2.length).map(juntar);
    if (grupos.length < centros.length) van = [];
    centros = grupos;
  }
  for (; ; ) {
    let d = IGUALES, par = null;
    for (let i2 = 0; i2 < grupos.length; i2++) for (let j2 = i2 + 1; j2 < grupos.length; j2++) {
      const e = separa(grupos[i2].lab, grupos[j2].lab);
      if (e < d) {
        d = e;
        par = [i2, j2];
      }
    }
    if (!par) break;
    const [i, j] = par;
    grupos[i] = juntar([grupos[i], grupos[j]]);
    grupos.splice(j, 1);
  }
  const total = grupos.reduce((s, g2) => s + g2.n, 0), l = grupos.filter((g2) => g2.n >= total * MINIMO), mayor = l.length ? l : [grupos.reduce((p, q) => q.n > p.n ? q : p)];
  const quedan = [...cuenta.values()].reduce((p, q) => Math.max(p, q), 0) >= total * LISO ? finos(mayor, grupos.filter((g2) => !mayor.includes(g2)), total) : mayor;
  return ordenar(quedan.map((g2) => {
    const c = suyo(g2);
    return { hex: hexDe(c), lab: labDe(c), parte: g2.n / total };
  }));
}
var ordenar = (l) => [...l].sort((p, q) => q.parte - p.parte || (p.hex < q.hex ? -1 : 1));
function escoger(grupos, n) {
  const l = grupos.map((g2) => ({ ...g2, peso: Math.hypot(g2.lab[1], g2.lab[2]) >= VIVO ? Math.max(RESERVA, g2.parte) : g2.parte }));
  while (l.length > n) {
    let menos = Infinity, a = 0, b = 1;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const p = l[i].peso, q = l[j].peso, e = p * q / (p + q) * lejos(l[i].lab, l[j].lab) ** 2;
      if (e < menos) {
        menos = e;
        a = i;
        b = j;
      }
    }
    const [si, no] = l[a].peso >= l[b].peso ? [a, b] : [b, a];
    l[si] = { ...l[si], parte: l[si].parte + l[no].parte, peso: Math.max(l[si].peso, l[si].parte + l[no].parte) };
    l.splice(no, 1);
  }
  return ordenar(l.map(({ hex, lab, parte }) => ({ hex, lab, parte })));
}
function leerPunto(a, px, py) {
  const x0 = Math.max(0, px - 2), y0 = Math.max(0, py - 2), w = Math.min(a.w, px + 3) - x0, h = Math.min(a.h, py + 3) - y0, c = lz(w, h);
  try {
    const x = cx(c, { willReadFrequently: true });
    x.drawImage(a.img, x0, y0, w, h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, en = ((py - y0) * w + px - x0) * 4, color = (i) => d[i] << 16 | d[i + 1] << 8 | d[i + 2];
    if (d[en + 3] < VISIBLE) return null;
    const centro = color(en), l = labDe(centro), veces = /* @__PURE__ */ new Map();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= VISIBLE && lejos(labDe(color(i)), l) < IGUALES) veces.set(color(i), (veces.get(color(i)) ?? 0) + 1);
    return hexDe([...veces].sort(([p, n], [q, m]) => m - n || lejos(labDe(p), l) - lejos(labDe(q), l) || p - q)[0][0]);
  } finally {
    suelta(c);
  }
}
var ladoDe = (a) => Math.max(15, Math.round(Math.max(a.w, a.h) / 60)) | 1;
function ampliar(x, a, px, py, S) {
  const n = ladoDe(a), k = S / n, izq = px - (n >> 1), arr = py - (n >> 1), x0 = Math.max(0, izq), y0 = Math.max(0, arr), w = Math.min(a.w, izq + n) - x0, h = Math.min(a.h, arr + n) - y0, r = Math.max(k, 9);
  x.imageSmoothingEnabled = false;
  x.drawImage(a.img, x0, y0, w, h, (x0 - izq) * k, (y0 - arr) * k, w * k, h * k);
  for (const [color, ancho] of [["#000", 5], ["#fff", 2]]) {
    x.strokeStyle = color;
    x.lineWidth = ancho;
    x.strokeRect((S - r) / 2 - 2, (S - r) / 2 - 2, r + 4, r + 4);
  }
}
var LADO = 360;
var ESP = 40;
var LETRERO = 120;
function plano(n) {
  const col = n <= 3 ? n : n === 4 ? 2 : n <= 6 || n === 9 ? 3 : 4, filas = Math.ceil(n / col);
  return { w: ESP + col * (LADO + ESP), h: ESP + filas * (LADO + LETRERO + ESP), en: Array.from({ length: n }, (_, i) => ({ x: ESP + i % col * (LADO + ESP), y: ESP + Math.floor(i / col) * (LADO + LETRERO + ESP) })) };
}
function pintarPaleta(x, colores) {
  const p = plano(colores.length);
  x.fillStyle = "#FFFFFF";
  x.fillRect(0, 0, p.w, p.h);
  x.textBaseline = "top";
  colores.forEach((hex, i) => {
    const { x: cxx, y } = p.en[i];
    x.fillStyle = hex;
    x.fillRect(cxx, y, LADO, LADO);
    x.strokeStyle = "#D4D4D8";
    x.lineWidth = 2;
    x.strokeRect(cxx, y, LADO, LADO);
    x.fillStyle = "#1B1B1F";
    x.font = `700 52px ${FUENTE}`;
    x.fillText(hex, cxx, y + LADO + 16, LADO);
    x.fillStyle = "#55555E";
    x.font = `400 30px ${FUENTE}`;
    x.fillText(`RGB ${rgbDe(hex)}`, cxx, y + LADO + 78, LADO);
  });
}
function estaBien(img, w, h, colores) {
  const p = plano(colores.length);
  if (w !== p.w || h !== p.h) return false;
  const c = lz(w, h), x = cx(c, { willReadFrequently: true });
  try {
    x.drawImage(img, 0, 0);
    return colores.every((hex, i) => [0.1, 0.5, 0.9].every((k) => {
      const d = x.getImageData(p.en[i].x + LADO * k, p.en[i].y + LADO * k, 1, 1).data;
      return (d[0] << 16 | d[1] << 8 | d[2]) === numeroDe(hex);
    }));
  } finally {
    suelta(c);
  }
}

// contenido/motores/colores/contraste.ts
var MINIMOS = { normal: 4.5, grande: 3 };
var luz = (hex) => {
  const [r, g2, b] = partes(numeroDe(hex));
  return 0.2126 * LINEAL[r] + 0.7152 * LINEAL[g2] + 0.0722 * LINEAL[b];
};
function contraste(a, b) {
  const x = luz(a), y = luz(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
var cortado = (v, decimales = 1) => Math.floor(v * 10 ** decimales + 1e-9) / 10 ** decimales;
function parecido(cambia, fijo, minimo) {
  if (contraste(cambia, fijo) >= minimo) return cambia;
  const de = labDe(numeroDe(cambia)), salidas = [];
  for (const va of [1, -1]) for (let i = 1; i <= 1e3; i++) {
    const L = de[0] + va * i * 1e-3, fin = L <= 0 || L >= 1, hex = fin ? va > 0 ? "#FFFFFF" : "#000000" : hexDe(conLuz(L, de));
    if (contraste(hex, fijo) >= minimo) {
      salidas.push(hex);
      break;
    }
    if (fin) break;
  }
  return salidas.sort((p, q) => lejos(labDe(numeroDe(p)), de) - lejos(labDe(numeroDe(q)), de))[0];
}
function conLuz(L, [, a, b]) {
  const todo = deLab([L, a, b]);
  if (todo !== null) return todo;
  let si = 0, no = 1;
  for (let i = 0; i < 12; i++) {
    const k = (si + no) / 2;
    if (deLab([L, a * k, b * k]) === null) no = k;
    else si = k;
  }
  return deLab([L, a * si, b * si]) ?? Math.round(Math.max(0, Math.min(1, L)) * 255) * 65793;
}
function leerColor(s) {
  const t = s.normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff"'«»“”`]/g, "").trim().replace(/[;,.]+$/, "").replace(/^(?:(?:background-)?color|hex|rgb)\s*[:=]\s*|^hex\s+|^0x/i, "").trim();
  if (!t) return { mal: "vacio" };
  const h = /^#?\s*([0-9a-f]+)$/i.exec(t)?.[1].toUpperCase();
  if (h && [3, 4, 6, 8].includes(h.length)) {
    const l = h.length < 6 ? [...h].map((c2) => c2 + c2).join("") : h;
    return l.length === 8 && !l.endsWith("FF") ? { mal: "con_transparencia" } : { hex: "#" + l.slice(0, 6), corto: h.length < 6 };
  }
  const f = /^(rgba?)?\s*\(?\s*(\d{1,3})\s*[,;\s]\s*(\d{1,3})\s*[,;\s]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)?$/i.exec(t);
  if (!f) return { mal: "color_malo" };
  const c = [f[2], f[3], f[4]].map(Number);
  if (c.some((v) => v > 255)) return { mal: "color_malo" };
  if (f[5] !== void 0 && Number(f[5]) < (f[6] ? 100 : 1)) return { mal: "con_transparencia" };
  return { hex: hexDe(c[0] << 16 | c[1] << 8 | c[2]), corto: f[4].length < 3 && !t.endsWith(")") };
}

// contenido/motores/colores/motor.ts
var coloresDe = (h, o) => [.../* @__PURE__ */ new Set([...escoger(h.grupos, o.cuantos).map((g2) => g2.hex), ...o.mas ?? []])];
var armados = /* @__PURE__ */ new WeakMap();
var motor = {
  precargar: () => precargar(),
  soltar: soltarFotos,
  convertir: (f, extra) => sinLanzar(async () => {
    const foto = await abrir(f), grupos = await mirarColores(foto, extra?.avance);
    if (!grupos.length) fallar("todo_transparente");
    return { foto, grupos };
  }, "no_se_pudo"),
  armar: async (h, o) => {
    const colores = coloresDe(h, o), p = plano(colores.length), { blob } = await aImagen2(p.w, p.h, (x) => pintarPaleta(x, colores), "image/png");
    const sale = new File([blob], nom(h.foto.f, o.fin), { type: "image/png" });
    armados.set(sale, colores);
    return sale;
  },
  /** Vuelve a abrir la paleta: sus medidas, y en cada cuadro el color de su código. */
  comprobar: async (salida) => {
    const u = URL.createObjectURL(salida), colores = armados.get(salida);
    try {
      if (!colores) throw new Fallo("no_se_pudo");
      const img = await abrirImagen(u);
      return { completa: estaBien(img, img.naturalWidth, img.naturalHeight, colores), miniatura: null };
    } catch (e) {
      apuntar(e);
      return { completa: false, miniatura: null };
    } finally {
      URL.revokeObjectURL(u);
    }
  }
};
export {
  MINIMOS,
  ampliar,
  coloresDe,
  contraste,
  cortado,
  escoger,
  hexDe,
  labDe,
  ladoDe,
  leerColor,
  leerPunto,
  lejos,
  motor,
  numeroDe,
  parecido,
  plano,
  rgbDe
};
