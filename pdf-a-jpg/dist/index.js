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
var conExtension = (nombre, ext, otro = "archivo") => (nombre.replace(/\.[^.\\/]+$/, "") || otro) + "." + ext;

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
var dibujar = (f, n, o) => enLienzo(f, n, o, async (c) => ({ blob: await aBlob(c, "image/jpeg", o.calidad ?? 0.9), w: c.width, h: c.height }));

// src/lib/kop/pdf-a-jpg/motor.ts
var PPP = 200;
var motor = {
  precargar: precargarPdfjs,
  soltar: soltarPdfs,
  mirar: async (archivo) => {
    const r = await sinLanzar(() => medidas(archivo), "pdf_ilegible");
    return r.ok ? { ok: true, visto: { paginas: r.interno } } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const n = extra?.opciones.pagina ?? 1, { doc } = await abrirPdf(archivo);
    const r = await dibujar(archivo, n, { escala: PPP / 72, calidad: 0.9 });
    const cifras = String(n).padStart(String(doc.numPages).length, "0");
    return { ...r, nombre: conExtension(archivo.name, "jpg", "pdf").replace(/\.jpg$/, `-${cifras}.jpg`) };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "image/jpeg" }),
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  }
};
export {
  PPP,
  motor
};
