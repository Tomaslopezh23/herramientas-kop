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
var conExtension = (nombre, ext, otro = "archivo") => (nombre.replace(/\.[^.\\/]+$/, "") || otro) + "." + ext;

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

// src/lib/kop/editar-pdf/editar.ts
async function unirPdf(files, avance) {
  const { PDFDocument, PDFName, PDFDict, PDFArray } = await cargarPdfLib();
  const r = await PDFDocument.create({ updateMetadata: false });
  let i = 0;
  for (const f of files) {
    const d = await abrir(f);
    for (const p of await r.copyPages(d, d.getPageIndices())) {
      const a = p.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
      if (a) for (let k = a.size() - 1; k >= 0; k--) {
        const n = a.lookup(k);
        if (!(n instanceof PDFDict) || n.lookup(PDFName.of("Subtype")) !== PDFName.of("Link")) continue;
        const ac = n.lookup(PDFName.of("A"));
        if (n.has(PDFName.of("Dest")) || !(ac instanceof PDFDict) || ac.lookup(PDFName.of("S")) !== PDFName.of("URI")) a.remove(k);
      }
      r.addPage(p);
    }
    avance?.(++i / files.length);
  }
  return guardarPdf(r);
}
async function girarPdf(f, giros) {
  const { degrees } = await cargarPdfLib(), d = await abrir(f);
  d.getPages().forEach((p, i) => {
    const g2 = giros[i + 1] ?? giros.todas ?? 0;
    if (g2) p.setRotation(degrees(((p.getRotation().angle + g2) % 360 + 360) % 360));
  });
  return guardarPdf(d);
}
var LETRA = 11;
var MARGEN = 28;
var numeroDe = (pagina, paginas, { desdePagina = 1, desdeNumero = 1, descendente = false }) => pagina < desdePagina || pagina > paginas ? null : descendente ? desdeNumero + paginas - pagina : desdeNumero + pagina - desdePagina;
async function numerarPdf(f, o = {}) {
  const { posicion = "abajo-centro", tam = LETRA, margen = MARGEN } = o;
  const { StandardFonts, degrees, rgb } = await cargarPdfLib(), d = await abrir(f);
  const fu = await d.embedFont(StandardFonts.Helvetica), ps = d.getPages(), [v, h] = posicion.split("-");
  ps.forEach((p, i) => {
    const k = numeroDe(i + 1, ps.length, o);
    if (k === null) return;
    const t = String(k), tw = fu.widthOfTextAtSize(t, tam);
    const g2 = (p.getRotation().angle % 360 + 360) % 360, c = p.getCropBox(), W = g2 % 180 ? c.height : c.width, H = g2 % 180 ? c.width : c.height;
    const vx = h === "izquierda" ? margen : h === "derecha" ? W - margen - tw : (W - tw) / 2, vy = v === "abajo" ? margen : H - margen - tam * 0.72;
    const [x, y] = { 0: [vx, vy], 90: [c.width - vy, vx], 180: [c.width - vx, c.height - vy], 270: [vy, c.height - vx] }[g2] ?? [vx, vy];
    p.drawText(t, { x: c.x + x, y: c.y + y, size: tam, font: fu, color: rgb(0.1, 0.1, 0.1), rotate: degrees(g2) });
  });
  return guardarPdf(d);
}

// src/lib/kop/editar-pdf/motor.ts
var paginasDe = async (f) => (await abrir(f)).getPageCount();
var motorDe = (accion) => ({
  precargar: async () => {
    await cargarPdfLib();
    if (accion !== "unir") await precargarPdfjs();
  },
  soltar: soltarPdfs,
  mirar: async (archivo) => {
    const r = await sinLanzar(async () => {
      const n = await paginasDe(archivo);
      return { paginas: accion === "unir" ? Array.from({ length: n }, () => ({ ancho: 0, alto: 0 })) : await medidas(archivo) };
    }, "pdf_ilegible");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? {}, todos = extra?.archivos ?? [archivo];
    let paginas = 0;
    for (const f of todos) paginas += await paginasDe(f);
    const blob = accion === "unir" ? await unirPdf(todos, extra?.avance) : accion === "girar" ? await girarPdf(archivo, o.giros ?? {}) : await numerarPdf(archivo, o.numeracion);
    return { blob, nombre: conExtension(archivo.name, "pdf", "documento").replace(/\.pdf$/, (o.sufijo ? "-" + o.sufijo : "") + ".pdf"), paginas, ver: accion !== "unir" };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir el PDF que salió: tiene que traer todas las páginas.
  comprobar: async (salida, h) => {
    const completa = await tienePaginas(salida, h.paginas);
    const m = completa && h.ver ? await dibujar(salida, 1, { ancho: 360, calidad: 0.82 }).catch(() => null) : null;
    soltarPdf(salida);
    return { completa, miniatura: m ? URL.createObjectURL(m.blob) : null };
  }
});
var motor = motorDe("unir");
export {
  motor,
  motorDe
};
