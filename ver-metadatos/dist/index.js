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
var CLAVE, g, rastro, ahora, sumarCausas;
var init_rastro = __esm({
  "src/lib/kop/rastro.ts"() {
    "use strict";
    CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
    g = globalThis;
    rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
    ahora = () => Math.round(performance.now());
    sumarCausas = (l) => {
      if (Array.isArray(l)) {
        const { causas } = rastro();
        for (const c of l.slice(-6)) if (c && typeof c === "object") causas.push({ ...c, en: ahora() });
        while (causas.length > 12) causas.shift();
      }
    };
  }
});

// src/lib/kop/ver-metadatos/bytes.ts
function buscar(b, texto, desde = 0) {
  const t = [...texto].map((c) => c.charCodeAt(0));
  for (let i = b.indexOf(t[0], desde); i >= 0; i = b.indexOf(t[0], i + 1)) {
    let k = 1;
    while (k < t.length && b[i + k] === t[k]) k++;
    if (k === t.length) return i;
  }
  return -1;
}
function detectar(b) {
  if (b[0] === 255 && b[1] === 216) return "jpg";
  if (b[0] === 137 && asc(b, 1, 3) === "PNG") return "png";
  if (asc(b, 0, 4) === "GIF8") return "gif";
  if (asc(b, 0, 4) === "RIFF" && asc(b, 8, 4) === "WEBP") return "webp";
  if (asc(b, 0, 2) === "PK") return "zip";
  if (be32(b, 0) === 3503231456) return "office_viejo";
  if (latin(b.subarray(0, 1024)).includes("%PDF-")) return "pdf";
  const caja = asc(b, 4, 4);
  if (caja === "ftyp") return /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif|avis)$/.test(asc(b, 8, 4)) ? "heif" : "video";
  return /^(moov|mdat|wide)$/.test(caja) ? "video" : "otro";
}
function cajas(b, ini = 0, fin = b.length) {
  const r = [];
  for (let o = ini; o + 8 <= fin; ) {
    let n = be32(b, o), h = 8;
    if (n === 1) {
      n = be32(b, o + 8) * 4294967296 + be32(b, o + 12);
      h = 16;
    }
    if (n === 0) n = fin - o;
    if (n < h || o + n > fin) break;
    r.push({ t: asc(b, o + 4, 4), d: b.subarray(o + h, o + n) });
    o += n;
  }
  return r;
}
function hija(b, ...camino) {
  let d = b;
  for (const t of camino) {
    d = d && (cajas(d).find((c) => c.t === t)?.d ?? null);
    if (!d) return null;
  }
  return d;
}
async function sinVideo(archivo) {
  const partes = [];
  const leer3 = async (a, z) => new Uint8Array(await archivo.slice(a, z).arrayBuffer());
  for (let o = 0; o + 8 <= archivo.size; ) {
    const c = await leer3(o, o + 16);
    let n = be32(c, 0);
    if (n === 1) n = be32(c, 8) * 4294967296 + be32(c, 12);
    if (n === 0) n = archivo.size - o;
    if (n < 8) break;
    if (!/^(mdat|free|skip|wide)$/.test(asc(c, 4, 4)) && o + n <= archivo.size && n <= TOPE_CAJA) partes.push(await leer3(o, o + n));
    o += n;
  }
  return unir(partes);
}
var asc, be16, be32, le32, unir, latin, utf8, limpio, TOPE_CAJA;
var init_bytes = __esm({
  "src/lib/kop/ver-metadatos/bytes.ts"() {
    "use strict";
    asc = (b, o, n) => {
      let s = "";
      for (let i = o; i < o + n && i < b.length; i++) s += String.fromCharCode(b[i]);
      return s;
    };
    be16 = (b, o) => b[o] << 8 | b[o + 1];
    be32 = (b, o) => (b[o] << 24 >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
    le32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
    unir = (ps) => {
      const r = new Uint8Array(ps.reduce((s, p) => s + p.length, 0));
      let o = 0;
      for (const p of ps) {
        r.set(p, o);
        o += p.length;
      }
      return r;
    };
    latin = (b) => new TextDecoder("latin1").decode(b);
    utf8 = (b) => new TextDecoder("utf-8").decode(b);
    limpio = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f\ufffe\uffff]+/g, " ").trim().slice(0, 300);
    TOPE_CAJA = 48e6;
  }
});

// src/lib/kop/heic/exif.ts
function cajas2(b, ini, fin) {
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
function entero(v, p, n) {
  if (n === 0) return 0;
  if (n === 1) return v.getUint8(p);
  if (n === 2) return v.getUint16(p);
  if (n === 4) return v.getUint32(p);
  if (n === 8) return v.getUint32(p) * 4294967296 + v.getUint32(p + 4);
  throw new Error("entero");
}
function ubicarExif(meta) {
  const v = new DataView(meta.buffer, meta.byteOffset, meta.byteLength);
  const hijas = cajas2(meta, 4, meta.length);
  const iinf = hijas.find((c) => c.tipo === "iinf");
  const iloc = hijas.find((c) => c.tipo === "iloc");
  if (!iinf || !iloc) return null;
  let idExif = -1;
  {
    const ver2 = v.getUint8(iinf.ini);
    const ini = iinf.ini + 4 + (ver2 === 0 ? 2 : 4);
    for (const c of cajas2(meta, ini, iinf.fin)) {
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
    const base = entero(v, p, tBase);
    p += tBase;
    const tramos = v.getUint16(p);
    p += 2;
    let ini = -1, largo = 0;
    for (let k = 0; k < tramos; k++) {
      p += tInd;
      const off = entero(v, p, tOff);
      p += tOff;
      const lar = entero(v, p, tLar);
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
async function exifDeHeif(archivo) {
  try {
    const leer3 = async (ini, fin) => new Uint8Array(await archivo.slice(ini, fin).arrayBuffer());
    let p = 0;
    for (let vueltas = 0; vueltas < 16 && p + 8 <= archivo.size; vueltas++) {
      const cab = await leer3(p, p + 16);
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
        const meta = await leer3(p + ccab, p + tam);
        const u = ubicarExif(meta);
        if (!u) return null;
        const item = u.enIdat ?? await leer3(u.ini, u.ini + u.largo);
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
var LATIN, ASCII, esTiff;
var init_exif = __esm({
  "src/lib/kop/heic/exif.ts"() {
    "use strict";
    init_rastro();
    LATIN = new TextDecoder("latin1");
    ASCII = (b, i, n) => LATIN.decode(b.subarray(i, i + n));
    esTiff = (t) => t.length >= 8 && (t[0] === 73 && t[1] === 73 && t[2] === 42 && t[3] === 0 || t[0] === 77 && t[1] === 77 && t[2] === 0 && t[3] === 42);
  }
});

// src/lib/kop/ver-metadatos/c2pa.ts
function cbor(b, p = { o: 0 }, hondo = 0) {
  if (hondo > 40 || p.o >= b.length) throw new Error("cbor");
  const c = b[p.o++], t = c >> 5, a = c & 31;
  const num2 = () => {
    if (a < 24) return a;
    if (a === 24) return b[p.o++];
    if (a === 25) {
      p.o += 2;
      return be16(b, p.o - 2);
    }
    if (a === 26) {
      p.o += 4;
      return be32(b, p.o - 4);
    }
    if (a === 27) {
      p.o += 8;
      return be32(b, p.o - 8) * 4294967296 + be32(b, p.o - 4);
    }
    return -1;
  };
  const fin = () => {
    if (b[p.o] === 255) {
      p.o++;
      return true;
    }
    return false;
  };
  if (t === 7) {
    if (a === 20) return false;
    if (a === 21) return true;
    if (a >= 25 && a <= 27) {
      p.o += 2 ** (a - 24);
      return 0;
    }
    return null;
  }
  const n = num2();
  if (t === 0) return n;
  if (t === 1) return -1 - n;
  if (t === 2 || t === 3) {
    if (n < 0) {
      const ps = [];
      while (!fin()) ps.push(cbor(b, p, hondo + 1));
      return t === 3 ? ps.join("") : unir(ps);
    }
    if (p.o + n > b.length) throw new Error("cbor");
    const x = b.subarray(p.o, p.o + n);
    p.o += n;
    return t === 3 ? utf8(x) : x;
  }
  if (t === 4) {
    const r = [];
    for (let i = 0; n < 0 ? !fin() : i < n; i++) r.push(cbor(b, p, hondo + 1));
    return r;
  }
  if (t === 5) {
    const r = /* @__PURE__ */ Object.create(null);
    for (let i = 0; n < 0 ? !fin() : i < n; i++) {
      const k = cbor(b, p, hondo + 1);
      r[String(k)] = cbor(b, p, hondo + 1);
    }
    return r;
  }
  return cbor(b, p, hondo + 1);
}
function jumb(d) {
  const cs = cajas(d), desc = cs[0]?.t === "jumd" ? cs[0].d : null;
  let etiqueta = "";
  if (desc && desc[16] & 2) for (let i = 17; i < desc.length && desc[i]; i++) etiqueta += String.fromCharCode(desc[i]);
  return { etiqueta, hijos: cs.slice(1) };
}
function leerC2PA(b) {
  const tienda = cajas(b).find((c) => c.t === "jumb");
  if (!tienda) return null;
  return jumb(tienda.d).hijos.filter((c) => c.t === "jumb").map((c) => {
    const x = { generador: "", acciones: [], fuentes: [], fecha: "" };
    const ver = (n, hondo = 0) => {
      if (hondo > 20) return;
      for (const h of n.hijos) {
        if (h.t === "jumb") {
          ver(jumb(h.d), hondo + 1);
          continue;
        }
        if (h.t !== "cbor") continue;
        let v;
        try {
          v = cbor(h.d);
        } catch (e_) {
          apuntar(e_);
          continue;
        }
        if (/^c2pa\.claim/.test(n.etiqueta)) {
          const g2 = [].concat(v?.claim_generator_info ?? [])[0];
          x.generador = limpio(g2?.name || v?.claim_generator || "");
        }
        if (/^c2pa\.actions/.test(n.etiqueta) && Array.isArray(v?.actions)) for (const a of v.actions) {
          x.acciones.push(limpio(a?.action));
          if (a?.when && !x.fecha) x.fecha = limpio(a.when);
          const f = a?.digitalSourceType ?? a?.parameters?.digitalSourceType;
          if (f) x.fuentes.push(String(f).split("/").pop());
          const g2 = a?.softwareAgent;
          if (g2 && !x.programa) x.programa = limpio(g2.name || g2);
        }
      }
    };
    ver(jumb(c.d));
    return x;
  });
}
function unirApp11(trozos) {
  const por = /* @__PURE__ */ new Map();
  for (const d of trozos) {
    if (asc(d, 0, 2) !== "JP") continue;
    const en = be16(d, 2), z = be32(d, 4), cab = be32(d, 8) === 1 ? 16 : 8;
    if (!por.has(en)) por.set(en, []);
    por.get(en).push([z, z === 1 ? d.subarray(8) : d.subarray(8 + cab)]);
  }
  for (const v of por.values()) {
    const j = unir(v.sort((x, y) => x[0] - y[0]).map((x) => x[1]));
    if (asc(j, 0, 200).includes("c2pa")) return j;
  }
  return null;
}
var init_c2pa = __esm({
  "src/lib/kop/ver-metadatos/c2pa.ts"() {
    "use strict";
    init_rastro();
    init_bytes();
  }
});

// src/lib/kop/ver-metadatos/leer.ts
function deXmp(x, h) {
  h.mirar(x);
  const v = (k) => {
    const m = new RegExp(`\\s${k}\\s*=\\s*(?:"([^"]+)"|'([^']+)')`).exec(x) ?? new RegExp(`<${k}\\b[^>]*>\\s*(?:<rdf:(?:Seq|Bag|Alt)>\\s*<rdf:li[^>]*>)?([^<]+)<`).exec(x);
    return m ? sinEscapes(m[1] ?? m[2] ?? "") : "";
  };
  const lista = (k) => {
    const m = new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`).exec(x);
    return m ? [...m[1].matchAll(/<rdf:li[^>]*>([^<]+)</g)].map((q) => sinEscapes(q[1])).join(", ") : "";
  };
  h.poner("quien", "autor", lista("dc:creator") || v("dc:creator"));
  h.poner("quien", "derechos", v("dc:rights"));
  h.poner("donde", "lugar", [v("photoshop:City"), v("photoshop:State"), v("photoshop:Country")].filter(Boolean).join(", "));
  h.poner("con_que", "programa", v("xmp:CreatorTool"));
  h.poner("con_que", "convertido_con", v("pdf:Producer"));
  h.programa(v("xmp:CreatorTool"), v("photoshop:Credit"), v("pdf:Producer"), ...[...x.matchAll(/softwareAgent="([^"]+)"/g)].map((m) => m[1]), ...[...x.matchAll(/<stEvt:softwareAgent>([^<]+)</g)].map((m) => m[1]));
  if (!h.tiene("creado")) h.poner("cuando", "creado", v("xmp:CreateDate"));
  if (!h.tiene("modificado") && !h.tiene("modificada")) h.poner("cuando", "modificado", v("xmp:ModifyDate"));
  h.poner("otros", "titulo", v("dc:title"));
  h.poner("otros", "descripcion", v("dc:description"));
  h.poner("otros", "palabras", lista("dc:subject") || v("pdf:Keywords"));
  const pasos = (x.match(/stEvt:action/g) ?? []).length;
  if (pasos) h.poner("otros", "historial", x.includes("<stEvt:action>") ? (x.match(/<stEvt:action>/g) ?? []).length : pasos);
  const otros = (nombre, valor) => {
    const p = nombre.split(":")[0];
    if (!XMP_TECNICO.test(p) && !XMP_VISTOS.has(nombre)) h.suelto(nombre, sinEscapes(valor));
  };
  for (const m of x.matchAll(/\s([A-Za-z][\w-]*:[\w-]+)\s*=\s*"([^"]*)"/g)) otros(m[1], m[2]);
  for (const m of x.matchAll(/<([A-Za-z][\w-]*:[\w-]+)>([^<]+)<\/\1>/g)) otros(m[1], m[2]);
}
function xmps(b, h) {
  for (let i = buscar(b, "<x:xmpmeta"), n = 0; i >= 0 && n < 20; i = buscar(b, "<x:xmpmeta", i + 10), n++) {
    const f = buscar(b, "</x:xmpmeta>", i);
    if (f < 0) break;
    deXmp(utf8(b.subarray(i, f + 12)), h);
  }
}
async function deExif(b, h, exifr) {
  let x = null;
  try {
    x = await exifr.parse(b, OPCIONES_EXIF);
  } catch (e_) {
    apuntar(e_);
  }
  const i0 = x?.ifd0 ?? {}, ex = x?.exif ?? {}, ip = x?.iptc ?? {};
  const marca = limpio(i0.Make), modelo = limpio(i0.Model);
  h.poner("quien", "autor", limpio(i0.Artist) || xp(i0.XPAuthor) || ip.Byline);
  h.poner("quien", "dueno", ex.CameraOwnerName ?? ex.OwnerName);
  h.poner("quien", "derechos", i0.Copyright || ip.CopyrightNotice);
  h.poner("quien", "serie", ex.SerialNumber ?? ex.BodySerialNumber);
  h.poner("quien", "serie_lente", ex.LensSerialNumber);
  let g2 = null;
  try {
    g2 = await exifr.gps(b);
  } catch (e_) {
    apuntar(e_);
  }
  if (g2 && Number.isFinite(g2.latitude) && Number.isFinite(g2.longitude) && (g2.latitude || g2.longitude)) h.poner("donde", "gps", `${g2.latitude.toFixed(5)}, ${g2.longitude.toFixed(5)}`);
  h.poner("donde", "lugar", [ip.City, ip.State, ip.Country].filter(Boolean).join(", "));
  h.poner("cuando", "tomada", ex.DateTimeOriginal);
  h.poner("cuando", "modificada", i0.ModifyDate);
  h.poner("con_que", "camara", modelo.startsWith(marca) ? modelo : [marca, modelo].filter(Boolean).join(" "));
  h.poner("con_que", "lente", ex.LensModel);
  h.poner("con_que", "programa", i0.Software);
  if (limpio(i0.HostComputer) !== modelo) h.poner("con_que", "equipo", i0.HostComputer);
  h.poner("otros", "titulo", xp(i0.XPTitle) || ip.ObjectName || ip.Headline);
  h.poner("otros", "asunto", xp(i0.XPSubject));
  h.poner("otros", "descripcion", i0.ImageDescription || ip.Caption);
  h.poner("otros", "palabras", xp(i0.XPKeywords) || [].concat(ip.Keywords ?? []).join(", "));
  const nota = comentario(ex.UserComment ?? x?.userComment);
  h.poner("otros", "comentario", nota || xp(i0.XPComment));
  const t = num(ex.ExposureTime);
  h.poner("otros", "ajustes", [
    num(ex.FNumber) > 0 && `f/${+num(ex.FNumber).toFixed(1)}`,
    t > 0 && (t < 0.3 ? `1/${Math.round(1 / t)} s` : `${+t.toFixed(1)} s`),
    num(ex.ISO ?? ex.ISOSpeedRatings) > 0 && `ISO ${num(ex.ISO ?? ex.ISOSpeedRatings)}`,
    num(ex.FocalLength) > 0 && `${+num(ex.FocalLength).toFixed(1)} mm`
  ].filter(Boolean).join(" \xB7 "));
  if (ex.MakerNote ?? ex.makerNote ?? x?.makerNote) h.poner("otros", "bloque_marca", "si");
  for (const [k, v] of Object.entries({ ...i0, ...ex })) if (!TECNICO.test(k) && !AJUSTES.test(k) && !EXIF_VISTOS.has(k) && !/^\d+$/.test(k)) h.suelto(k, v);
  for (const [k, v] of Object.entries(ip)) if (!IPTC_VISTOS.has(k) && !/^\d+$/.test(k)) h.suelto(k, v);
  h.mirar(JSON.stringify([i0.ImageDescription, ip.Credit, ip.Source]));
  h.programa(i0.Software, ip.Credit, ip.Source, nota);
}
function incrustado(clave, valor, h) {
  h.mirar(valor);
  if (CON_QUE.test(clave)) h.programa((/^(prompt|workflow)$/i.test(clave) ? "ComfyUI " : "") + valor);
  h.poner("otros", "texto_incrustado", `${clave}: ${valor}`);
}
async function inflar(d) {
  try {
    return utf8(new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()));
  } catch (e_) {
    apuntar(e_);
    return "";
  }
}
async function cabeceras(b, tipo, h) {
  let exif = null, c2pa = null;
  if (tipo === "jpg") {
    const app11 = [];
    let imagen = false;
    for (let o = 2; o + 4 < b.length && b[o] === 255; ) {
      const m = b[o + 1];
      if (m === 255) {
        o++;
        continue;
      }
      if (m === 218) {
        imagen = true;
        break;
      }
      const n = be16(b, o + 2), d = b.subarray(o + 4, o + 2 + n);
      if (n < 2) throw fallo("danado");
      if (m === 235) app11.push(d);
      if (m === 254) incrustado("Comment", utf8(d), h);
      o += 2 + n;
    }
    if (!imagen) throw fallo("danado");
    c2pa = unirApp11(app11);
  } else if (tipo === "png") {
    if (asc(b, 12, 4) !== "IHDR" || buscar(b, "IDAT") < 0) throw fallo("danado");
    for (let o = 8; o + 12 <= b.length; ) {
      const n = be32(b, o), t = asc(b, o + 4, 4), d = b.subarray(o + 8, o + 8 + n), i = d.indexOf(0);
      if (t === "caBX") c2pa = d;
      if (/^(tEXt|iTXt|zTXt)$/.test(t) && i > 0) {
        const k = latin(d.subarray(0, i));
        if (t === "tEXt") incrustado(k, latin(d.subarray(i + 1)), h);
        else if (t === "zTXt") incrustado(k, await inflar(d.subarray(i + 2)), h);
        else {
          let q = i + 3;
          for (let z = 0; z < 2; z++) q = d.indexOf(0, q) + 1;
          const v = d[i + 1] ? await inflar(d.subarray(q)) : utf8(d.subarray(q));
          if (k !== "XML:com.adobe.xmp") incrustado(k, v, h);
          else if (d[i + 1]) deXmp(v, h);
        }
      }
      if (t === "IEND") break;
      o += 12 + n;
    }
  } else if (tipo === "webp") {
    for (let o = 12; o + 8 <= b.length; ) {
      const n = le32(b, o + 4), t = asc(b, o, 4), d = b.subarray(o + 8, o + 8 + n);
      if (t === "C2PA") c2pa = d;
      if (t === "EXIF") exif = asc(d, 0, 4) === "Exif" ? d.subarray(6) : d;
      o += 8 + n + (n & 1);
    }
  } else if (tipo === "gif") {
    let o = 13 + (b[10] & 128 ? 3 * 2 ** ((b[10] & 7) + 1) : 0);
    const bloques = () => {
      const p = [];
      while (b[o]) {
        const n = b[o];
        for (let i = 1; i <= n; i++) p.push(b[o + i]);
        o += n + 1;
      }
      o++;
      return new Uint8Array(p);
    };
    while (o < b.length && b[o] !== 59) {
      if (b[o] === 33) {
        const t = b[o + 1];
        o += 2;
        const d = bloques();
        if (t === 254) incrustado("Comment", utf8(d), h);
      } else if (b[o] === 44) {
        o += 10 + (b[o + 9] & 128 ? 3 * 2 ** ((b[o + 9] & 7) + 1) : 0) + 1;
        bloques();
      } else break;
    }
  } else {
    if (tipo !== "video") exif = await exifDeHeif(new Blob([b])).catch(() => null);
    for (const c of cajas(b)) if (c.t === "uuid" && be32(c.d, 0) === 3640574934) {
      const i = buscar(c.d.subarray(0, 400), "jumb");
      if (i > 4) c2pa = c.d.subarray(i - 4);
    }
  }
  h.credenciales = c2paDe(c2pa);
  return exif;
}
function deVideo(b, h) {
  const moov = hija(b, "moov");
  if (!moov) throw fallo("danado");
  let marca = "", modelo = "";
  const uno = (llave, valor) => {
    const v = limpio(valor);
    if (!v) return;
    h.mirar(v);
    if (/^(make|©mak)$/.test(llave)) {
      marca || (marca = v);
      return;
    }
    if (/^(model|©mod)$/.test(llave)) {
      modelo || (modelo = v);
      return;
    }
    if (/location\.ISO6709$|^©xyz$/.test(llave)) {
      const m = /([+-]\d{1,3}(?:\.\d+)?)([+-]\d{1,3}(?:\.\d+)?)/.exec(v);
      if (m && (+m[1] || +m[2])) h.poner("donde", "gps", `${Number(m[1]).toFixed(5)}, ${Number(m[2]).toFixed(5)}`);
      return;
    }
    const k = DE_VIDEO[llave];
    if (k?.[1] === "programa") h.programa(v);
    if (k) h.poner(k[0], k[1], v);
    else h.suelto(llave, v);
  };
  const metas = (d) => {
    if (!d) return;
    const cs = cajas(d, asc(d, 4, 4) === "hdlr" ? 0 : 4), llaves = [];
    const keys = cs.find((c) => c.t === "keys")?.d, ilst = cs.find((c) => c.t === "ilst")?.d;
    if (keys) for (const c of cajas(keys, 8)) llaves.push(utf8(c.d).replace(/^com\.(apple\.quicktime|android)\./, ""));
    if (ilst) for (let o = 0; o + 8 <= ilst.length; ) {
      const n = be32(ilst, o);
      if (n < 8 || o + n > ilst.length) break;
      const dato = hija(ilst.subarray(o + 8, o + n), "data"), nombre = llaves.length ? llaves[be32(ilst, o + 4) - 1] : asc(ilst, o + 4, 4);
      if (dato && nombre && (be32(dato, 0) & 16777215) === 1) uno(nombre, utf8(dato.subarray(8)));
      o += n;
    }
  };
  metas(hija(moov, "meta"));
  const udta = hija(moov, "udta");
  if (udta) {
    metas(hija(udta, "meta"));
    for (const c of cajas(udta)) if (c.t[0] === "\xA9" && c.d.length > 4) uno(c.t, utf8(c.d.subarray(4, 4 + be16(c.d, 0))));
  }
  h.poner("con_que", "camara", modelo.startsWith(marca) ? modelo : `${marca} ${modelo}`);
  const mvhd = hija(moov, "mvhd");
  if (mvhd && !h.tiene("creado")) {
    const s = mvhd[0] === 1 ? be32(mvhd, 4) * 4294967296 + be32(mvhd, 8) : be32(mvhd, 4);
    if (s > 2082844800 && s < 6e9) h.poner("cuando", "creado", new Date((s - 2082844800) * 1e3).toISOString());
  }
}
async function imagenConIa(b) {
  try {
    const tipo = detectar(b.subarray(0, 1024));
    if (!/^(jpg|png|webp|gif)$/.test(tipo)) return false;
    const h = new Hallazgos();
    await cabeceras(b, tipo, h);
    xmps(b, h);
    return /^(generada|editada|mencion)$/.test(h.cerrar(tipo).ia.estado);
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}
async function fotoConDatos(b, exifr) {
  try {
    const e = await exifr.parse(b, ["Make", "Model", "Software", "Artist", "DateTimeOriginal"]);
    if (e && Object.keys(e).length) return true;
    return !!(await exifr.gps(b).catch(() => null))?.latitude;
  } catch (e_) {
    apuntar(e_);
    return false;
  }
}
async function dePdf(b, h, libs2) {
  const { PDFDocument, PDFDict, PDFName, PDFString, PDFHexString, PDFRawStream, decodePDFRawStream } = libs2.PDFLib;
  let doc;
  try {
    doc = await PDFDocument.load(b, { updateMetadata: false });
    doc.getPageCount();
  } catch (e) {
    apuntar(e);
    throw fallo(/encrypt/i.test(String(e)) ? "pdf_contrasena" : "pdf_ilegible");
  }
  const ctx = doc.context, info = ctx.trailerInfo.Info && ctx.lookup(ctx.trailerInfo.Info);
  if (info instanceof PDFDict) for (const [k, v0] of info.entries()) {
    const v = ctx.lookup(v0);
    if (!(v instanceof PDFString || v instanceof PDFHexString)) continue;
    const c = limpio(k.decodeText?.() ?? k.asString().slice(1)), t = v.decodeText();
    if (/^\((anonymous|unspecified)\)$/.test(t)) continue;
    h.mirar(t);
    if (/^(Creator|Producer)$/.test(c)) h.programa(t);
    const m = EN_PDF[c];
    if (!m) {
      h.suelto(c, t);
      continue;
    }
    const f = /^D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?/.exec(t);
    h.poner(m[0], m[1], f ? `${f[1]}-${f[2] ?? "01"}-${f[3] ?? "01"}${f[4] && !/Z(00'?00'?)?$/.test(t) ? `T${f[4]}:${f[5] ?? "00"}` : ""}` : t);
  }
  let fotos = 0;
  for (const [, o] of ctx.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream)) {
      if (o instanceof PDFDict && /C2PA/i.test(String(o.get(PDFName.of("AFRelationship"))))) {
        const ef = ctx.lookup(o.get(PDFName.of("EF"))), s = ef instanceof PDFDict ? ctx.lookup(ef.get(PDFName.of("F")) ?? ef.get(PDFName.of("UF"))) : null;
        let m = null;
        try {
          if (s instanceof PDFRawStream) m = leerC2PA(decodePDFRawStream(s).decode());
        } catch (e_) {
          apuntar(e_);
        }
        h.credenciales = [...h.credenciales ?? [], ...m ?? []];
      }
      continue;
    }
    if (String(o.dict.get(PDFName.of("Type"))) === "/Metadata") {
      let t = "";
      try {
        t = utf8(decodePDFRawStream(o).decode());
      } catch (e_) {
        apuntar(e_);
      }
      deXmp(t, h);
    }
    if (String(o.dict.get(PDFName.of("Filter"))).includes("DCTDecode")) {
      if (await fotoConDatos(o.contents, libs2.exifr)) fotos++;
      if (await imagenConIa(o.contents)) h.imagenesIa++;
    }
  }
  if (fotos) h.poner("otros", "fotos_con_datos", fotos);
}
async function deOffice(b, h, libs2) {
  let zip;
  try {
    zip = await libs2.JSZip.loadAsync(b);
  } catch (e_) {
    apuntar(e_);
    throw fallo("danado");
  }
  const t = async (n) => zip.file(n) ? zip.file(n).async("string") : "";
  const et = (x, k) => sinEscapes(new RegExp(`<(?:[\\w-]+:)?${k}\\b[^>]*>([^<]*)<`).exec(x)?.[1] ?? "");
  const [core, app, propias, odf] = await Promise.all([t("docProps/core.xml"), t("docProps/app.xml"), t("docProps/custom.xml"), t("meta.xml")]);
  if (!zip.file("[Content_Types].xml") && !odf) throw fallo("zip");
  h.poner("quien", "autor", et(core, "creator") || et(odf, "initial-creator") || et(odf, "creator"));
  h.poner("quien", "modificado_por", et(core, "lastModifiedBy") || et(odf, "creator"));
  h.poner("quien", "empresa", et(app, "Company"));
  h.poner("quien", "jefe", et(app, "Manager"));
  h.poner("quien", "impreso_por", et(odf, "printed-by"));
  h.poner("cuando", "creado", et(core, "created") || et(odf, "creation-date"));
  h.poner("cuando", "modificado", et(core, "modified") || et(odf, "date"));
  h.poner("cuando", "impreso", et(core, "lastPrinted") || et(odf, "print-date"));
  const d = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?/.exec(et(odf, "editing-duration"));
  const min = Number(et(app, "TotalTime")) || (d ? Number(d[1] ?? 0) * 1440 + Number(d[2] ?? 0) * 60 + Number(d[3] ?? 0) : 0);
  if (min) h.poner("cuando", "minutos_editando", min);
  h.poner("con_que", "programa", et(app, "Application") || et(odf, "generator"));
  h.poner("con_que", "plantilla", et(app, "Template"));
  h.poner("otros", "titulo", et(core, "title") || et(odf, "title"));
  h.poner("otros", "asunto", et(core, "subject") || et(odf, "subject"));
  h.poner("otros", "descripcion", et(core, "description") || et(odf, "description"));
  h.poner("otros", "palabras", et(core, "keywords") || [...odf.matchAll(/<meta:keyword>([^<]+)</g)].map((m) => sinEscapes(m[1])).join(", "));
  h.poner("otros", "categoria", et(core, "category"));
  h.poner("otros", "revisiones", et(core, "revision") || et(odf, "editing-cycles"));
  for (const m of propias.matchAll(/<property\b[^>]*\bname="([^"]+)"[^>]*>\s*<vt:\w+>([^<]*)</g)) h.suelto(sinEscapes(m[1]), sinEscapes(m[2]));
  for (const m of odf.matchAll(/<meta:user-defined\b[^>]*meta:name="([^"]+)"[^>]*>([^<]*)</g)) h.suelto(sinEscapes(m[1]), sinEscapes(m[2]));
  const autores = /* @__PURE__ */ new Set();
  let fotos = 0;
  for (const n of Object.keys(zip.files)) {
    if (/comments?[^/]*\.xml$|people\.xml$|persons?\/[^/]+\.xml$|commentAuthors\.xml$|authors\.xml$/i.test(n)) {
      const x = await t(n);
      for (const m of x.matchAll(/(?:w:author|w15:author|displayName|<p\w*:(?:cmAuthor|author)\b[^>]*\bname)="([^"]+)"/g)) autores.add(sinEscapes(m[1]));
      for (const m of x.matchAll(/<author>([^<]+)<\/author>/g)) if (!/^tc=\{/.test(m[1])) autores.add(sinEscapes(m[1]));
    }
    if (/(\/media|^Pictures)\/.*\.(jpe?g|png|webp|gif|heic|tiff?)$/i.test(n)) {
      const i = await zip.file(n).async("uint8array");
      if (await fotoConDatos(i, libs2.exifr)) fotos++;
      if (await imagenConIa(i)) h.imagenesIa++;
    }
  }
  if (autores.size) h.poner("quien", "comentarios_de", [...autores].join(", "));
  if (fotos) h.poner("otros", "fotos_con_datos", fotos);
  const c2pa = zip.file("META-INF/content_credential.c2pa");
  if (c2pa) {
    h.credenciales = [];
    try {
      h.credenciales = leerC2PA(await c2pa.async("uint8array")) ?? [];
    } catch (e_) {
      apuntar(e_);
    }
  }
  if ((await t("docMetadata/docMark.xml")).includes(MARCA_COPILOT)) {
    h.programa("Microsoft Copilot");
    h.poner("con_que", "creado_con", "Microsoft Copilot");
  }
  for (const x of [et(core, "creator"), et(core, "lastModifiedBy"), et(odf, "initial-creator"), et(odf, "creator")]) if (AUTOR_IA.test(x.trim())) h.programa(x);
  h.mirar(core + app + propias + odf);
  h.programa(et(app, "Application"), et(odf, "generator"), /python-docx|python-pptx|openpyxl/.exec(et(core, "creator") + et(core, "description"))?.[0]);
}
async function leer(archivo, cargar2) {
  const tipo = detectar(new Uint8Array(await archivo.slice(0, 1024).arrayBuffer()));
  if (tipo === "otro") throw fallo("no_compatible");
  if (tipo === "office_viejo") throw fallo("office_viejo");
  const libs2 = {};
  const pedir2 = async (...que) => {
    for (const q of que) libs2[q] = await cargar2(q).catch((e_) => {
      apuntar(e_);
      throw fallo("carga");
    });
  };
  if (tipo !== "video") await pedir2("exifr");
  if (tipo === "pdf") await pedir2("PDFLib");
  if (tipo === "zip") await pedir2("JSZip");
  try {
    const b = tipo === "video" ? await sinVideo(archivo) : new Uint8Array(await archivo.arrayBuffer());
    const h = new Hallazgos();
    if (tipo === "pdf") await dePdf(b, h, libs2);
    else if (tipo === "zip") await deOffice(b, h, libs2);
    else {
      const exif = await cabeceras(b, tipo, h);
      if (tipo === "video") deVideo(b, h);
      else if (tipo !== "gif" && (tipo !== "webp" || exif)) await deExif(exif ? exif.slice() : b, h, libs2.exifr);
      xmps(b, h);
    }
    return h.cerrar(tipo);
  } catch (e) {
    throw e?.codigo ? e : fallo("danado");
  }
}
var fallo, fecha, FUENTE, NOMBRAN_IA, MARCA_COPILOT, AUTOR_IA, Hallazgos, c2paDe, ESCAPES, sinEscapes, XMP_TECNICO, XMP_VISTOS, TECNICO, AJUSTES, xp, comentario, OPCIONES_EXIF, num, EXIF_VISTOS, IPTC_VISTOS, CON_QUE, DE_VIDEO, EN_PDF;
var init_leer = __esm({
  "src/lib/kop/ver-metadatos/leer.ts"() {
    "use strict";
    init_rastro();
    init_bytes();
    init_exif();
    init_c2pa();
    fallo = (codigo) => Object.assign(new Error(codigo), { codigo });
    fecha = (d) => {
      const s = String(d ?? "").trim(), m = /^(\d{4})[:-](\d\d)[:-](\d\d)(?:[T ](\d\d:\d\d))?/.exec(s);
      return m && m[1] !== "0000" && m[2] !== "00" && m[3] !== "00" ? `${m[1]}-${m[2]}-${m[3]}${m[4] && !/Z$/.test(s) ? "T" + m[4] : ""}` : "";
    };
    FUENTE = /[A-Za-z]*(?:[Tt]rainedAlgorithmicMedia|compositeSynthetic)/g;
    NOMBRAN_IA = [
      ["chatgpt", /ChatGPT|OpenAI|DALL.?E|\bSora\b/i],
      ["gemini", /\bGemini\b|Made with Google AI|Edited with Google AI|Magic Editor/i],
      ["firefly", /Firefly|Generative (Fill|Expand)/i],
      ["midjourney", /Midjourney/i],
      ["stable_diffusion", /Stable Diffusion|ComfyUI|Automatic1111|Negative prompt:/i],
      ["galaxy_ai", /Galaxy AI|Generative Edit/i],
      ["meta_ai", /Imagined with AI|Meta AI/i],
      ["copilot", /Copilot|Microsoft Designer|Bing Image Creator/i]
    ];
    MARCA_COPILOT = "c2f089d2-d641-48cb-ae63-2130e4736fe2";
    AUTOR_IA = /^(?:(?:Microsoft|M365|Microsoft 365)\s+Copilot|Copilot|ChatGPT|OpenAI|(?:Google\s+)?Gemini)$/i;
    Hallazgos = class {
      constructor() {
        this.datos = [];
        this.fuentes = [];
        this.texto = "";
        this.credenciales = null;
        this.imagenesIa = 0;
        this.vistos = /* @__PURE__ */ new Set();
        this.sueltas = 0;
      }
      poner(grupo, codigo, valor) {
        const v = grupo === "cuando" && codigo !== "minutos_editando" ? fecha(valor) : limpio(valor);
        if (!v || this.vistos.has(codigo + v)) return;
        this.vistos.add(codigo + v);
        this.datos.push({ grupo, codigo, valor: v });
      }
      /** Un campo que no conocemos: sale en «Además» con su propio nombre, para que no se pierda. */
      suelto(nombre, valor) {
        if (Array.isArray(valor)) valor = valor.every((x) => typeof x !== "object") ? valor.join(", ") : "";
        if (typeof valor === "object" && valor !== null) return;
        const v = limpio(valor);
        if (v && this.sueltas++ < 40) this.poner("otros", "propiedad", `${limpio(nombre)}: ${v}`);
      }
      tiene(codigo) {
        return this.datos.some((d) => d.codigo === codigo);
      }
      mirar(t) {
        for (const m of String(t ?? "").matchAll(FUENTE)) this.fuentes.push(m[0]);
      }
      /** Nombres de IA, solo en los campos que dicen CON QUÉ se hizo el archivo. */
      programa(...t) {
        for (const x of t) if (x) this.texto += "\n" + x;
      }
      cerrar(tipo) {
        const cred = this.credenciales;
        if (cred?.length) {
          const m = cred[cred.length - 1];
          for (const x of cred) {
            this.fuentes.push(...x.fuentes);
            this.programa(x.generador, x.programa);
          }
          this.poner("con_que", "c2pa_programa", m.programa || m.generador);
          this.poner("cuando", "c2pa_fecha", m.fecha);
          if (cred.some((x) => x.acciones.some((a) => a.startsWith("c2pa.watermarked")))) this.poner("otros", "c2pa_marca_agua", "si");
        }
        const pruebas = [];
        let estado = this.imagenesIa ? "imagen" : cred ? "credenciales" : "ninguna";
        if (this.imagenesIa) this.poner("otros", "imagenes_con_ia", this.imagenesIa);
        for (const [c, re] of NOMBRAN_IA) {
          const m = re.exec(this.texto);
          if (m) {
            pruebas.push({ codigo: `nombra_${c}`, valor: m[0] });
            estado = "mencion";
          }
        }
        if (this.fuentes.some((f) => f === "compositeWithTrainedAlgorithmicMedia" || f === "compositeSynthetic")) {
          pruebas.unshift({ codigo: "declara_editada" });
          estado = "editada";
        }
        if (this.fuentes.includes("trainedAlgorithmicMedia")) {
          pruebas.unshift({ codigo: "declara_generada" });
          estado = "generada";
        }
        if (cred) pruebas.push({ codigo: "c2pa" });
        return { tipo, ia: { estado, pruebas }, datos: this.datos };
      }
    };
    c2paDe = (b) => {
      if (!b) return null;
      try {
        return leerC2PA(b) ?? [];
      } catch (e_) {
        apuntar(e_);
        return [];
      }
    };
    ESCAPES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
    sinEscapes = (t) => t.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, n) => n ? ESCAPES[n] ?? m : (() => {
      try {
        return String.fromCodePoint(d ? +d : parseInt(h, 16));
      } catch (e_) {
        apuntar(e_);
        return "";
      }
    })());
    XMP_TECNICO = /^(xmlns|rdf|x|xml|stRef|stEvt|stVer|stDim|stFnt|xmpMM|xmpG|xmpTPg|xmpDM|crs|tiff|exif|exifEX|aux|crd|HDRGainMap|hdrgm|hdr_metadata|apdi|GContainer|Container|Item|GCamera|GImage|GDepth|GPano|pdfaid|pdfaExtension|pdfaSchema|pdfaProperty|pdfuaid|dcterms|xmpNote|illustrator|xmpidq|plus|Iptc4xmpExt|c2pa|pdf)$/;
    XMP_VISTOS = /* @__PURE__ */ new Set(["dc:creator", "dc:title", "dc:format", "dc:description", "dc:rights", "dc:subject", "dc:date", "dc:language", "xmp:CreatorTool", "xmp:CreateDate", "xmp:ModifyDate", "xmp:MetadataDate", "xmp:Rating", "xmp:Label", "photoshop:Credit", "photoshop:DateCreated", "photoshop:City", "photoshop:Country", "photoshop:State", "photoshop:ColorMode", "photoshop:ICCProfile", "photoshop:LegacyIPTCDigest", "photoshop:SidecarForExtension", "photoshop:AuthorsPosition"]);
    TECNICO = /^(Orientation|\w*IFD(Pointer)?|[XY]?Resolution(Unit)?|[XY]Resolution|FocalPlane\w*|YCbCr\w*|ColorSpace|\w*Version|ComponentsConfiguration|CompressedBitsPerPixel|(Exif)?Image(Width|Height|Length)|Interop\w*|SubSec\w*|Compression|Strip\w*|Tile\w*|Photometric\w*|SamplesPerPixel|SampleFormat|PlanarConfiguration|BitsPerSample|Thumbnail\w*|JPEG\w*|PrintIM\w*|Padding|OffsetSchema|OffsetTime|OffsetTimeDigitized|DateTimeDigitized|CreateDate|RowsPerStrip|Predictor|ExtraSamples|WhitePoint|PrimaryChromaticities|ReferenceBlackWhite|TransferFunction|DocumentName2|Rating\w*|ApplicationNotes|IPTC|ICC\w*|Photoshop\w*|ExifIFD|GPS\w*|InteropIFD|makerNote|MakerNote|userComment)$/;
    AJUSTES = /^(ExposureTime|FNumber|ISO\w*|SensitivityType|RecommendedExposureIndex|StandardOutputSensitivity|FocalLength\w*|Exposure\w*|ShutterSpeedValue|ApertureValue|BrightnessValue|MaxApertureValue|MeteringMode|LightSource|Flash\w*|Subject(Area|Distance|DistanceRange|Location)|SensingMethod|SceneType|SceneCaptureType|CustomRendered|WhiteBalance|DigitalZoomRatio|GainControl|Contrast|Saturation|Sharpness|LensInfo|LensMake|CompositeImage\w*|FileSource|CFAPattern|SpatialFrequencyResponse|DeviceSettingDescription)$/;
    xp = (v) => v instanceof Uint8Array ? new TextDecoder("utf-16le").decode(v) : Array.isArray(v) ? new TextDecoder("utf-16le").decode(new Uint8Array(v)) : String(v ?? "");
    comentario = (v) => {
      if (!(v instanceof Uint8Array)) return typeof v === "string" ? v.replace(/^(ASCII|UNICODE)\0*/, "") : "";
      const cuerpo = v.subarray(8);
      return asc(v, 0, 7) === "UNICODE" ? new TextDecoder(cuerpo[0] === 0 ? "utf-16be" : "utf-16le").decode(cuerpo) : latin(asc(v, 0, 5) === "ASCII" || !v[0] ? cuerpo : v);
    };
    OPCIONES_EXIF = { tiff: true, ifd0: true, exif: true, gps: true, xmp: false, iptc: true, icc: false, jfif: false, ihdr: false, makerNote: true, userComment: true, mergeOutput: false, translateValues: false, reviveValues: false, sanitize: false };
    num = (v) => Array.isArray(v) ? Number(v[0]) : Number(v);
    EXIF_VISTOS = /* @__PURE__ */ new Set(["Make", "Model", "Artist", "XPAuthor", "CameraOwnerName", "OwnerName", "Copyright", "SerialNumber", "BodySerialNumber", "LensSerialNumber", "DateTimeOriginal", "ModifyDate", "LensModel", "Software", "HostComputer", "XPTitle", "XPSubject", "XPKeywords", "XPComment", "ImageDescription", "UserComment"]);
    IPTC_VISTOS = /* @__PURE__ */ new Set(["Byline", "CopyrightNotice", "City", "State", "Country", "ObjectName", "Headline", "Caption", "Keywords", "ApplicationRecordVersion", "EnvelopeRecordVersion", "CodedCharacterSet"]);
    CON_QUE = /^(software|parameters|prompt|workflow|source|comment|usercomment)$/i;
    DE_VIDEO = {
      artist: ["quien", "autor"],
      author: ["quien", "autor"],
      "\xA9ART": ["quien", "autor"],
      "\xA9aut": ["quien", "autor"],
      copyright: ["quien", "derechos"],
      "\xA9cpy": ["quien", "derechos"],
      cprt: ["quien", "derechos"],
      creationdate: ["cuando", "creado"],
      "\xA9day": ["cuando", "creado"],
      software: ["con_que", "programa"],
      "\xA9swr": ["con_que", "programa"],
      "\xA9too": ["con_que", "programa"],
      encoder: ["con_que", "programa"],
      title: ["otros", "titulo"],
      "\xA9nam": ["otros", "titulo"],
      comment: ["otros", "comentario"],
      "\xA9cmt": ["otros", "comentario"],
      description: ["otros", "descripcion"],
      desc: ["otros", "descripcion"],
      keywords: ["otros", "palabras"]
    };
    EN_PDF = { Author: ["quien", "autor"], Company: ["quien", "empresa"], CreationDate: ["cuando", "creado"], ModDate: ["cuando", "modificado"], Creator: ["con_que", "creado_con"], Producer: ["con_que", "convertido_con"], Title: ["otros", "titulo"], Subject: ["otros", "asunto"], Keywords: ["otros", "palabras"] };
  }
});

// src/lib/limpiador/nucleo.js
var nucleo_exports = {};
__export(nucleo_exports, {
  detectar: () => detectar2,
  limpiar: () => limpiar,
  limpiarArchivo: () => limpiarArchivo,
  limpiarTexto: () => limpiarTexto,
  verificar: () => verificar,
  verificarArchivo: () => verificarArchivo
});
function unir2(partes) {
  let n = 0;
  for (const p of partes) n += p.length;
  const r = new Uint8Array(n);
  let o = 0;
  for (const p of partes) {
    r.set(p, o);
    o += p.length;
  }
  return r;
}
function buscarSenales(texto, ia) {
  for (const [re, nombre] of SENALES) if (re.test(texto) && !ia.includes(nombre)) ia.push(nombre);
}
function leerOrientacion(t) {
  if (t && t.length > 6 && asc2(t, 0, 6) === "Exif\0\0") t = t.subarray(6);
  if (!t || t.length < 8) return 1;
  const le = t[0] === 73;
  const r16 = (o) => le ? t[o] | t[o + 1] << 8 : t[o] << 8 | t[o + 1];
  const r32 = (o) => le ? le322(t, o) : be322(t, o);
  const ifd = r32(4);
  if (ifd + 2 > t.length) return 1;
  const n = r16(ifd);
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > t.length) break;
    if (r16(e) === 274) {
      const v = r16(e + 8);
      return v >= 1 && v <= 8 ? v : 1;
    }
  }
  return 1;
}
function seQuita(r, opc, datos, etiqueta, esC2PA) {
  const ia = [];
  buscarSenales(latin2(datos), ia);
  if (esC2PA && !ia.includes(C2PA)) ia.unshift(C2PA);
  if (opc && opc.conservar && !esC2PA && !ia.length) return false;
  for (const x of ia) if (!r.ia.includes(x)) r.ia.push(x);
  if (!r.hallazgos.includes(etiqueta)) r.hallazgos.push(etiqueta);
  return true;
}
function limpiarJPEG(b, r, opc) {
  if (b[0] !== 255 || b[1] !== 216) throw fallo2("danado", "El JPEG est\xE1 da\xF1ado");
  const guardados = [];
  let o = 2, orient = 1, fin = b.length, imagen = false;
  while (o < b.length) {
    if (b[o] !== 255) throw fallo2("danado", "El JPEG est\xE1 da\xF1ado");
    const m = b[o + 1];
    if (m === 255) {
      o++;
      continue;
    }
    if (m === 217) {
      fin = o + 2;
      break;
    }
    if (m >= 208 && m <= 215 || m === 1) {
      guardados.push(b.subarray(o, o + 2));
      o += 2;
      continue;
    }
    const len = be162(b, o + 2), seg = b.subarray(o, o + 2 + len), datos = b.subarray(o + 4, o + 2 + len);
    if (m === 218) {
      imagen = true;
      let p = o + 2 + len;
      while (p < b.length - 1) {
        if (b[p] !== 255) {
          p++;
          continue;
        }
        const n = b[p + 1];
        if (n === 0 || n === 255 || n >= 208 && n <= 215) {
          p += n === 255 ? 1 : 2;
          continue;
        }
        if (n === 217) {
          p += 2;
          break;
        }
        p += 2 + be162(b, p + 2);
      }
      guardados.push(b.subarray(o, p));
      fin = p;
      o = p;
      break;
    }
    const firma = asc2(datos, 0, 40);
    let guardar = true;
    if (m === 224) guardar = firma.startsWith("JFIF") || firma.startsWith("JFXX");
    else if (m === 225) {
      const exif = firma.startsWith("Exif\0"), xmp = firma.startsWith("http://ns.adobe.com/xap/1.0/") || firma.startsWith("http://ns.adobe.com/xmp/extension/");
      guardar = !seQuita(r, opc, datos, exif ? "EXIF (c\xE1mara, fechas, GPS, programa)" : xmp ? "XMP (historial de edici\xF3n, IPTC)" : "Otros metadatos", false);
      if (exif && !guardar) orient = leerOrientacion(datos.subarray(6));
    } else if (m === 226) {
      guardar = firma.startsWith("ICC_PROFILE");
      if (!guardar) seQuita(r, null, datos, "Datos de varias im\xE1genes (MPF)", false);
    } else if (m === 235) guardar = !seQuita(r, opc, datos, "Credenciales de contenido (C2PA / JUMBF)", true);
    else if (m === 237) guardar = !seQuita(r, opc, datos, "IPTC / Photoshop", false);
    else if (m === 238) guardar = firma.startsWith("Adobe");
    else if (m >= 227 && m <= 239) guardar = !seQuita(r, opc, datos, "Otros metadatos", /jumb|c2pa/i.test(asc2(datos, 0, 64)));
    else if (m === 254) guardar = !seQuita(r, opc, datos, "Comentario", false);
    if (guardar) guardados.push(seg);
    o += 2 + len;
  }
  if (!imagen) throw fallo2("danado", "El JPEG est\xE1 da\xF1ado");
  if (fin < b.length - 2) seQuita(r, null, b.subarray(fin), "Datos ocultos despu\xE9s de la imagen", false);
  const partes = [new Uint8Array([255, 216])];
  let i = 0;
  if (guardados[0] && guardados[0][1] === 224) partes.push(guardados[i++]);
  if (orient !== 1 && !(opc && opc.sinOrientacion)) {
    const t = exifMinimo(orient);
    const pay = unir2([bytes("Exif\0\0"), t]);
    partes.push(new Uint8Array([255, 225, pay.length + 2 >> 8, pay.length + 2 & 255]), pay);
  }
  for (; i < guardados.length; i++) partes.push(guardados[i]);
  const ult = partes[partes.length - 1];
  if (!(ult[ult.length - 2] === 255 && ult[ult.length - 1] === 217)) partes.push(new Uint8Array([255, 217]));
  return unir2(partes);
}
function chunkPNG(tipo, datos) {
  const td = unir2([bytes(tipo), datos]);
  return unir2([w32be(datos.length), td, w32be(crc(td))]);
}
function limpiarPNG(b, r, opc) {
  const partes = [b.subarray(0, 8)];
  let o = 8, orient = 1, puesto = false;
  while (o + 12 <= b.length) {
    const len = be322(b, o), tipo = asc2(b, o + 4, 4), total = 12 + len;
    const datos = b.subarray(o + 8, o + 8 + len);
    if (tipo === "IDAT" && !puesto) {
      puesto = true;
      if (orient !== 1) partes.push(chunkPNG("eXIf", exifMinimo(orient)));
    }
    let guardar = PNG_OK.has(tipo);
    if (!guardar) {
      let etq = nombreBloque(tipo), texto = latin2(datos);
      if (/^[tz]EXt$|^[tz]TXt$|^iTXt$/.test(tipo)) {
        const k = asc2(datos, 0, 80).split("\0")[0];
        etq = "Texto incrustado: " + k;
        if (/^(parameters|prompt|workflow|Dream|sd-metadata|invokeai)$/i.test(k)) texto += " Stable Diffusion";
      }
      guardar = !seQuita(r, opc, bytes(texto), etq, tipo === "caBX");
      if (!guardar && tipo === "eXIf") orient = leerOrientacion(datos);
    }
    if (guardar) partes.push(b.subarray(o, o + total));
    o += total;
    if (tipo === "IEND") break;
  }
  if (!puesto) throw fallo2("danado", "El PNG est\xE1 da\xF1ado");
  return unir2(partes);
}
function limpiarWebP(b, r, opc) {
  const partes = [];
  let o = 12, orient = 1, vp8x = -1, conExif = false, conXmp = false;
  while (o + 8 <= b.length) {
    const id = asc2(b, o, 4), len = le322(b, o + 4), total = 8 + len + (len & 1);
    const datos = b.subarray(o + 8, o + 8 + len);
    let guardar = ["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"].includes(id);
    if (!guardar) {
      const etq = nombreBloque(id);
      guardar = !seQuita(r, opc, datos, etq, id === "C2PA");
      if (!guardar && id === "EXIF") orient = leerOrientacion(datos);
      if (guardar && id === "EXIF") conExif = true;
      if (guardar && id === "XMP ") conXmp = true;
    }
    if (guardar) {
      if (id === "VP8X") vp8x = partes.length;
      partes.push(b.slice(o, o + total));
    }
    o += total;
  }
  if (vp8x >= 0) {
    const v = partes[vp8x];
    v[8] &= ~12;
    if (conXmp) v[8] |= 4;
    if (conExif) v[8] |= 8;
    else if (orient !== 1) {
      v[8] |= 8;
      const t = exifMinimo(orient);
      partes.push(unir2([bytes("EXIF"), w32le(t.length), t]));
    }
  }
  const cuerpo = unir2(partes);
  return unir2([bytes("RIFF"), w32le(cuerpo.length + 4), bytes("WEBP"), cuerpo]);
}
function limpiarGIF(b, r, opc) {
  const partes = [];
  let o = 13;
  const tieneCT = b[10] & 128;
  if (tieneCT) o += 3 * (1 << (b[10] & 7) + 1);
  partes.push(b.subarray(0, o));
  const saltarSub = (p) => {
    while (p < b.length && b[p] !== 0) p += b[p] + 1;
    return p + 1;
  };
  while (o < b.length) {
    const t = b[o];
    if (t === 59) {
      partes.push(new Uint8Array([59]));
      break;
    }
    if (t === 44) {
      let p = o + 10;
      if (b[o + 9] & 128) p += 3 * (1 << (b[o + 9] & 7) + 1);
      p = saltarSub(p + 1);
      partes.push(b.subarray(o, p));
      o = p;
      continue;
    }
    if (t === 33) {
      const et = b[o + 1], fin = saltarSub(o + 2);
      let guardar = true;
      if (et === 254) guardar = !seQuita(r, opc, b.subarray(o, fin), "Comentario", false);
      if (et === 255) {
        const app = asc2(b, o + 3, 11);
        if (!/^(NETSCAPE2\.0|ANIMEXTS1\.0|ICCRGBG1012)/.test(app)) guardar = !seQuita(r, opc, b.subarray(o, fin), app.startsWith("XMP") ? "XMP (historial de edici\xF3n, IPTC)" : nombreBloque(app.trim()), false);
      }
      if (guardar) partes.push(b.subarray(o, fin));
      o = fin;
      continue;
    }
    throw fallo2("danado", "El GIF est\xE1 da\xF1ado");
  }
  return unir2(partes);
}
function cajas3(b, ini, fin) {
  const lista = [];
  let o = ini;
  while (o + 8 <= fin) {
    let tam = be322(b, o), cab = 8;
    const tipo = asc2(b, o + 4, 4);
    if (tam === 1) {
      tam = be322(b, o + 8) * 4294967296 + be322(b, o + 12);
      cab = 16;
    } else if (tam === 0) tam = fin - o;
    if (tam < cab || o + tam > fin) throw fallo2("danado", "El video est\xE1 da\xF1ado");
    lista.push({ o, tam, cab, tipo });
    o += tam;
  }
  return lista;
}
function reconstruir(b, caja, r, tablas, base) {
  const hijos = cajas3(b, caja.o + caja.cab, caja.o + caja.tam), partes = [];
  let pos = 8;
  for (const h of hijos) {
    if (FUERA.has(h.tipo)) {
      r.hallazgos.push(nombreBloque(h.tipo));
      buscarSenales(latin2(b.subarray(h.o, h.o + h.tam)), r.ia);
      continue;
    }
    let d;
    if (CONTENEDORES.has(h.tipo)) d = reconstruir(b, h, r, tablas, base + pos);
    else {
      d = b.slice(h.o, h.o + h.tam);
      if (h.tipo === "stco" || h.tipo === "co64") tablas.push({ pos: base + pos + h.cab, tipo: h.tipo });
    }
    partes.push(d);
    pos += d.length;
  }
  const cuerpo = unir2(partes);
  return unir2([w32be(cuerpo.length + 8), bytes(caja.tipo), cuerpo]);
}
async function cajasBlob(blob) {
  const lista = [];
  let o = 0;
  const fin = blob.size;
  while (o + 8 <= fin) {
    const h = await leer2(blob, o, Math.min(o + 32, fin));
    let tam = be322(h, 0), cab = 8;
    const tipo = asc2(h, 4, 4);
    if (tam === 1) {
      tam = be322(h, 8) * 4294967296 + be322(h, 12);
      cab = 16;
    } else if (tam === 0) tam = fin - o;
    if (tam < cab || o + tam > fin) throw fallo2("danado", "El video est\xE1 da\xF1ado");
    lista.push({ o, tam, cab, tipo, cabeza: h });
    o += tam;
  }
  return lista;
}
async function limpiarVideo(blob, r) {
  const top = await cajasBlob(blob), nuevas = [], tablas = [];
  let moovIdx = -1;
  for (const c of top) {
    if (FUERA.has(c.tipo)) {
      const d = latin2(await leer2(blob, c.o, Math.min(c.o + c.tam, c.o + 2e5)));
      const esC2PA = /c2pa/i.test(d) || asc2(c.cabeza, c.cab, 4) === "\xD8\xFE\xC3\xD6";
      seQuita(r, null, bytes(d), esC2PA ? C2PA : nombreBloque(c.tipo), esC2PA);
      continue;
    }
    if (c.tipo === "moov") {
      const mb = await leer2(blob, c.o, c.o + c.tam);
      moovIdx = nuevas.length;
      nuevas.push({ c, d: reconstruir(mb, { o: 0, tam: c.tam, cab: c.cab, tipo: "moov" }, r, tablas, 0) });
    } else nuevas.push({ c, ref: true });
  }
  let p = 0;
  for (const n of nuevas) {
    n.nuevo = p;
    p += n.ref ? n.c.tam : n.d.length;
  }
  const mapear = (x) => {
    for (const n of nuevas) if (n.ref && x >= n.c.o && x < n.c.o + n.c.tam) return n.nuevo + (x - n.c.o);
    return x;
  };
  if (moovIdx >= 0) {
    const m = nuevas[moovIdx].d;
    for (const t of tablas) {
      const cnt = be322(m, t.pos + 4);
      for (let i = 0; i < cnt; i++) {
        if (t.tipo === "stco") {
          const q = t.pos + 8 + i * 4;
          m.set(w32be(mapear(be322(m, q))), q);
        } else {
          const q = t.pos + 8 + i * 8;
          const v = mapear(be322(m, q) * 4294967296 + be322(m, q + 4));
          m.set(w32be(Math.floor(v / 4294967296)), q);
          m.set(w32be(v >>> 0), q + 4);
        }
      }
    }
  }
  r.hallazgos = [...new Set(r.hallazgos)];
  return new Blob(nuevas.map((n) => n.ref ? blob.slice(n.c.o, n.c.o + n.c.tam) : n.d), { type: blob.type || "video/mp4" });
}
function limpiarTexto(s) {
  let n = 0;
  const cuenta = (m) => {
    n += [...m].length;
    return "";
  };
  const bom = s.charCodeAt(0) === 65279;
  if (bom) s = s.slice(1);
  s = s.replace(/[\u200B\u2060-\u2064\uFEFF\u180E]/g, cuenta);
  s = s.replace(/(\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F})|[\u{E0000}-\u{E007F}]/gu, (m, bandera) => bandera ? bandera : cuenta(m));
  s = s.replace(/(?<=[\p{Script=Latin}\p{N}\s.,;:!?'"()-])[\u200C\u200D]+(?=[\p{Script=Latin}\p{N}\s.,;:!?'"()-])/gu, cuenta);
  if (!RTL.test(s)) s = s.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, cuenta);
  s = s.replace(/(?<!«)\u202F(?![;:!?»%])/g, () => {
    n++;
    return " ";
  });
  s = s.replace(/[\u2028\u2029]/g, () => {
    n++;
    return "\n";
  });
  return { texto: (bom ? "\uFEFF" : "") + s, n };
}
function limpiarRTF(s, r) {
  const i = s.indexOf("{\\info");
  if (i < 0) return s;
  let d = 0, j = i;
  for (; j < s.length; j++) {
    if (s[j] === "\\") {
      j++;
      continue;
    }
    if (s[j] === "{") d++;
    else if (s[j] === "}" && --d === 0) break;
  }
  buscarSenales(s.slice(i, j), r.ia);
  r.hallazgos.push("Propiedades del documento (autor, empresa, fechas)");
  return s.slice(0, i) + s.slice(j + 1);
}
async function limpiarImagenesZip(zip, r) {
  let n = 0;
  for (const ruta of Object.keys(zip.files)) {
    if (zip.files[ruta].dir || !ES_IMG.test(ruta)) continue;
    const sub = { hallazgos: [], ia: [] };
    try {
      const d = await zip.file(ruta).async("uint8array"), t = detectar2(d);
      const f = { jpg: limpiarJPEG, png: limpiarPNG, webp: limpiarWebP, gif: limpiarGIF }[t];
      if (!f) continue;
      const limpio2 = f(d, sub);
      if (sub.hallazgos.length) {
        zip.file(ruta, limpio2);
        n++;
        for (const x of sub.ia) if (!r.ia.includes(x)) r.ia.push(x);
      }
    } catch (e) {
    }
  }
  if (n) r.hallazgos.push(n === 1 ? "Metadatos de 1 imagen dentro del documento" : "Metadatos de " + n + " im\xE1genes dentro del documento");
}
async function limpiarOOXML(zip, r) {
  const txt = async (p) => zip.file(p) ? zip.file(p).async("string") : null;
  const core = await txt("docProps/core.xml"), app = await txt("docProps/app.xml"), cust = await txt("docProps/custom.xml");
  if (core) {
    buscarSenales(core, r.ia);
    const a = leerCampo(core, "creator"), u = leerCampo(core, "lastModifiedBy");
    r.hallazgos.push("Propiedades: " + ([a && 'autor "' + a + '"', u && u !== a && 'modificado por "' + u + '"', /created/.test(core) && "fechas"].filter(Boolean).join(", ") || "t\xEDtulo, autor y fechas"));
    zip.file("docProps/core.xml", CORE_VACIO);
  }
  if (app) {
    buscarSenales(app, r.ia);
    const ap = leerCampo(app, "Application"), em = leerCampo(app, "Company");
    r.hallazgos.push("Programa" + (ap ? ' "' + ap + '"' : "") + (em ? ', empresa "' + em + '"' : "") + ", plantilla y tiempo de edici\xF3n");
    zip.file("docProps/app.xml", APP_VACIO);
  }
  const quitarParte = async (ruta) => {
    zip.remove(ruta);
    const rels = await txt("_rels/.rels");
    if (rels) zip.file("_rels/.rels", rels.replace(new RegExp('<Relationship\\b[^>]*Target="/?' + ruta.replace(/\./g, "\\.") + '"[^>]*/>', "g"), ""));
    const ct = await txt("[Content_Types].xml");
    if (ct) zip.file("[Content_Types].xml", ct.replace(new RegExp('<Override\\b[^>]*PartName="/' + ruta.replace(/\./g, "\\.") + '"[^>]*/>', "g"), ""));
  };
  if (cust) {
    buscarSenales(cust, r.ia);
    r.hallazgos.push("Propiedades personalizadas (etiquetas, clasificaci\xF3n)");
    await quitarParte("docProps/custom.xml");
  }
  if (zip.file("docMetadata/docMark.xml")) {
    buscarSenales("Microsoft Copilot", r.ia);
    r.hallazgos.push("Propiedades personalizadas (etiquetas, clasificaci\xF3n)");
    await quitarParte("docMetadata/docMark.xml");
  }
  if (zip.file("META-INF/content_credential.c2pa")) {
    r.hallazgos.push("Credenciales de contenido (C2PA)");
    buscarSenales("c2pa", r.ia);
    await quitarParte("META-INF/content_credential.c2pa");
  }
  for (const p of Object.keys(zip.files)) if (/^docProps\/thumbnail\./i.test(p)) {
    r.hallazgos.push("Miniatura guardada");
    await quitarParte(p);
  }
  let nombres = 0;
  for (const p of Object.keys(zip.files)) {
    if (zip.files[p].dir || !/\.xml$/i.test(p)) continue;
    let reglas = null;
    if (/^word\/people\.xml$/.test(p)) reglas = [/(w15:author|w15:userId)="[^"]*"/g];
    else if (/^word\/.+\.xml$/.test(p)) reglas = [/(w:author|w:initials)="[^"]*"/g];
    else if (/^ppt\/commentAuthors\.xml$/.test(p)) reglas = [/\b(name|initials)="[^"]*"/g];
    else if (/^ppt\/authors\.xml$|^xl\/persons\//.test(p)) reglas = [/\b(name|displayName|initials|userId)="[^"]*"/g];
    else if (/^xl\/comments\d*\.xml$/.test(p)) reglas = ["autor"];
    if (!reglas) continue;
    const x = await txt(p);
    let y = x;
    for (const re of reglas) y = re === "autor" ? y.replace(/<author>[^<]*<\/author>/g, "<author>Autor</author>") : y.replace(re, (m, k) => k + '="' + (/initials/.test(k) ? "A" : /userId/.test(k) ? "" : "Autor") + '"');
    if (y !== x) {
      zip.file(p, y);
      nombres++;
    }
  }
  if (nombres) r.hallazgos.push('Nombres en comentarios y cambios (quedan como "Autor")');
}
async function limpiarODF(zip, r) {
  const meta = zip.file("meta.xml") ? await zip.file("meta.xml").async("string") : null;
  if (meta) {
    buscarSenales(meta, r.ia);
    const v = (meta.match(/office:version="([^"]+)"/) || [])[1] || "1.2", g2 = leerCampo(meta, "generator"), a = leerCampo(meta, "initial-creator") || leerCampo(meta, "creator");
    r.hallazgos.push("Propiedades" + (a ? ': autor "' + a + '"' : "") + (g2 ? ', programa "' + g2.split("/")[0] + '"' : "") + ", fechas y estad\xEDsticas");
    zip.file("meta.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="' + v + '"><office:meta/></office:document-meta>');
  }
  if (zip.file("META-INF/content_credential.c2pa")) {
    zip.remove("META-INF/content_credential.c2pa");
    r.hallazgos.push("Credenciales de contenido (C2PA)");
    buscarSenales("c2pa", r.ia);
  }
  if (zip.file("Thumbnails/thumbnail.png")) {
    zip.remove("Thumbnails/thumbnail.png");
    zip.remove("Thumbnails");
    r.hallazgos.push("Miniatura guardada");
    const man = zip.file("META-INF/manifest.xml") ? await zip.file("META-INF/manifest.xml").async("string") : null;
    if (man) zip.file("META-INF/manifest.xml", man.replace(/<manifest:file-entry\b[^>]*full-path="Thumbnails\/[^"]*"[^>]*\/>/g, ""));
  }
  for (const p of Object.keys(zip.files)) if (/\.xml$/.test(p) && /^(content|styles)\.xml$/.test(p)) {
    const x = await zip.file(p).async("string");
    const y = x.replace(/<dc:creator>[^<]*<\/dc:creator>/g, "<dc:creator>Autor</dc:creator>");
    if (y !== x) {
      zip.file(p, y);
      r.hallazgos.push('Nombres en comentarios (quedan como "Autor")');
    }
  }
}
async function limpiarZip(b, r, libs2, nombre) {
  const zip = await libs2.JSZip.loadAsync(b);
  let tipoMime = null;
  if (zip.file("[Content_Types].xml")) await limpiarOOXML(zip, r);
  else if (zip.file("mimetype")) {
    tipoMime = (await zip.file("mimetype").async("string")).trim();
    if (/opendocument/.test(tipoMime)) await limpiarODF(zip, r);
  } else throw fallo2("zip", "Es un .zip normal: descompr\xEDmelo y limpia cada archivo por separado");
  await limpiarImagenesZip(zip, r);
  const fecha2 = new Date(Date.UTC(1980, 0, 1, 12));
  for (const p of Object.keys(zip.files)) zip.files[p].date = fecha2;
  if (tipoMime) zip.file("mimetype", tipoMime, { compression: "STORE", date: fecha2 });
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 }, mimeType: tipoMime || void 0 });
}
async function limpiarPDF(b, r, libs2) {
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFRef, PDFString, PDFHexString } = libs2.PDFLib;
  let doc;
  try {
    doc = await PDFDocument.load(b, { updateMetadata: false });
  } catch (e) {
    if (/encrypt/i.test(String(e))) throw fallo2("pdf_contrasena", "El PDF tiene contrase\xF1a: qu\xEDtasela primero");
    throw fallo2("pdf_ilegible", "No se pudo leer el PDF");
  }
  const ctx = doc.context, N = (k) => PDFName.of(k), texto = (v) => v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : "";
  const info = ctx.trailerInfo.Info && ctx.lookup(ctx.trailerInfo.Info);
  if (info instanceof PDFDict) {
    const vals = [];
    for (const [k, v] of info.entries()) {
      const t = texto(v instanceof PDFRef ? ctx.lookup(v) : v);
      if (t) vals.push(k.asString().slice(1) + ": " + t);
    }
    buscarSenales(vals.join("\n"), r.ia);
    const prog = vals.find((x) => /^(Producer|Creator):/.test(x)), aut = vals.find((x) => /^Author:/.test(x));
    r.hallazgos.push("Propiedades" + (aut ? ': autor "' + aut.slice(8) + '"' : "") + (prog ? ', programa "' + prog.replace(/^\w+: /, "") + '"' : "") + ", fechas");
  }
  ctx.trailerInfo.Info = void 0;
  const cat = doc.catalog, nombres = cat.lookup(N("Names"));
  const esC2PA = (fs) => {
    fs = fs instanceof PDFRef ? ctx.lookup(fs) : fs;
    if (!(fs instanceof PDFDict)) return false;
    const rel = fs.get(N("AFRelationship"));
    if (rel && /C2PA/i.test(rel.toString())) return true;
    const ef = fs.lookup(N("EF"));
    const f = ef instanceof PDFDict ? ctx.lookup(ef.get(N("F"))) : null;
    return !!(f && f.dict && /c2pa/i.test(String(f.dict.get(N("Subtype")))));
  };
  const podar = (nodo) => {
    if (!(nodo instanceof PDFDict)) return;
    const arr = nodo.lookup(N("Names"));
    if (arr instanceof PDFArray) {
      const nuevo = [];
      const a = arr.asArray();
      for (let i = 0; i + 1 < a.length; i += 2) {
        if (esC2PA(a[i + 1])) {
          r.hallazgos.push("Credenciales de contenido (C2PA)");
          if (!r.ia.includes("Credenciales de contenido (C2PA)")) r.ia.push("Credenciales de contenido (C2PA)");
        } else nuevo.push(a[i], a[i + 1]);
      }
      nodo.set(N("Names"), ctx.obj(nuevo));
    }
    const kids = nodo.lookup(N("Kids"));
    if (kids instanceof PDFArray) for (const k of kids.asArray()) podar(ctx.lookup(k));
  };
  if (nombres instanceof PDFDict) {
    const ef = nombres.lookup(N("EmbeddedFiles"));
    podar(ef);
    const arr = ef instanceof PDFDict && ef.lookup(N("Names"));
    if (arr instanceof PDFArray && arr.size() === 0 && !ef.has(N("Kids"))) nombres.delete(N("EmbeddedFiles"));
    if (nombres.keys().length === 0) cat.delete(N("Names"));
  }
  let xmp = 0, privados = 0, imgs = 0;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj && obj.dict instanceof PDFDict ? obj.dict : null;
    if (!dict) continue;
    if (dict.get(N("Type")) && dict.get(N("Type")).toString() === "/Metadata" && obj instanceof PDFRawStream) {
      try {
        buscarSenales(latin2(obj.contents), r.ia);
      } catch (e) {
      }
    }
    if (dict.has(N("Metadata"))) {
      const m = dict.lookup(N("Metadata"));
      if (m && m.contents) buscarSenales(latin2(m.contents), r.ia);
      dict.delete(N("Metadata"));
      xmp++;
    }
    for (const k of ["PieceInfo", "AF"]) if (dict.has(N(k))) {
      const v = dict.lookup(N(k));
      if (k === "AF" && v instanceof PDFArray && v.asArray().some(esC2PA) && !r.ia.includes("Credenciales de contenido (C2PA)")) r.ia.push("Credenciales de contenido (C2PA)");
      dict.delete(N(k));
      privados++;
    }
    if (obj instanceof PDFRawStream) {
      let f = dict.get(N("Filter"));
      if (f instanceof PDFArray && f.size() === 1) f = f.get(0);
      if (f && f.toString() === "/DCTDecode") {
        const sub = { hallazgos: [], ia: [] };
        try {
          const nuevo = limpiarJPEG(obj.contents, sub, { sinOrientacion: true });
          if (sub.hallazgos.length) {
            dict.set(N("Length"), ctx.obj(nuevo.length));
            ctx.assign(ref, PDFRawStream.of(dict, nuevo));
            imgs++;
            for (const x of sub.ia) if (!r.ia.includes(x)) r.ia.push(x);
          }
        } catch (e) {
        }
      }
    }
  }
  if (xmp) r.hallazgos.push("XMP (historial de edici\xF3n)" + (xmp > 1 ? " en " + xmp + " lugares" : ""));
  if (privados) r.hallazgos.push("Datos privados del programa y archivos asociados");
  if (imgs) r.hallazgos.push(imgs === 1 ? "Metadatos de 1 imagen dentro del PDF" : "Metadatos de " + imgs + " im\xE1genes dentro del PDF");
  const vistos = /* @__PURE__ */ new Set(), pila = [ctx.trailerInfo.Root, ctx.trailerInfo.Encrypt].filter(Boolean);
  while (pila.length) {
    const v = pila.pop();
    if (v instanceof PDFRef) {
      if (vistos.has(v.tag)) continue;
      vistos.add(v.tag);
      pila.push(ctx.lookup(v));
    } else if (v instanceof PDFDict) for (const [, x] of v.entries()) pila.push(x);
    else if (v instanceof PDFArray) for (const x of v.asArray()) pila.push(x);
    else if (v && v.dict instanceof PDFDict) pila.push(v.dict);
  }
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!vistos.has(ref.tag)) ctx.delete(ref);
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false });
}
function detectar2(b) {
  if (b.length < 12) return "texto";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "jpg";
  if (b[0] === 137 && asc2(b, 1, 3) === "PNG") return "png";
  if (asc2(b, 0, 4) === "RIFF" && asc2(b, 8, 4) === "WEBP") return "webp";
  if (asc2(b, 0, 4) === "GIF8") return "gif";
  if (asc2(b, 0, 2) === "PK") return "zip";
  if (latin2(b.subarray(0, 1024)).includes("%PDF-")) return "pdf";
  const caja = asc2(b, 4, 4);
  if (caja === "ftyp") {
    const marca = asc2(b, 8, 4);
    return /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif|avis)$/.test(marca) ? "heif" : "video";
  }
  if (["moov", "mdat", "wide", "free", "skip"].includes(caja)) return "video";
  if (b[0] === 73 && b[1] === 73 && b[2] === 42 || b[0] === 77 && b[1] === 77 && b[3] === 42) return "tiff";
  if (b[0] === 208 && b[1] === 207 && b[2] === 17 && b[3] === 224) return "office-viejo";
  if (asc2(b, 0, 5) === "{\\rtf") return "rtf";
  return "texto";
}
async function limpiar(entrada, nombre, libs2, opc) {
  const b = entrada instanceof Uint8Array ? entrada : new Uint8Array(entrada);
  const r = { hallazgos: [], ia: [], aviso: "" };
  const tipo = detectar2(b);
  let datos;
  switch (tipo) {
    case "jpg":
      datos = limpiarJPEG(b, r, opc);
      break;
    case "png":
      datos = limpiarPNG(b, r, opc);
      break;
    case "webp":
      datos = limpiarWebP(b, r, opc);
      break;
    case "gif":
      datos = limpiarGIF(b, r, opc);
      break;
    case "video":
      datos = new Uint8Array(await (await limpiarVideo(new Blob([b]), r)).arrayBuffer());
      break;
    case "zip":
      datos = await limpiarZip(b, r, libs2, nombre);
      break;
    case "pdf":
      datos = await limpiarPDF(b, r, libs2);
      break;
    case "rtf": {
      let s = new TextDecoder("latin1").decode(b);
      s = limpiarRTF(s, r);
      datos = bytes(s);
      break;
    }
    case "texto": {
      const s = new TextDecoder("utf-8", { fatal: false }).decode(b);
      if (/�/.test(s.slice(0, 4e3)) && /[\x00-\x08]/.test(s.slice(0, 4e3))) throw fallo2("no_compatible", "Este tipo de archivo todav\xEDa no es compatible");
      let t = s;
      const gen = /<meta[^>]+name=["']generator["'][^>]*>/gi;
      if (/\.html?$/i.test(nombre) && gen.test(t)) {
        buscarSenales((t.match(gen) || []).join(" "), r.ia);
        t = t.replace(gen, "");
        r.hallazgos.push('Etiqueta "generator" del HTML');
      }
      const x = limpiarTexto(t);
      if (x.n) r.hallazgos.push(x.n === 1 ? "1 car\xE1cter invisible" : x.n + " caracteres invisibles");
      datos = new TextEncoder().encode(x.texto);
      break;
    }
    case "heif":
      throw Object.assign(new Error("HEIC"), { heif: true, codigo: "heif" });
    case "tiff":
      throw fallo2("tiff", "Los TIFF todav\xEDa no son compatibles: gu\xE1rdalo como JPG o PNG");
    case "office-viejo":
      throw fallo2("office_viejo", "Es un formato viejo de Office (.doc, .xls, .ppt): \xE1brelo y gu\xE1rdalo como .docx, .xlsx o .pptx");
  }
  r.hallazgos = [...new Set(r.hallazgos)];
  return { datos, tipo, hallazgos: r.hallazgos, ia: r.ia, aviso: r.aviso, antes: b.length, despues: datos.length, codigos: codigosDe(r) };
}
function codigoHallazgo(h) {
  if (H_FIJOS[h]) return { codigo: H_FIJOS[h] };
  let m;
  if (m = /^Otros datos internos \((.*)\)$/.exec(h)) return { codigo: "otros_internos", bloque: m[1] };
  if (m = /^Texto incrustado: (.*)$/.exec(h)) return { codigo: "texto_incrustado", clave: m[1] };
  if (m = /^Metadatos de (1|\d+) im[aá]gen(?:es)? dentro del documento$/.exec(h)) return { codigo: "imagenes_documento", n: Number(m[1]) };
  if (m = /^Metadatos de (1|\d+) im[aá]gen(?:es)? dentro del PDF$/.exec(h)) return { codigo: "imagenes_pdf", n: Number(m[1]) };
  if (m = /^(1|\d+) caracter(?:es)? invisibles?$/.exec(h.replace("car\xE1cter", "caracter"))) return { codigo: "caracteres_invisibles", n: Number(m[1]) };
  if (m = /^XMP \(historial de edición\)(?: en (\d+) lugares)?$/.exec(h)) return { codigo: "xmp_pdf", n: m[1] ? Number(m[1]) : 1 };
  if (/^Programa/.test(h)) {
    const v = comillas(h);
    return { codigo: "programa", .../^Programa "/.test(h) ? { programa: v.shift() } : {}, .../empresa "/.test(h) ? { empresa: v.shift() } : {} };
  }
  if (/^Propiedades(: |, )/.test(h) && /fechas y estadísticas$/.test(h)) {
    const v = comillas(h);
    return { codigo: "propiedades_odf", .../autor "/.test(h) ? { autor: v.shift() } : {}, .../programa "/.test(h) ? { programa: v.shift() } : {} };
  }
  if (/^Propiedades: /.test(h) && /programa "/.test(h) || h === "Propiedades, fechas") {
    const v = comillas(h);
    return { codigo: "propiedades_pdf", .../autor "/.test(h) ? { autor: v.shift() } : {}, .../programa "/.test(h) ? { programa: v.shift() } : {} };
  }
  if (/^Propiedades: /.test(h)) {
    const v = comillas(h);
    return { codigo: "autor", .../autor "/.test(h) ? { autor: v.shift() } : {}, .../modificado por "/.test(h) ? { modificado: v.shift() } : {} };
  }
  return { codigo: "otro", texto: h };
}
async function verificar(datos, nombre, libs2) {
  try {
    const r = await limpiar(datos.slice(0), nombre, libs2, { conservar: true });
    return r.ia;
  } catch (e) {
    return null;
  }
}
async function limpiarArchivo(archivo, nombre, libs2, opc) {
  const cabeza = new Uint8Array(await archivo.slice(0, 1024).arrayBuffer());
  if (cabeza.length >= 12 && detectar2(cabeza) === "video") {
    const r = { hallazgos: [], ia: [], aviso: "" };
    const blob2 = await limpiarVideo(archivo, r);
    return { blob: blob2, tipo: "video", hallazgos: r.hallazgos, ia: r.ia, antes: archivo.size, despues: blob2.size, codigos: codigosDe(r) };
  }
  const res = await limpiar(new Uint8Array(await archivo.arrayBuffer()), nombre, libs2, opc);
  const blob = new Blob([res.datos]);
  delete res.datos;
  return Object.assign(res, { blob });
}
async function verificarArchivo(blob, nombre, libs2) {
  try {
    const r = await limpiarArchivo(blob, nombre, libs2, { conservar: true });
    return r.ia;
  } catch (e) {
    return null;
  }
}
var be162, be322, le322, asc2, latin2, w32be, w32le, bytes, fallo2, SENALES, CODIGO_IA, codigoIa, exifMinimo, C2PA, NOMBRES, nombreBloque, PNG_OK, crcT, crc, CONTENEDORES, FUERA, leer2, RTL, CORE_VACIO, APP_VACIO, leerCampo, ES_IMG, H_FIJOS, comillas, codigosDe;
var init_nucleo = __esm({
  "src/lib/limpiador/nucleo.js"() {
    "use strict";
    be162 = (b, o) => b[o] << 8 | b[o + 1];
    be322 = (b, o) => (b[o] << 24 >>> 0) + (b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]);
    le322 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
    asc2 = (b, o, n) => {
      let s = "";
      for (let i = o; i < o + n && i < b.length; i++) s += String.fromCharCode(b[i]);
      return s;
    };
    latin2 = (b) => {
      let s = "";
      const n = Math.min(b.length, 4e5);
      for (let i = 0; i < n; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(i + 8192, n)));
      return s;
    };
    w32be = (v) => new Uint8Array([v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]);
    w32le = (v) => new Uint8Array([v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255]);
    bytes = (s) => {
      const r = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) r[i] = s.charCodeAt(i) & 255;
      return r;
    };
    fallo2 = (codigo, texto) => Object.assign(new Error(texto), { codigo });
    SENALES = [
      [/compositeWithTrainedAlgorithmicMedia/i, 'Marca IPTC "editado con IA"', "iptc_ia_editado"],
      [/(?<!compositeWith)trainedAlgorithmicMedia/i, 'Marca IPTC "generado con IA"', "iptc_ia_generado"],
      [/(?<![a-z])algorithmicMedia/i, "Marca IPTC de contenido algor\xEDtmico", "iptc_algoritmico"],
      [/c2pa/i, "Credenciales de contenido (C2PA)", "c2pa"],
      [/Firefly|Generative Fill|Generative Expand|generativeFill/i, "Adobe Firefly / Relleno generativo", "firefly"],
      [/Clean ?Up/i, 'Apple "Clean Up"', "apple_clean_up"],
      [/Edited with Google AI|Made with Google AI|Magic Editor|Magic Eraser/i, "Google Fotos (edici\xF3n con IA)", "google_fotos"],
      [/Galaxy AI|Generative Edit|Samsung.{0,20}AI/i, "Samsung Galaxy AI", "galaxy_ai"],
      [/Meta AI|Imagined with AI/i, "Meta AI", "meta_ai"],
      [/OpenAI|ChatGPT|DALL.?E|Sora/i, "OpenAI (ChatGPT / DALL\xB7E / Sora)", "openai"],
      [/Gemini|Imagen|SynthID/i, "Google Gemini / Imagen", "gemini"],
      [/Midjourney/i, "Midjourney", "midjourney"],
      [/Stable Diffusion|ComfyUI|Automatic1111|Negative prompt|"sampler/i, "Stable Diffusion / ComfyUI (par\xE1metros y prompt)", "stable_diffusion"],
      [/Copilot|Microsoft Designer|Bing Image Creator/i, "Microsoft Copilot / Designer", "copilot"],
      [/Canva/i, "Canva", "canva"],
      [/Made (with|w\/) AI|AI[- ]generated|Generated (with|by) AI|Created (with|by) AI|Edited with AI|Hecho con IA|Creado con IA/i, 'Etiqueta "hecho con IA"', "etiqueta_ia"],
      [/python-docx|python-pptx|openpyxl|xlsxwriter|reportlab|Un-named|Steve Canny/i, "Documento hecho con c\xF3digo (t\xEDpico de ChatGPT o Claude)", "python_docx"],
      [/Leonardo\.?ai|Ideogram|Runway|Kling|Pika|Flux|Black Forest Labs|Nano Banana/i, "Generador de IA (Leonardo, Ideogram, Runway, Flux\u2026)", "generador_ia"]
    ];
    CODIGO_IA = new Map(SENALES.map(([, n, c]) => [n, c]));
    codigoIa = (n) => CODIGO_IA.get(n) || "otra_ia";
    exifMinimo = (or) => new Uint8Array([73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0, 0, 0, or, 0, 0, 0, 0, 0, 0, 0]);
    C2PA = "Credenciales de contenido (C2PA)";
    NOMBRES = { iDOT: "Datos t\xE9cnicos del iPhone", tIME: "Fecha en que se guard\xF3", eXIf: "EXIF (c\xE1mara, fechas, GPS, programa)", EXIF: "EXIF (c\xE1mara, fechas, GPS, programa)", "XMP ": "XMP (historial de edici\xF3n, IPTC)", caBX: C2PA, C2PA, udta: "Datos del video (programa, GPS, fechas)", meta: "Datos del video (programa, GPS, fechas)", uuid: "Datos internos del programa", "XMP_": "XMP (historial de edici\xF3n, IPTC)" };
    nombreBloque = (t) => NOMBRES[t] || "Otros datos internos (" + String(t).trim() + ")";
    PNG_OK = /* @__PURE__ */ new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT", "cICP", "mDCV", "mDCv", "cLLI", "cLLi"]);
    crcT = (() => {
      const t = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
        t[n] = c >>> 0;
      }
      return t;
    })();
    crc = (d) => {
      let c = 4294967295;
      for (let i = 0; i < d.length; i++) c = crcT[(c ^ d[i]) & 255] ^ c >>> 8;
      return (c ^ 4294967295) >>> 0;
    };
    CONTENEDORES = /* @__PURE__ */ new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "mvex"]);
    FUERA = /* @__PURE__ */ new Set(["udta", "meta", "uuid", "XMP_"]);
    leer2 = async (blob, ini, fin) => new Uint8Array(await blob.slice(ini, fin).arrayBuffer());
    RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
    CORE_VACIO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"></cp:coreProperties>';
    APP_VACIO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"></Properties>';
    leerCampo = (xml, tag) => {
      const m = xml.match(new RegExp("<(?:\\w+:)?" + tag + "\\b[^>]*>([^<]{1,120})<"));
      return m ? m[1].trim() : "";
    };
    ES_IMG = /\.(jpe?g|png|webp|gif)$/i;
    H_FIJOS = {
      "EXIF (c\xE1mara, fechas, GPS, programa)": "exif",
      "XMP (historial de edici\xF3n, IPTC)": "xmp",
      "Otros metadatos": "otros_metadatos",
      "Datos de varias im\xE1genes (MPF)": "mpf",
      "Credenciales de contenido (C2PA / JUMBF)": "c2pa",
      "Credenciales de contenido (C2PA)": "c2pa",
      "IPTC / Photoshop": "iptc",
      "Comentario": "comentario",
      "Datos ocultos despu\xE9s de la imagen": "datos_al_final",
      "Datos t\xE9cnicos del iPhone": "iphone",
      "Fecha en que se guard\xF3": "fecha_guardado",
      "Datos del video (programa, GPS, fechas)": "video",
      "Datos internos del programa": "programa_interno",
      "Propiedades del documento (autor, empresa, fechas)": "propiedades",
      "Propiedades personalizadas (etiquetas, clasificaci\xF3n)": "propiedades_personalizadas",
      "Miniatura guardada": "miniatura",
      'Nombres en comentarios y cambios (quedan como "Autor")': "nombres_comentarios",
      'Nombres en comentarios (quedan como "Autor")': "nombres_comentarios",
      "Datos privados del programa y archivos asociados": "datos_privados",
      'Etiqueta "generator" del HTML': "generator_html"
    };
    comillas = (t) => [...String(t).matchAll(/"([^"]*)"/g)].map((m) => m[1]);
    codigosDe = (r) => ({ hallazgos: r.hallazgos.map(codigoHallazgo), ia: r.ia.map(codigoIa) });
  }
});

// src/lib/kop/ver-metadatos/trabajo.ts
var trabajo_exports = {};
__export(trabajo_exports, {
  cargar: () => cargar,
  hacerLeer: () => hacerLeer,
  hacerQuitar: () => hacerQuitar,
  precargar: () => precargar
});
async function hacerLeer(archivo) {
  try {
    return { ok: true, leido: await leer(archivo, cargar) };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e) };
  }
}
async function hacerQuitar(archivo, nombre) {
  try {
    const n = await nucleo().catch((e_) => {
      apuntar(e_);
      throw { codigo: "carga" };
    });
    const tipo = n.detectar(new Uint8Array(await archivo.slice(0, 1024).arrayBuffer()));
    const con = {
      ...tipo === "zip" ? { JSZip: await cargar("JSZip").catch((e_) => {
        apuntar(e_);
        throw { codigo: "carga" };
      }) } : {},
      ...tipo === "pdf" ? { PDFLib: await cargar("PDFLib").catch((e_) => {
        apuntar(e_);
        throw { codigo: "carga" };
      }) } : {}
    };
    const r = await n.limpiarArchivo(archivo, nombre, con, { conservar: false });
    return { ok: true, blob: r.blob, queda: await leer(r.blob, cargar) };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e) };
  }
}
var libs, cargar, nucleo, codigoDe, precargar;
var init_trabajo = __esm({
  "src/lib/kop/ver-metadatos/trabajo.ts"() {
    "use strict";
    init_rastro();
    init_leer();
    libs = {};
    cargar = (que) => libs[que] || (libs[que] = (que === "exifr" ? import("exifr").then((m) => m.default ?? m) : que === "PDFLib" ? import("pdf-lib") : import("jszip").then((m) => m.default ?? m)).catch((e) => {
      delete libs[que];
      throw e;
    }));
    nucleo = () => Promise.resolve().then(() => (init_nucleo(), nucleo_exports));
    codigoDe = (e) => {
      apuntar(e);
      const x = e;
      return x?.heif ? "heic" : x?.codigo ?? "no_se_pudo";
    };
    precargar = () => {
      for (const q of ["exifr", "PDFLib", "JSZip"]) cargar(q).catch(() => void 0);
      nucleo().catch(() => void 0);
    };
  }
});

// src/lib/kop/ver-metadatos/motor.ts
init_rastro();
var trabajo = () => Promise.resolve().then(() => (init_trabajo(), trabajo_exports));
var obrero = null;
var siguiente = 0;
var esperan = /* @__PURE__ */ new Map();
function abrir() {
  if (obrero || typeof Worker === "undefined") return obrero;
  try {
    obrero = new Worker(new URL("./trabajador.js", import.meta.url));
    obrero.onmessage = (e) => {
      sumarCausas(e.data.causas);
      esperan.get(e.data.id)?.(e.data.r);
      esperan.delete(e.data.id);
    };
    obrero.onerror = (e) => {
      apuntar(e);
      obrero?.terminate();
      obrero = null;
      const l = [...esperan.values()];
      esperan.clear();
      for (const f of l) f(null);
    };
  } catch (e_) {
    apuntar(e_);
    obrero = null;
  }
  return obrero;
}
async function pedir(que, archivo, nombre) {
  const w = abrir();
  const r = w && await new Promise((ok) => {
    const id = ++siguiente;
    esperan.set(id, ok);
    w.postMessage({ id, que, archivo, nombre });
  });
  if (r && (r.ok || r.codigo !== "carga")) return r;
  try {
    const t = await trabajo();
    return que === "leer" ? await t.hacerLeer(archivo) : await t.hacerQuitar(archivo, nombre);
  } catch (e_) {
    apuntar(e_);
    return { ok: false, codigo: "carga" };
  }
}
var motor = {
  precargar: () => {
    abrir()?.postMessage({ precargar: true });
    trabajo().catch(() => void 0);
  },
  convertir: async (archivo) => {
    const r = await pedir("leer", archivo, archivo.name);
    return r.ok ? { ok: true, interno: { archivo, leido: r.leido } } : r;
  }
};
async function quitar(archivo) {
  let fuente = archivo, nombre = archivo.name, convertida = false;
  let r = await pedir("quitar", fuente, nombre);
  if (!r.ok && r.codigo === "heic") {
    try {
      const { heicTo } = await import("heic-to");
      fuente = await heicTo({ blob: archivo, type: "image/jpeg", quality: 0.92 });
      nombre = nombre.replace(/\.(heic|heif|avif)$/i, "") + ".jpg";
      convertida = true;
    } catch (e_) {
      apuntar(e_);
      return { ok: false, codigo: "heic" };
    }
    r = await pedir("quitar", fuente, nombre);
  }
  if (!r.ok) return r;
  return { ok: true, archivo: new File([r.blob], nombre, { type: r.blob.type || (convertida ? "image/jpeg" : archivo.type) }), queda: r.queda, convertida };
}
export {
  motor,
  quitar
};
