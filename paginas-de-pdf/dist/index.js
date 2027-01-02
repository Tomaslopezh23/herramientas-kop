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

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");

// src/lib/kop/heic/convertir.ts
var CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});

// src/lib/kop/fotos.ts
var nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;

// src/lib/kop/pdf/firma.ts
async function traeFirma(f) {
  const T = 4e6;
  for (let i = 0; i < f.size; i += T) if (/\/ByteRange|\/Sig\b/.test(new TextDecoder("latin1").decode(await f.slice(i, i + T + 16).arrayBuffer()))) return true;
  return false;
}

// src/lib/kop/pdf/pdf-lib.ts
var cargarPdfLib = () => import("pdf-lib");
async function abrir(f) {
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
function soltarPdf(f) {
  abiertos.get(f)?.then((a) => a.tarea.destroy()).catch(() => void 0);
  abiertos.delete(f);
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
var dibujar = (f, n, o) => enLienzo(f, n, o, async (c) => ({ blob: await aBlob(c, "image/jpeg", o.calidad ?? 0.9), w: c.width, h: c.height }));

// contenido/motores/paginas-de-pdf/armar.ts
var DE_ARRIBA = ["Resources", "MediaBox", "CropBox", "Rotate"];
var DIBUJOS = ["XObject", "Pattern"];
var derecho = (g2) => (g2 % 360 + 360) % 360;
function dibujos(l, res) {
  if (!(res instanceof l.PDFDict)) return [];
  return DIBUJOS.flatMap((c) => {
    const d = res.lookup(l.PDFName.of(c));
    return d instanceof l.PDFDict ? d.entries().flatMap(([k, v]) => v instanceof l.PDFRef ? [[c, k.decodeText(), v]] : []) : [];
  });
}
function abierto(l, o) {
  const N = l.PDFName.of, x = o.dict.lookup(N("DecodeParms")), ps = (x instanceof l.PDFArray ? x.asArray().map((v) => o.dict.context.lookup(v)) : [x]).filter((v) => v instanceof l.PDFDict);
  const num = (p2, k, si) => {
    const v = p2.lookup(N(k));
    return v instanceof l.PDFNumber ? v.asNumber() : si;
  };
  const b = l.decodePDFRawStream(o).decode(), con = ps.filter((p2) => num(p2, "Predictor", 1) > 1);
  if (!con.length) return b;
  const p = con[0], ancho = num(p, "Columns", 1), W = ancho + 1;
  if (con.length > 1 || num(p, "Predictor", 1) < 10 || num(p, "Colors", 1) !== 1 || num(p, "BitsPerComponent", 8) !== 8) return null;
  const r = new Uint8Array(Math.ceil(b.length / W) * ancho);
  for (let y = 0, i = 0; i < b.length; y++, i += W) for (let k = 0; k < ancho && i + 1 + k < b.length; k++) {
    const q = y * ancho + k, izq = k ? r[q - 1] : 0, arr = y ? r[q - ancho] : 0, esq = k && y ? r[q - ancho - 1] : 0, t = b[i], e = izq + arr - esq, di = Math.abs(e - izq), da = Math.abs(e - arr), de = Math.abs(e - esq);
    r[q] = b[i + 1 + k] + (t === 1 ? izq : t === 2 ? arr : t === 3 ? izq + arr >> 1 : t === 4 ? di <= da && di <= de ? izq : da <= de ? arr : esq : 0);
  }
  return r;
}
async function abrirTodo(f) {
  try {
    return await abrir(f);
  } catch (e) {
    if (!f.size || e.message !== "pdf_ilegible") throw e;
  }
  const l = await cargarPdfLib(), N = l.PDFName.of;
  try {
    const d = await l.PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false }), c = d.context, vistos = /* @__PURE__ */ new Set();
    const pon = (r) => {
      const o = c.lookup(r);
      if (!(r instanceof l.PDFRef) || !(o instanceof l.PDFDict) || vistos.has(r)) return;
      vistos.add(r);
      const ks = o.lookup(N("Kids")), rama = ks instanceof l.PDFArray, mapa = new Map(o.entries());
      mapa.set(N("Type"), N(rama ? "Pages" : "Page"));
      c.assign(r, rama ? l.PDFPageTree.fromMapWithContext(mapa, c) : l.PDFPageLeaf.fromMapWithContext(mapa, c));
      if (ks instanceof l.PDFArray) ks.asArray().forEach(pon);
    };
    pon(d.catalog.get(N("Pages")));
    return d.getPageCount() ? d : fallar("pdf_ilegible");
  } catch (e) {
    return fallar("pdf_ilegible", e);
  }
}
function menciona(l, d, p) {
  const van = /* @__PURE__ */ new Set(), leidos = /* @__PURE__ */ new Set(), N = l.PDFName.of;
  const lee = (o) => {
    if (o instanceof l.PDFArray) return o.asArray().every((x) => lee(d.context.lookup(x)));
    if (!o || leidos.has(o)) return true;
    leidos.add(o);
    if (!(o instanceof l.PDFRawStream)) return false;
    const dice = abierto(l, o);
    if (!dice) return false;
    for (const m of new TextDecoder("latin1").decode(dice).matchAll(/\/([^\s/[\]()<>{}%]+)/g)) van.add(m[1].replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
    return true;
  };
  try {
    if (!lee(p.lookup(N("Contents")))) return null;
    const todos = dibujos(l, p.lookup(N("Resources")));
    for (let antes = -1; antes !== van.size; ) {
      antes = van.size;
      for (const [, k, r] of todos) {
        const o = van.has(k) ? d.context.lookup(r) : null;
        if (o instanceof l.PDFRawStream && String(o.dict.lookup(N("Subtype"))) === "/Form" && !o.dict.has(N("Resources")) && !lee(o)) return null;
      }
    }
    return van;
  } catch {
    return null;
  }
}
function senas(l, d) {
  const ya = /* @__PURE__ */ new Map(), N = l.PDFName.of;
  const bytes = (o) => {
    if (o instanceof l.PDFArray) return o.asArray().map((x) => bytes(d.context.lookup(x))).join("+");
    if (!(o instanceof l.PDFRawStream)) return "";
    if (!ya.has(o)) {
      const b = o.contents, paso = Math.max(1, Math.floor(b.length / 65536));
      let h = 2166136261;
      for (let i = 0; i < b.length; i += paso) h = Math.imul(h ^ b[i], 16777619);
      ya.set(o, `${b.length}.${(h >>> 0).toString(36)}`);
    }
    return ya.get(o);
  };
  return (p) => {
    const caja = (k) => {
      const c = p.lookup(N(k));
      return c instanceof l.PDFArray ? c.asArray().map((x) => String(d.context.lookup(x))).join(" ") : "";
    };
    const g2 = p.lookup(N("Rotate"));
    return [caja("MediaBox"), caja("CropBox"), derecho(g2 instanceof l.PDFNumber ? g2.asNumber() : 0), bytes(p.lookup(N("Contents"))), dibujos(l, p.lookup(N("Resources"))).map(([c, k, r]) => `${c}/${k}:${bytes(d.context.lookup(r))}`).sort().join()].join("|");
  };
}
function destinos(l, d, todas) {
  const N = l.PDFName.of, nombres = /* @__PURE__ */ new Map(), clave = (k) => k instanceof l.PDFString || k instanceof l.PDFHexString || k instanceof l.PDFName ? k.decodeText() : null;
  const pares = [], arbol = d.catalog.lookup(N("Names")), viejos = d.catalog.lookup(N("Dests")), vistos = /* @__PURE__ */ new Set();
  const baja = (o) => {
    if (!(o instanceof l.PDFDict) || vistos.has(o)) return;
    vistos.add(o);
    const ns = o.lookup(N("Names")), ks = o.lookup(N("Kids"));
    if (ns instanceof l.PDFArray) for (let i = 0; i + 1 < ns.size(); i += 2) {
      const k = ns.lookup(i), v = ns.get(i + 1);
      if (k) {
        pares.push([k, v]);
        nombres.set(clave(k) ?? "", v);
      }
    }
    if (ks instanceof l.PDFArray) for (let i = 0; i < ks.size(); i++) baja(ks.lookup(i));
  };
  if (arbol instanceof l.PDFDict) baja(arbol.lookup(N("Dests")));
  if (viejos instanceof l.PDFDict) for (const [k, v] of viejos.entries()) nombres.set(k.decodeText(), v);
  const lleva = (x, hondo = 0) => {
    let v = x && d.context.lookup(x);
    if (v instanceof l.PDFDict) v = v.lookup(N("D"));
    if (v instanceof l.PDFArray) {
      const a = v.size() ? v.get(0) : void 0;
      if (a instanceof l.PDFNumber && todas[a.asNumber()]) v.set(0, todas[a.asNumber()].ref);
      const r = v.size() ? v.get(0) : void 0;
      return r instanceof l.PDFRef ? r : void 0;
    }
    const k = clave(v);
    return k !== null && hondo < 3 ? lleva(nombres.get(k), hondo + 1) : void 0;
  };
  const de = (o) => {
    const a = o.lookup(N("A"));
    return lleva(o.get(N("Dest")) ?? (a instanceof l.PDFDict && String(a.lookup(N("S"))) === "/GoTo" ? a.get(N("D")) : void 0));
  };
  return { de, lleva, pares, arbol, viejos };
}
function barrer(l, d, muertos) {
  const c = d.context, vivos = /* @__PURE__ */ new Set(), cola2 = [];
  const ve = (v) => {
    if (v instanceof l.PDFRef) {
      if (!vivos.has(v)) {
        vivos.add(v);
        ve(c.lookup(v));
      }
    } else if (v instanceof l.PDFDict || v instanceof l.PDFArray || v instanceof l.PDFStream) cola2.push(v);
  };
  const { Root, Info, ID } = c.trailerInfo;
  [Root, Info, ID].forEach(ve);
  for (let x = cola2.pop(); x; x = cola2.pop()) {
    if (x instanceof l.PDFArray) {
      for (let i = 0; i < x.size(); i++) {
        const v = x.get(i);
        if (v instanceof l.PDFRef && muertos.has(v)) x.set(i, l.PDFNull);
        else ve(v);
      }
      continue;
    }
    const o = x instanceof l.PDFStream ? x.dict : x;
    for (const [k, v] of o.entries()) if (v instanceof l.PDFRef && muertos.has(v)) o.delete(k);
    else ve(v);
  }
  for (const [r] of c.enumerateIndirectObjects()) if (!vivos.has(r)) c.delete(r);
}
function formulario(l, d, muertos) {
  const N = l.PDFName.of, f = d.catalog.lookup(N("AcroForm")), vistos = /* @__PURE__ */ new Set();
  for (const k of ["Perms", "DSS"]) d.catalog.delete(N(k));
  if (!(f instanceof l.PDFDict)) return;
  for (const k of ["XFA", "SigFlags"]) f.delete(N(k));
  const filtra = (a, tipo) => {
    for (let i = a.size() - 1; i >= 0; i--) if (!queda(a.get(i), tipo)) a.remove(i);
  };
  const queda = (r, tipo) => {
    if (r instanceof l.PDFRef && muertos.has(r)) return false;
    const o = d.context.lookup(r);
    if (!(o instanceof l.PDFDict) || vistos.has(o)) return true;
    vistos.add(o);
    const ft = o.has(N("FT")) ? String(o.lookup(N("FT"))) : tipo, ks = o.lookup(N("Kids"));
    if (ft === "/Sig") o.delete(N("V"));
    if (!(ks instanceof l.PDFArray) || !ks.size()) return true;
    filtra(ks, ft);
    if (ks.size()) return true;
    if (r instanceof l.PDFRef) muertos.add(r);
    return false;
  };
  const campos = f.lookup(N("Fields")), orden = f.lookup(N("CO"));
  if (campos instanceof l.PDFArray) filtra(campos, "");
  if (orden instanceof l.PDFArray) for (let i = orden.size() - 1; i >= 0; i--) {
    const r = orden.get(i);
    if (r instanceof l.PDFRef && muertos.has(r)) orden.remove(i);
  }
  if (campos instanceof l.PDFArray && !campos.size()) d.catalog.delete(N("AcroForm"));
}
function marcadores(l, d, sePerdio, tieneDestino) {
  const N = l.PDFName.of, raiz = d.catalog.lookup(N("Outlines")), vistos = /* @__PURE__ */ new Set();
  const poda = (padre) => {
    const van = [];
    for (let r = padre.get(N("First")); r instanceof l.PDFRef && !vistos.has(r); ) {
      vistos.add(r);
      const o = d.context.lookup(r);
      if (!(o instanceof l.PDFDict)) break;
      const sigue = o.get(N("Next")), tenia = o.has(N("First")), mal = sePerdio(o), hijos = tenia ? poda(o) : 0;
      o.delete(N("SE"));
      if (mal) {
        o.delete(N("Dest"));
        o.delete(N("A"));
      }
      if (hijos || !mal && (!tenia || tieneDestino(o))) van.push([r, o]);
      r = sigue;
    }
    const pon = (o, k, v) => v ? o.set(N(k), v) : o.delete(N(k));
    van.forEach(([, o], i) => {
      pon(o, "Prev", van[i - 1]?.[0]);
      pon(o, "Next", van[i + 1]?.[0]);
    });
    pon(padre, "First", van[0]?.[0]);
    pon(padre, "Last", van[van.length - 1]?.[0]);
    const c = padre.lookup(N("Count")), cerrado = c instanceof l.PDFNumber && c.asNumber() < 0;
    if (!van.length) padre.delete(N("Count"));
    else padre.set(N("Count"), l.PDFNumber.of(cerrado ? -van.length : van.reduce((s, [, o]) => {
      const k = o.lookup(N("Count"));
      return s + 1 + (k instanceof l.PDFNumber ? Math.max(0, k.asNumber()) : 0);
    }, 0)));
    return van.length;
  };
  if (raiz instanceof l.PDFDict && !poda(raiz)) d.catalog.delete(N("Outlines"));
}
async function armarPdf(f, paginas, total) {
  const l = await cargarPdfLib(), d = await abrirTodo(f), c = d.context, N = l.PDFName.of, todas = d.getPages(), antes = todas.length;
  if (!paginas.length) fallar("sin_paginas");
  if (antes !== total) fallar("pdf_ilegible");
  if (paginas.some((p) => !Number.isInteger(p.n) || p.n < 1 || p.n > antes || (p.giro ?? 0) % 90) || new Set(paginas.map((p) => p.n)).size !== paginas.length) fallar("rango_malo");
  for (const { node } of todas) for (const k of DE_ARRIBA) {
    const v = node.getInheritableAttribute(N(k));
    if (v && !node.has(N(k))) node.set(N(k), v);
  }
  const dest = destinos(l, d, todas), quedan = new Set(paginas.map((p) => todas[p.n - 1].ref)), idas = todas.filter((p) => !quedan.has(p.ref)), fuera = new Set(idas.map((p) => p.ref)), muertos = new Set(fuera);
  const perdido = (r) => !!r && fuera.has(r), anotaciones = (p) => {
    const a = p.lookup(N("Annots"));
    return a instanceof l.PDFArray ? a : null;
  };
  for (const [, o] of c.enumerateIndirectObjects()) if (o instanceof l.PDFDict && (o.has(N("Dest")) || o.has(N("A")))) dest.de(o);
  dest.pares.forEach(([, v]) => dest.lleva(v));
  const abre = d.catalog.get(N("OpenAction"));
  if (abre) {
    const o = c.lookup(abre), r = o instanceof l.PDFDict ? String(o.lookup(N("S"))) === "/GoTo" ? dest.lleva(o) : void 0 : dest.lleva(abre);
    if (perdido(r)) d.catalog.delete(N("OpenAction"));
  }
  if (fuera.size) {
    for (const p of idas) for (const r of anotaciones(p.node)?.asArray() ?? []) if (r instanceof l.PDFRef) muertos.add(r);
    const suyas = new Set(idas.flatMap((p) => dibujos(l, p.node.lookup(N("Resources"))).map(([, , r]) => r)));
    for (const { n } of paginas) {
      const p = todas[n - 1].node, a = anotaciones(p);
      if (a) for (let i = a.size() - 1; i >= 0; i--) {
        const r = a.get(i), o = c.lookup(r);
        if (o instanceof l.PDFDict && perdido(dest.de(o))) a.remove(i);
        else if (r instanceof l.PDFRef) muertos.delete(r);
      }
      for (const k of ["B", "StructParents"]) p.delete(N(k));
      const res = p.lookup(N("Resources")), comunes = dibujos(l, res).filter(([, , r]) => suyas.has(r));
      const usa = comunes.length ? menciona(l, d, p) : null, sobran = usa ? comunes.filter(([, k]) => !usa.has(k)) : [];
      if (sobran.length) {
        const nuevo = res.clone(c);
        for (const k of DIBUJOS) {
          const de = nuevo.lookup(N(k));
          if (de instanceof l.PDFDict) {
            const x = de.clone(c);
            sobran.forEach(([cl, nom2]) => {
              if (cl === k) {
                for (const [q] of x.entries()) if (q.decodeText() === nom2) x.delete(q);
              }
            });
            nuevo.set(N(k), x);
          }
        }
        p.set(N("Resources"), nuevo);
      }
    }
    for (const k of ["StructTreeRoot", "MarkInfo", "Threads"]) d.catalog.delete(N(k));
    marcadores(l, d, (o) => perdido(dest.de(o)), (o) => !!dest.de(o) || o.has(N("A")));
    if (dest.pares.some(([, v]) => perdido(dest.lleva(v)))) {
      const ns = c.obj([]);
      for (const [k, v] of dest.pares) if (!perdido(dest.lleva(v))) {
        ns.push(k);
        ns.push(v);
      }
      const x = c.obj({});
      x.set(N("Names"), ns);
      dest.arbol.set(N("Dests"), x);
    }
    if (dest.viejos instanceof l.PDFDict) {
      for (const [k, v] of dest.viejos.entries()) if (perdido(dest.lleva(v))) dest.viejos.delete(k);
    }
  }
  formulario(l, d, muertos);
  d.catalog.delete(N("PageLabels"));
  const raiz = d.catalog.Pages(), raizRef = d.catalog.get(N("Pages")), se\u00F1a = senas(l, d), hojas = c.obj([]), puestas = /* @__PURE__ */ new Set(), esperadas = [];
  for (const { n, giro = 0 } of paginas) {
    let { ref, node } = todas[n - 1];
    if (puestas.has(ref)) {
      node = node.clone(c);
      ref = c.register(node);
    }
    puestas.add(ref);
    if (giro) {
      const g2 = node.lookup(N("Rotate"));
      node.set(N("Rotate"), l.PDFNumber.of(derecho((g2 instanceof l.PDFNumber ? g2.asNumber() : 0) + giro)));
    }
    node.set(N("Parent"), raizRef);
    hojas.push(ref);
    esperadas.push(se\u00F1a(node));
  }
  for (const k of DE_ARRIBA) raiz.delete(N(k));
  raiz.set(N("Kids"), hojas);
  raiz.set(N("Count"), l.PDFNumber.of(paginas.length));
  barrer(l, d, muertos);
  return { blob: await guardarPdf(d), senas: esperadas, antes };
}
async function estanTodas(salida, esperadas) {
  try {
    const l = await cargarPdfLib(), d = await abrir(salida), ps = d.getPages(), se\u00F1a = senas(l, d);
    if (ps.length !== esperadas.length || ps.some((p, i) => se\u00F1a(p.node) !== esperadas[i])) return false;
    return d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof l.PDFDict && String(o.get(l.PDFName.of("Type"))) === "/Page").length === ps.length;
  } catch {
    return false;
  }
}

// contenido/motores/paginas-de-pdf/elegir.ts
function leerPaginas(s, total) {
  const van = /* @__PURE__ */ new Set();
  let malo = false;
  for (const x of s.toLowerCase().replace(/\b(?:p[aá]g(?:ina)?s?\b\.?|pages?\b|del?\b|from\b|las?\b)/g, " ").replace(/\s*(?:[-–—−]|\b(?:al?|to|hasta|through)\b)\s*/g, "-").replace(/\b(?:y|and)\b|&/g, ",").split(/[,;\s]+/).filter(Boolean)) {
    const m = x.match(/^(\d+)(?:(-)(\d+)?)?$/), a = m ? Number(m[1]) : 0, b = !m ? 0 : m[2] ? m[3] ? Number(m[3]) : total : a, [de, hasta] = a <= b ? [a, b] : [b, a];
    if (!m || de < 1 || hasta > total) {
      malo = true;
      continue;
    }
    for (let i = de; i <= hasta; i++) van.add(i);
  }
  return { paginas: [...van].sort((a, b) => a - b), malo };
}
function escribirPaginas(l) {
  const r = [];
  for (let i = 0; i < l.length; ) {
    let k = i;
    while (l[k + 1] === l[k] + 1) k++;
    r.push(k === i ? `${l[i]}` : k === i + 1 ? `${l[i]}, ${l[k]}` : `${l[i]}-${l[k]}`);
    i = k + 1;
  }
  return r.join(", ");
}
var TINTA = 48;
var JUNTOS = 14;
var CUADRO = 6;
var BLOQUE = 48;
var ORILLA = 0.02;
function estaVacia({ data, width: w, height: h }) {
  const x0 = Math.round(w * ORILLA), y0 = Math.round(h * ORILLA), W = w - 2 * x0, H = h - 2 * y0;
  if (W < CUADRO || H < CUADRO) return false;
  const v = new Uint8Array(W * H);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const k = ((y + y0) * w + x + x0) * 4;
    v[i] = Math.min(data[k], data[k + 1], data[k + 2]);
  }
  const bw = Math.ceil(W / BLOQUE), bh = Math.ceil(H / BLOQUE), papel = new Uint8Array(bw * bh);
  for (let b = 0; b < papel.length; b++) {
    const cuenta = new Uint32Array(256), bx = b % bw * BLOQUE, by = Math.floor(b / bw) * BLOQUE;
    let n = 0, s = 0, t = 0;
    for (let y = by; y < Math.min(H, by + BLOQUE); y++) for (let x = bx; x < Math.min(W, bx + BLOQUE); x++) {
      cuenta[v[y * W + x]]++;
      n++;
    }
    while (t < 255 && (s += cuenta[t]) * 2 < n) t++;
    papel[b] = t;
  }
  if (Math.max(...papel) - Math.min(...papel) > 90 || Math.min(...papel) < 130) return false;
  const cw = Math.ceil(W / CUADRO), ch = Math.ceil(H / CUADRO), tinta = new Uint16Array(cw * ch);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (Math.abs(v[i] - papel[Math.floor(y / BLOQUE) * bw + Math.floor(x / BLOQUE)]) > TINTA) tinta[Math.floor(y / CUADRO) * cw + Math.floor(x / CUADRO)]++;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const de = (a, b) => a < cw && b < ch ? tinta[b * cw + a] : 0;
    if (de(x, y) + de(x + 1, y) + de(x, y + 1) + de(x + 1, y + 1) >= JUNTOS) return false;
  }
  return true;
}
function estaLimpia({ data }) {
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (Math.min(data[i], data[i + 1], data[i + 2]) < 247 && ++n > 2) return false;
  return true;
}
var IMAGEN = [83, 90];
async function buscarVacias(f, total, alMirar = () => void 0, vigente = () => true) {
  const r = [], { doc } = await abrirPdf(f);
  for (let n = 1; n <= total && vigente(); n++) {
    alMirar(n);
    try {
      const p = await doc.getPage(n), v = p.getViewport({ scale: 1 });
      if ((await p.getAnnotations()).some((a) => a.subtype === "Widget")) continue;
      const vacia = await enLienzo(f, n, { escala: Math.min(0.82, Math.sqrt(4e6 / (v.width * v.height))), vigente }, async (c) => {
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height);
        if (!estaVacia(d)) return false;
        const { fnArray } = await p.getOperatorList();
        return fnArray.some((x) => x >= IMAGEN[0] && x <= IMAGEN[1]) || estaLimpia(d);
      });
      if (vacia) r.push(n);
    } catch {
    }
  }
  return r;
}

// contenido/motores/paginas-de-pdf/motor.ts
async function traeClave(f) {
  const T = 4e6;
  for (let i = 0; i < f.size; i += T) if (/\/Encrypt\b/.test(new TextDecoder("latin1").decode(await f.slice(i, i + T + 16).arrayBuffer()))) return true;
  return false;
}
var motor = {
  precargar: async () => {
    await Promise.all([cargarPdfLib(), precargarPdfjs()]);
  },
  soltar: soltarPdfs,
  mirar: async (f) => {
    const r = await sinLanzar(async () => {
      const paginas = await medidas(f);
      if (await traeClave(f)) await abrir(f);
      return { paginas, firmado: await traeFirma(f) };
    }, "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (f, extra) => sinLanzar(async () => {
    const o = extra?.opciones;
    if (!o?.paginas) return fallar("sin_paginas");
    const { doc } = await abrirPdf(f), { blob, senas: senas2, antes } = await armarPdf(f, o.paginas, doc.numPages);
    return { salida: blob, nombre: nom(f, `${o.fin ?? "-nuevo"}.pdf`), senas: senas2, antes, ahora: senas2.length, pesaba: f.size };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: "application/pdf" }),
  // Con pdf-lib, que cada página sea la que debe; con pdf.js, que otro programa también lo abra y dibuje la primera.
  comprobar: async (salida, h) => {
    if (!await estanTodas(salida, h.senas)) return { completa: false, miniatura: null };
    try {
      const { doc } = await abrirPdf(salida), r = doc.numPages === h.ahora ? await dibujar(salida, 1, { ancho: 360, calidad: 0.85 }) : null;
      return { completa: !!r, miniatura: r && URL.createObjectURL(r.blob) };
    } catch {
      return { completa: false, miniatura: null };
    } finally {
      soltarPdf(salida);
    }
  }
};
export {
  buscarVacias,
  escribirPaginas,
  estaVacia,
  leerPaginas,
  motor
};
