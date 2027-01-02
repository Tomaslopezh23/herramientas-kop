var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/lib/kop/rastro.ts
function apuntar(e) {
  const { causas } = rastro();
  if (causas.some((c) => "e" in c && c.e === e)) return;
  causas.push({ en: ahora(), e });
  if (causas.length > 12) causas.shift();
}
var CLAVE, g, rastro, ahora;
var init_rastro = __esm({
  "src/lib/kop/rastro.ts"() {
    "use strict";
    CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
    g = globalThis;
    rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
    ahora = () => Math.round(performance.now());
  }
});

// src/lib/kop/fallo.ts
async function sinLanzar(f, otro) {
  try {
    return { ok: true, interno: await f() };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e, otro) };
  }
}
var Fallo, fallar, codigoDe;
var init_fallo = __esm({
  "src/lib/kop/fallo.ts"() {
    "use strict";
    init_rastro();
    Fallo = class extends Error {
      /** `porque`: el error que lo causó. */
      constructor(codigo, porque) {
        super(codigo);
        this.name = "Fallo";
        if (porque !== void 0) this.cause = porque;
      }
    };
    fallar = (codigo, porque) => {
      throw new Fallo(codigo, porque);
    };
    codigoDe = (e, otro) => {
      apuntar(e);
      return e instanceof Fallo ? e.message : otro;
    };
  }
});

// src/lib/kop/lienzo.ts
function pinta(x, w, h) {
  try {
    x.fillStyle = "#fff";
    x.fillRect(w - 1, h - 1, 1, 1);
    const bien2 = x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255;
    x.clearRect(w - 1, h - 1, 1, 1);
    return bien2;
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
var TOPE, lienzo, soltarLienzo, aBlob;
var init_lienzo = __esm({
  "src/lib/kop/lienzo.ts"() {
    "use strict";
    init_rastro();
    init_fallo();
    TOPE = 16777216;
    lienzo = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c;
    };
    soltarLienzo = (c) => {
      c.width = c.height = 0;
    };
    aBlob = (c, tipo, calidad) => new Promise((ok, no) => c.toBlob((b) => b?.size ? ok(b) : no(new Fallo("imagen_grande")), tipo, calidad));
  }
});

// src/lib/kop/convertir-imagen/convertir.ts
async function entero(f, ini) {
  const v = (b, le, i = 0) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(i, le);
  if (letras2(ini, 0, 4) === "RIFF") return v(ini, true, 4) + 8 <= f.size;
  if (ini[0] === 137) return /IEND/.test(await f.slice(-64).text());
  if (letras2(ini, 4, 4) === "ftyp") {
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
      throw new Fallo(/avif/i.test(file.type + file.name) || /avi[fs]/.test(letras2(ini, 8, 24)) ? "avif_no_compatible" : esSvg(file) || conocida(file, ini) ? "danado" : "no_compatible");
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
var letras2, esSvg, conocida;
var init_convertir = __esm({
  "src/lib/kop/convertir-imagen/convertir.ts"() {
    "use strict";
    init_rastro();
    init_fallo();
    init_lienzo();
    letras2 = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
    esSvg = (f) => /svg/i.test(f.type) || /\.svg$/i.test(f.name);
    conocida = (f, b) => letras2(b, 8, 4) === "WEBP" || b[0] === 137 || b[0] === 255 && b[1] === 216 || letras2(b, 0, 3) === "GIF" || letras2(b, 0, 2) === "BM" || letras2(b, 4, 4) === "ftyp" && /avi[fs]/.test(letras2(b, 8, 24)) || /\.(webp|avif|png|jpe?g|jfif|jpe|jif|gif|bmp)$/i.test(f.name);
  }
});

// src/lib/kop/heic/exif.ts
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
function leerIFD(t, v, le, off) {
  if (off < 8 || off + 2 > t.length) return null;
  const n = v.getUint16(off, le);
  if (n > 512 || off + 2 + n * 12 + 4 > t.length + 4) return null;
  const entradas = [];
  for (let i = 0; i < n; i++) {
    const p = off + 2 + i * 12;
    if (p + 12 > t.length) return null;
    const tag = v.getUint16(p, le), tipo = v.getUint16(p + 2, le), cuenta = v.getUint32(p + 4, le);
    const tam = TAM_TIPO[tipo];
    if (!tam) continue;
    const bytes = tam * cuenta;
    if (bytes > 1024 * 1024) continue;
    let ini = p + 8;
    if (bytes > 4) {
      ini = v.getUint32(p + 8, le);
      if (ini + bytes > t.length) continue;
    }
    entradas.push({ tag, tipo, cuenta, datos: t.slice(ini, ini + bytes) });
  }
  const pSig = off + 2 + n * 12;
  const siguiente = pSig + 4 <= t.length ? v.getUint32(pSig, le) : 0;
  return { entradas, siguiente };
}
function tieneGps(tiff) {
  if (!tiff || !esTiff(tiff)) return false;
  const le = tiff[0] === 73;
  const v = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const ifd0 = leerIFD(tiff, v, le, v.getUint32(4, le));
  return !!ifd0 && puntero(ifd0.entradas.find((e) => e.tag === T_GPS), le) > 0;
}
function rehacerExif(tiff, opc) {
  try {
    if (!tiff || !esTiff(tiff)) return null;
    const le = tiff[0] === 73;
    const v = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
    const ifd0 = leerIFD(tiff, v, le, v.getUint32(4, le));
    if (!ifd0) return null;
    const pExif = puntero(ifd0.entradas.find((e) => e.tag === T_EXIF), le);
    const pGps = puntero(ifd0.entradas.find((e) => e.tag === T_GPS), le);
    const exif = pExif ? leerIFD(tiff, v, le, pExif) : null;
    const pInterop = exif ? puntero(exif.entradas.find((e) => e.tag === T_INTEROP), le) : 0;
    const interop = pInterop ? leerIFD(tiff, v, le, pInterop) : null;
    const gps = pGps && !opc.quitarUbicacion ? leerIFD(tiff, v, le, pGps) : null;
    const base = ifd0.entradas.filter((e) => e.tag !== T_EXIF && e.tag !== T_GPS);
    if (opc.orientacion === "uno") {
      const o = base.find((e) => e.tag === T_ORIENTACION);
      const uno = new Uint8Array(2);
      new DataView(uno.buffer).setUint16(0, 1, le);
      if (o) {
        o.tipo = 3;
        o.cuenta = 1;
        o.datos = uno;
      }
    }
    const ptr = (tag) => ({ tag, tipo: 4, cuenta: 1, datos: new Uint8Array(4) });
    const eExif = exif ? exif.entradas.filter((e) => e.tag !== T_INTEROP) : null;
    if (eExif && interop) eExif.push(ptr(T_INTEROP));
    if (eExif) base.push(ptr(T_EXIF));
    if (gps) base.push(ptr(T_GPS));
    const orden = (l) => l.sort((a, b) => a.tag - b.tag);
    const listas2 = [{ entradas: orden(base), off: 0 }];
    if (eExif) listas2.push({ entradas: orden(eExif), off: 0 });
    if (interop) listas2.push({ entradas: orden(interop.entradas), off: 0 });
    if (gps) listas2.push({ entradas: orden(gps.entradas), off: 0 });
    const iExif = eExif ? 1 : -1, iInterop = interop ? eExif ? 2 : -1 : -1, iGps = gps ? listas2.length - 1 : -1;
    if (interop && !eExif) return null;
    const par = (n) => n + (n & 1);
    let off = 8;
    for (const l of listas2) {
      l.off = off;
      off += 2 + l.entradas.length * 12 + 4;
      for (const e of l.entradas) if (e.datos.length > 4) off += par(e.datos.length);
    }
    const total = off;
    if (total > 65e3) return null;
    const sal = new Uint8Array(total);
    const w = new DataView(sal.buffer);
    sal.set(tiff.subarray(0, 4), 0);
    w.setUint32(4, 8, le);
    for (const l of listas2) {
      let p = l.off;
      w.setUint16(p, l.entradas.length, le);
      p += 2;
      let pd = l.off + 2 + l.entradas.length * 12 + 4;
      for (const e of l.entradas) {
        w.setUint16(p, e.tag, le);
        w.setUint16(p + 2, e.tipo, le);
        w.setUint32(p + 4, e.cuenta, le);
        const esPtr = e.datos.length === 4 && e.tipo === 4 && (e.tag === T_EXIF || e.tag === T_GPS || e.tag === T_INTEROP);
        if (esPtr) {
          const a = e.tag === T_EXIF ? iExif : e.tag === T_GPS ? iGps : iInterop;
          w.setUint32(p + 8, listas2[a].off, le);
        } else if (e.datos.length <= 4) {
          sal.set(e.datos, p + 8);
        } else {
          w.setUint32(p + 8, pd, le);
          sal.set(e.datos, pd);
          pd += par(e.datos.length);
        }
        p += 12;
      }
      w.setUint32(p, 0, le);
    }
    return sal;
  } catch (e_) {
    apuntar(e_);
    return null;
  }
}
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
function app1(tiff) {
  const largo = 2 + 6 + tiff.length;
  const s = new Uint8Array(2 + largo);
  s[0] = 255;
  s[1] = 225;
  s[2] = largo >> 8;
  s[3] = largo & 255;
  s.set(EXIF_ID, 4);
  s.set(tiff, 10);
  return s;
}
function recetaJpeg(cabecera, tamano, tiff, opc = {}) {
  const s = segmentosJpeg(cabecera);
  if (!s || !s.completo) return null;
  const partes2 = [new Uint8Array([255, 216])];
  if (tiff) partes2.push(app1(tiff));
  let desde = 2;
  const cortar = (hasta) => {
    if (hasta > desde) partes2.push([desde, hasta]);
  };
  for (const x of s.segmentos) {
    const fuera = esExif(cabecera, x) || opc.quitarJfif && tiff && esJfif(cabecera, x) || opc.quitarXmpConGps && esXmp(cabecera, x) && /GPS/i.test(ASCII(cabecera, x.ini + 4, Math.min(x.fin - x.ini - 4, 6e4)));
    if (fuera) {
      cortar(x.ini);
      desde = x.fin;
    }
  }
  cortar(tamano);
  return { partes: partes2, conExif: !!tiff };
}
var LATIN, ASCII, esTiff, TAM_TIPO, T_ORIENTACION, T_EXIF, T_GPS, T_INTEROP, puntero, EXIF_ID, XMP_ID, esExif, esXmp, esJfif;
var init_exif = __esm({
  "src/lib/kop/heic/exif.ts"() {
    "use strict";
    init_rastro();
    LATIN = new TextDecoder("latin1");
    ASCII = (b, i, n) => LATIN.decode(b.subarray(i, i + n));
    esTiff = (t) => t.length >= 8 && (t[0] === 73 && t[1] === 73 && t[2] === 42 && t[3] === 0 || t[0] === 77 && t[1] === 77 && t[2] === 0 && t[3] === 42);
    TAM_TIPO = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];
    T_ORIENTACION = 274;
    T_EXIF = 34665;
    T_GPS = 34853;
    T_INTEROP = 40965;
    puntero = (e, le) => e && e.datos.length >= 4 && (e.tipo === 4 || e.tipo === 13) ? new DataView(e.datos.buffer, e.datos.byteOffset, 4).getUint32(0, le) : 0;
    EXIF_ID = [69, 120, 105, 102, 0, 0];
    XMP_ID = "http://ns.adobe.com/xap/1.0/";
    esExif = (b, s) => s.marca === 225 && s.fin - s.ini >= 10 && EXIF_ID.every((x, i) => b[s.ini + 4 + i] === x);
    esXmp = (b, s) => s.marca === 225 && s.fin - s.ini > 4 + XMP_ID.length && ASCII(b, s.ini + 4, XMP_ID.length) === XMP_ID;
    esJfif = (b, s) => s.marca === 224 && ASCII(b, s.ini + 4, 4) === "JFIF";
  }
});

// src/lib/kop/heic/convertir.ts
var convertir_exports = {};
__export(convertir_exports, {
  CALIDAD: () => CALIDAD,
  armar: () => armar,
  comprobar: () => comprobar,
  comprobarCabecera: () => comprobarCabecera,
  convertir: () => convertir,
  precargar: () => precargar,
  traeUbicacion: () => traeUbicacion
});
function precargar() {
  cargarHeicTo().catch(() => void 0);
}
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
async function convertir(archivo, a = "jpg") {
  try {
    const cab = await leer(archivo, 0, 64);
    const fecha2 = archivo.lastModified || Date.now();
    const esJpeg = cab[0] === 255 && cab[1] === 216 && cab[2] === 255;
    if (esJpeg && a === "jpg") {
      const cabecera2 = await cabeceraJpeg(archivo);
      const m = cabecera2 && medidasJpeg(cabecera2);
      if (!cabecera2 || !m) return { ok: false, codigo: "no_se_pudo" };
      return { ok: true, base: archivo, cabecera: cabecera2, tiff: exifDeJpeg(cabecera2), ancho: m.ancho, alto: m.alto, yaEraJpg: true, a, via: "igual", comprobable: true, nombre: /\.jpe?g$/i.test(archivo.name) ? archivo.name : nombreNuevo(archivo.name, a), fecha: fecha2 };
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
    return { ok: true, base: jpg.blob, cabecera, tiff, ancho: jpg.ancho, alto: jpg.alto, yaEraJpg: false, a, via, comprobable, nombre: nombreNuevo(archivo.name, a), fecha: fecha2 };
  } catch (e_) {
    apuntar(e_);
    return { ok: false, codigo: "no_se_pudo" };
  }
}
function trozoExif(tiff) {
  const t = new Uint8Array(12 + tiff.length), v = new DataView(t.buffer);
  v.setUint32(0, tiff.length);
  t.set([101, 88, 73, 102], 4);
  t.set(tiff, 8);
  let c = 4294967295;
  for (let i = 4; i < 8 + tiff.length; i++) c = CRC[(c ^ t[i]) & 255] ^ c >>> 8;
  v.setUint32(8 + tiff.length, (c ^ 4294967295) >>> 0);
  return t;
}
function armar(c, quitarUbicacion) {
  if (c.a === "png") {
    const tiff2 = rehacerExif(c.tiff, { quitarUbicacion, orientacion: "uno" });
    return new File(tiff2 ? [c.base.slice(0, CABECERA_PNG), trozoExif(tiff2), c.base.slice(CABECERA_PNG)] : [c.base], c.nombre, { type: "image/png", lastModified: c.fecha });
  }
  const opciones = { type: "image/jpeg", lastModified: c.fecha };
  if (c.yaEraJpg) {
    if (!quitarUbicacion) return new File([c.base], c.nombre, opciones);
    const tiff2 = tieneGps(c.tiff) ? rehacerExif(c.tiff, { quitarUbicacion: true, orientacion: "igual" }) : c.tiff;
    const receta2 = recetaJpeg(c.cabecera, c.base.size, tiff2, { quitarXmpConGps: true });
    if (!receta2) return new File([c.base], c.nombre, opciones);
    return new File(receta2.partes.map((p) => Array.isArray(p) ? c.base.slice(p[0], p[1]) : p), c.nombre, opciones);
  }
  const tiff = rehacerExif(c.tiff, { quitarUbicacion, orientacion: "uno" });
  const receta = recetaJpeg(c.cabecera, c.base.size, tiff, { quitarJfif: true });
  if (!receta) return new File([c.base], c.nombre, opciones);
  return new File(receta.partes.map((p) => Array.isArray(p) ? c.base.slice(p[0], p[1]) : p), c.nombre, opciones);
}
async function comprobar(salida, c) {
  try {
    const bmp = await createImageBitmap(salida);
    const w = bmp.width, h = bmp.height;
    const mide2 = w === c.ancho && h === c.alto || c.yaEraJpg && w === c.alto && h === c.ancho;
    const mw = Math.min(360, w), mh = Math.max(1, Math.round(h * mw / w));
    const lienzo2 = document.createElement("canvas");
    lienzo2.width = mw;
    lienzo2.height = mh;
    lienzo2.getContext("2d")?.drawImage(bmp, 0, 0, mw, mh);
    bmp.close?.();
    const miniatura = await new Promise((ok) => lienzo2.toBlob((b) => ok(b ? URL.createObjectURL(b) : null), "image/jpeg", 0.82));
    lienzo2.width = lienzo2.height = 0;
    return { completa: mide2 && c.comprobable, miniatura };
  } catch (e_) {
    apuntar(e_);
    return { completa: false, miniatura: null };
  }
}
async function comprobarCabecera(salida, c) {
  try {
    if (c.a === "png") {
      const m2 = medidasPng(await leer(salida, 0, CABECERA_PNG));
      return !!m2 && m2.ancho === c.ancho && m2.alto === c.alto;
    }
    const cab = await cabeceraJpeg(salida);
    const m = cab && medidasJpeg(cab);
    return !!m && (m.ancho === c.ancho && m.alto === c.alto || c.yaEraJpg && m.ancho === c.alto && m.alto === c.ancho || c.yaEraJpg);
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}
var CALIDAD, heicTo, cargarHeicTo, heic2any, cargarHeic2any, leer, nombreNuevo, CABECERA_PNG, medidasPng, CRC, traeUbicacion;
var init_convertir2 = __esm({
  "src/lib/kop/heic/convertir.ts"() {
    "use strict";
    init_rastro();
    init_exif();
    CALIDAD = 0.92;
    heicTo = null;
    cargarHeicTo = () => heicTo || (heicTo = import("heic-to").then((m) => m.heicTo).catch((e) => {
      heicTo = null;
      throw e;
    }));
    heic2any = null;
    cargarHeic2any = () => heic2any || (heic2any = import("heic2any").then((m) => m.default).catch((e) => {
      heic2any = null;
      throw e;
    }));
    leer = async (b, ini, fin) => new Uint8Array(await b.slice(ini, fin).arrayBuffer());
    nombreNuevo = (n, a) => (n.replace(/\.[^.\\/]+$/, "") || "foto") + "." + a;
    CABECERA_PNG = 33;
    medidasPng = (b) => b.length >= CABECERA_PNG && b[0] === 137 && b[1] === 80 ? { ancho: new DataView(b.buffer, b.byteOffset).getUint32(16), alto: new DataView(b.buffer, b.byteOffset).getUint32(20) } : null;
    CRC = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      return c >>> 0;
    });
    traeUbicacion = (c) => tieneGps(c.tiff);
  }
});

// src/lib/kop/fotos.ts
var fotos_exports = {};
__export(fotos_exports, {
  FUENTE: () => FUENTE,
  PROP: () => PROP,
  aImagen: () => aImagen2,
  abrir: () => abrir,
  abrirReducida: () => abrirReducida,
  blobDe: () => blobDe,
  cabe: () => cabe,
  caber: () => caber,
  conHueco: () => conHueco,
  cx: () => cx,
  enChico: () => enChico,
  fondoDe: () => fondoDe,
  limpiaNombre: () => limpiaNombre,
  liso: () => liso,
  llenar: () => llenar,
  lz: () => lz,
  medida: () => medida,
  mini: () => mini,
  miniDe: () => miniDe,
  mirarFoto: () => mirarFoto,
  nom: () => nom,
  soltarFotos: () => soltarFotos,
  suelta: () => suelta,
  textoEnCaja: () => textoEnCaja
});
function cabe(w, h, max = 1) {
  const e = Math.min(max, 1, Math.sqrt(TOPE / (w * h)));
  return e === 1 ? { w, h, e } : { w: Math.max(1, Math.floor(w * e)), h: Math.max(1, Math.floor(h * e)), e };
}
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
function llenar(x, a, dx, dy, dw, dh, fx = 0.5, fy = 0.5, zoom = 1) {
  const e = Math.max(dw / a.w, dh / a.h) * zoom, sw = dw / e, sh = dh / e;
  x.drawImage(a.img, (a.w - sw) * fx, (a.h - sh) * fy, sw, sh, dx, dy, dw, dh);
}
function caber(x, a, dx, dy, dw, dh) {
  const e = Math.min(dw / a.w, dh / a.h), w = a.w * e, h = a.h * e;
  x.drawImage(a.img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}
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
async function aImagen2(W, H, pintar2, tipo = "image/jpeg", q = 0.95) {
  const c = lz(W, H);
  try {
    pintar2(cx(c), c);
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
var PROP, medida, lz, suelta, cx, nom, limpiaNombre, listas, minis, mini, soltarFotos, conHueco, liso, FUENTE;
var init_fotos = __esm({
  "src/lib/kop/fotos.ts"() {
    "use strict";
    init_convertir();
    init_fallo();
    init_convertir2();
    init_exif();
    init_lienzo();
    PROP = { "1:1": [1080, 1080], "4:5": [1080, 1350], "3:4": [1080, 1440], "9:16": [1080, 1920], "1.91:1": [1080, 566] };
    medida = (p) => PROP[p] ?? fallar("opcion_mala");
    lz = (w, h) => {
      w = Math.round(w);
      h = Math.round(h);
      return w < 1 || h < 1 || w * h > TOPE ? fallar("imagen_grande") : lienzo(w, h);
    };
    suelta = (...cs) => cs.forEach((c) => c && soltarLienzo(c));
    cx = (c, o) => {
      const x = c.getContext("2d", o);
      if (!x) throw new Fallo("imagen_grande");
      x.imageSmoothingQuality = "high";
      return x;
    };
    nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;
    limpiaNombre = (s) => s.replace(/[\\/:*?"<>|#&]/g, "").trim();
    listas = /* @__PURE__ */ new WeakMap();
    minis = /* @__PURE__ */ new WeakMap();
    mini = (f) => minis.get(f) ?? null;
    soltarFotos = () => {
      listas = /* @__PURE__ */ new WeakMap();
    };
    conHueco = (f) => /png|webp|gif|svg/i.test(f.type) || /\.(png|webp|gif|svg)$/i.test(f.name);
    liso = (x, W, H, color) => {
      x.fillStyle = color;
      x.fillRect(0, 0, W, H);
    };
    FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  }
});

// contenido/motores/tarjeta-de-venta/motor.ts
init_fallo();
init_lienzo();

// contenido/motores/tarjeta-de-venta/dibujo.ts
init_fallo();

// contenido/motores/tarjeta-de-venta/leer.ts
var INSTAGRAM = { letras: 2200, arrobas: 20, imagenes: 20 };
var GANADORES = 10;
var FILAS = 30;
var corta;
function letras(s) {
  if (corta === void 0) {
    const S = Intl.Segmenter;
    corta = S ? new S(void 0, { granularity: "grapheme" }) : null;
  }
  return corta ? Array.from(corta.segment(s), (x) => x.segment) : s.match(/\P{M}(?:\p{M}|\u200d\P{M}|[\u{1F3FB}-\u{1F3FF}])*/gu) ?? Array.from(s);
}
var limpio = (s) => String(s ?? "").replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/\t/g, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f\ufeff]/g, "").replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (x) => x.length === 2 ? x : "").trim();
var unaLinea = (s) => limpio(s).replace(/\s+/g, " ");
var RED = /^(?:https?:\/\/)?(?:www\.|m\.|mobile\.)?(?:instagram|tiktok|facebook|threads|twitter|x|youtube)\.(?:com|net)\/@?([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i;
var NO_SON = /^(?:p|reels?|stories|explore|tv|watch|share|groups|photo|events|profile\.php|hashtag|channel)$/i;
var esUsuario = (s) => /^[A-Za-z0-9._]{1,30}$/.test(s);
function deEnlace(s) {
  if (/^@/.test(s)) return void 0;
  const m = s.match(RED);
  if (m) return NO_SON.test(m[1]) ? null : m[1];
  return /:\/\/|^www\.|\.(?:com|net|co|org)\/|\.(?:com|net|org)$/i.test(s) ? null : void 0;
}
var PUNTOS = "\u2022\u2022\u2022";
function taparPalabra(p) {
  const l = letras(p), n = l.length;
  return n >= 7 ? l.slice(0, 3).join("") + PUNTOS + l.slice(-2).join("") : n >= 4 ? l[0] + PUNTOS + l[n - 1] : n >= 2 ? l[0] + PUNTOS : PUNTOS;
}
function leerGanador(linea) {
  let s = unaLinea(linea);
  if (/[^\s@]@[^\s@]+\.[^\s@]/.test(s)) return { codigo: "contacto" };
  const e = deEnlace(s);
  if (e === null) return { codigo: "enlace_malo" };
  if (e) s = "@" + e;
  if (/^@\S+$/.test(s)) s = s.replace(/\.+$/, "");
  if (!/^@/.test(s) && /(?:^|[^\p{L}\d_.])\+?\d[\d\s().-]{5,}\d(?![\p{L}\d_])/u.test(s)) return { codigo: "contacto" };
  const sin = s.replace(/@\s*/g, "").trim();
  if (letras(sin).length > 60) return { codigo: "texto_largo" };
  const usuario = !/\s/.test(sin) && (/^@/.test(s) || /[\d._]/.test(sin));
  return { completo: (usuario ? "@" : "") + sin, tapado: (usuario ? "@" : "") + sin.split(" ").map(taparPalabra).join(" "), usuario };
}
function usuariosDe(s) {
  const l = s.match(/@[A-Za-z0-9._]+/g);
  return l && !/[\p{L}\p{N}@]/u.test(s.replace(/@[A-Za-z0-9._]+/g, " ").replace(/(^|\s)(?:y|e|and|con|with)(?=\s)/gi, " ")) ? l : null;
}
var lineasDe = (s) => limpio(s).split("\n").map((x) => x.trim().replace(/^(?:\d{1,2}\s*[.)\-]\s+|[-•*·]\s*)(?=\S)/, "")).filter((x) => x.replace(/[@\s]/g, "")).flatMap((x) => usuariosDe(x) ?? x);
function seVe(g2, publico) {
  const quita = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\S\n]+/g, " "), n = quita(g2.completo.replace(/^@/, "")), t = quita(publico);
  if (!g2.usuario && !n.includes(" ") && letras(n).length < 5) return false;
  for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) if (!/[\p{L}\d_]/u.test(t[i - 1] ?? "") && !/[\p{L}\d_]/u.test(t[i + n.length] ?? "")) return true;
  return false;
}
function leerQuien(s) {
  const t = unaLinea(s), e = deEnlace(t);
  if (e === null) return null;
  if (e) return { quien: "@" + e, puesta: false, raro: false };
  const sin = t.replace(/^@\s*/, "").replace(/^(\S+?)\.+$/, "$1");
  if (esUsuario(sin)) return { quien: "@" + sin, puesta: !/^@/.test(t), raro: false };
  return { quien: t, puesta: false, raro: /^@/.test(t) };
}
function leerFotos(s) {
  const t = unaLinea(s).toLowerCase().replace(/^(?:(?:las?\s+)?fotos?|photos?)\s+(?=\S)/, "");
  if (!t || /^(?:todas?|all|every)$/.test(t)) return "";
  const r = t.replace(/\s*(?:-|–|—|\ba\b|\bto\b|\bal\b)\s*/g, "-").split(/\s*(?:,|;|\by\b|\band\b|&)\s*|\s+/).filter(Boolean);
  const ok = r.length > 0 && r.every((x) => {
    const m = x.match(/^([1-9]\d?)(?:-([1-9]\d?))?$/);
    return m && (!m[2] || Number(m[2]) > Number(m[1]));
  });
  return ok ? [...new Set(r)].join(", ") : null;
}
var clave = (s) => s.normalize("NFC").toLowerCase();
function juntar(filas) {
  const porPersona = [];
  for (const f of filas) {
    const ya = porPersona.find((c) => clave(c.quienes[0]) === clave(f.quien) && c.fotos === f.fotos), igual = (x) => x.id === f.funcion && clave(x.otra) === clave(f.otra);
    if (!ya) porPersona.push({ funciones: [{ id: f.funcion, otra: f.otra }], quienes: [f.quien], fotos: f.fotos });
    else if (!ya.funciones.some(igual)) ya.funciones.push({ id: f.funcion, otra: f.otra });
  }
  const r = [], que = (c) => JSON.stringify([c.funciones.map((x) => [x.id, clave(x.otra)]), c.fotos]);
  for (const c of porPersona) {
    const ya = r.find((x) => que(x) === que(c));
    if (ya) ya.quienes.push(...c.quienes);
    else r.push(c);
  }
  return r;
}
var CHAT = /^\[?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s[^\]:]*:\d\d[^\]:]*(?::\d\d[^\]:]*)?(?:\]|\s-)\s*[^:]{1,40}:\s+/;
var PUNTO = /^((?:p|q)|(r|a))\s*(\d*)\s*[.)\-]\s+(?=\S)/i;
var SIGNO = "[?\uFF1F\u061F]";
var P = /^(?:p|q|pregunta|question)\s*\d*\s*[:：]\s*/i;
var R = /^(?:r|a|respuesta|answer)\s*\d*\s*[:：]\s*/i;
var NUM = /^\d{1,2}\s*[.)\-]\s*(?!\d)/;
var sinAdorno = (s) => s.replace(/^(?:[*#>•·▪–-]+\s*)+(?=\S)/, "").replace(/\*+$/, "").replace(/(^|\s)\*\*(?=\S)|\*\*(?=\s|$)/g, "$1");
function separar(texto) {
  let l = limpio(texto).split("\n").map((x) => x.trim().replace(CHAT, ""));
  const marcas = l.map((x) => sinAdorno(x).match(PUNTO)), r = [];
  if (marcas.some((x) => x && !x[2]) && marcas.some((x) => x?.[2])) l = l.map((x, i) => marcas[i] ? sinAdorno(x).replace(PUNTO, "$1$3: ") : x);
  const pregunta = (linea, abre) => {
    const s = sinAdorno(linea), con = P.test(s), t = sinAdorno(s.replace(P, "").replace(NUM, "")), numerada = NUM.test(s);
    let m = t.match(new RegExp(`^([^\\p{L}\\p{N}\xBF?\uFF1F\u061F"\xAB\u201C(]{0,8}(?:\xBF[^?\uFF1F\u061F]+${SIGNO}\\s*)+)(.*)$`, "u"));
    if (m) return [m[1].trim(), m[2].trim().replace(/^(?:[,;:]\s*|[-–—]\s+)(?=\S)/, "")];
    if (new RegExp(`${SIGNO}["\xBB\u201D)]*$`).test(t) && !/[.!?？؟…]\s/.test(t)) return [t, ""];
    m = t.match(new RegExp(`^([^.!?\uFF1F\u061F]{3,}${SIGNO})\\s+(\\S.*)$`, "u"));
    if (m && (con || numerada || abre)) return [m[1], m[2]];
    return con ? [t, ""] : null;
  };
  const hay = l.some((x, i) => x && pregunta(x, !i || !l[i - 1])), numeradas = !hay && l.filter((x) => NUM.test(sinAdorno(x))).length > 1;
  l.forEach((linea, i) => {
    const va = r[r.length - 1];
    if (!linea) {
      if (va?.respuesta) va.respuesta += "\n";
      return;
    }
    const q = numeradas && NUM.test(sinAdorno(linea)) ? [sinAdorno(linea).replace(NUM, ""), ""] : R.test(sinAdorno(linea)) ? null : pregunta(linea, !i || !l[i - 1]);
    if (q) {
      r.push({ pregunta: q[0], respuesta: q[1] ? q[1].replace(R, "") : "" });
      return;
    }
    const s = R.test(sinAdorno(linea)) ? sinAdorno(linea).replace(R, "") : linea;
    if (!va) r.push({ pregunta: "", respuesta: s });
    else va.respuesta += (va.respuesta ? "\n" : "") + s;
  });
  return r.map((x) => ({ pregunta: x.pregunta.trim(), respuesta: x.respuesta.replace(/\n{2,}/g, "\n").trim() }));
}

// contenido/motores/tarjeta-de-venta/dibujo.ts
var ANCHO = 1080;
var ALTO = { publicacion: 1350, historia: 1920 };
var MINIMO = 32;
var TAPA = { arriba: 250, abajo: 340 };
var MARGEN = 72;
var LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
var RENGLON = 1.26;
var TEMAS = {
  claro: { fondo: "#ffffff", tinta: "#1b1b1f", sec: "#57575f", fuerte: "#1b1b1f", sobre: "#ffffff", panel: "#f1f1f3", panelTinta: "#1b1b1f", panelSec: "#57575f", linea: "#d9d9de" },
  oscuro: { fondo: "#17171b", tinta: "#ffffff", sec: "#b9b9c3", fuerte: "#ffffff", sobre: "#17171b", panel: "#2a2a31", panelTinta: "#ffffff", panelSec: "#c3c3cd", linea: "#45454f" },
  color: { fondo: "#c2410c", tinta: "#ffffff", sec: "#ffe9d9", fuerte: "#fff4e8", sobre: "#7c2d12", panel: "#fff4e8", panelTinta: "#3a2415", panelSec: "#6b4a35", linea: "#e08a5f" }
};
var junto = (s) => s.replace(/\s+/g, "");
var esRtl = (s) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdfd\ufe70-\ufefc]/u.test(s);
var fuente = (x, peso, tam) => {
  x.font = `${peso} ${tam}px ${LETRA}`;
};
var anchos = /* @__PURE__ */ new Map();
function mide(x, peso, tam, s) {
  const k = `${peso} ${tam} ${s}`;
  let v = anchos.get(k);
  if (v === void 0) {
    if (anchos.size > 2e4) anchos = /* @__PURE__ */ new Map();
    fuente(x, peso, tam);
    v = x.measureText(s).width;
    anchos.set(k, v);
  }
  return v;
}
function renglones(x, t, peso, tam, ancho) {
  const r = [], esp = mide(x, peso, tam, " ");
  for (const parrafo of t.split("\n")) {
    let l = "", w = 0;
    for (const p of parrafo.split(/\s+/).filter(Boolean)) {
      const pw = mide(x, peso, tam, p);
      if (l && w + esp + pw <= ancho) {
        l += " " + p;
        w += esp + pw;
        continue;
      }
      if (l) {
        r.push(l);
        l = "";
        w = 0;
      }
      if (pw <= ancho) {
        l = p;
        w = pw;
        continue;
      }
      for (const c of letras(p)) {
        if (l && mide(x, peso, tam, l + c) > ancho) {
          r.push(l);
          l = "";
        }
        l += c;
      }
      w = mide(x, peso, tam, l);
    }
    if (l) r.push(l);
  }
  return r;
}
function colocar(x, bloques, k, W) {
  const s = { alto: 0, renglones: [], placas: [], foto: null };
  let y = 0;
  const columna = (ls, x0, w, desde, al, panel) => {
    let yy = desde, mas = 0;
    ls.forEach((l, i) => {
      const min = Math.max(MINIMO, l.min ?? MINIMO), tam = Math.max(min, Math.round(min + (l.tam - min) * k)), peso = l.peso ?? 600, lh = tam * RENGLON;
      if (i) yy += l.antes ?? 6;
      for (const t of renglones(x, l.t, peso, tam, w)) {
        const rtl = esRtl(t), an = mide(x, peso, tam, t), lado = al === "c" ? "center" : al === "d" !== rtl ? "right" : "left";
        mas = Math.max(mas, an);
        s.renglones.push({ t, x: lado === "center" ? x0 + w / 2 : lado === "right" ? x0 + w : x0, y: yy + lh * 0.5, tam, peso, color: l.color ?? (panel ? "panelTinta" : "tinta"), al: lado, rtl, raya: l.tachado ? an : 0 });
        yy += lh;
      }
    });
    return { fin: yy, mas };
  };
  bloques.forEach((b, i) => {
    if (i) y += Math.round((b.antes ?? 28) * (0.55 + 0.45 * k));
    if (b.foto) {
      s.foto = { x: 0, y, w: W, h: b.foto };
      y += b.foto;
      return;
    }
    const px = b.placa === "pastilla" ? 34 : b.placa ? 36 : 0, py = b.placa === "pastilla" ? 12 : b.placa ? Math.round(18 + 10 * k) : 0, w = W - px * 2, desde = y + py, primero = s.renglones.length;
    const der = b.der?.length ? Math.min(w * 0.46, Math.max(...b.der.map((l) => {
      const min = Math.max(MINIMO, l.min ?? MINIMO);
      return mide(x, l.peso ?? 600, Math.max(min, Math.round(min + (l.tam - min) * k)), l.t) + 2;
    }))) : 0;
    const a = columna(b.izq, px, der ? w - der - 28 : w, desde, b.centro ? "c" : "i", b.placa === "panel"), mitad = s.renglones.length;
    const d = der ? columna(b.der, px + w - der, der, desde, "d", b.placa === "panel") : null, fin = Math.max(a.fin, d?.fin ?? 0) + py;
    if (d) {
      const corre = (a.fin - d.fin) / 2;
      (corre > 0 ? s.renglones.slice(mitad) : s.renglones.slice(primero, mitad)).forEach((r) => {
        r.y += Math.abs(corre);
      });
    }
    if (b.placa === "pastilla") {
      const pw = Math.min(W, a.mas + px * 2), x0 = b.centro ? (W - pw) / 2 : s.renglones[primero]?.al === "right" ? W - pw : 0;
      s.placas.push({ x: x0, y, w: pw, h: fin - y, r: Math.min(40, (fin - y) / 2), color: "fuerte" });
    }
    if (b.placa === "panel") s.placas.push({ x: 0, y, w: W, h: fin - y, r: 28, color: "panel" });
    y = fin;
  });
  s.alto = y;
  return s;
}
function encajar(x, bloques, alto, W) {
  for (const k of [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.16, 0]) {
    const p = colocar(x, bloques, k, W);
    if (p.alto <= alto) return p;
  }
  return null;
}
function frases(t) {
  const r = [];
  let desde = 0;
  for (const m of t.matchAll(/[.!?…؟]+["»”’)]*\s+|[。！？]["»”’)]*|\n+/g)) {
    const fin = m.index + m[0].length;
    r.push(t.slice(desde, fin));
    desde = fin;
  }
  if (desde < t.length) r.push(t.slice(desde));
  return r;
}
function repartir(x, bloques, alto, W = ANCHO - MARGEN * 2) {
  if (encajar(x, bloques, alto, W)) return [bloques];
  const paginas = [[]], cola = [...bloques], cabe2 = (l) => colocar(x, l, 0, W).alto <= alto;
  while (cola.length) {
    const b = cola.shift(), va = paginas[paginas.length - 1];
    if (cabe2([...va, b])) {
      va.push(b);
      continue;
    }
    const suyo = b.izq[0], con = (t) => ({ ...b, izq: [{ ...suyo, t }] });
    if (b.izq.length === 1 && !b.der) {
      const corta2 = (ps2, une2) => {
        let n2 = 0;
        while (n2 < ps2.length && cabe2([...va, con(ps2.slice(0, n2 + 1).join(une2).trim())])) n2++;
        return n2;
      };
      let ps = frases(suyo.t), une = "", n = corta2(ps, une);
      if (!n && !va.length) {
        ps = suyo.t.split(/[^\S\n]+/);
        une = " ";
        n = corta2(ps, une);
        if (!n) {
          ps = letras(suyo.t);
          une = "";
          n = corta2(ps, une);
        }
      }
      if (n) {
        va.push(con(ps.slice(0, n).join(une).trim()));
        const queda = ps.slice(n).join(une).trim();
        if (queda) {
          cola.unshift(con(queda));
          paginas.push([]);
        }
        continue;
      }
    }
    if (!va.length) fallar("texto_largo");
    paginas.push([]);
    cola.unshift(b);
  }
  return paginas.filter((p) => p.length);
}
var marcoDe = (x, m) => {
  const W = ANCHO - MARGEN * 2, H = ALTO[m.tamano], y0 = m.tamano === "historia" ? TAPA.arriba + 20 : MARGEN, y1 = H - (m.tamano === "historia" ? TAPA.abajo + 20 : MARGEN);
  const arriba = m.arriba ? colocar(x, [{ izq: [{ t: m.arriba, tam: 36, color: "sec", peso: 600 }] }], 1, W) : null, pie = m.pie ? colocar(x, [{ izq: [{ t: m.pie, tam: 40, peso: 700 }], centro: true }], 1, W) : null;
  return { W, H, y0, y1, arriba, pie, desde: y0 + (arriba ? arriba.alto + 28 : 0), hasta: y1 - (pie ? pie.alto + 52 : 0) };
};
var altoUtil = (x, m) => {
  const r = marcoDe(x, m);
  return r.hasta - r.desde;
};
var cabeEn = (x, bloques, m) => !!encajar(x, bloques, altoUtil(x, m), ANCHO - MARGEN * 2);
function lamina(x, bloques, m) {
  const r = marcoDe(x, m), c = encajar(x, bloques, r.hasta - r.desde, r.W) ?? fallar("texto_largo"), y = r.desde + (r.hasta - r.desde - c.alto) / 2, renglones2 = [], placas = [];
  const pon2 = (p, dy) => {
    p?.renglones.forEach((l) => renglones2.push({ ...l, x: l.x + MARGEN, y: l.y + dy }));
    p?.placas.forEach((l) => placas.push({ ...l, x: l.x + MARGEN, y: l.y + dy }));
  };
  pon2(r.arriba, r.y0);
  pon2(c, y);
  pon2(r.pie, r.y1 - (r.pie?.alto ?? 0));
  const todo = [m.arriba ?? "", ...bloques.flatMap((b) => [...b.izq, ...b.der ?? []].map((l) => l.t)), m.pie ?? ""];
  return { w: ANCHO, h: r.H, tema: m.tema, renglones: renglones2, placas, foto: c.foto && { ...c.foto, x: c.foto.x + MARGEN, y: c.foto.y + y }, menor: Math.min(...renglones2.map((l) => l.tam)), pedido: junto(todo.join("")), escrito: junto(renglones2.map((l) => l.t).join("")), alt: todo.filter(Boolean).join(". ") };
}
function pintar(x, l, foto) {
  const c = TEMAS[l.tema];
  x.fillStyle = c.fondo;
  x.fillRect(0, 0, l.w, l.h);
  if (l.foto) {
    const f = l.foto;
    x.save();
    x.beginPath();
    x.roundRect(f.x, f.y, f.w, f.h, 28);
    x.clip();
    x.fillStyle = c.panel;
    x.fillRect(f.x, f.y, f.w, f.h);
    foto?.(x, f);
    x.restore();
  }
  for (const p of l.placas) {
    x.fillStyle = c[p.color];
    x.beginPath();
    x.roundRect(p.x, p.y, p.w, p.h, p.r);
    x.fill();
  }
  x.textBaseline = "middle";
  for (const r of l.renglones) {
    fuente(x, r.peso, r.tam);
    x.fillStyle = c[r.color];
    x.textAlign = r.al;
    x.direction = r.rtl ? "rtl" : "ltr";
    x.fillText(r.t, r.x, r.y + r.tam * 0.03);
    if (r.raya) {
      const x0 = r.al === "center" ? r.x - r.raya / 2 : r.al === "right" ? r.x - r.raya : r.x;
      x.fillRect(x0 - 6, r.y - r.tam * 0.04, r.raya + 12, Math.max(4, r.tam * 0.08));
    }
  }
}

// contenido/motores/tarjeta-de-venta/planes.ts
init_fallo();

// contenido/motores/tarjeta-de-venta/numeros.ts
var MEDIDAS = {
  g: ["peso", 1],
  kg: ["peso", 1e3],
  lb: ["peso", 453.592],
  oz: ["peso", 28.3495],
  ml: ["volumen", 1],
  l: ["volumen", 1e3],
  floz: ["volumen", 29.5735],
  gal: ["volumen", 3785.408],
  u: ["unidades", 1],
  m: ["largo", 1]
};
var CUANTO = { ...Object.fromEntries(Object.entries(MEDIDAS).map(([k, v]) => [k, v[1]])), g100: 100, ml100: 100 };
var CASI_IGUAL = 5e-3;
var PRODUCTOS = [2, 6];
var cifras = (s) => s.replace(/[٠-٩۰-۹०-९０-９]/g, (c) => {
  const n = c.charCodeAt(0);
  return String(n - [65296, 2406, 1776, 1632].find((b) => n >= b));
}).replace(/٫/g, ",").replace(/[٬’‘´`]/g, "'").replace(/，/g, ",").replace(/．/g, ".");
var MONEDA = /(?:\p{Sc}|us\$|usd|cop|mxn|ars|clp|pen|eur|euros?|brl|gbp|bs|soles|pesos?|d[oó]lar(?:es)?|dollars?|reais)/giu;
function partes(s) {
  const t = s.replace(/([0-9])[\s\u00a0\u202f']+(?=[0-9]{3}(?![0-9]))/g, "$1");
  if (!/^[0-9]+(?:[.,][0-9]+)*$/.test(t) && !/^[.,][0-9]+$/.test(t)) return null;
  const seps = t.replace(/[0-9]/g, ""), g2 = t.split(/[.,]/), ult = g2[g2.length - 1];
  if (!seps) return { entero: t, decimal: "", dudoso: false, coma: "", miles: "" };
  const miles = (l) => l[0].length >= 1 && l[0].length <= 3 && l.slice(1, -1).every((x) => x.length === 2 || x.length === 3) && l[l.length - 1].length === 3;
  if (seps.length === 1) return { entero: g2[0] || "0", decimal: ult, dudoso: ult.length === 3 && /^[1-9][0-9]{0,2}$/.test(g2[0]), coma: seps, miles: "" };
  const cambia = seps[seps.length - 1];
  if (new Set(seps).size === 1) return miles(g2) ? { entero: g2.join(""), decimal: "", dudoso: false, coma: "", miles: cambia } : null;
  if (new Set(seps.slice(0, -1)).size > 1 || seps.slice(0, -1).includes(cambia) || !miles(g2.slice(0, -1))) return null;
  return { entero: g2.slice(0, -1).join(""), decimal: ult, dudoso: false, coma: cambia, miles: seps[0] };
}
var valor = (p) => Number(`${p.entero}.${p.decimal || 0}`);
var SIGLA = /^\$?\s*\p{L}{1,3}[./]{0,2}\s*\$?\s*(?=[0-9])/u;
var partesDe = (s) => partes(cifras(String(s)).trim().replace(/^(?:s\/|r\$)\.?/i, "").replace(MONEDA, " ").trim().replace(SIGLA, "").replace(/^[\s.]+(?=[0-9])/, "").replace(/[.,]?\s*[-–—]+$/, "").trim());
function leerPrecios(l) {
  const ps = l.map(partesDe), decimales = new Set(ps.filter((p) => p && !p.dudoso).map((p) => p.coma)), deMiles = new Set(ps.map((p) => p?.miles));
  return ps.map((p) => {
    if (!p) return null;
    const miles = p.dudoso && (!decimales.has(p.coma) || deMiles.has(p.coma)), v = miles ? Number(p.entero + p.decimal) : valor(p);
    return v > 0 && v < 1e13 ? { v, dec: miles ? 0 : p.decimal.length } : null;
  });
}
var leerPrecio = (s) => leerPrecios([s])[0];
function monedaDe(s) {
  const t = String(s).toLowerCase().replace(/[\s.]+(?=$)|^[\s.]+/g, ""), esta = (re) => re.test(t);
  if (esta(/us\$|usd|\$us|d[oó]lar|dollar/)) return "usd";
  if (esta(/r\$|brl|reais/)) return "brl";
  if (esta(/€|eur/)) return "eur";
  if (esta(/s\/|pen|soles/)) return "pen";
  if (esta(/£|gbp/)) return "gbp";
  const c = t.match(/cop|mxn?|ars|clp?|chf|[₡₲₹₩₺₽₴₫]/)?.[0].slice(0, 3) ?? "";
  return c ? c.replace(/^mx$/, "mxn").replace(/^cl$/, "clp") : /\$|peso/.test(t) ? "$" : "";
}
var SIN_PESOS = ["brl", "eur", "pen", "gbp", "chf"];
function otraMoneda(l) {
  const ms = l.map(monedaDe), choca = (a, b) => !!a && !!b && a !== b && (a === "$" ? SIN_PESOS.includes(b) : b === "$" ? SIN_PESOS.includes(a) : true);
  return ms.findIndex((m, i) => ms.slice(0, i).some((x) => choca(x, m)));
}
function leerCantidad(s) {
  const p = partes(cifras(String(s)).trim());
  if (!p) return null;
  if (p.dudoso) return { dudoso: [Number(p.entero + p.decimal), valor(p)] };
  const v = valor(p);
  return v > 0 && v < 1e10 ? { v, dec: p.decimal.length } : null;
}
var numero = (v, lang, dec = 0, min = dec) => new Intl.NumberFormat(lang, { minimumFractionDigits: min, maximumFractionDigits: dec, useGrouping: "always" }).format(v);
var redondo = (v, dec) => Number(new Intl.NumberFormat("en-US", { maximumFractionDigits: dec, useGrouping: false }).format(v));
var comoSeLeyo = (l, lang) => numero(l.v, lang, Math.min(6, l.dec));
function conMoneda(n, moneda, lang) {
  const m = moneda.trim();
  if (!m) return n;
  return /^\p{L}{2,}$/u.test(m) || /^[€₽zł₫₴]+$/.test(m) && !/^en/.test(lang) ? `${n}\xA0${m}` : m + n;
}
var enBlanco = (p) => ![p.nombre, p.precio, p.cantidad, p.trae, p.llevo, p.pago].some((x) => x.trim());
function comparar(todos) {
  const malos = [], lineas2 = [], van = todos.map((p, i) => ({ p, i })).filter(({ p, i }) => !enBlanco(p) || i < PRODUCTOS[0]), precios = leerPrecios(van.map(({ p }) => p.precio));
  for (const [k, { p, i }] of van.entries()) {
    const mal = (codigo, campo, opciones) => {
      malos.push({ codigo, i, campo, opciones });
    };
    const precio = precios[k], c = leerCantidad(p.cantidad), entero3 = (s) => {
      const x = leerCantidad(s);
      return x && "v" in x && Number.isInteger(x.v) ? x.v : x && "dudoso" in x ? x.dudoso[0] : null;
    };
    if (!precio) mal(p.precio.trim() ? "precio_malo" : "vacio", "precio");
    if (!c) mal(p.cantidad.trim() ? "cantidad_mala" : "vacio", "cantidad");
    else if ("dudoso" in c) mal("cantidad_dudosa", "cantidad", c.dudoso);
    const trae = p.trae.trim() ? entero3(p.trae) : 1, hay = p.llevo.trim() || p.pago.trim(), llevo = hay ? entero3(p.llevo) : 1, pg = hay ? leerCantidad(p.pago) : { v: 1, dec: 0 }, pago = pg && "v" in pg ? pg.v : null;
    if (!trae) mal("cantidad_mala", "trae");
    if (!llevo) mal("promo_mala", "llevo");
    else if (!pago || pago > llevo) mal("promo_mala", "pago");
    if (p.nombre.length > 60) mal("texto_largo", "nombre");
    if (precio && c && "v" in c && trae && llevo && pago) lineas2.push({ i, precio, cantidad: c, trae, llevo, pago, base: precio.v * pago / (c.v * MEDIDAS[p.unidad][1] * trae * llevo), mas: 0 });
  }
  const clases = van.map(({ p }) => MEDIDAS[p.unidad][0]), cuantas = (c) => clases.filter((x) => x === c).length, comun = clases.reduce((a, b) => cuantas(b) > cuantas(a) ? b : a, clases[0]);
  if (!malos.length) van.forEach(({ i }, k) => {
    if (clases[k] !== comun) malos.push({ codigo: "medidas_distintas", i, campo: "unidad" });
  });
  const otra = malos.length ? -1 : otraMoneda(van.map(({ p }) => p.precio));
  if (otra >= 0) malos.push({ codigo: "monedas_distintas", i: van[otra].i, campo: "precio" });
  if (!malos.length && lineas2.length < PRODUCTOS[0]) malos.push({ codigo: "vacio", i: lineas2.length, campo: "precio" });
  if (malos.length) return { malos };
  lineas2.sort((a, b) => a.base - b.base || a.i - b.i);
  for (const l of lineas2) l.mas = l.base / lineas2[0].base - 1;
  const us = lineas2.map((l) => todos[l.i].unidad), son = (...u) => us.every((x) => u.includes(x)), chicos = lineas2.every((l) => l.cantidad.v * MEDIDAS[todos[l.i].unidad][1] < 500);
  let por, tambien = null;
  if (comun === "peso") {
    por = son("oz") ? "oz" : son("lb", "oz") ? "lb" : "kg";
    if (por === "kg" && chicos) {
      por = "g100";
      tambien = "kg";
    }
  } else if (comun === "volumen") {
    por = son("gal") ? "gal" : son("floz", "gal") ? "floz" : "l";
    if (por === "l" && chicos) {
      por = "ml100";
      tambien = "l";
    }
  } else por = comun === "largo" ? "m" : "u";
  const primeros = lineas2.filter((l) => l.mas < CASI_IGUAL).length, todosPor = lineas2.map((l) => l.base * CUANTO[por]);
  let dec = todosPor[0] < 100 || lineas2.some((l) => l.precio.dec > 0) ? 2 : 0;
  while (dec < 8 && (redondo(todosPor[0], dec) === 0 || todosPor.slice(primeros).some((v) => redondo(v, dec) === redondo(todosPor[0], dec)))) dec++;
  return { lineas: lineas2, por, tambien, primeros, dec };
}
var enMedida = (c, por) => c.base * CUANTO[por];

// contenido/motores/tarjeta-de-venta/planes.ts
var CONDICIONES = ["minima", "quien", "hacer", "maximo", "cuantas", "donde", "pago", "nosuma", "otra"];
var TOPES = { nombre: 60, negocio: 50, ofreces: 120, precio: 24, condicion: 140, como: 120, premio: 120, cuenta: 60, participaron: 12, quien: 60, otra: 30, titulo: 80, final: 200, pregunta: 300, respuesta: 3e3, moneda: 5 };
var SALTO = " ";
var MIN = 32;
var pon = (s, v) => s.replace(/\{([A-Z]+)\}/g, (x, k) => k in v ? String(v[k]) : x);
var FECHA = /^(\d{4})-(\d\d)-(\d\d)$/;
var dia = (s) => /* @__PURE__ */ new Date(s + "T12:00:00Z");
var buena = (s) => {
  const m = s.match(FECHA);
  return !!m && Number(m[1]) >= 2e3 && Number(m[1]) < 2100 && !Number.isNaN(dia(s).getTime()) && dia(s).toISOString().startsWith(s);
};
var conMes = (lang) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
var fecha = (s, lang) => conMes(lang).format(dia(s));
var lista = (l, lang) => new Intl.ListFormat(lang).format(l);
var arroba = (s) => leerQuien(s)?.quien ?? unaLinea(s);
function revisar({ datos: d, negocio }) {
  const m = [], largo = (s, n, campo, i) => {
    if (letras(s).length > n) m.push({ codigo: "texto_largo", campo, i });
  };
  largo(negocio, TOPES.negocio, "negocio");
  switch (d.accion) {
    case "comparar": {
      if (d.productos.length > PRODUCTOS[1]) m.push({ codigo: "cantidad" });
      largo(d.moneda, TOPES.moneda, "moneda");
      const r = comparar(d.productos);
      if ("malos" in r) m.push(...r.malos);
      break;
    }
    case "promocion": {
      if (!unaLinea(d.ofreces)) m.push({ codigo: "vacio", campo: "ofreces" });
      largo(d.ofreces, TOPES.ofreces, "ofreces");
      largo(d.precio, TOPES.precio, "precio");
      largo(d.antes, TOPES.precio, "antes");
      largo(d.como, TOPES.como, "como");
      for (const c of ["desde", "hasta"]) if (d[c] && !buena(d[c])) m.push({ codigo: "fechas_mal", campo: c });
      if (d.desde && d.hasta && d.hasta < d.desde) m.push({ codigo: "fechas_mal", campo: "hasta" });
      for (const c of CONDICIONES) {
        const v = d.condiciones[c];
        if (v === void 0 || c === "nosuma") continue;
        if (!unaLinea(v)) m.push({ codigo: "falta_condicion", campo: c });
        largo(v, TOPES.condicion, c);
      }
      break;
    }
    case "ganador": {
      const l = lineasDe(d.ganadores), g2 = l.map(leerGanador);
      if (!l.length) m.push({ codigo: "vacio", campo: "ganadores" });
      if (l.length > GANADORES) m.push({ codigo: "cantidad", campo: "ganadores" });
      g2.forEach((x, i) => {
        if ("codigo" in x) m.push({ codigo: x.codigo, campo: "ganadores", i });
      });
      if (!unaLinea(d.premio)) m.push({ codigo: "falta_premio", campo: "premio" });
      largo(d.premio, TOPES.premio, "premio");
      largo(d.cuenta, TOPES.cuenta, "cuenta");
      largo(d.participaron, TOPES.participaron, "participaron");
      if (d.cuenta.trim() && deEnlace(unaLinea(d.cuenta)) === null) m.push({ codigo: "enlace_malo", campo: "cuenta" });
      for (const c of ["fecha", "reclama"]) if (d[c] && !buena(d[c])) m.push({ codigo: "fechas_mal", campo: c });
      if (d.fecha && d.reclama && d.reclama < d.fecha) m.push({ codigo: "fechas_mal", campo: "reclama" });
      for (const c of ["premio", "cuenta", "participaron"]) if (g2.some((x) => !("codigo" in x) && seVe(x, d[c]))) m.push({ codigo: "usuario_visible", campo: c });
      if (g2.some((x) => !("codigo" in x) && seVe(x, negocio))) m.push({ codigo: "usuario_visible", campo: "negocio" });
      break;
    }
    case "creditos": {
      const van = d.filas.map((f, i) => ({ f, i })).filter(({ f }) => f.quien.trim());
      if (!van.length) m.push({ codigo: "vacio", campo: "quien", i: 0 });
      if (van.length > FILAS) m.push({ codigo: "cantidad" });
      for (const { f, i } of van) {
        if (f.funcion === "otra" && !unaLinea(f.otra)) m.push({ codigo: "falta_funcion", campo: "otra", i });
        if (!leerQuien(f.quien)) m.push({ codigo: "enlace_malo", campo: "quien", i });
        if (leerFotos(f.fotos) === null) m.push({ codigo: "fotos_malas", campo: "fotos", i });
        largo(f.quien, TOPES.quien * 2, "quien", i);
        largo(f.otra, TOPES.otra, "otra", i);
      }
      break;
    }
    case "preguntas": {
      if (!d.items.some((x) => x.pregunta.trim() || x.respuesta.trim())) m.push({ codigo: "vacio", campo: "pegado" });
      d.items.forEach((x, i) => {
        if (!limpio(x.pregunta) && !limpio(x.respuesta)) return;
        if (!limpio(x.pregunta)) m.push({ codigo: "falta_pregunta", campo: "pregunta", i });
        else if (!limpio(x.respuesta)) m.push({ codigo: "falta_respuesta", campo: "respuesta", i });
        largo(x.pregunta, TOPES.pregunta, "pregunta", i);
        largo(x.respuesta, TOPES.respuesta, "respuesta", i);
      });
      largo(d.titulo, TOPES.titulo, "titulo");
      largo(d.final, TOPES.final, "final");
      break;
    }
    default:
      m.push({ codigo: "opcion_mala" });
  }
  return m;
}
var pastilla = (t) => ({ antes: 40, izq: [{ t, tam: 44, min: 36, peso: 700, color: "sobre" }], placa: "pastilla" });
var de = (t, tam, min, mas = {}, antes = 28) => ({ izq: [{ t, tam, min, ...mas }], antes });
var textoDe = (b) => b.flatMap((x) => [...x.izq, ...x.der ?? []].map((l) => l.t)).join("").replace(/\s+/g, "");
function planear(x, o) {
  const mal = revisar(o)[0];
  if (mal) fallar(mal.codigo);
  const { datos: d, t, lang } = o, negocio = unaLinea(o.negocio), marco = { tamano: o.tamano, tema: o.tema, pie: negocio || void 0 }, avisos = [];
  const avisa = (id, v = {}) => {
    avisos.push({ id, v });
  };
  let entero3 = true;
  const paginar = (b, m = marco) => {
    const p = repartir(x, b, altoUtil(x, m));
    if (textoDe(p.flat()) !== textoDe(b)) entero3 = false;
    return p;
  };
  const fin = (laminas, texto, privados = []) => ({ laminas, texto: [...texto, negocio].filter(Boolean).join("\n").replace(/^ $/gm, ""), privados, avisos, entero: entero3 });
  const todas = (b) => paginar(b).map((p) => lamina(x, p, marco));
  switch (d.accion) {
    case "comparar": {
      const r = comparar(d.productos);
      if ("malos" in r) return fallar(r.malos[0].codigo);
      const nombre = (i) => unaLinea(d.productos[i].nombre) || pon(t.opcion, { N: i + 1 }), plata = (s) => conMoneda(s, unaLinea(d.moneda), lang);
      const medida2 = (p) => t.medidas[p], por = (v, p, dec = r.dec) => pon(t.por, { PRECIO: plata(numero(v, lang, dec, Math.min(2, dec))), MEDIDA: medida2(p) });
      const pct = (v) => pon(t.mas, { N: numero(v * 100, lang, v * 100 < 10 ? 1 : 0, 0) });
      const cuenta = (l) => {
        const p = d.productos[l.i], precio = plata(comoSeLeyo({ ...l.precio, dec: l.precio.dec === 1 ? 2 : l.precio.dec }, lang)), cuanto = comoSeLeyo(l.cantidad, lang), c = p.unidad === "u" ? pon(t.unidad, { N: cuanto }).replace(" ", "\xA0") : `${cuanto}\xA0${t.corta[p.unidad]}`, abajo = [l.llevo > 1 ? numero(l.llevo, lang) : "", l.trae > 1 ? numero(l.trae, lang) : "", c].filter(Boolean);
        return `${l.pago !== 1 ? `${numero(l.pago, lang, 3, 0)} \xD7 ${precio}` : precio} \xF7 ${abajo.length > 1 ? `(${abajo.join(" \xD7 ")})` : abajo[0]}`;
      };
      const [a] = r.lineas, hay = r.primeros === 1, iguales = r.lineas.slice(0, r.primeros).map((l) => nombre(l.i)), b = r.lineas[1];
      const cabeza = hay ? pon(t.gana, { NOMBRE: nombre(a.i) }) : pon(t.iguales, { NOMBRES: lista(iguales, lang) });
      const ahorro = hay ? pon(t.ahorras, { PRECIO: plata(numero(redondo(enMedida(b, r.por), r.dec) - redondo(enMedida(a, r.por), r.dec), lang, r.dec, Math.min(2, r.dec))), MEDIDA: medida2(r.por), NOMBRE: nombre(b.i) }) : "";
      const promos = r.lineas.filter((l) => l.llevo > 1).map((l) => pon(t.soloSi, { NOMBRE: nombre(l.i), N: numero(l.llevo, lang) }));
      const filas = r.lineas.map((l, k) => ({
        antes: k ? 16 : 36,
        placa: "panel",
        izq: [{ t: nombre(l.i), tam: 42, min: 34, peso: 700, color: "panelTinta" }, { t: cuenta(l), tam: 34, min: MIN, peso: 500, color: "panelSec" }, ...l.llevo > 1 ? [{ t: pon(t.soloSiFila, { N: numero(l.llevo, lang) }), tam: 34, min: MIN, peso: 600, color: "panelSec" }] : []],
        der: [{ t: por(enMedida(l, r.por), r.por), tam: 42, min: 34, peso: 700, color: "panelTinta" }, { t: l.mas < 1e-9 && hay ? t.menor : k < r.primeros ? t.casi : pct(l.mas), tam: 34, min: MIN, peso: 600, color: "panelSec" }]
      }));
      const arriba = hay ? [pastilla(t.barato), de(nombre(a.i), 92, 52, { peso: 800 }), de(por(enMedida(a, r.por), r.por), 64, 44, { peso: 700 }, 10), de(ahorro, 38, 34, { color: "sec", peso: 500 }, 12)] : [pastilla(t.casiIgual), de(cabeza, 72, 48, { peso: 800 })];
      for (const s of promos) avisa("solo_si", { TEXTO: s });
      if (r.tambien) avisa("tambien", { TEXTO: r.lineas.map((l) => `${nombre(l.i)}: ${por(enMedida(l, r.tambien), r.tambien, Math.max(0, r.dec - 1))}`).join(" \xB7 ") });
      return fin(todas([...arriba, ...filas]), [
        cabeza,
        ahorro,
        SALTO,
        ...r.lineas.map((l, k) => `${k + 1}. ${nombre(l.i)}: ${por(enMedida(l, r.por), r.por)}${r.tambien ? ` (${por(enMedida(l, r.tambien), r.tambien, Math.max(0, r.dec - 1))})` : ""}, ${cuenta(l)}${l.mas < 1e-9 ? "" : k < r.primeros ? `, ${t.casi}` : `, ${pct(l.mas)}`}`),
        ...promos
      ]);
    }
    case "promocion": {
      const ofreces = unaLinea(d.ofreces), c = Object.fromEntries(CONDICIONES.filter((k) => d.condiciones[k] !== void 0).map((k) => [k, k === "nosuma" ? t.condiciones.nosuma : pon(t.condiciones[k], { X: unaLinea(d.condiciones[k]) })]));
      const precio = unaLinea(d.precio), antes = unaLinea(d.antes), [p, q] = otraMoneda([precio, antes]) < 0 ? leerPrecios([precio, antes]) : [null, null], baja = p && q ? Math.floor((1 - p.v / q.v) * 100 + 1e-9) : 0;
      if (p && q && q.v <= p.v) avisa("antes_menor");
      if (precio && antes && (!p || !q)) avisa("sin_porcentaje");
      if (antes && !precio) avisa("falta_precio");
      const vale = d.desde && d.hasta ? d.desde === d.hasta ? pon(t.soloEl, { FECHA: fecha(d.desde, lang) }) : pon(t.valido, { FECHAS: entre(d.desde, d.hasta, lang) }) : d.hasta ? pon(t.hasta, { FECHA: fecha(d.hasta, lang) }) : d.desde ? pon(t.desde, { FECHA: fecha(d.desde, lang) }) : "";
      if (d.hasta && d.hasta < o.hoy) avisa("ya_paso", { FECHA: fecha(d.hasta, lang) });
      const gratis = d.tipo === "gratis" || d.tipo === "regalo" || new RegExp(`(^|[^\\p{L}])(${t.palabraGratis})($|[^\\p{L}])`, "iu").test(ofreces), junto2 = gratis ? ["hacer", "minima"].flatMap((k) => c[k] ?? []) : [];
      if (!d.hasta) avisa("falta_hasta");
      if (!c.cuantas) avisa("falta_cuantas");
      if (!c.donde) avisa("falta_donde");
      if (gratis && !junto2.length) avisa("falta_hacer");
      const quedan = CONDICIONES.filter((k) => c[k] && !(gratis && (k === "hacer" || k === "minima"))), panel = (ks, siguen = false) => ks.length || siguen ? [{ antes: 32, placa: "panel", izq: [...ks.map((k) => ({ t: c[k], tam: 42, min: MIN + 2, peso: 600, antes: 14 })), ...siguen ? [{ t: t.siguen, tam: 38, min: MIN + 2, peso: 700, antes: 18 }] : []] }] : [];
      const arriba = [
        pastilla(d.tipo === "descuento" ? baja > 0 ? pon(t.porciento, { N: numero(baja, lang) }) : t.tipos.descuento : t.tipos[d.tipo]),
        de(ofreces, 116, 60, { peso: 800 }),
        ...junto2.map((s, i) => de(s, 54, 44, { peso: 700 }, i ? 8 : 18)),
        ...precio ? [{ antes: 24, izq: [...antes ? [{ t: antes, tam: 50, min: 38, peso: 500, color: "sec", tachado: true }] : [], { t: precio, tam: 104, min: 60, peso: 800, antes: 0 }] }] : [],
        ...vale ? [de(vale, 46, 38, { peso: 700 })] : []
      ], como = unaLinea(d.como), abajo = como ? [de(como, 46, 38, { peso: 700 }, 32)] : [], util = altoUtil(x, marco);
      const fotos = d.foto ? [0.46, 0.38, 0.3, 0.22].map((v) => Math.round(util * v)) : [0], con = (f, ks, siguen) => [...f ? [{ izq: [], foto: f }] : [], ...arriba, ...panel(ks, siguen), ...abajo];
      let laminas = null;
      for (const f of fotos) {
        const b = con(f, quedan, false);
        if (cabeEn(x, b, marco)) {
          laminas = [lamina(x, b, marco)];
          break;
        }
      }
      if (!laminas) {
        const primero = quedan.filter((k) => k === "quien" || k === "cuantas"), resto = quedan.filter((k) => !primero.includes(k));
        for (const f of fotos) {
          const b = con(f, primero, resto.length > 0);
          if (cabeEn(x, b, marco)) {
            laminas = [lamina(x, b, marco)];
            break;
          }
        }
        laminas ?? (laminas = todas(con(fotos[fotos.length - 1], primero, resto.length > 0)));
        if (resto.length) laminas.push(...todas([de(t.masCondiciones, 72, 48, { peso: 800 }), de(ofreces, 44, 38, { color: "sec", peso: 600 }, 12), ...resto.map((k, i) => ({ antes: i ? 16 : 36, placa: "panel", izq: [{ t: c[k], tam: 48, min: 38, peso: 600 }] }))]));
      }
      return fin(laminas, [ofreces, ...junto2, precio && (antes ? pon(t.antesAhora, { ANTES: antes, AHORA: precio }) : precio), vale, quedan.length > 0 && SALTO, ...quedan.map((k) => `\u2022 ${c[k]}`), como && SALTO, como]);
    }
    case "ganador": {
      const g2 = lineasDe(d.ganadores).map(leerGanador), uno = g2.length === 1, premio = unaLinea(d.premio), cuenta = d.cuenta.trim() ? arroba(d.cuenta) : "", n = unaLinea(d.participaron);
      if (new Set(g2.map((x2) => x2.tapado.toLowerCase())).size < g2.length) avisa("ganadores_iguales");
      if (d.reclama && d.reclama < o.hoy) avisa("ya_paso", { FECHA: fecha(d.reclama, lang) });
      const titulo = uno ? t.ganador[0] : t.ganador[1], frase = cuenta ? pon(t.soloDesde, { CUENTA: cuenta }) : t.noPedimos;
      const datos = [d.fecha && pon(t.sorteo, { FECHA: fecha(d.fecha, lang) }), n && pon(t.participaron, { N: n }), d.reclama && pon(t.reclama, { FECHA: fecha(d.reclama, lang) }), cuenta && !d.frase && pon(t.escribimos, { CUENTA: cuenta })].filter(Boolean);
      const grande = uno ? 124 : g2.length < 4 ? 88 : g2.length < 7 ? 72 : 60;
      const plan = todas([
        pastilla(titulo),
        ...g2.map((w, i) => de(w.tapado, grande, 46, { peso: 800 }, i ? 8 : 30)),
        { antes: 36, izq: [{ t: t.premio, tam: 38, min: 34, peso: 600, color: "sec" }, { t: premio, tam: 64, min: 42, peso: 700, antes: 2 }] },
        ...datos.length ? [{ antes: 32, izq: datos.map((s) => ({ t: s, tam: 40, min: 34, peso: 500, antes: 10 })) }] : [],
        ...d.frase ? [{ antes: 36, placa: "panel", izq: [{ t: frase, tam: 42, min: 34, peso: 600 }] }] : []
      ]);
      const privados = g2.map((w) => ({ para: w.completo, texto: [pon(t.privado, { USUARIO: w.completo, PREMIO: premio }), d.reclama && pon(t.privadoReclama, { FECHA: fecha(d.reclama, lang) }), cuenta && pon(t.escribimos, { CUENTA: cuenta }), t.privadoCuidado, negocio].filter(Boolean).join("\n") }));
      const r = fin(plan, [uno ? pon(t.anuncio[0], { GANADOR: g2[0].tapado }) : t.anuncio[1], ...uno ? [] : g2.map((w) => `\u2022 ${w.tapado}`), `${t.premio}: ${premio}`, ...datos, d.frase && frase], privados);
      const fijas = [titulo, t.premio, frase, ...datos, ...t.anuncio].join("\n");
      if (g2.some((w) => !seVe(w, fijas) && seVe(w, [r.texto, ...r.laminas.map((l) => l.alt)].join("\n")))) fallar("usuario_visible");
      return r;
    }
    case "creditos": {
      const van = d.filas.filter((f) => f.quien.trim()).flatMap((f) => (usuariosDe(f.quien) ?? [f.quien]).map((quien) => ({ ...f, quien }))).map((f) => ({ funcion: f.funcion, otra: unaLinea(f.otra), quien: leerQuien(f.quien), fotos: leerFotos(f.fotos) }));
      if (van.some((f) => f.quien.raro)) avisa("usuario_raro", { NOMBRE: van.find((f) => f.quien.raro).quien.quien });
      if (van.some((f) => f.quien.puesta)) avisa("puso_arroba", { NOMBRES: lista([...new Set(van.filter((f) => f.quien.puesta).map((f) => f.quien.quien))], lang) });
      const cs = juntar(van.map((f) => ({ ...f, quien: f.quien.quien })));
      const funcion = (c) => {
        const s = lista(c.funciones.map((f, i) => {
          const n = f.id === "otra" ? f.otra : t.funciones[f.id] ?? fallar("opcion_mala");
          return i && f.id !== "otra" && !/^de/.test(lang) ? n.toLocaleLowerCase(lang) : n;
        }), lang);
        return c.fotos ? `${s} (${pon(/^\d+$/.test(c.fotos) ? t.enFotos[0] : t.enFotos[1], { N: c.fotos })})` : s;
      };
      const pares = cs.map((c) => [funcion(c), c.quienes.join(", ")]), renglones2 = pares.map(([a, b]) => `${a}: ${b}`), texto = [d.enLinea ? renglones2.join(" \xB7 ") : renglones2.join("\n"), negocio].filter(Boolean).join("\n");
      const largo = Array.from(texto).length, arrobas = (texto.match(/(^|[^\w.])@[\w.]+/g) ?? []).length;
      if (largo > INSTAGRAM.letras) avisa("muy_largo", { N: numero(largo, lang), MAX: numero(INSTAGRAM.letras, lang) });
      if (arrobas > INSTAGRAM.arrobas) avisa("muchas_arrobas", { N: arrobas, MAX: INSTAGRAM.arrobas });
      const muchas = pares.length > 5;
      return fin(todas([de(t.creditos, 84, 56, { peso: 800 }), ...pares.map(([a, b], i) => ({ antes: i ? 26 : 44, izq: [{ t: a, tam: 38, min: MIN, peso: 500, color: "sec" }, { t: b, tam: muchas ? 50 : 62, min: 38, peso: 700, antes: 0 }] }))]), [d.enLinea ? renglones2.join(" \xB7 ") : renglones2.join("\n")]);
    }
    case "preguntas": {
      const items = d.items.map((q) => ({ p: limpio(q.pregunta), r: limpio(q.respuesta).replace(/\n{2,}/g, "\n") })).filter((q) => q.p), titulo = unaLinea(d.titulo) || t.preguntas, final = limpio(d.final);
      const con = { ...marco, arriba: "0" }, partes2 = items.map((q) => paginar([de(q.p, 88, 52, { peso: 800 }), de(q.r, 58, 42, { peso: 500 }, 36)], con)), libres = INSTAGRAM.imagenes - (d.portada ? 1 : 0) - (final ? 1 : 0);
      let van = 0, k = 0;
      while (k < partes2.length && van + partes2[k].length <= libres) van += partes2[k++].length;
      if (!k) fallar("texto_largo");
      if (k < items.length) avisa("por_fuera", { MAX: INSTAGRAM.imagenes, PREGUNTAS: items.slice(k).map((q) => `\xAB${q.p}\xBB`).join(" ") });
      const total = van + (d.portada ? 1 : 0) + (final ? 1 : 0), laminas = [], num = (n, sigue2 = false) => total > 1 ? { ...marco, arriba: pon(sigue2 ? t.continua : t.numero, { N: n, T: total }) } : marco;
      if (d.portada) laminas.push(lamina(x, [de(titulo, 140, 72, { peso: 800 })], marco));
      for (const p of partes2.slice(0, k)) p.forEach((b, i) => laminas.push(lamina(x, b, num(laminas.length + 1, i > 0))));
      if (final) laminas.push(lamina(x, [de(final, 92, 46, { peso: 800 })], num(total)));
      const sigue = partes2.slice(0, k).filter((p) => p.length > 1).length;
      if (sigue) avisa("continuan", { N: sigue });
      return fin(laminas, [d.portada && titulo, d.portada && SALTO, ...items.flatMap((q, i) => [i > 0 && SALTO, q.p, q.r]), final && SALTO, final]);
    }
  }
  return fallar("opcion_mala");
}
function entre(a, b, lang) {
  const f = conMes(lang);
  return f.formatRange ? f.formatRange(dia(a), dia(b)) : `${f.format(dia(a))} \u2013 ${f.format(dia(b))}`;
}

// contenido/motores/tarjeta-de-venta/motor.ts
var conZip = () => import("jszip").then((m) => m.default ?? m);
var precargarFotos = async () => {
  const [f, h] = await Promise.all([Promise.resolve().then(() => (init_fotos(), fotos_exports)), Promise.resolve().then(() => (init_convertir2(), convertir_exports))]);
  void h.precargar();
  return f;
};
var ponerFoto = (f, a, encuadre) => (x, r) => f.llenar(x, a, r.x, r.y, r.w, r.h, encuadre, encuadre);
var regla = null;
var reglaDe = () => regla ?? (regla = lienzo(8, 8).getContext("2d") ?? fallar("no_se_pudo"));
async function pintada(l, foto) {
  const c = lienzo(l.w, l.h);
  try {
    const x = c.getContext("2d") ?? fallar("imagen_grande");
    x.imageSmoothingQuality = "high";
    pintar(x, l, foto);
    return await aBlob(c, "image/png");
  } finally {
    soltarLienzo(c);
  }
}
var nombreDe = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
async function bien(b, w, h) {
  const u = URL.createObjectURL(b), c = lienzo(108, Math.round(108 * h / w));
  try {
    const i = await abrirImagen(u);
    if (i.naturalWidth !== w || i.naturalHeight !== h) return false;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(i, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let k = 4; k < d.length; k += 4) if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 60) return true;
    return false;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(u);
    soltarLienzo(c);
  }
}
var motor = {
  precargar: async () => {
    await conZip();
  },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), p = planear(reglaDe(), o), n = p.laminas.length, d = o.datos, base = nombreDe(o.t.archivos[d.accion]) + (o.tamano === "historia" ? `-${nombreDe(o.t.archivos.historia)}` : ""), imagenes = [];
    let foto, suya = null;
    if (d.accion === "promocion" && d.foto) {
      const f = await Promise.resolve().then(() => (init_fotos(), fotos_exports));
      suya = await f.abrirReducida(d.foto, 2e3);
      foto = ponerFoto(f, suya, d.encuadre);
    }
    try {
      for (const [i, l] of p.laminas.entries()) {
        imagenes.push({ blob: await pintada(l, foto), nombre: `${base}${n > 1 ? `-${String(i + 1).padStart(2, "0")}` : ""}.png`, w: l.w, h: l.h, alt: l.alt });
        extra?.avance?.((i + 1) / n);
      }
    } finally {
      if (suya) soltarLienzo(suya.img);
    }
    return { imagenes, texto: p.texto, privados: p.privados, avisos: p.avisos, entero: p.entero && p.laminas.every((l) => l.pedido === l.escrito && l.menor >= MINIMO), zip: `${base}.zip` };
  }, "no_se_pudo"),
  /** Una sola sale en PNG; varias, en un ZIP con los nombres numerados. */
  armar: async (h) => {
    if (h.imagenes.length === 1) return new File([h.imagenes[0].blob], h.imagenes[0].nombre, { type: "image/png" });
    const Zip = await conZip(), z = new Zip();
    for (const i of h.imagenes) z.file(i.nombre, i.blob);
    return new File([await z.generateAsync({ type: "blob", compression: "STORE" })], h.zip, { type: "application/zip" });
  },
  /** Vuelve a abrir lo que se va a guardar: todas las imágenes, en su orden, con sus medidas y sin ninguna en blanco. */
  comprobar: async (salida, h) => {
    let completa = h.entero && h.imagenes.length > 0;
    try {
      if (h.imagenes.length === 1) completa && (completa = await bien(salida, h.imagenes[0].w, h.imagenes[0].h));
      else {
        const z = await (await conZip()).loadAsync(salida), nombres = Object.keys(z.files);
        completa && (completa = nombres.join() === h.imagenes.map((i) => i.nombre).join());
        for (const i of h.imagenes) completa && (completa = await bien(new Blob([await z.file(i.nombre).async("arraybuffer")], { type: "image/png" }), i.w, i.h));
      }
    } catch {
      completa = false;
    }
    return { completa, miniatura: null };
  }
};
export {
  CONDICIONES,
  TOPES,
  comoSeLeyo,
  leerCantidad,
  leerGanador,
  leerPrecio,
  leerPrecios,
  lineasDe,
  motor,
  pintar,
  planear,
  ponerFoto,
  precargarFotos,
  reglaDe,
  revisar,
  separar
};
