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

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");

// src/lib/kop/heic/convertir.ts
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

// src/lib/kop/sacar-imagenes/gif.ts
function lzw(u, p, px) {
  const min = u[p++], cl = 1 << min, fin = cl + 1, pre = new Int16Array(4096), suf = new Uint8Array(4096), pila = new Uint8Array(4097);
  let sz = min + 1, bits = 0, acc = 0, ant = -1, sig = cl + 2, o = 0, pri = 0;
  if (min < 1 || min > 11) return { p, leidos: 0 };
  for (let i = 0; i < Math.min(cl, 256); i++) suf[i] = i;
  fuera: while (p < u.length && u[p]) {
    const e = p + 1 + u[p];
    for (p++; p < e && p < u.length; p++) {
      acc |= u[p] << bits;
      bits += 8;
      while (bits >= sz) {
        let k = acc & (1 << sz) - 1;
        acc >>= sz;
        bits -= sz;
        if (k === cl) {
          sz = min + 1;
          sig = cl + 2;
          ant = -1;
          continue;
        }
        if (k === fin) {
          p = e;
          break fuera;
        }
        if (ant < 0) {
          if (o < px.length) px[o++] = pri = suf[k];
          ant = k;
          continue;
        }
        const ent = k;
        let s = 0;
        if (k >= sig) {
          if (k > sig) {
            p = e;
            break fuera;
          }
          pila[s++] = pri;
          k = ant;
        }
        while (k > fin) {
          pila[s++] = suf[k];
          k = pre[k];
        }
        pri = suf[k];
        pila[s++] = pri;
        while (s && o < px.length) px[o++] = pila[--s];
        if (sig < 4096) {
          pre[sig] = ant;
          suf[sig++] = pri;
          if (sig === 1 << sz && sz < 12) sz++;
        }
        ant = ent;
      }
    }
  }
  return { p, leidos: o };
}
function* cuadrosGif(u) {
  const t = String.fromCharCode(...u.subarray(0, 6));
  if (t !== "GIF89a" && t !== "GIF87a") fallar("no_es_gif");
  const W = u[6] | u[7] << 8, H = u[8] | u[9] << 8;
  if (!W || !H) fallar("danado");
  let p = 13;
  const tabla = (n2) => {
    const r = u.subarray(p, p + 3 * n2);
    p += 3 * n2;
    return r;
  };
  const saltar = () => {
    while (p < u.length && u[p]) p += u[p] + 1;
    p++;
  };
  const gl = u[10] & 128 ? tabla(2 << (u[10] & 7)) : null, c = lz(W, H), x = cx(c, { willReadFrequently: true });
  let ms = 100, tr = -1, dis = 0, n = 0, prev = null;
  try {
    while (p < u.length) {
      const b = u[p++];
      if (b === 59) break;
      if (b === 33) {
        if (u[p++] === 249) {
          const f = u[p + 1];
          ms = (u[p + 2] | u[p + 3] << 8) * 10 || 100;
          tr = f & 1 ? u[p + 4] : -1;
          dis = f >> 2 & 7;
        }
        saltar();
        continue;
      }
      if (b !== 44) break;
      const [fx, fy, fw, fh] = [0, 2, 4, 6].map((k) => u[p + k] | u[p + k + 1] << 8), fl = u[p + 8];
      p += 9;
      const pal = fl & 128 ? tabla(2 << (fl & 7)) : gl;
      if (!pal || !fw || !fh || fw * fh > TOPE) break;
      const px = new Uint8Array(fw * fh), r = lzw(u, p, px);
      p = r.p;
      saltar();
      if (!r.leidos || p >= u.length && r.leidos < px.length && n) break;
      if (dis === 3) prev = x.getImageData(0, 0, W, H);
      const im = x.getImageData(fx, fy, fw, fh), d = im.data, pasos = fl & 64 ? [[0, 8], [4, 8], [2, 4], [1, 2]] : [[0, 1]];
      let q = 0;
      for (const [a, s] of pasos) for (let y = a; y < fh; y += s) for (let i = 0; i < fw; i++) {
        const v = px[q++];
        if (v === tr || q > r.leidos) continue;
        const k = (y * fw + i) * 4;
        d[k] = pal[v * 3];
        d[k + 1] = pal[v * 3 + 1];
        d[k + 2] = pal[v * 3 + 2];
        d[k + 3] = 255;
      }
      x.putImageData(im, fx, fy);
      yield { n: ++n, ms, lienzo: c, w: W, h: H };
      if (dis === 2) x.clearRect(fx, fy, fw, fh);
      else if (dis === 3 && prev) x.putImageData(prev, 0, 0);
      tr = -1;
      dis = 0;
      ms = 100;
    }
    if (!n) fallar("danado");
  } finally {
    suelta(c);
  }
}

// src/lib/kop/sacar-imagenes/office.ts
var TIPO = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", bmp: "image/bmp", svg: "image/svg+xml", tif: "image/tiff", tiff: "image/tiff", emf: "image/emf", wmf: "image/wmf" };
var TOPE_PESO = 15e8;
var dos = (n, t) => String(n).padStart(Math.max(2, String(t).length), "0");
async function imagenesDeOffice(f) {
  if (!f.size) fallar("vacio");
  const ini = new Uint8Array(await f.slice(0, 8).arrayBuffer());
  if (ini[0] === 208 && ini[1] === 207) fallar(/\.(ppt|pps|doc|xls)$/i.test(f.name) ? "formato_viejo" : "con_contrasena");
  if (ini[0] !== 80 || ini[1] !== 75) fallar("no_es_office");
  const { default: Zip } = await import("jszip");
  const z = await Zip.loadAsync(f).catch((e_) => fallar("danado", e_)), T = Object.keys(z.files);
  const tipo = T.some((n) => n.startsWith("ppt/")) ? "ppt" : T.some((n) => n.startsWith("word/")) ? "word" : T.some((n) => n.startsWith("xl/")) ? "xl" : T.includes("content.xml") ? "odf" : fallar("no_es_office");
  const extDe = (n) => n.split(".").pop().toLowerCase();
  const media = T.filter((n) => !z.files[n].dir && (tipo === "odf" ? n.startsWith("Pictures/") : n.startsWith(tipo + "/media/")) && TIPO[extDe(n)]), uso = new Map(media.map((n) => [n, /* @__PURE__ */ new Set()])), fondo = /* @__PURE__ */ new Set();
  if (tipo === "ppt") {
    const orden = /* @__PURE__ */ new Map();
    try {
      const X = (s) => new DOMParser().parseFromString(s, "application/xml"), rel = X(await z.file("ppt/_rels/presentation.xml.rels").async("string"));
      const R = new Map([...rel.getElementsByTagName("Relationship")].map((r2) => [r2.getAttribute("Id"), r2.getAttribute("Target")]));
      [...X(await z.file("ppt/presentation.xml").async("string")).getElementsByTagName("p:sldId")].forEach((s, i) => {
        const n = R.get(s.getAttribute("r:id"))?.split("/").pop();
        if (n) orden.set(n, i + 1);
      });
    } catch (e_) {
      apuntar(e_);
    }
    for (const n of T.filter((x) => /^ppt\/(slides|slideLayouts|slideMasters)\/_rels\/.+\.rels$/.test(x))) {
      const s = await z.file(n).async("string"), enDia = n.includes("/slides/"), dia = orden.get(n.split("/").pop().replace(".rels", ""));
      for (const m of s.matchAll(/Target="(?:\.\.|\/ppt)\/media\/([^"]+)"/g)) {
        const k = "ppt/media/" + decodeURIComponent(m[1]);
        if (!enDia) fondo.add(k);
        else if (dia) uso.get(k)?.add(dia);
      }
    }
  }
  const r = [];
  let peso = 0;
  for (const n of media) {
    const u = await z.file(n).async("uint8array").catch((e_) => fallar("danado", e_)), ext = extDe(n), en = [...uso.get(n) ?? []].sort((a, b) => a - b);
    if ((peso += u.length) > TOPE_PESO) fallar("muy_grande");
    r.push({ blob: new Blob([u], { type: TIPO[ext] }), nombre: "", ext, en, deFondo: !en.length && fondo.has(n), seVe: !/^(emf|wmf|tiff?)$/.test(ext), original: n.split("/").pop() });
  }
  if (!r.length) fallar("sin_imagenes");
  const num = (s) => +(s.match(/\d+/)?.[0] ?? 0);
  r.sort((a, b) => +a.deFondo - +b.deFondo || (a.en[0] ?? 1e6) - (b.en[0] ?? 1e6) || num(a.original) - num(b.original));
  r.forEach((x, i) => {
    x.nombre = nom(f, `${x.en.length ? `-diapositiva-${dos(x.en[0], 10)}` : ""}-${dos(i + 1, r.length)}.${x.ext === "jpeg" ? "jpg" : x.ext}`);
  });
  return { tipo, imagenes: r };
}

// src/lib/kop/sacar-imagenes/motor.ts
var office = {
  precargar: async () => {
    await import("jszip");
  },
  convertir: (archivo) => sinLanzar(() => imagenesDeOffice(archivo), "no_se_pudo"),
  // Salen tal como estaban guardadas. Se comprueba que abren las que un navegador sabe abrir.
  comprobar: async (_, h) => {
    let bien = true;
    for (const x of h.imagenes.filter((i) => i.seVe)) {
      const u = URL.createObjectURL(x.blob), img = new Image();
      img.src = u;
      try {
        await img.decode();
      } catch (e_) {
        apuntar(e_);
        x.seVe = false;
        bien = false;
      } finally {
        URL.revokeObjectURL(u);
      }
    }
    return { completa: bien, miniatura: null };
  }
};
var vistas = [];
var va = null;
var leer = async (f) => f.size ? new Uint8Array(await f.arrayBuffer()) : fallar("vacio");
var gif = {
  soltar: () => {
    vistas.forEach((u) => URL.revokeObjectURL(u));
    vistas = [];
    va?.g.return();
    va = null;
  },
  mirar: async (f) => {
    const r = await sinLanzar(async () => {
      const cuadros = [];
      let w = 0, h = 0;
      for (const q of cuadrosGif(await leer(f))) {
        const e = Math.min(1, 240 / Math.max(q.w, q.h)), c = lz(Math.max(1, q.w * e), Math.max(1, q.h * e));
        [w, h] = [q.w, q.h];
        cx(c).drawImage(q.lienzo, 0, 0, c.width, c.height);
        const url = URL.createObjectURL(await aBlob(c, "image/png"));
        suelta(c);
        vistas.push(url);
        cuadros.push({ url, ms: q.ms });
      }
      return { cuadros, w, h };
    }, "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala");
    if (va?.f !== archivo || va.n >= o.n) {
      va?.g.return();
      va = { f: archivo, g: cuadrosGif(await leer(archivo)), n: 0 };
    }
    for (; ; ) {
      const r = va.g.next();
      if (r.done) {
        va = null;
        return fallar("danado");
      }
      va.n = r.value.n;
      if (r.value.n < o.n) continue;
      const q = r.value, nombre = nom(archivo, `-${String(o.n).padStart(Math.max(2, String(o.de).length), "0")}.${o.jpg ? "jpg" : "png"}`);
      if (!o.jpg) return { blob: await aBlob(q.lienzo, "image/png"), w: q.w, h: q.h, nombre };
      const c = lz(q.w, q.h), x = cx(c);
      try {
        x.fillStyle = "#fff";
        x.fillRect(0, 0, q.w, q.h);
        x.drawImage(q.lienzo, 0, 0);
        return { blob: await aBlob(c, "image/jpeg", 0.95), w: q.w, h: q.h, nombre };
      } finally {
        suelta(c);
      }
    }
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  }
};
export {
  gif,
  office
};
