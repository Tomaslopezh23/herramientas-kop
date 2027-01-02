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

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");

// src/lib/kop/heic/convertir.ts
var CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});

// src/lib/kop/fotos.ts
var cx = (c, o) => {
  const x = c.getContext("2d", o);
  if (!x) throw new Fallo("imagen_grande");
  x.imageSmoothingQuality = "high";
  return x;
};
var nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;

// src/lib/kop/invertir-pdf/invertir.ts
var OSCURA = 0.45;
var puntos = (c) => cx(c, { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
function claridad(c) {
  const d = puntos(c), v = new Float32Array(Math.ceil(d.length / 12));
  for (let i = 0, k = 0; i < d.length; i += 12) v[k++] = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
  return v.sort()[v.length >> 1];
}
function subida(c) {
  const d = puntos(c), v = new Uint8Array(Math.ceil(d.length / 16));
  for (let i = 0, k = 0; i < d.length; i += 16) v[k++] = Math.max(d[i], d[i + 1], d[i + 2]);
  return Math.min(0.35, Math.round((v.sort()[v.length >> 1] / 255 + 0.01) * 100) / 100);
}
async function invertirPdf(f, paginas, aNegro = false) {
  if (!paginas.length) fallar("nada_que_invertir");
  const { PDFName, PDFArray, PDFDict, PDFRawStream } = await cargarPdfLib(), d = await abrir(f), P = d.getPages(), x = d.context, N = (s) => PDFName.of(s);
  const modo = (BM) => x.register(x.obj({ Type: "ExtGState", BM, ca: 1, CA: 1, SMask: "None" })), inv = modo("Difference"), sub = modo("ColorDodge");
  const trazo = (s) => x.register(PDFRawStream.of(x.obj({ Length: s.length }), new TextEncoder().encode(s)));
  for (const { i, sube = 0 } of paginas) {
    const p = P[i];
    if (!p) fallar("rango_malo");
    const b = p.getMediaBox(), n = p.node;
    n.normalize?.();
    const re = n.getInheritableAttribute(N("Resources")), rec = ((re && x.lookup(re, PDFDict)) ?? x.obj({})).clone(x), eg = rec.lookup(N("ExtGState")), g2 = eg instanceof PDFDict ? eg.clone(x) : x.obj({});
    g2.set(N("KopInv"), inv);
    g2.set(N("KopSube"), sub);
    rec.set(N("ExtGState"), g2);
    n.set(N("Resources"), rec);
    const caja = `${b.x} ${b.y} ${b.width} ${b.height} re f`, c = n.get(N("Contents")), k = c && x.lookup(c), l = PDFArray.withContext(x);
    l.push(trazo(`q 1 g ${caja} Q q
`));
    if (k instanceof PDFArray) k.asArray().forEach((o) => l.push(o));
    else if (c) l.push(c);
    l.push(trazo(`
Q q /KopInv gs 1 g ${caja} Q${sube > 0 ? ` q /KopSube gs ${sube} g ${caja} Q` : ""}
`));
    n.set(N("Contents"), l);
    n.set(N("Group"), x.obj({ Type: "Group", S: "Transparency", CS: "DeviceRGB", I: true }));
  }
  return { blob: await guardarPdf(d), paginas: P.length, invertidas: paginas.length, nombre: nom(f, aNegro ? "-fondo-negro.pdf" : "-fondo-blanco.pdf") };
}

// src/lib/kop/invertir-pdf/motor.ts
var mirarHoja = (f, n, vigente) => enLienzo(f, n, { ancho: 300, vigente }, (c) => ({ luz: claridad(c), sube: subida(c) }));
var motor = {
  precargar: async () => {
    await Promise.all([cargarPdfLib(), precargarPdfjs()]);
  },
  soltar: soltarPdfs,
  mirar: async (f) => {
    const r = await sinLanzar(async () => ({ paginas: await medidas(f), firmado: await traeFirma(f) }), "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra.opciones;
    const i = o.paginas[0]?.i ?? 0, r = await invertirPdf(archivo, o.paginas, o.aNegro), m = (await medidas(archivo))[i];
    return { ...r, aNegro: !!o.aNegro, una: i + 1, razon: m.alto / m.ancho };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Abre, tiene las mismas páginas, y una de las cambiadas de verdad quedó del otro color.
  comprobar: async (salida, h) => {
    if (!await tienePaginas(salida, h.paginas)) return { completa: false, miniatura: null };
    const luz = await mirarHoja(salida, h.una).catch(() => null);
    soltarPdf(salida);
    return { completa: !!luz && (h.aNegro ? luz.luz < 0.55 : luz.luz > 0.55), miniatura: null };
  }
};
export {
  OSCURA,
  mirarHoja,
  motor
};
