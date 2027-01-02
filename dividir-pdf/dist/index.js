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
async function tienePaginas(salida, n) {
  try {
    return (await abrir(salida)).getPageCount() === n;
  } catch (e_) {
    apuntar(e_);
    return false;
  }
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

// src/lib/kop/dividir-pdf/dividir.ts
async function sinEnlacesInternos(d) {
  const { PDFName, PDFDict, PDFArray } = await cargarPdfLib(), N = (s) => PDFName.of(s);
  for (const p of d.getPages()) {
    for (const k of ["B", "AA"]) p.node.delete(N(k));
    const an = p.node.lookup(N("Annots"));
    if (!(an instanceof PDFArray)) continue;
    for (let i = an.size() - 1; i >= 0; i--) {
      const o = an.lookup(i);
      if (!(o instanceof PDFDict)) continue;
      const ac = o.lookup(N("A"));
      if (o.has(N("Dest")) || ac instanceof PDFDict && String(ac.lookup(N("S"))) === "/GoTo") an.remove(i);
      else for (const k of ["P", "Parent", "Popup"]) o.delete(N(k));
    }
  }
}
async function trozo(d, idx) {
  const { PDFDocument } = await cargarPdfLib(), n = await PDFDocument.create({ updateMetadata: false });
  (await n.copyPages(d, idx)).forEach((p) => n.addPage(p));
  return guardarPdf(n);
}
var dos = (n, t) => String(n).padStart(Math.max(2, String(t).length), "0");
var desde = (i, n) => Array.from({ length: n }, (_, k) => i + k);
function leerRangos(s, total) {
  const g2 = String(s).split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^(\d+)?\s*(?:([-–—a])\s*(\d+)?)?$/i);
    if (!m || !m[1] && !m[3]) return fallar("rango_malo");
    const a = m[1] ? +m[1] : 1, b = m[2] ? m[3] ? +m[3] : total : a;
    return a < 1 || b > total || a > b ? fallar("rango_malo") : desde(a - 1, b - a + 1);
  });
  return g2.length ? g2 : fallar("rango_malo");
}
var cadaTantas = (total, cada) => Array.from({ length: Math.ceil(total / cada) }, (_, i) => desde(i * cada, Math.min(cada, total - i * cada)));
var ultimo = null;
var abierto = (f) => {
  if (ultimo?.f !== f) {
    const d = abrir(f).then(async (x) => {
      await sinEnlacesInternos(x);
      return x;
    });
    ultimo = { f, d };
    d.catch(() => {
      ultimo = null;
    });
  }
  return ultimo.d;
};
var soltarDividir = () => {
  ultimo = null;
};
async function sacarPaginas(f, idx, i, n = 1) {
  const d = await abierto(f), t = d.getPageCount();
  if (!idx.length || idx.some((k) => k < 0 || k >= t)) fallar("rango_malo");
  return { blob: await trozo(d, idx), de: idx[0] + 1, a: idx[idx.length - 1] + 1, paginas: idx.length, nombre: nom(f, i === void 0 ? "-paginas.pdf" : `-parte-${dos(i + 1, n)}.pdf`) };
}
async function dividirPorPeso(f, max, avance) {
  if (!(max >= 5e4)) fallar("peso_muy_bajo");
  const d = await abierto(f), t = d.getPageCount();
  if (f.size <= max) return { partes: [{ blob: f, de: 1, a: t, paginas: t, nombre: f.name }], total: t, yaCumplia: true };
  const r = [];
  let i = 0, por = Math.max(1, Math.floor(t * max / f.size));
  while (i < t) {
    const quedan = t - i;
    let lo = 0, hi = quedan + 1, ok = null, k = Math.min(quedan, por);
    while (hi - lo > 1) {
      const b = await trozo(d, desde(i, k));
      if (b.size <= max) {
        lo = k;
        ok = b;
      } else hi = k;
      if (hi - lo > 1) k = ok && hi === quedan + 1 ? Math.min(quedan, Math.max(lo + 1, Math.floor(lo * max * 0.97 / ok.size))) : lo + hi >> 1;
    }
    const pasa = !lo;
    if (pasa) {
      ok = await trozo(d, [i]);
      lo = 1;
    }
    r.push({ blob: ok, de: i + 1, a: i + lo, paginas: lo, nombre: "", ...pasa ? { pasa } : {} });
    por = lo;
    i += lo;
    avance?.(i / t);
  }
  r.forEach((p, k) => {
    p.nombre = nom(f, `-parte-${dos(k + 1, r.length)}.pdf`);
  });
  return { partes: r, total: t };
}

// src/lib/kop/dividir-pdf/motor.ts
var comun = {
  precargar: async () => {
    await Promise.all([cargarPdfLib(), precargarPdfjs()]);
  },
  soltar: () => {
    soltarPdfs();
    soltarDividir();
  },
  mirar: async (f) => {
    const r = await sinLanzar(async () => ({ paginas: await medidas(f), firmado: await traeFirma(f) }), "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  }
};
var porPaginas = {
  ...comun,
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones;
    if (o?.accion !== "paginas") return fallar("opcion_mala");
    const p = await sacarPaginas(archivo, o.paginas, o.i, o.n);
    return { partes: [p], total: p.paginas };
  }, "no_se_pudo"),
  armar: ({ partes: [p] }) => new File([p.blob], p.nombre, { type: "application/pdf" }),
  comprobar: async (salida, { partes: [p] }) => ({ completa: await tienePaginas(salida, p.paginas), miniatura: null })
};
var porPeso = {
  ...comun,
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones;
    return o?.accion === "peso" ? { ...await dividirPorPeso(archivo, o.max, extra?.avance), max: o.max } : fallar("opcion_mala");
  }, "no_se_pudo"),
  // Las partes suman las páginas del original, cada una abre, y ninguna pasa del límite. Con una hoja que se pasa, no hay sello.
  comprobar: async (_, h) => {
    let bien = h.partes.reduce((s, p) => s + p.paginas, 0) === h.total && h.partes.every((p) => !p.pasa && p.blob.size <= h.max);
    for (const p of h.partes) bien = bien && await tienePaginas(p.blob, p.paginas);
    return { completa: bien, miniatura: null };
  }
};
var motorDe = (accion) => accion === "peso" ? porPeso : porPaginas;
export {
  cadaTantas,
  leerRangos,
  motorDe,
  porPaginas,
  porPeso
};
