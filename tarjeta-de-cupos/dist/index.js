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
var aBlob = (c, tipo, calidad) => new Promise((ok, no2) => c.toBlob((b) => b?.size ? ok(b) : no2(new Fallo("imagen_grande")), tipo, calidad));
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
var soltarFotos = () => {
  listas = /* @__PURE__ */ new WeakMap();
};
var liso = (x, W, H, color) => {
  x.fillStyle = color;
  x.fillRect(0, 0, W, H);
};
var FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
async function aImagen2(W, H, pintar2, tipo = "image/jpeg", q = 0.95) {
  const c = lz(W, H);
  try {
    pintar2(cx(c), c);
    return { w: c.width, h: c.height, blob: await aBlob(c, tipo, q) };
  } finally {
    suelta(c);
  }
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

// src/lib/kop/archivos.ts
var langPagina = () => typeof document !== "undefined" && document.documentElement.lang || "es";
function formaPlural(n, varios) {
  if (typeof varios === "string") return varios;
  return varios[new Intl.PluralRules(langPagina()).select(n)] ?? varios.other ?? Object.values(varios)[0] ?? "";
}

// contenido/motores/tarjeta-de-cupos/datos.ts
var DISENOS = ["claro", "oscuro", "calido", "frio"];
var PALABRAS = ["cupos", "plazas", "lugares", "entradas"];
var TOPES = { dias: 7, horasDia: 10, horas: 40, filas: 10, tallas: 16, columnas: 4, equipos: 8, numero: 9999, texto: 80 };
var LETRAS = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
var dos = (n) => String(n).padStart(2, "0");
var hoyDe = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
var horaDe = (d) => `${dos(d.getHours())}:${dos(d.getMinutes())}`;
function partes(f) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f);
  if (!m) return null;
  const a = +m[1], b = +m[2], c = +m[3], d = new Date(Date.UTC(a, b - 1, c));
  return a >= 2e3 && a < 2100 && d.getUTCMonth() === b - 1 && d.getUTCDate() === c ? [a, b, c] : null;
}
var esHora = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
function diaMas(f, n) {
  const p = partes(f), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
}
function diceFecha(f, lang, conDia2 = true) {
  const p = partes(f);
  if (!p) return "";
  const s = new Intl.DateTimeFormat(lang, { ...conDia2 ? { weekday: "long" } : {}, day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(p[0], p[1] - 1, p[2])));
  return /^es/.test(lang) ? s.replace(",", "") : s;
}
function diceHora(h, lang, reloj) {
  const [a, b] = h.split(":").map(Number), d = new Date(Date.UTC(2027, 0, 15, a, b));
  const o = reloj === "24" ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : { hour: "numeric", ...b ? { minute: "2-digit" } : {}, hour12: true };
  return new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(d);
}
var relojDe = (lang) => /^es/.test(lang) || new Intl.DateTimeFormat(lang, { hour: "numeric" }).resolvedOptions().hour12 ? "12" : "24";
var mayuscula = (s, lang) => {
  const [a = "", ...b] = Array.from(s);
  return a.toLocaleUpperCase(lang) + b.join("");
};
var conDia = (dias, fecha) => !partes(fecha) || dias.some((d) => d.fecha === fecha) || dias.length >= TOPES.dias ? dias : [...dias, { fecha, horas: [] }].sort((a, b) => a.fecha < b.fecha ? -1 : 1);
var cuantasHoras = (dias) => dias.reduce((n, d) => n + d.horas.length, 0);
var conHora = (dias, fecha, h) => dias.map((d) => d.fecha !== fecha || !esHora(h) || d.horas.some((x) => x.h === h) || d.horas.length >= TOPES.horasDia || cuantasHoras(dias) >= TOPES.horas ? d : { ...d, horas: [...d.horas, { h, o: false }].sort((a, b) => a.h < b.h ? -1 : 1) });
var pasado = (dias, ahora2) => {
  const hoy = hoyDe(ahora2), va = horaDe(ahora2);
  return { dias: dias.filter((d) => d.fecha < hoy).map((d) => d.fecha), horas: dias.filter((d) => d.fecha === hoy).flatMap((d) => d.horas.filter((h) => !h.o && h.h <= va).map((h) => h.h)) };
};
var CERO = [48, 1632, 1776, 2406, 2534, 3664, 65296];
var cifras = (s) => Array.from(s.normalize("NFKC")).map((c) => {
  const k = c.codePointAt(0), z = CERO.find((b) => k >= b && k < b + 10);
  return z === void 0 ? c : String(k - z);
}).join("");
var claveTalla = (t) => cifras(t).replace(/(\d)[,\u066b](?=\d)/g, "$1.").toUpperCase();
function leerTallas(s) {
  const seguidas2 = !/,\s/.test(s.trim());
  let l = s.replace(/(\d),5(?!\d)/g, (x, n, i) => n === "4" && seguidas2 && !/\d/.test(s[i - 1] ?? "") && (/(^|,)3,$/.test(s.slice(0, i)) || /^,6(?!\d)/.test(s.slice(i + 3))) ? x : `${n}5`).split(/[,;\n\u060c\u3001\uff0c]+/).map((x) => x.replace(/\u0001/g, ",").replace(/\s+/g, " ").trim()).filter(Boolean);
  if (l.length === 1 && /^(\d+([.,]5)?( \d+([.,]5)?)+|(\d*X*[SL]|M)( (\d*X*[SL]|M))+)$/i.test(l[0])) l = l[0].split(" ");
  const ya = /* @__PURE__ */ new Set();
  return l.filter((x) => {
    const k = claveTalla(x);
    return ya.has(k) ? false : (ya.add(k), true);
  });
}
function tallasDe(d, lang) {
  if (d.clase === "letras") return LETRAS;
  if (d.clase === "otras") return leerTallas(d.otras);
  const f = new Intl.NumberFormat(lang, { useGrouping: false, maximumFractionDigits: 1 }), r = [];
  for (let x = Math.min(d.desde, d.hasta); x <= Math.max(d.desde, d.hasta) + 1e-9 && r.length < 200; x += d.cada) r.push(f.format(x));
  return r;
}
var columnasDe = (d) => d.separar === "nada" ? d.columnas.slice(0, 1) : d.columnas;
var estadoDe = (c, talla) => {
  const k = claveTalla(talla);
  return Object.hasOwn(c.marcas, k) ? c.marcas[k] : 0;
};
var MAX = 1e14;
var cruda = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function leerMonto(texto2, suyo = "") {
  let s = cifras(texto2).replace(/\u066b/g, ",").replace(/\u066c/g, ".").replace(/[−–]/g, "-");
  if (/[\p{L}\p{Sc}]/u.test(suyo)) s = s.replace(new RegExp(cruda(suyo.trim().normalize("NFKC")), "giu"), " ");
  s = s.replace(/S\/\.?|R\$|\bBs\.?|\bRs\.?|\p{Sc}/giu, " ").trim().replace(/^[A-Z]{1,3}(?![A-Za-z])|\b(?:USD|EUR|COP|MXN|ARS|CLP|PEN|UYU|BOB|PYG|VES|GTQ|HNL|NIO|CRC|DOP|BRL|GBP|CAD|AUD)$/g, "").replace(/\s+(?=[\u0301'’`])/g, "");
  s = s.replace(/^(\d{1,3})['’`\u0301](\d{3}([.,])\d{3}(?!\d))/, "$1$3$2");
  s = s.replace(/[\s'’`\u0301]+/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const puntos = s.split(".").length - 1, comas = s.split(",").length - 1;
  let entero3 = s, decimal = "";
  const corta = (i) => {
    entero3 = s.slice(0, i);
    decimal = s.slice(i + 1);
  };
  if (puntos && comas) {
    const i = Math.max(s.lastIndexOf("."), s.lastIndexOf(",")), c = s[i];
    if ((c === "." ? puntos : comas) > 1) return null;
    corta(i);
    if (decimal.length > 2) return null;
  } else if (puntos + comas === 1) {
    const i = s.search(/[.,]/), a = i, b = s.length - i - 1;
    if (b !== 3 || a > 3 || s[0] === "0") corta(i);
    if (decimal.length > 2 && s[0] !== "0") return null;
  }
  if (/[.,]/.test(entero3)) {
    const g2 = entero3.split(/[.,]/), signos = new Set(entero3.replace(/\d/g, ""));
    if (signos.size > 1 || g2.at(-1).length !== 3 || !(g2.slice(1).every((x) => x.length === 3) && g2[0].length <= 3) && !(g2.slice(1, -1).every((x) => x.length === 2) && g2[0].length <= 2)) return null;
    entero3 = g2.join("");
  }
  const n = Number(entero3) * 100 + Math.round(Number((decimal + "000").slice(0, 3)) / 10);
  return Number.isSafeInteger(n) && n <= MAX ? n : null;
}
var porciento = (va, meta) => Number(BigInt(va) * BigInt(100) / BigInt(meta));
var raya = (meta, i) => Math.round(meta * i / 10);
function cuentasDe(d) {
  const suyo = d.que === "dinero" ? d.simbolo : d.palabra, equipos = d.porEquipos ? d.equipos.filter((e) => e.nombre.trim() || e.lleva.trim()).map((e) => ({ nombre: e.nombre.trim(), lleva: e.lleva.trim() ? leerMonto(e.lleva, suyo) : 0 })) : [];
  const m = leerMonto(d.meta, suyo), suma = equipos.some((e) => e.lleva === null) ? null : equipos.reduce((n, e) => n + e.lleva, 0);
  return { meta: m && m > 0 ? m : null, va: d.porEquipos ? suma : d.va.trim() ? leerMonto(d.va, suyo) : 0, equipos };
}
var COMUN = { titulo: null, negocio: "", hacer: "", medida: "historia", diseno: "claro", actualizado: true };
var FILA = { nombre: "", cuando: "", quedan: null, total: null };
var COLUMNA = { nombre: "", marcas: {} };
var EQUIPO = { nombre: "", lleva: "" };
function nuevo(accion, lang, ahora2) {
  const t = {
    citas: { ...COMUN, dias: [{ fecha: hoyDe(ahora2), horas: [] }], ocupadas: "tachadas", reloj: relojDe(lang), servicio: "" },
    cupos: { ...COMUN, filas: [FILA], palabra: "cupos", numero: "siempre", pocos: 5 },
    tallas: { ...COMUN, producto: "", clase: "letras", desde: 35, hasta: 40, cada: 1, otras: "", separar: "nada", columnas: [COLUMNA], agotadas: "tachadas" },
    colecta: { ...COMUN, meta: "", va: "", que: "dinero", simbolo: "$", palabra: "", forma: "termometro", mostrar: "todo", hasta: "", porEquipos: false, equipos: [EQUIPO, EQUIPO], hoja: "carta", vacio: false }
  };
  return t[accion];
}
var esObjeto = (x) => !!x && typeof x === "object" && !Array.isArray(x);
function sanear(accion, crudo, lang, ahora2) {
  if (!esObjeto(crudo)) return null;
  const base = nuevo(accion, lang, ahora2), texto2 = (x) => typeof x === "string" ? x.slice(0, 400) : "";
  const num = (x, max = TOPES.numero) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max ? x : null;
  const lista = (x, max) => Array.isArray(x) && x.every(esObjeto) ? x.slice(0, max) : null;
  const UNA = {
    medida: accion === "colecta" ? ["historia", "publicacion", "hoja"] : ["historia", "publicacion"],
    diseno: DISENOS,
    ocupadas: ["tachadas", "ocultas"],
    agotadas: ["tachadas", "ocultas"],
    reloj: ["12", "24"],
    palabra: accion === "cupos" ? PALABRAS : [],
    numero: ["siempre", "pocos"],
    clase: ["letras", "numeros", "otras"],
    separar: ["nada", "sede", "color"],
    que: ["dinero", "otra"],
    forma: ["termometro", "barra"],
    mostrar: ["todo", "porcentaje"],
    hoja: ["carta", "a4"],
    cada: [0.5, 1, 2]
  };
  const r = { ...base };
  for (const [k, v] of Object.entries(base)) {
    const x = crudo[k];
    if (x === void 0) continue;
    if (k === "titulo") r[k] = typeof x === "string" ? texto2(x) : null;
    else if (UNA[k]?.length) {
      if (UNA[k].includes(x)) r[k] = x;
    } else if (typeof v === "string") r[k] = texto2(x);
    else if (typeof v === "boolean") {
      if (typeof x === "boolean") r[k] = x;
    } else if (typeof v === "number") r[k] = num(x, k === "pocos" ? 99 : 200) ?? v;
  }
  if (accion === "citas") {
    const l = lista(crudo.dias, 50);
    if (!l) return null;
    let dias = [];
    for (const d of l) {
      const f = texto2(d.fecha), hs = lista(d.horas, 50);
      if (!partes(f) || !hs || dias.some((y) => y.fecha === f)) continue;
      dias = conDia(dias, f);
      for (const h of hs) {
        dias = conHora(dias, f, texto2(h.h));
        if (h.o === true) dias = dias.map((y) => y.fecha === f ? { ...y, horas: y.horas.map((z) => z.h === h.h ? { ...z, o: true } : z) } : y);
      }
    }
    r.dias = dias;
  }
  if (accion === "cupos") {
    const l = lista(crudo.filas, TOPES.filas);
    if (!l) return null;
    r.filas = l.length ? l.map((f) => ({ nombre: texto2(f.nombre), cuando: texto2(f.cuando), quedan: num(f.quedan), total: num(f.total) })) : [FILA];
  }
  if (accion === "tallas") {
    const l = lista(crudo.columnas, TOPES.columnas);
    if (!l?.length) return null;
    r.columnas = l.map((c) => ({ nombre: texto2(c.nombre), marcas: Object.fromEntries(Object.entries(esObjeto(c.marcas) ? c.marcas : {}).filter(([, v]) => v === 1 || v === 2).slice(0, 200).map(([k, v]) => [claveTalla(k), v])) }));
    if (r.separar !== "nada" && l.length < 2) r.columnas.push(COLUMNA);
  }
  if (accion === "colecta") {
    const l = lista(crudo.equipos, TOPES.equipos);
    if (!l) return null;
    r.equipos = l.map((e) => ({ nombre: texto2(e.nombre), lleva: texto2(e.lleva) }));
    while (r.equipos.length < 2) r.equipos.push(EQUIPO);
    if (r.hasta && !partes(r.hasta)) r.hasta = "";
  }
  return r;
}
var LLAVE = "kop-tarjeta-";
function leerGuardado(accion, lang, ahora2) {
  try {
    const s = localStorage.getItem(LLAVE + accion);
    return s ? sanear(accion, JSON.parse(s), lang, ahora2) : null;
  } catch {
    return null;
  }
}
function guardarDatos(accion, d) {
  try {
    localStorage.setItem(LLAVE + accion, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
function borrarGuardado(accion) {
  try {
    localStorage.removeItem(LLAVE + accion);
  } catch {
  }
}

// contenido/motores/tarjeta-de-cupos/modelo.ts
var limpio = (s) => s.normalize("NFC").replace(/[\p{Cc}\u2028\u2029]+/gu, " ").replace(/\s+/g, " ").trim();
var pon = (t, v) => t.replace(/\{([A-Z]+)\}/g, (x, k) => k in v ? String(v[k]) : x);
var seguidas = (l) => l.filter((x) => !!x).reduce((a, b) => a + (a.endsWith(".") ? " " : ". ") + b);
var par = (n, [uno, varios], lang, v = {}) => {
  const comoUno = n !== 1 && typeof varios !== "string" && /1/.test(uno) && new Intl.PluralRules(lang).select(n) === "one";
  return pon(n === 1 ? uno : comoUno ? uno.replace("1", "{N}") : formaPlural(n, varios), { ...v, N: new Intl.NumberFormat(lang).format(n) });
};
function dineroDe(d, lang) {
  const s = limpio(d.que === "dinero" ? d.simbolo : d.palabra);
  const detras = d.que === "otra" || s === "\u20AC" && new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).formatToParts(1).at(-1)?.type === "currency";
  return (c) => {
    const n = new Intl.NumberFormat(lang, { useGrouping: "always", minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100);
    const m = d.que === "otra" && c % 100 ? new Intl.NumberFormat(lang, { useGrouping: "always", maximumFractionDigits: 2 }).format(c / 100) : n;
    return !s ? m : detras ? `${m}\xA0${s}` : Array.from(s).length > 1 ? `${s}\xA0${n}` : s + n;
  };
}
var pctDe = (n, lang) => new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 }).format(n / 100);
function faltaAlgo(accion, datos, lang) {
  if (accion === "citas") {
    const d2 = datos, hs = d2.dias.flatMap((x) => x.horas);
    return !hs.length ? "vacio" : d2.ocupadas === "ocultas" && hs.every((h) => h.o) ? "todo_ocupado" : null;
  }
  if (accion === "cupos") {
    const d2 = datos, l = d2.filas.filter((f) => f.nombre.trim() || f.cuando.trim() || f.quedan !== null || f.total !== null);
    return !l.length ? "vacio" : l.some((f) => !f.nombre.trim()) ? "falta_nombre" : l.some((f) => f.quedan === null) ? "falta_cupos" : l.some((f) => f.total !== null && f.quedan > f.total) ? "quedan_mas" : null;
  }
  if (accion === "tallas") {
    const d2 = datos, l = tallasDe(d2, lang), cs = columnasDe(d2);
    if (!l.length) return "sin_tallas";
    if (l.length > TOPES.tallas) return "muchas_tallas";
    if (!cs.some((c2) => l.some((x) => estadoDe(c2, x)))) return "vacio";
    return d2.separar !== "nada" && cs.some((c2) => !c2.nombre.trim()) ? "falta_nombre" : null;
  }
  const d = datos, c = cuentasDe(d);
  if (!d.meta.trim() && !d.va.trim() && !c.equipos.length) return "vacio";
  if (c.meta === null) return "meta_mala";
  if (d.medida === "hoja" && d.vacio) return null;
  if (c.va === null) return "monto_malo";
  return d.porEquipos && !c.equipos.length ? "falta_equipo" : c.equipos.some((e) => !e.nombre) ? "falta_nombre" : null;
}
function modeloDe(accion, datos, t, lang, ahora2, foto = null) {
  const d = datos, sub = [], renglones = [];
  let propuesto = "", cuerpo, hasta = "", reloj = relojDe(lang);
  if (accion === "citas") {
    const c = d, tachadas = c.ocupadas === "tachadas", todas = c.dias.flatMap((x) => x.horas);
    reloj = c.reloj;
    const dias = c.dias.map((x) => ({ nombre: mayuscula(diceFecha(x.fecha, lang), lang), horas: x.horas.filter((h) => tachadas || !h.o).map((h) => ({ dice: diceHora(h.h, lang, c.reloj), ocupada: h.o })) })).filter((x) => x.horas.length);
    propuesto = todas.length && todas.every((h) => h.o) ? t.agendaLlena : t.agenda;
    if (limpio(c.servicio)) sub.push(limpio(c.servicio));
    for (const x of dias) {
      const libres = x.horas.filter((h) => !h.ocupada).map((h) => h.dice), no2 = x.horas.filter((h) => h.ocupada).map((h) => h.dice);
      renglones.push(`${x.nombre}: ${seguidas([libres.join(" \xB7 "), no2.length && pon(t.ocupadas, { HORAS: no2.join(" \xB7 ") })])}`);
    }
    cuerpo = { que: "citas", dias };
  } else if (accion === "cupos") {
    const c = d, n = (x) => new Intl.NumberFormat(lang).format(x);
    const filas = c.filas.filter((f) => f.nombre.trim() || f.cuando.trim()).map((f) => {
      const q = f.quedan, dice = q === null ? "" : q === 0 ? t.lleno : c.numero === "pocos" && q > c.pocos ? t.hay[c.palabra] : f.total ? par(q, t.quedanDe[c.palabra], lang, { T: n(f.total) }) : par(q, t.quedan[c.palabra], lang);
      return { nombre: limpio(f.nombre), cuando: limpio(f.cuando), dice, lleno: q === 0 };
    });
    propuesto = filas.length && filas.every((f) => f.lleno) ? t.todoLleno : t.ultimos[c.palabra];
    for (const f of filas) renglones.push(`${[f.nombre, f.cuando].filter(Boolean).join(", ")}: ${f.dice}`);
    cuerpo = { que: "cupos", filas };
  } else if (accion === "tallas") {
    const c = d, cs = columnasDe(c), ls = tallasDe(c, lang).slice(0, TOPES.tallas), nombres = cs.map((x, i) => limpio(x.nombre) || `${c.separar === "color" ? t.color : t.sede} ${i + 1}`);
    const filas = ls.map((talla) => ({ talla, estados: cs.map((x) => estadoDe(x, talla)) })).filter((f) => c.agotadas === "tachadas" || f.estados.some(Boolean));
    propuesto = t.tallas;
    if (limpio(c.producto)) sub.push(limpio(c.producto));
    cs.forEach((_, i) => {
      const hay = filas.filter((f) => f.estados[i]).map((f) => f.estados[i] === 2 ? `${f.talla} (${t.una})` : f.talla), no2 = filas.filter((f) => !f.estados[i]).map((f) => f.talla);
      const dice = hay.length || no2.length ? seguidas([hay.join(" \xB7 "), no2.length && pon(t.agotadas, { TALLAS: no2.join(" \xB7 ") })]) : "";
      renglones.push(c.separar === "nada" ? dice : `${nombres[i]}: ${dice}`);
    });
    cuerpo = { que: "tallas", columnas: c.separar === "nada" ? null : nombres, filas, palabras: [t.no, t.si, t.una], foto };
  } else {
    const c = d, k = cuentasDe(c), $ = dineroDe(c, lang), meta = k.meta, va = k.va ?? 0, vacio = c.medida === "hoja" && c.vacio, todo = c.mostrar === "todo";
    const p = meta ? porciento(va, meta) : 0, mayor = Math.max(1, ...k.equipos.map((e) => e.lleva ?? 0));
    const pct = !meta || vacio ? "" : va > 0 && p < 1 ? pon(t.menosDe, { P: pctDe(1, lang) }) : pctDe(p, lang);
    const cifras2 = !meta ? "" : vacio ? pon(t.meta, { B: $(meta) }) : todo ? pon(t.van, { A: $(va), B: $(meta) }) : "", resta = meta ? meta - va : 0;
    const falta = !meta || vacio ? "" : resta <= 0 ? t.cumplida : todo ? pon(resta === 100 ? t.falta[0] : formaPlural(resta / 100, t.falta[1]), { A: $(resta) }) : "";
    propuesto = t.meta1;
    if (c.hasta) hasta = pon(t.hasta, { FECHA: diceFecha(c.hasta, lang, false) });
    const equipos = vacio ? [] : k.equipos.map((e) => ({ nombre: limpio(e.nombre), dice: todo ? $(e.lleva ?? 0) : meta ? ((x) => x < 1 && e.lleva ? pon(t.menosDe, { P: pctDe(1, lang) }) : pctDe(x, lang))(porciento(e.lleva ?? 0, meta)) : "", parte: (e.lleva ?? 0) / mayor }));
    const rayas = vacio && meta ? Array.from({ length: 10 }, (_, i) => ({ en: (i + 1) / 10, dice: $(raya(meta, i + 1)) })) : c.forma === "barra" ? [] : [1, 2, 3, 4].map((i) => ({ en: i / 4, dice: pctDe(i * 25, lang) }));
    renglones.push(...[pct, cifras2, falta, ...equipos.map((e) => `${e.nombre}: ${e.dice}`)].filter(Boolean));
    cuerpo = { que: "colecta", forma: c.forma, parte: meta ? Math.min(1, va / meta) : 0, pct, cifras: cifras2, falta, equipos, rayas, vacio };
  }
  const titulo = d.titulo === null ? propuesto : limpio(d.titulo), negocio = limpio(d.negocio), hacer = limpio(d.hacer);
  const conHora2 = d.actualizado && !(cuerpo.que === "colecta" && cuerpo.vacio), actualizado = conHora2 ? pon(t.actualizado, { FECHA: diceFecha(hoyDe(ahora2), lang, false), HORA: new Intl.DateTimeFormat(lang, reloj === "24" ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" } : { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(/* @__PURE__ */ new Date(`2027-01-15T${horaDe(ahora2)}:00Z`)) }) : "";
  const texto2 = [[titulo, negocio, ...sub].filter(Boolean).join("\n"), renglones.join("\n"), [hacer, hasta, actualizado].filter(Boolean).join("\n")].filter(Boolean).join("\n\n");
  return { accion, lang, rtl: /^(ar|he|fa|ur|ps|sd|ug|yi|dv|ckb)\b/.test(lang), medida: d.medida, papel: accion === "colecta" ? d.hoja : "carta", diseno: d.medida === "hoja" ? "claro" : d.diseno, titulo, negocio, sub, hacer, hasta, actualizado, cuerpo, texto: texto2 };
}
function dichos(m) {
  const c = m.cuerpo, l = [m.titulo, m.negocio, ...m.sub, m.hacer, m.hasta, m.actualizado];
  if (c.que === "citas") l.push(...c.dias.flatMap((d) => [d.nombre, ...d.horas.map((h) => h.dice)]));
  if (c.que === "cupos") l.push(...c.filas.flatMap((f) => [f.nombre, f.cuando, f.dice]));
  if (c.que === "tallas") l.push(...c.columnas ?? [], ...c.filas.map((f) => f.talla));
  if (c.que === "colecta") l.push(c.pct, c.cifras, c.falta, ...c.rayas.map((r) => r.dice), ...c.equipos.flatMap((e) => [e.nombre, e.dice]));
  return l.filter(Boolean);
}
function sin(m, n) {
  const c = structuredCloneDe(m.cuerpo);
  for (let i = 0; i < n; i++) {
    if (c.que === "citas") {
      const d = c.dias.reduce((a, b) => b.horas.length > a.horas.length ? b : a);
      d.horas.pop();
      c.dias = c.dias.filter((x) => x.horas.length);
      if (!c.dias.length) return null;
    } else if (c.que === "cupos") {
      c.filas.splice(c.filas.reduce((a, f, j, l) => f.nombre.length + f.cuando.length > l[a].nombre.length + l[a].cuando.length ? j : a, 0), 1);
      if (!c.filas.length) return null;
    } else if (c.que === "tallas") {
      c.filas.pop();
      if (!c.filas.length) return null;
    } else {
      c.equipos.pop();
      if (!c.equipos.length) return null;
    }
  }
  return { ...m, cuerpo: c };
}
function structuredCloneDe(c) {
  return c.que === "citas" ? { ...c, dias: c.dias.map((d) => ({ ...d, horas: [...d.horas] })) } : c.que === "cupos" ? { ...c, filas: [...c.filas] } : c.que === "tallas" ? { ...c, filas: [...c.filas] } : { ...c, equipos: [...c.equipos] };
}
var exige = (accion, d, lang) => {
  const k = faltaAlgo(accion, d, lang);
  if (k) fallar(k);
};

// contenido/motores/tarjeta-de-cupos/pintar.ts
var COLORES = {
  claro: { fondo: "#ffffff", tinta: "#1b1b1f", suave: "#5f5f69", acento: "#1b1b1f", sobre: "#ffffff", pista: "#dcdce2" },
  oscuro: { fondo: "#17171b", tinta: "#ffffff", suave: "#b4b4bf", acento: "#f4f4f6", sobre: "#17171b", pista: "#45454f" },
  calido: { fondo: "#fff4e8", tinta: "#3a2415", suave: "#78563e", acento: "#b83c08", sobre: "#ffffff", pista: "#efd3b8" },
  frio: { fondo: "#eaf4f8", tinta: "#10303f", suave: "#44626f", acento: "#0b5c7a", sobre: "#ffffff", pista: "#bfd9e4" }
};
var DERECHA = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
var LETRA = /\p{L}/u;
var haciaDe = (t) => DERECHA.test(LETRA.exec(t)?.[0] ?? "") ? "rtl" : "ltr";
function pintar(x, r, diseno) {
  const C = COLORES[diseno];
  liso(x, r.W, r.H, C.fondo);
  for (const q of r.cajas) {
    if (q.que === "foto") {
      x.save();
      x.beginPath();
      x.roundRect(q.x, q.y, q.w, q.h, 24);
      x.clip();
      liso(x, r.W, r.H, "#ffffff");
      x.drawImage(q.foto.img, 0, 0, q.foto.w, q.foto.h, q.x, q.y, q.w, q.h);
      x.restore();
    } else if (q.que === "forma") {
      const camino = () => {
        x.beginPath();
        x.roundRect(q.x, q.y, q.w, q.h, q.r);
      };
      if (q.relleno) {
        camino();
        x.fillStyle = C[q.relleno];
        x.fill();
      }
      if (q.llena) {
        x.save();
        camino();
        x.clip();
        x.fillStyle = C.acento;
        const l = q.hacia === "arriba" ? q.h * q.llena : q.w * q.llena;
        if (q.hacia === "arriba") x.fillRect(q.x, q.y + q.h - l, q.w, l);
        else x.fillRect(q.hacia === "izquierda" ? q.x + q.w - l : q.x, q.y, l, q.h);
        x.restore();
      }
      if (q.borde) {
        const g2 = (q.grosor ?? 2) / 2;
        x.beginPath();
        x.roundRect(q.x + g2, q.y + g2, q.w - 2 * g2, q.h - 2 * g2, Math.max(0, q.r - g2));
        x.strokeStyle = C[q.borde];
        x.lineWidth = g2 * 2;
        x.stroke();
      }
    } else {
      x.font = `${q.peso} ${q.tam}px ${FUENTE}`;
      x.fillStyle = C[q.tono];
      x.textBaseline = "alphabetic";
      x.textAlign = q.al;
      x.direction = haciaDe(q.dato);
      const px = q.al === "left" ? q.x : q.al === "right" ? q.x + q.w : q.x + q.w / 2, lh = q.h / q.lineas.length;
      q.lineas.forEach((l, i) => {
        x.fillText(l, px, q.y + i * lh + lh / 2 + q.tam * 0.35);
        if (q.tachado) {
          const w = x.measureText(l).width, x0 = q.al === "left" ? px : q.al === "right" ? px - w : px - w / 2;
          x.fillRect(x0 - 6, q.y + i * lh + lh / 2 + q.tam * 0.03, w + 12, Math.max(3, q.tam * 0.07));
        }
      });
    }
  }
  x.textAlign = "left";
  x.direction = "ltr";
}

// contenido/motores/tarjeta-de-cupos/reparto.ts
var MINIMA = 32;
var MEDIDAS = { historia: [1080, 1920], publicacion: [1080, 1350], carta: [1224, 1584], a4: [1190, 1684] };
function marcoDe(m) {
  const [W, H] = MEDIDAS[m.medida === "hoja" ? m.papel : m.medida], [a, b, x] = m.medida === "historia" ? [250, 340, 64] : m.medida === "hoja" ? [84, 84, 84] : [64, 64, 64];
  return { W, H, zona: { x, y: a, w: W - 2 * x, h: H - a - b } };
}
var regla = null;
var anchos = /* @__PURE__ */ new Map();
function ancho(t, tam, peso) {
  const k = peso + t;
  let w = anchos.get(k);
  if (w === void 0) {
    regla ?? (regla = lienzo(1, 1).getContext("2d"));
    regla.font = `${peso} 100px ${FUENTE}`;
    w = regla.measureText(t).width;
    if (anchos.size > 4e3) anchos.clear();
    anchos.set(k, w);
  }
  return w * tam / 100 * 1.01;
}
var PEGADA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
var trozos = (t, de) => typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter(void 0, { granularity: de }).segment(t), (s) => s.segment) : Array.from(t);
function partir(t, tam, peso, max, fuerza) {
  const r = [];
  let l = "";
  for (const q of t.split(/[ \t\n]+/).filter(Boolean)) {
    let piezas = [q];
    if (PEGADA.test(q)) {
      piezas = [];
      for (const s of trozos(q, "word")) if (piezas.length && /^[\p{P}\p{M}ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u.test(s)) piezas[piezas.length - 1] += s;
      else piezas.push(s);
    }
    for (const [i, p] of piezas.entries()) {
      const une = l + (l && !i ? " " : "") + p;
      if (ancho(une, tam, peso) <= max) {
        l = une;
        continue;
      }
      if (ancho(p, tam, peso) <= max) {
        r.push(l);
        l = p;
        continue;
      }
      if (!fuerza) return null;
      if (l) {
        r.push(l);
        l = "";
      }
      for (const g2 of trozos(p, "grapheme")) {
        if (l && ancho(l + g2, tam, peso) > max) {
          r.push(l);
          l = "";
        }
        l += g2;
      }
    }
  }
  if (l) r.push(l);
  return r;
}
var ALTO = 1.3;
var entre = (a, b, k) => a + (b - a) * k;
var No = class extends Error {
};
var no = () => {
  throw new No();
};
function bloque(t, tam, peso, max, k) {
  const lineas = partir(t, tam, peso, max, k === 0) ?? no();
  return { dato: t, lineas, tam, peso, w: Math.max(0, ...lineas.map((l) => ancho(l, tam, peso))), h: lineas.length * tam * ALTO };
}
var texto = (b, rol, x, y, w, al, tono, tachado = false) => ({ que: "texto", rol, dato: b.dato, lineas: b.lineas, tam: b.tam, peso: b.peso, tono, al, ...tachado ? { tachado } : {}, x: al === "left" ? x : al === "right" ? x + w - b.w : x + (w - b.w) / 2, y, w: b.w, h: b.h });
var raya2 = (x, y, w) => ({ que: "forma", rol: "linea", x, y, w, h: 2, r: 0, relleno: "pista" });
function pastilla(x, y, w, h, b, libre, rol, debajo) {
  const hh = b.h + (debajo?.h ?? 0), y0 = y + (h - hh) / 2, tono = libre ? "sobre" : "suave";
  return [
    { que: "forma", rol: libre ? "libre" : "no", x, y, w, h, r: Math.min(h / 2, 30), ...libre ? { relleno: "acento" } : { borde: "pista", grosor: 3 } },
    texto(b, rol, x, y0, w, "center", tono, !libre),
    ...debajo ? [texto(debajo, "queda", x, y0 + b.h, w, "center", tono)] : []
  ];
}
function rejilla(items, x, w, s, rol, centro, min = 0) {
  const pw = Math.max(min, ...items.map((i) => Math.max(i.b.w, i.debajo?.w ?? 0))) + s * 0.8, ph = Math.max(...items.map((i) => i.b.h + (i.debajo?.h ?? 0))) + s * 0.5, g2 = s * 0.32;
  if (pw > w + 0.5) no();
  const caben = Math.min(items.length, Math.floor((w + g2) / (pw + g2))), filas = Math.ceil(items.length / caben);
  const por = Math.ceil(items.length / filas), cajas2 = [];
  items.forEach((it, i) => {
    const f = Math.floor(i / por), en = Math.min(por, items.length - f * por), x0 = centro ? x + (w - en * pw - (en - 1) * g2) / 2 : x;
    cajas2.push(...pastilla(x0 + i % por * (pw + g2), f * (ph + g2), pw, ph, it.b, it.libre, rol, it.debajo));
  });
  return { cajas: cajas2, alto: filas * ph + (filas - 1) * g2 };
}
var baja = (c, dy) => c.map((q) => ({ ...q, y: q.y + dy }));
function pila(l, aire) {
  let y = 0;
  const cajas2 = [];
  for (const p of l) if (p?.alto) {
    if (y) y += aire;
    cajas2.push(...baja(p.cajas, y));
    y += p.alto;
  }
  return { cajas: cajas2, alto: y };
}
var suelto = (b, rol, x, w, al, tono) => ({ cajas: [texto(b, rol, x, 0, w, al, tono)], alto: b.h });
function citas(c) {
  const tam = (k) => entre(MINIMA, c.dias.length === 1 ? 104 : 72, k);
  const horas = (d, s, max, k, pw) => d.horas.map((h) => ({ b: { ...bloque(h.dice, s, 700, max, k) }, libre: !h.ocupada, pw }));
  const apilado = (x, w, k) => {
    const s = tam(k), pw = Math.max(...c.dias.flatMap((d) => d.horas.map((h) => ancho(h.dice, s, 700))));
    return pila(c.dias.map((d) => pila([suelto(bloque(d.nombre, Math.max(MINIMA, s * 0.9), 700, w, k), "dia", x, w, "center", "tinta"), rejilla(horas(d, s, w - s * 0.8, k, pw), x, w, s, "hora", true, pw)], s * 0.35)), s * 1.05);
  };
  const alLado = (x, w, k) => {
    const s = tam(k), a = w * 0.3, g2 = 32, pw = Math.max(...c.dias.flatMap((d) => d.horas.map((h) => ancho(h.dice, s, 700)))), l = [];
    c.dias.forEach((d, i) => {
      const n = bloque(d.nombre, s, 700, a, k), r = rejilla(horas(d, s, w - a - g2 - s * 0.8, k, pw), x + a + g2, w - a - g2, s, "hora", false, pw), h = Math.max(n.h, r.alto);
      if (i) l.push({ cajas: [raya2(x, 0, w)], alto: 2 });
      l.push({ cajas: [texto(n, "dia", x, (h - n.h) / 2, a, "left", "tinta"), ...baja(r.cajas, (h - r.alto) / 2)], alto: h });
    });
    return pila(l, entre(10, 26, k));
  };
  return [apilado, alLado];
}
function cupos(c) {
  const insignia = (f, b, x, y, w, h, s) => {
    const pw = b.w + s * 0.9;
    return [{ que: "forma", rol: f.lleno ? "no" : "libre", x: x + w - pw, y, w: pw, h, r: Math.min(h / 2, 30), ...f.lleno ? { borde: "suave", grosor: 3 } : { relleno: "acento" } }, texto(b, "cupos", x + w - pw, y + (h - b.h) / 2, pw, "center", f.lleno ? "suave" : "sobre")];
  };
  const filas = (x, w, k) => {
    const s = entre(MINIMA, 60, k), g2 = 28, l = [], bs = c.filas.map((f) => f.dice ? bloque(f.dice, s, 700, w * 0.47 - s * 0.9, k) : null), bw = Math.max(0, ...bs.map((b) => b ? b.w + s * 0.9 : 0));
    if (k && bs.some((b) => b && b.lineas.length > 2)) no();
    c.filas.forEach((f, i) => {
      const a = w - bw - g2, t = pila([f.nombre ? suelto(bloque(f.nombre, s, 700, a, k), "nombre", x, a, "left", "tinta") : null, f.cuando ? suelto(bloque(f.cuando, Math.max(MINIMA, s * 0.8), 500, a, k), "cuando", x, a, "left", "suave") : null], 0), b = bs[i], bh = b ? b.h + s * 0.4 : 0, h = Math.max(t.alto, bh);
      if (i) l.push({ cajas: [raya2(x, 0, w)], alto: 2 });
      l.push({ cajas: [...baja(t.cajas, (h - t.alto) / 2), ...b ? insignia(f, b, x, (h - bh) / 2, w, bh, s) : []], alto: h });
    });
    return pila(l, entre(8, 34, k));
  };
  const apilado = (x, w, k) => {
    const s = entre(MINIMA, c.filas.length === 1 ? 92 : 64, k);
    return pila(c.filas.map((f) => pila([
      pila([f.nombre ? suelto(bloque(f.nombre, s, 700, w, k), "nombre", x, w, "center", "tinta") : null, f.cuando ? suelto(bloque(f.cuando, Math.max(MINIMA, s * 0.72), 500, w, k), "cuando", x, w, "center", "suave") : null], 0),
      f.dice ? ((b) => ({ cajas: insignia(f, b, x - (w - b.w - s * 0.9) / 2, 0, w, b.h + s * 0.45, s), alto: b.h + s * 0.45 }))(bloque(f.dice, s, 700, w - s * 0.9, k)) : null
    ], s * 0.4)), s * 1.3);
  };
  return c.filas.length <= 3 ? [apilado, filas] : [filas];
}
function tallas(c) {
  const conFoto = (h) => (x, w, k, alto) => {
    if (!c.foto) return h(x, w, k, alto);
    const g2 = entre(24, 44, k), p = h(x, w, k, alto), hay = alto - p.alto - g2, fh = Math.min(hay, 760, w * c.foto.h / c.foto.w), fw = fh * c.foto.w / c.foto.h;
    if (hay < entre(280, 460, k)) no();
    return pila([{ cajas: [{ que: "foto", foto: c.foto, x: x + (w - fw) / 2, y: 0, w: fw, h: fh }], alto: fh }, p], g2);
  };
  const [pNo, pHay, pUna] = c.palabras;
  if (!c.columnas) return [conFoto((x, w, k) => {
    const s = entre(MINIMA, c.filas.length <= 4 ? 112 : 92, k), chica = Math.max(MINIMA, s * 0.42);
    if (!c.filas.length) return { cajas: [], alto: 0 };
    return rejilla(c.filas.map((f) => ({ b: bloque(f.talla, s, 800, w - s * 0.8, k), libre: f.estados[0] > 0, debajo: f.estados[0] === 2 ? bloque(pUna, chica, 600, w - s * 0.8, k) : void 0 })), x, w, s, "talla", true, s * 1.1);
  })];
  return [conFoto((x, w, k) => {
    const s = entre(MINIMA, 54, k), g2 = entre(10, 18, k), n = c.columnas.length, ts = c.filas.map((f) => bloque(f.talla, s, 800, w * 0.3, k)), a = Math.max(s * 1.6, ...ts.map((b) => b.w)) + 8, cw = (w - a - g2 * n) / n, en = (i) => x + a + g2 + i * (cw + g2);
    const nombres = c.columnas.map((t) => bloque(t, Math.max(MINIMA, s * 0.86), 700, cw, k)), nh = Math.max(...nombres.map((b) => b.h)), l = [{ cajas: nombres.map((b, i) => texto(b, "columna", en(i), nh - b.h, cw, "center", "tinta")), alto: nh }];
    c.filas.forEach((f, j) => {
      const bs = f.estados.map((e) => bloque(e === 2 ? pUna : e ? pHay : pNo, Math.max(MINIMA, s * 0.8), e ? 700 : 500, cw - 12, k)), h = Math.max(ts[j].h, ...bs.map((b) => b.h)) + s * 0.3;
      l.push({ alto: h, cajas: [
        texto(ts[j], "talla", x, (h - ts[j].h) / 2, a, "left", f.estados.some(Boolean) ? "tinta" : "suave", !f.estados.some(Boolean)),
        ...bs.flatMap((b, i) => {
          const e = f.estados[i];
          return [...e ? [{ que: "forma", rol: "libre", x: en(i), y: 0, w: cw, h, r: Math.min(h / 2, 22), ...e === 1 ? { relleno: "acento" } : { borde: "acento", grosor: 4 } }] : [], texto(b, e === 2 ? "queda" : e ? "hay" : "nohay", en(i), (h - b.h) / 2, cw, "center", e === 1 ? "sobre" : e ? "tinta" : "suave")];
        })
      ] });
    });
    return pila(l, entre(7, 16, k));
  })];
}
function grande(t, tam, w, k) {
  for (let s = tam; s > 60; s -= 6) {
    const l = partir(t, s, 800, w, false);
    if (l && l.length <= 2) return bloque(t, s, 800, w, k);
  }
  return bloque(t, 60, 800, w, k);
}
function colecta(c) {
  const dichos2 = (x, w, k, al) => [
    ...c.pct ? [suelto(grande(c.pct, entre(84, 190, k), w, k), "pct", x, w, al, "tinta")] : [],
    ...c.cifras ? [suelto(bloque(c.cifras, entre(36, 56, k), 600, w, k), "cifras", x, w, al, "tinta")] : [],
    ...c.falta ? [suelto(bloque(c.falta, entre(36, 56, k), 700, w, k), "falta", x, w, al, "tinta")] : []
  ];
  const equipos = (x, w, k) => !c.equipos.length ? null : pila(c.equipos.map((e) => {
    const s = entre(MINIMA, 44, k), d = bloque(e.dice, s, 700, w * 0.5, k), n = bloque(e.nombre || " ", s, 600, w - d.w - 20, k), t = Math.max(n.h, d.h), bh = entre(14, 26, k);
    return { cajas: [...e.nombre ? [texto(n, "equipo", x, 0, w, "left", "tinta")] : [], texto(d, "lleva", x, 0, w, "right", "tinta"), { que: "forma", rol: "medidor", x, y: t + 4, w, h: bh, r: bh / 2, relleno: "pista", llena: e.parte, hacia: "derecha" }], alto: t + 4 + bh };
  }), entre(12, 30, k));
  if (c.forma === "barra" && !c.vacio) return [(x, w, k) => {
    const bh = entre(64, 130, k), d = dichos2(x, w, k, "center");
    return pila([pila(c.pct ? d.slice(0, 1) : [], 0), { cajas: [{ que: "forma", rol: "medidor", x, y: 0, w, h: bh, r: bh / 2, relleno: "pista", borde: "tinta", grosor: 4, llena: c.parte, hacia: "derecha" }], alto: bh }, pila(c.pct ? d.slice(1) : d, 6), equipos(x, w, k)], entre(22, 56, k));
  }];
  return [(x, w, k, alto) => {
    const s = entre(MINIMA, c.vacio ? 46 : 40, k), marcas = c.rayas.map((r) => bloque(r.dice, s, c.vacio ? 700 : 600, w * 0.5, k)), mw = Math.max(...marcas.map((b) => b.w)), bulbo = c.forma === "termometro", tw = entre(84, 132, k), R = bulbo ? tw * 0.86 : 0;
    const arriba = c.vacio ? dichos2(x, w, k, "center") : [], cab = pila(arriba, 8), y0 = (cab.alto ? cab.alto + 30 : 0) + s * 0.7, H = Math.min(alto - (y0 - s * 0.7), c.vacio ? 1200 : 1e3);
    const y1 = y0 - s * 0.7 + H - (bulbo ? R * 1.75 : s * 0.7), tubo = y1 - y0;
    if (tubo < Math.max(300, c.rayas.length * s * ALTO)) no();
    const largo = 34, ancha = bulbo ? R * 2 : tw, todo = ancha + 16 + largo + 14 + mw, lado = !c.vacio, ix = lado ? x : x + (w - todo) / 2, cx2 = ix + ancha / 2, cajas2 = [...cab.cajas];
    if (bulbo) cajas2.push({ que: "forma", rol: "bulbo", x: cx2 - R, y: y1 - R * 0.25, w: R * 2, h: R * 2, r: R, ...c.vacio ? { relleno: "fondo" } : { relleno: "acento" }, borde: "tinta", grosor: 4 });
    cajas2.push({ que: "forma", rol: "medidor", x: cx2 - tw / 2, y: y0, w: tw, h: tubo, r: bulbo ? tw / 2 : 18, relleno: c.vacio ? "fondo" : "pista", borde: "tinta", grosor: 4, llena: c.vacio ? 0 : c.parte, hacia: "arriba" });
    c.rayas.forEach((r, i) => {
      const y = y1 - tubo * r.en, tx = ix + ancha + 16;
      cajas2.push({ que: "forma", rol: "marca", x: cx2 + tw / 2 + 4, y: y - 2, w: tx + largo - cx2 - tw / 2 - 4, h: 4, r: 0, relleno: "tinta" }, texto(marcas[i], "marca", tx + largo + 14, y - marcas[i].h / 2, mw, "left", c.vacio ? "tinta" : "suave"));
    });
    if (!lado) return { cajas: cajas2, alto: y0 - s * 0.7 + H };
    const dx = todo + 48, aw = w - dx, d = pila([pila(dichos2(x + dx, aw, k, "left"), entre(4, 16, k)), equipos(x + dx, aw, k)], entre(24, 56, k));
    if (d.alto > H) no();
    return { cajas: [...cajas2, ...baja(d.cajas, (H - d.alto) / 2)], alto: H };
  }];
}
function cuerpoDe(c) {
  return c.que === "citas" ? citas(c) : c.que === "cupos" ? cupos(c) : c.que === "tallas" ? tallas(c) : colecta(c);
}
var hayCuerpo = (c) => (c.que === "citas" ? c.dias.length : c.que === "cupos" || c.que === "tallas" ? c.filas.length : 1) > 0;
function aTamano(m, hacer, k) {
  const { W, H, zona: z } = marcoDe(m);
  try {
    const una = (t, rol, tam, peso, tono) => t ? suelto(bloque(t, tam, peso, z.w, k), rol, z.x, z.w, "center", tono) : null;
    const cab = pila([una(m.negocio, "negocio", entre(MINIMA, 42, k), 600, "suave"), una(m.titulo, "titulo", entre(56, 104, k), 800, "tinta"), ...m.sub.map((s) => una(s, "sub", entre(34, 50, k), 600, "tinta"))], entre(2, 12, k));
    const pie = pila([una(m.hacer, "hacer", entre(36, 54, k), 700, "tinta"), una(m.hasta, "hasta", entre(MINIMA, 40, k), 600, "tinta"), una(m.actualizado, "actualizado", entre(28, 32, k), 500, "suave")], entre(4, 12, k));
    const aire = entre(22, 64, k), alto = z.h - cab.alto - pie.alto - (cab.alto ? aire : 0) - (pie.alto ? aire : 0);
    if (alto < 0) return null;
    const c = hacer ? hacer(z.x, z.w, k, alto) : { cajas: [], alto: 0 };
    if (c.alto > alto + 0.5) return null;
    const sobra = alto - c.alto, junta = Math.min(sobra / 4, 70), y = z.y + (sobra - 2 * junta) / 2;
    let cajas2 = [...baja(cab.cajas, y), ...baja(c.cajas, y + cab.alto + (cab.alto ? aire : 0) + junta), ...baja(pie.cajas, z.y + z.h - pie.alto - (sobra - 2 * junta) / 2)];
    if (m.rtl) cajas2 = cajas2.map((q) => ({ ...q, x: W - q.x - q.w, ...q.que === "texto" && q.al !== "center" ? { al: q.al === "left" ? "right" : "left" } : {}, ...q.que === "forma" && q.hacia === "derecha" ? { hacia: "izquierda" } : {} }));
    const LISTA = /* @__PURE__ */ new Set(["dia", "hora", "nombre", "cuando", "cupos", "talla", "queda", "hay", "nohay", "columna", "cifras", "falta", "equipo", "lleva", "marca"]);
    return { W, H, zona: z, cajas: cajas2, letra: Math.min(200, ...cajas2.flatMap((q) => q.que === "texto" && LISTA.has(q.rol) ? [q.tam] : [])) };
  } catch (e) {
    if (e instanceof No) return null;
    throw e;
  }
}
var PASOS = 20;
function repartir(m) {
  const l = hayCuerpo(m.cuerpo) ? cuerpoDe(m.cuerpo) : [null];
  let mejor = null;
  for (const h of l) {
    for (let i = PASOS; i >= 0; i--) {
      if (mejor && i <= mejor[0] + 2) break;
      const r = aTamano(m, h, i / PASOS);
      if (r) {
        mejor = [i, r];
        break;
      }
    }
  }
  return mejor?.[1] ?? null;
}
var cabe2 = (m) => (hayCuerpo(m.cuerpo) ? cuerpoDe(m.cuerpo) : [null]).some((h) => aTamano(m, h, 0));
function consejo(m) {
  const c = m.cuerpo, n = c.que === "citas" ? c.dias.reduce((a, d) => a + d.horas.length, 0) : c.que === "colecta" ? c.equipos.length : c.filas.length;
  let quita = 0;
  for (let i = 1; i < n; i++) {
    const x = sin(m, i);
    if (!x) break;
    if (cabe2(x)) {
      quita = i;
      break;
    }
  }
  return { historia: m.medida === "publicacion" && cabe2({ ...m, medida: "historia" }), sinFoto: c.que === "tallas" && !!c.foto && cabe2({ ...m, cuerpo: { ...c, foto: null } }), quita };
}

// contenido/motores/tarjeta-de-cupos/motor.ts
var HOJA = { carta: [612, 792], a4: [595.28, 841.89] };
function revisarReparto(m, r) {
  const ts = r.cajas.filter((q) => q.que === "texto"), z = r.zona, E = 1;
  const quedan = ts.map((q) => q.dato);
  for (const d of dichos(m)) {
    const i = quedan.indexOf(d);
    if (i < 0) return `falta \xAB${d}\xBB`;
    quedan.splice(i, 1);
  }
  for (const q of ts) if (q.lineas.join("").replace(/\s/g, "") !== q.dato.replace(/\s/g, "")) return `se cort\xF3 \xAB${q.dato}\xBB`;
  for (const q of r.cajas) if (q.x < z.x - E || q.y < z.y - E || q.x + q.w > z.x + z.w + E || q.y + q.h > z.y + z.h + E) return `se sale ${q.que} ${"rol" in q ? q.rol : ""}`;
  const sueltas = r.cajas.filter((q) => q.que !== "forma" || q.rol === "medidor" || q.rol === "bulbo");
  for (const [i, a] of sueltas.entries()) for (const b of sueltas.slice(i + 1)) if (a.que !== "forma" || b.que !== "forma") {
    if (a.x + a.w > b.x + E && b.x + b.w > a.x + E && a.y + a.h > b.y + E && b.y + b.h > a.y + E) return `se pisan \xAB${"dato" in a ? a.dato : a.que}\xBB y \xAB${"dato" in b ? b.dato : b.que}\xBB`;
  }
  return r.letra < MINIMA - 0.01 ? "la letra qued\xF3 muy chica" : null;
}
async function enPdf(m, r) {
  const { PDFDocument } = await cargarPdfLib(), d = await PDFDocument.create(), [w, h] = HOJA[m.papel], e = 1.5;
  const img = await aImagen2(r.W * e, r.H * e, (x) => {
    x.scale(e, e);
    pintar(x, r, "claro");
  }, "image/png");
  d.addPage([w, h]).drawImage(await d.embedPng(await img.blob.arrayBuffer()), { x: 0, y: 0, width: w, height: h });
  return guardarPdf(d);
}
var motor = {
  precargar: async () => {
    await cargarPdfLib();
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra.opciones;
    exige(o.accion, o.datos, o.lang);
    const modelo = modeloDe(o.accion, o.datos, o.t, o.lang, o.ahora, o.foto), reparto = repartir(modelo) ?? fallar("no_cabe"), hoja = modelo.medida === "hoja";
    const salida = hoja ? await enPdf(modelo, reparto) : (await aImagen2(reparto.W, reparto.H, (x) => pintar(x, reparto, modelo.diseno), "image/png")).blob;
    return { modelo, reparto, salida, nombre: `${o.nombre}-${o.t.medidas[modelo.medida]}.${hoja ? "pdf" : "png"}` };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** Vuelve a abrir el archivo y mira sus medidas, y que todo lo escrito esté en lo que se dibujó. */
  comprobar: async (salida, h) => {
    if (revisarReparto(h.modelo, h.reparto)) return { completa: false, miniatura: null };
    if (h.modelo.medida === "hoja") {
      const d = await abrir2(salida), { width, height } = d.getPage(0).getSize(), [w, a] = HOJA[h.modelo.papel];
      return { completa: d.getPageCount() === 1 && Math.abs(width - w) < 0.1 && Math.abs(height - a) < 0.1, miniatura: null };
    }
    const r = await reabrir(salida);
    if (r?.miniatura) URL.revokeObjectURL(r.miniatura);
    return { completa: !!r && r.w === h.reparto.W && r.h === h.reparto.H, miniatura: null };
  },
  soltar: soltarFotos
};
var abrirFoto = (f) => sinLanzar(() => abrirReducida(f, 1400), "no_se_pudo");
var soltarFoto = (a) => {
  if (a?.img instanceof HTMLCanvasElement) suelta(a.img);
  soltarFotos();
};
export {
  COLORES,
  COLUMNA,
  DISENOS,
  EQUIPO,
  FILA,
  HOJA,
  LETRAS,
  PALABRAS,
  TOPES,
  abrirFoto,
  borrarGuardado,
  cifras,
  claveTalla,
  columnasDe,
  conDia,
  conHora,
  consejo,
  cuantasHoras,
  cuentasDe,
  diaMas,
  diceFecha,
  diceHora,
  dichos,
  dineroDe,
  esHora,
  estadoDe,
  faltaAlgo,
  guardarDatos,
  horaDe,
  hoyDe,
  leerGuardado,
  leerMonto,
  leerTallas,
  marcoDe,
  mayuscula,
  modeloDe,
  motor,
  nuevo,
  partes,
  partir,
  pasado,
  pintar,
  pon,
  porciento,
  raya,
  relojDe,
  repartir,
  revisarReparto,
  sanear,
  soltarFoto,
  tallasDe
};
