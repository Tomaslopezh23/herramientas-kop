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

// src/lib/kop/archivos.ts
function rellenar(texto, vars) {
  let t = texto;
  for (const [k, v] of Object.entries(vars)) {
    const llave = `{${k}}`;
    t = t.includes(llave) ? t.split(llave).join(String(v)) : t.replace(k, () => String(v));
  }
  return t;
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

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");

// src/lib/kop/heic/convertir.ts
var CRC = Array.from({ length: 256 }, (_, n2) => {
  let c = n2;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});

// src/lib/kop/fotos.ts
var limpiaNombre = (s) => s.replace(/[\\/:*?"<>|#&]/g, "").trim();
var FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// src/lib/kop/pdf/pdf-lib.ts
var cargarPdfLib = () => import("pdf-lib");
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
async function medidas(f) {
  const { doc } = await abrirPdf(f), r = [];
  for (let n2 = 1; n2 <= doc.numPages; n2++) {
    const p = await doc.getPage(n2), v = p.getViewport({ scale: 1 });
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
var enLienzo = (f, n2, o, usar) => enFila(async () => {
  if (o.vigente && !o.vigente()) return null;
  const { doc } = await abrirPdf(f), p = await doc.getPage(n2);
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

// contenido/motores/codigos-en-hoja/barras.ts
var L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
var R = L.map((s) => [...s].map((c) => c === "0" ? "1" : "0").join(""));
var G = R.map((s) => [...s].reverse().join(""));
var PRIMERO = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
var C128 = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split(" ");
var FIN = "2331112";
var EN_B = 100;
var EN_C = 99;
var INICIO_B = 104;
var INICIO_C = 105;
function control(sin) {
  let s = 0;
  for (let i = 0; i < sin.length; i++) s += Number(sin[sin.length - 1 - i]) * (i % 2 ? 1 : 3);
  return (10 - s % 10) % 10;
}
var cuadra = (todo) => control(todo.slice(0, -1)) === Number(todo.at(-1));
function valores128(t) {
  const n2 = t.length, B = new Array(n2 + 1).fill(0), C = new Array(n2 + 1).fill(0), dos = (i2) => /^\d\d$/.test(t.slice(i2, i2 + 2));
  for (let i2 = n2 - 1; i2 >= 0; i2--) {
    const b = 1 + B[i2 + 1], c = dos(i2) ? 1 + C[i2 + 2] : Infinity;
    B[i2] = Math.min(b, c + 1);
    C[i2] = Math.min(c, b + 1);
  }
  let enC = C[0] < B[0], i = 0;
  const v = [enC ? INICIO_C : INICIO_B];
  while (i < n2) {
    const b = 1 + B[i + 1], c = dos(i) ? 1 + C[i + 2] : Infinity;
    if (enC && c > b + 1) {
      v.push(EN_B);
      enC = false;
    } else if (!enC && c + 1 < b) {
      v.push(EN_C);
      enC = true;
    }
    if (enC) {
      v.push(Number(t.slice(i, i + 2)));
      i += 2;
    } else {
      v.push(t.charCodeAt(i) - 32);
      i++;
    }
  }
  return v;
}
var aBits = (anchos) => [...anchos].map((a, i) => (i % 2 ? "0" : "1").repeat(Number(a))).join("");
function barrasDe(simbologia, valor) {
  if (simbologia === "code128") {
    const v = valores128(valor), suma = v.reduce((s, x, i) => s + x * (i || 1), 0) % 103;
    return { simbologia, bits: [...v, suma].map((x) => aBits(C128[x])).join("") + aBits(FIN), izquierda: 10, derecha: 10, largas: [], cifras: [] };
  }
  const d = [...valor].map(Number);
  if (simbologia === "ean8") {
    return {
      simbologia,
      bits: "101" + d.slice(0, 4).map((x) => L[x]).join("") + "01010" + d.slice(4).map((x) => R[x]).join("") + "101",
      izquierda: 7,
      derecha: 7,
      largas: [[0, 3], [32, 35], [64, 67]],
      cifras: d.map((x, i) => [String(x), (i < 4 ? 3 : 8) + i * 7 + 3.5])
    };
  }
  const upc = simbologia === "upca", t = upc ? [0, ...d] : d, modo = PRIMERO[t[0]];
  const bits = "101" + t.slice(1, 7).map((x, i) => (modo[i] === "L" ? L : G)[x]).join("") + "01010" + t.slice(7).map((x) => R[x]).join("") + "101", lugar2 = (i) => (i < 7 ? 3 : 8) + (i - 1) * 7 + 3.5;
  return upc ? { simbologia, bits, izquierda: 9, derecha: 9, largas: [[0, 10], [45, 50], [85, 95]], cifras: d.map((x, i) => [String(x), i === 0 ? -5 : i === 11 ? 100 : lugar2(i + 1)]) } : { simbologia, bits, izquierda: 11, derecha: 7, largas: [[0, 3], [45, 50], [92, 95]], cifras: t.map((x, i) => [String(x), i ? lugar2(i) : -6]) };
}
function leerFila(v) {
  let min = 255, max = 0;
  for (let i = 0; i < v.length; i++) {
    if (v[i] < min) min = v[i];
    if (v[i] > max) max = v[i];
  }
  if (max - min < 100 || v[0] < max - 60 || v[v.length - 1] < max - 60) return null;
  const medio = (min + max) / 2, b = [];
  for (let i = 1; i < v.length; i++) if (v[i - 1] > medio !== v[i] > medio) b.push(i - 0.5 + (v[i - 1] - medio) / (v[i - 1] - v[i]));
  const n2 = b.length - 1;
  if (n2 < 19) return null;
  const desde = b[0], hasta = b[n2], intenta = (modulos) => {
    const m = (hasta - desde) / modulos, w = [];
    for (let i = 0; i < n2; i++) {
      const x2 = (b[i + 1] - b[i]) / m, r = Math.round(x2);
      if (r < 1 || r > 4 || Math.abs(x2 - r) > 0.4) return null;
      w.push(r);
    }
    return w.reduce((s2, x2) => s2 + x2, 0) === modulos ? { m, w: w.join("") } : null;
  };
  const sale = (simbologia, valor, modulo) => ({ simbologia, valor, modulo, desde, hasta });
  if (n2 === 59 || n2 === 43) {
    const lado = n2 === 59 ? 6 : 4, x2 = intenta(11 + lado * 14), w = x2?.w;
    if (w && w.startsWith("111") && w.endsWith("111") && w.slice(3 + lado * 4, 8 + lado * 4) === "11111") {
      let modo = "", s2 = "";
      for (let k2 = 0; k2 < lado * 2; k2++) {
        const i = 3 + k2 * 4 + (k2 < lado ? 0 : 5), t = w.slice(i, i + 4), q = [...t].map((a, j) => (j % 2 === 0 === k2 >= lado ? "1" : "0").repeat(Number(a))).join("");
        let c = (k2 < lado ? L : R).indexOf(q);
        if (k2 < lado) {
          const g2 = G.indexOf(q);
          modo += c < 0 ? "G" : "L";
          if (c < 0) c = g2;
        }
        if (c < 0) return null;
        s2 += c;
      }
      if (lado === 4) return modo === "LLLL" && cuadra(s2) ? sale("ean8", s2, x2.m) : null;
      const p = PRIMERO.indexOf(modo);
      return p >= 0 && cuadra(p + s2) ? p ? sale("ean13", p + s2, x2.m) : sale("upca", s2, x2.m) : null;
    }
  }
  if ((n2 - 7) % 6) return null;
  const k = (n2 - 7) / 6, x = intenta(k * 11 + 13);
  if (!x || !x.w.endsWith(FIN)) return null;
  const u = Array.from({ length: k }, (_, i) => C128.indexOf(x.w.slice(i * 6, i * 6 + 6))), suma = u.pop();
  if (u.some((a) => a < 0) || u.reduce((s2, a, i) => s2 + a * (i || 1), 0) % 103 !== suma) return null;
  let enC = u[0] === INICIO_C, s = "";
  if (!enC && u[0] !== INICIO_B) return null;
  for (const a of u.slice(1)) {
    if (enC) {
      if (a === EN_B) enC = false;
      else if (a < 100) s += String(a).padStart(2, "0");
      else return null;
    } else if (a === EN_C) enC = true;
    else if (a < 95) s += String.fromCharCode(a + 32);
    else return null;
  }
  return sale("code128", s, x.m);
}

// contenido/motores/codigos-en-hoja/pieza.ts
var CM = 72 / 2.54;
var MM = CM / 10;
var SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
var letraDe = (t, px) => `${t.peso} ${px}px ${t.serif ? SERIF : FUENTE}`;
var RENGLON = 1.2;
var regla = null;
var medidor = () => regla ?? (regla = lienzo(1, 1).getContext("2d") ?? fallar("no_se_pudo"));
var signos = (s) => "Segmenter" in Intl ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment) : Array.from(s);
function partir(x, s, ancho) {
  const R2 = [];
  let l = "";
  for (const p of s.split(" ").filter(Boolean)) {
    const con = l ? `${l} ${p}` : p;
    if (x.measureText(con).width <= ancho) {
      l = con;
      continue;
    }
    if (l) R2.push(l);
    l = p;
    if (x.measureText(p).width > ancho) {
      l = "";
      for (const c of signos(p)) {
        if (l && x.measureText(l + c).width > ancho) {
          R2.push(l);
          l = "";
        }
        l += c;
      }
    }
  }
  if (l) R2.push(l);
  return R2;
}
function textoEn(s, caja, o) {
  const x = medidor(), w = caja[2] - 1;
  for (let tam = o.max; tam >= o.min - 1e-6; tam -= o.max > 20 ? 1 : 0.5) {
    x.font = letraDe(o, tam * 10);
    const lineas = partir(x, s, w * 10);
    if (lineas.length * tam * RENGLON <= caja[3] + 0.5) return { caja, tam, peso: o.peso, color: o.color, serif: o.serif, lineas };
  }
  return null;
}
var anchoDe = (s, t) => {
  const x = medidor();
  x.font = letraDe(t, t.tam * 10);
  return x.measureText(s).width / 10;
};
var NEGRO = "#111111";
var TOPE_BYTES = 1e3;
var CUADRITO = 0.5;
var bytesDe = (s) => new TextEncoder().encode(s);
var CABEN = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666, 711, 779, 857, 911, 997, 1059];
var ladoDe = (bytes) => {
  const v = CABEN.findIndex((n2) => bytes <= n2);
  return v < 0 ? Infinity : 21 + v * 4;
};
var bajarQr = () => import("qrcode-generator").then((m) => m.default);
var fabrica = null;
var cargarQr = async () => {
  fabrica ?? (fabrica = await bajarQr());
};
var hechos = /* @__PURE__ */ new Map();
function cuadrosDe(texto) {
  const ya = hechos.get(texto);
  if (ya) return ya;
  const qr = fabrica ?? fallar("carga"), b = bytesDe(texto);
  if (b.length > TOPE_BYTES) fallar("texto_largo");
  const hace = (nivel) => {
    const q2 = qr(0, nivel), antes = qr.stringToBytes;
    qr.stringToBytes = () => [...b];
    try {
      q2.addData(texto, "Byte");
      q2.make();
    } finally {
      qr.stringToBytes = antes;
    }
    return q2;
  };
  let q = hace("M");
  const n2 = q.getModuleCount(), tramos = [];
  for (const nivel of ["Q", "H"]) {
    const x = hace(nivel);
    if (x.getModuleCount() > n2) break;
    q = x;
  }
  for (let f = 0; f < n2; f++) for (let c = 0; c < n2; c++) {
    const d = c;
    while (c < n2 && q.isDark(f, c)) c++;
    if (c > d) tramos.push([f, d, c - d]);
  }
  const r = { n: n2, tramos };
  if (hechos.size > 600) hechos.clear();
  hechos.set(texto, r);
  return r;
}
function ponerQr(texto, x, y, lado) {
  const q = cuadrosDe(texto), modulos = q.n + 8, m = lado / modulos;
  return { zona: [x, y, lado, lado], modulo: m, modulos, negros: q.tramos.map(([f, c, k]) => [x + (4 + c) * m, y + (4 + f) * m, k * m, m]) };
}
var TAMANOS = [3, 5, 8];
var NOMBRE = { 3: [0.85, 9], 5: [1.1, 11.5], 8: [1.5, 16] };
var AIRE = 0.05 * CM;
var MINIMA = 5;
var tamanoPara = (bytes) => TAMANOS.find((cm) => cm * 10 / (ladoDe(bytes) + 8) >= CUADRITO) ?? null;
var medidaQr = (cm) => ({ w: cm * CM + 2 * AIRE, h: cm * CM + 2 * AIRE + NOMBRE[cm][0] * CM });
var nombreQr = (nombre, cm) => {
  const { w } = medidaQr(cm), [alto, letra] = NOMBRE[cm];
  return textoEn(nombre, [3, cm * CM + AIRE, w - 6, alto * CM - 2], { max: letra, min: MINIMA, peso: 600, color: NEGRO });
};
function piezaQr(dice2, nombre, cm) {
  return { ...medidaQr(cm), dice: dice2, simbologia: "qr", ...ponerQr(dice2, AIRE, AIRE, cm * CM), textos: [nombreQr(nombre, cm) ?? fallar("nombre_largo")], marcos: [] };
}
var BARRA = { normal: { fina: 0.33, alto: 22.85, alto8: 18.23, alto128: 15 }, pequeno: { fina: 0.264, alto: 18.28, alto8: 14.58, alto128: 12 } };
var ANGOSTO = 30 * MM;
function piezaBarras(simbologia, dice2, nombre, tamano) {
  const b = barrasDe(simbologia, dice2), m = BARRA[tamano], X = m.fina * MM, modulos = b.izquierda + b.bits.length + b.derecha, ancho = modulos * X;
  const alto = (simbologia === "code128" ? m.alto128 : simbologia === "ean8" ? m.alto8 : m.alto) * MM, w = Math.max(ancho + 2 * AIRE, ANGOSTO), x = (w - ancho) / 2, y = 2 * MM, x0 = x + b.izquierda * X, negros = [];
  for (let i = 0; i < b.bits.length; i++) {
    const d = i, larga = b.largas.some(([a, z]) => i >= a && i < z);
    while (b.bits[i] === "1") i++;
    if (i > d) negros.push([x0 + d * X, y, (i - d) * X, alto + (larga ? 5 * X : 0)]);
  }
  const abajo = y + alto, tam = 10.5 * X, altoCifras = tam * RENGLON, textos = [];
  if (b.cifras.length) textos.push({ caja: [x, abajo + 0.6 * X, ancho, altoCifras], tam, peso: 400, color: NEGRO, sueltas: b.cifras.map(([c, en]) => [c, (b.izquierda + en) * X]) });
  else textos.push(textoEn(dice2, [AIRE, abajo + X, w - 2 * AIRE, 11], { max: 9, min: MINIMA, peso: 400, color: NEGRO }) ?? fallar("codigo_largo"));
  let h = abajo + (b.cifras.length ? 0.6 * X + altoCifras : X + 11) + 1.5 * MM;
  if (nombre) {
    const t = textoEn(nombre, [3, h - 1 * MM, w - 6, 20], { max: 8, min: MINIMA, peso: 600, color: NEGRO }) ?? fallar("nombre_largo");
    textos.push(t);
    h += t.lineas.length * t.tam * RENGLON + 1 * MM;
  }
  return { w, h, dice: dice2, simbologia, zona: [x, y, ancho, alto], modulo: X, modulos, negros, textos, marcos: [] };
}
function enRecuadro(p, w, h) {
  const dx = (w - p.w) / 2, mueve = ([x, y, a, b]) => [x + dx, y, a, b];
  return { ...p, w, h, zona: mueve(p.zona), negros: p.negros.map(mueve), textos: p.textos.map((t) => ({ ...t, caja: mueve(t.caja) })) };
}
function piezaFotos(dice2, d, w, h) {
  const b = w * 0.035, ancho = w * 0.8, x = (w - ancho) / 2, hueco = h * 0.02, una = (s) => s.replace(/\s+/g, " ").trim();
  const bloque = (s, alto, letra, color, mas) => una(s) ? textoEn(una(s), [x, 0, ancho, h * alto], { max: w * letra, min: 6, color, ...mas }) ?? fallar("nombre_largo") : null;
  const T = [bloque(d.titulo, 0.16, 0.088, d.color, { peso: 700, serif: true }), bloque(d.nombres, 0.085, 0.06, NEGRO, { peso: 600, serif: true }), bloque(d.fecha, 0.05, 0.042, "#333333", { peso: 400 })], pie = bloque(d.instruccion, 0.12, 0.042, NEGRO, { peso: 400 });
  const de = (t) => t ? t.lineas.length * t.tam * RENGLON + hueco : 0, ocupan = T.reduce((s, t) => s + de(t), de(pie)), libre = h - 2 * (b + h * 0.035) - ocupan, lado = Math.min(w * 0.68, libre);
  if (lado / MM / (cuadrosDe(dice2).n + 8) < CUADRITO) fallar("codigo_denso");
  let y = (h - ocupan - lado) / 2;
  const pon = (t) => {
    const alto = t.lineas.length * t.tam * RENGLON;
    textos.push({ ...t, caja: [x, y, ancho, alto] });
    y += alto + hueco;
  }, textos = [];
  for (const t of T) if (t) pon(t);
  const q = ponerQr(dice2, (w - lado) / 2, y, lado);
  y += lado + (pie ? hueco : 0);
  if (pie) pon(pie);
  return { w, h, dice: dice2, simbologia: "qr", ...q, textos, marcos: [{ caja: [b, b, w - 2 * b, h - 2 * b], grueso: w * 6e-3, color: d.color }, { caja: [b * 1.45, b * 1.45, w - 2.9 * b, h - 2.9 * b], grueso: w * 2e-3, color: d.color }] };
}

// contenido/motores/codigos-en-hoja/pintar.ts
var BASE = 0.9;
var alReves = (s) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(s);
function pintarTexto(x, t, ox, oy, k) {
  const [cx, cy, w] = t.caja;
  x.fillStyle = t.color;
  x.font = letraDe(t, t.tam * k);
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  if (t.sueltas) for (const [c, en] of t.sueltas) x.fillText(c, ox + (cx + en) * k, oy + (cy + t.tam * BASE) * k);
  else t.lineas.forEach((l, i) => {
    x.direction = alReves(l) ? "rtl" : "ltr";
    x.fillText(l, ox + (cx + w / 2) * k, oy + (cy + t.tam * (BASE + i * RENGLON)) * k);
  });
}
function pintarPieza(x, p, ox, oy, k, { nitido = true, letras } = {}) {
  for (const t of p.textos) if (letras) letras(t);
  else pintarTexto(x, t, ox, oy, k);
  for (const m of p.marcos) {
    x.strokeStyle = m.color;
    x.lineWidth = Math.max(0.5, m.grueso * k);
    x.strokeRect(ox + m.caja[0] * k, oy + m.caja[1] * k, m.caja[2] * k, m.caja[3] * k);
  }
  const r = nitido ? Math.round : (v) => v;
  x.fillStyle = "#000";
  x.beginPath();
  for (const [a, b, w, h] of p.negros) {
    const x0 = r(ox + a * k), y0 = r(oy + b * k);
    x.rect(x0, y0, r(ox + (a + w) * k) - x0, r(oy + (b + h) * k) - y0);
  }
  x.fill();
}
async function enPng(p, ancho) {
  const m = Math.max(3, Math.round(ancho / p.w * p.modulo)), k = m / p.modulo, c = lienzo(Math.round(p.w * k), Math.round(p.h * k));
  try {
    const x = c.getContext("2d") ?? fallar("no_se_pudo");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    pintarPieza(x, p, Math.round(p.zona[0] * k) - p.zona[0] * k, Math.round(p.zona[1] * k) - p.zona[1] * k, k);
    return await aBlob(c, "image/png");
  } finally {
    soltarLienzo(c);
  }
}
var xml = (s) => s.replace(/[\u0000-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var n = (v) => String(Math.round(v * 1e3) / 1e3);
function enSvg(p) {
  const letra = (t, s, x, y) => `<text x="${n(x)}" y="${n(y)}" font-size="${n(t.tam)}" font-weight="${t.peso}" fill="${t.color}" xml:space="preserve">${xml(s)}</text>`;
  const textos = p.textos.flatMap((t) => t.sueltas ? t.sueltas.map(([c, en]) => letra(t, c, t.caja[0] + en, t.caja[1] + t.tam * BASE)) : t.lineas.map((l, i) => letra(t, l, t.caja[0] + t.caja[2] / 2, t.caja[1] + t.tam * (BASE + i * RENGLON))));
  const d = p.negros.map(([a, b, w, h]) => `M${n(a)} ${n(b)}h${n(w)}v${n(h)}h${n(-w)}z`).join("");
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${n(p.w / MM)}mm" height="${n(p.h / MM)}mm" viewBox="0 0 ${n(p.w)} ${n(p.h)}"><path fill="#fff" d="M0 0h${n(p.w)}v${n(p.h)}H0z"/><g text-anchor="middle" font-family="${xml(FUENTE).replace(/&quot;/g, "'")}">${textos.join("")}</g><path fill="#000" d="${d}"/></svg>`], { type: "image/svg+xml" });
}

// contenido/motores/codigos-en-hoja/hoja.ts
var PAPELES = { carta: [612, 792], a4: [595.28, 841.89] };
var MARGEN = 1 * CM;
var REGLA = 16;
var espacio = (papel) => ({ w: PAPELES[papel][0] - 2 * MARGEN, h: PAPELES[papel][1] - 2 * MARGEN - REGLA });
var caben = (papel, w, h) => {
  const e = espacio(papel);
  return { columnas: Math.floor((e.w + 0.01) / w), filas: Math.floor((e.h + 0.01) / h) };
};
function planear(papel, w, h, distintos, copias, cartel = false) {
  const [W, H] = PAPELES[papel], c = cartel ? { columnas: 1, filas: 1 } : caben(papel, w, h), porHoja = c.columnas * c.filas;
  if (!porHoja) fallar("no_cabe");
  const puestos = Array.from({ length: distintos * (copias ?? porHoja) }, (_, i) => Math.floor(i / (copias ?? porHoja)));
  return { W, H, w, h, ...c, porHoja, cartel, puestos, hojas: Math.ceil(puestos.length / porHoja) };
}
function lugar(p, i) {
  const k = i % p.porHoja;
  return { hoja: Math.floor(i / p.porHoja), x: (p.W - p.w * p.columnas) / 2 + k % p.columnas * p.w, y: MARGEN + Math.floor(k / p.columnas) * p.h };
}
var reglaEn = (p, dice2) => {
  const t = { tam: 8, peso: 400, color: "#555555" }, x = MARGEN + 5 * CM + 7;
  return { ...t, caja: [x, p.H - MARGEN - 11, Math.min(p.W - MARGEN - x, anchoDe(dice2, t) + 2), 12], lineas: [dice2] };
};
var rayas = (p) => {
  const y = p.H - MARGEN - 5;
  return [[MARGEN, y, MARGEN + 5 * CM, y], ...Array.from({ length: 6 }, (_, k) => [MARGEN + k * CM, y - 3.5, MARGEN + k * CM, y + 3.5])];
};
function pintarHoja(x, p, hoja, pieza, k, regla2) {
  x.fillStyle = "#fff";
  x.fillRect(0, 0, p.W * k, p.H * k);
  for (let i = hoja * p.porHoja; i < Math.min(p.puestos.length, (hoja + 1) * p.porHoja); i++) {
    const l = lugar(p, i);
    pintarPieza(x, pieza(p.puestos[i]), l.x * k, l.y * k, k, { nitido: false });
    if (!p.cartel) {
      x.strokeStyle = "#b3b3b3";
      x.lineWidth = Math.max(0.6, 0.4 * k);
      x.strokeRect(l.x * k, l.y * k, p.w * k, p.h * k);
    }
  }
  if (p.cartel) return;
  x.strokeStyle = "#555";
  x.lineWidth = Math.max(0.6, 0.6 * k);
  x.beginPath();
  for (const [a, b, c, d] of rayas(p)) {
    x.moveTo(a * k, b * k);
    x.lineTo(c * k, d * k);
  }
  x.stroke();
  pintarTexto(x, reglaEn(p, regla2), 0, 0, k);
}
var PUNTOS = 300 / 72;
function lienzoDe(t) {
  const c = lienzo(Math.ceil(t.caja[2] * PUNTOS), Math.ceil((t.caja[3] + t.tam * 0.25) * PUNTOS)), x = c.getContext("2d", { willReadFrequently: true }) ?? fallar("no_se_pudo");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  pintarTexto(x, t, -t.caja[0] * PUNTOS, -t.caja[1] * PUNTOS, PUNTOS);
  return c;
}
var medidaLienzo = (c) => ({ w: c.width / PUNTOS, h: c.height / PUNTOS });
async function enPdf(p, pieza, regla2, avance) {
  const L2 = await cargarPdfLib(), d = await L2.PDFDocument.create({ updateMetadata: false }), color = (c) => L2.setStrokingRgbColor(parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255);
  const imagen2 = (t) => {
    const c = lienzoDe(t);
    try {
      const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height), n2 = c.width * c.height;
      let gris2 = true;
      for (let i = 0; i < n2 * 4 && gris2; i += 4) gris2 = Math.abs(data[i] - data[i + 1]) < 4 && Math.abs(data[i] - data[i + 2]) < 4;
      const b = new Uint8Array(gris2 ? n2 : n2 * 3);
      for (let i = 0, j = 0; i < n2 * 4; i += 4) {
        b[j++] = data[i];
        if (!gris2) {
          b[j++] = data[i + 1];
          b[j++] = data[i + 2];
        }
      }
      return { ref: d.context.register(d.context.flateStream(b, { Type: "XObject", Subtype: "Image", Width: c.width, Height: c.height, ColorSpace: gris2 ? "DeviceGray" : "DeviceRGB", BitsPerComponent: 8 })), ...medidaLienzo(c) };
    } finally {
      soltarLienzo(c);
    }
  };
  const laRegla = p.cartel ? null : reglaEn(p, regla2), imRegla = laRegla && imagen2(laRegla);
  let va = -1, z, ims = [];
  for (let hoja = 0; hoja < p.hojas; hoja++) {
    const pag = d.addPage([p.W, p.H]), y = (v) => p.H - v, ops = [], pon = (im, x, arriba) => ops.push(L2.pushGraphicsState(), L2.concatTransformationMatrix(im.w, 0, 0, im.h, x, y(arriba + im.h)), L2.drawObject(pag.node.newXObject("L", im.ref)), L2.popGraphicsState());
    const ultimo = Math.min(p.puestos.length, (hoja + 1) * p.porHoja);
    for (let i = hoja * p.porHoja; i < ultimo; i++) {
      if (p.puestos[i] !== va) {
        va = p.puestos[i];
        z = pieza(va);
        ims = z.textos.map(imagen2);
      }
      const l = lugar(p, i);
      z.textos.forEach((t, j) => pon(ims[j], l.x + t.caja[0], l.y + t.caja[1]));
      for (const m of z.marcos) ops.push(color(m.color), L2.setLineWidth(m.grueso), L2.rectangle(l.x + m.caja[0], y(l.y + m.caja[1] + m.caja[3]), m.caja[2], m.caja[3]), L2.stroke());
      ops.push(L2.setFillingGrayscaleColor(0), ...z.negros.map(([a, b, w, h]) => L2.rectangle(l.x + a, y(l.y + b + h), w, h)), L2.fill());
      if (!p.cartel) ops.push(L2.setStrokingGrayscaleColor(0.7), L2.setLineWidth(0.4), L2.rectangle(l.x, y(l.y + p.h), p.w, p.h), L2.stroke());
    }
    if (laRegla) {
      pon(imRegla, laRegla.caja[0], laRegla.caja[1]);
      ops.push(L2.setStrokingGrayscaleColor(0.33), L2.setLineWidth(0.6));
      for (const [a, b, c, e] of rayas(p)) ops.push(L2.moveTo(a, y(b)), L2.lineTo(c, y(e)));
      ops.push(L2.stroke());
    }
    pag.pushOperators(...ops);
    avance?.(ultimo / p.puestos.length);
    await new Promise((ok) => setTimeout(ok));
  }
  return guardarPdf(d);
}

// contenido/motores/codigos-en-hoja/comprobar.ts
var lector = null;
var cargarLector = async () => {
  lector ?? (lector = (await import("jsqr")).default);
};
function recorte(d, x, y, w, h) {
  const r = new ImageData(w, h);
  for (let f = 0; f < h; f++) {
    const de = ((y + f) * d.width + x) * 4;
    r.data.set(d.data.subarray(de, de + w * 4), f * w * 4);
  }
  return r;
}
function diceQr(d, texto, px) {
  const va = bytesDe(texto), bien = (i) => {
    const r = lector(i.data, i.width, i.height, { inversionAttempts: "dontInvert" });
    return !!r && r.binaryData.length === va.length && va.every((v, k) => v === r.binaryData[k]);
  };
  if (px < 7 && bien(d)) return true;
  const c = lienzo(d.width, d.height), x = c.getContext("2d");
  try {
    x.putImageData(d, 0, 0);
    return [...px < 7 ? [] : [5 / px, 1], 1.5, 0.75, 2, 1.25, 0.6, 3].some((e) => {
      const g2 = lienzo(Math.round(d.width * e), Math.round(d.height * e)), y = g2.getContext("2d", { willReadFrequently: true });
      try {
        y.imageSmoothingQuality = "high";
        y.drawImage(c, 0, 0, g2.width, g2.height);
        return bien(y.getImageData(0, 0, g2.width, g2.height));
      } finally {
        soltarLienzo(g2);
      }
    });
  } finally {
    soltarLienzo(c);
  }
}
function diceBarras(d, p, k) {
  const X = p.modulo * k, cero = p.simbologia === "ean13" && p.dice[0] === "0", va = cero ? p.dice.slice(1) : p.dice, que = cero ? "upca" : p.simbologia;
  return [0.05, 0.3, 0.5, 0.7, 0.95].every((a) => {
    const f = Math.min(d.height - 1, Math.floor(d.height * a)), v = Array.from({ length: d.width }, (_, i) => {
      const o = (f * d.width + i) * 4;
      return 0.299 * d.data[o] + 0.587 * d.data[o + 1] + 0.114 * d.data[o + 2];
    }), r = leerFila(v);
    return !!r && r.valor === va && r.simbologia === que && Math.abs(r.modulo / X - 1) < 0.02 && r.desde >= 7 * X - 1.5 && d.width - r.hasta >= 7 * X - 1.5;
  });
}
function dice(d, p, ox, oy, k) {
  const x = Math.max(0, Math.round(ox + p.zona[0] * k)), y = Math.max(0, Math.round(oy + p.zona[1] * k)), r = recorte(d, x, y, Math.min(d.width - x, Math.round(p.zona[2] * k)), Math.min(d.height - y, Math.round(p.zona[3] * k)));
  return p.simbologia === "qr" ? diceQr(r, p.dice, p.modulo * k) : diceBarras(r, p, k);
}
var gris = (d, o) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
function masDistinto(a, b) {
  let peor = 0;
  for (let y = 0; y + 4 <= a.height; y += 2) for (let x = 0; x + 4 <= a.width; x += 2) {
    let s = 0;
    for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) {
      const o = ((y + f) * a.width + x + c) * 4;
      s += gris(a.data, o) - gris(b.data, o);
    }
    peor = Math.max(peor, Math.abs(s) / 16);
  }
  return peor;
}
var DISTINTO = 57;
var CORRIDAS = [0, 0.5, -0.5, 1, -1].flatMap((a) => [0, 0.5, -0.5, 1, -1].map((b) => [a, b])).sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
function esperado(p, este, ox, oy, k, w, h, dx, dy) {
  const c = lienzo(w, h), x = c.getContext("2d", { willReadFrequently: true });
  try {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, w, h);
    x.imageSmoothingQuality = "high";
    pintarPieza(x, p, ox, oy, k, { nitido: false, letras: (t) => {
      if (t !== este) return;
      const l = lienzoDe(t), m = medidaLienzo(l);
      x.drawImage(l, ox + t.caja[0] * k + dx, oy + t.caja[1] * k + dy, m.w * k, m.h * k);
      soltarLienzo(l);
    } });
    return x.getImageData(0, 0, w, h);
  } finally {
    soltarLienzo(c);
  }
}
var ESCALA = 200 / 72;
async function revisarPdf(f, p, pieza, avance) {
  await cargarLector();
  const r = { bien: false, malos: [], leidos: 0, peor: 0 };
  try {
    const m = await medidas(f);
    if (m.length !== p.hojas || m.some((x) => Math.abs(x.ancho - p.W) > 0.5 || Math.abs(x.alto - p.H) > 0.5)) return r;
    for (let n2 = 0; n2 < p.hojas; n2++) {
      await enLienzo(f, n2 + 1, { escala: ESCALA }, async (c) => {
        const k = c.width / p.W, d = c.getContext("2d").getImageData(0, 0, c.width, c.height), ultimo = Math.min(p.puestos.length, (n2 + 1) * p.porHoja);
        for (let i = n2 * p.porHoja; i < ultimo; i++) {
          const q = pieza(p.puestos[i]), l = lugar(p, i), ox = l.x * k, oy = l.y * k;
          let cambia = 0;
          for (const t of q.textos) {
            const x = Math.max(0, Math.floor(ox + t.caja[0] * k)), y = Math.max(0, Math.floor(oy + t.caja[1] * k)), w = Math.min(d.width - x, Math.ceil(t.caja[2] * k)), h = Math.min(d.height - y, Math.ceil(t.caja[3] * k));
            const sale = recorte(d, x, y, w, h);
            let uno = 255;
            for (const [a, b] of CORRIDAS) if ((uno = Math.min(uno, masDistinto(sale, esperado(q, t, ox - x, oy - y, k, w, h, a, b)))) < DISTINTO / 2) break;
            cambia = Math.max(cambia, uno);
          }
          r.peor = Math.max(r.peor, cambia);
          if (dice(d, q, ox, oy, k) && cambia < DISTINTO) r.leidos++;
          else if (!r.malos.includes(p.puestos[i])) r.malos.push(p.puestos[i]);
          if (i % 8 === 7) {
            avance?.((i + 1) / p.puestos.length);
            await new Promise((ok) => setTimeout(ok));
          }
        }
        avance?.(ultimo / p.puestos.length);
      });
    }
    r.bien = !r.malos.length && r.leidos === p.puestos.length;
    return r;
  } finally {
    soltarPdf(f);
  }
}
async function diceImagen(b, p) {
  await cargarLector();
  const url = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(url), ancho = b.type === "image/png" ? p.simbologia === "qr" ? Math.min(img.naturalWidth, Math.ceil(p.w / p.modulo * 5)) : img.naturalWidth : Math.round(p.w * Math.max(4, Math.round(4 * p.modulo)) / p.modulo), k = ancho / p.w, c = lienzo(ancho, Math.round(p.h * k));
    try {
      const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      return dice(x.getImageData(0, 0, c.width, c.height), p, 0, 0, k);
    } finally {
      soltarLienzo(c);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

// contenido/motores/codigos-en-hoja/datos.ts
var TOPE2 = 500;
var visible = (s) => s.replace(/[\u200b\u200e\u200f\u2028-\u202e\u2060\u2066-\u2069\ufeff]/g, "").replace(/\u00a0/g, " ");
var entero = (s) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => x.length > 1 ? x : "");
var unaLinea = (s) => entero(s).replace(/\s+/g, " ").trim();
var CORREO = /^[^\s@/:,;]+@(?:[^\s@/:.,;]+\.)+[^\s@/:.,;]{2,}$/;
var SITIO = /^(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/iu;
var ESQUEMA = /(^|[\s,;|:])((?:https?:\/\/|www\.|mailto:|tel:|smsto:|sms:|geo:|[a-z][a-z\d+.-]*:\/\/)(?=\S))/i;
var pareceEnlace = (s) => {
  const t = visible(s).trim();
  return ESQUEMA.exec(t)?.index === 0 || SITIO.test(t) || CORREO.test(t);
};
function enlace(s) {
  const u = entero(visible(s)).trim();
  if (!u) fallar("vacio");
  if (CORREO.test(u)) return { dice: "mailto:" + u, completo: true };
  if (/^(mailto|tel|sms|smsto|geo):\S/i.test(u)) return { dice: u.replace(/\s+/g, /^mailto/i.test(u) ? "%20" : ""), completo: false };
  if (/^[htps]+:\/\//i.test(u) && !/^https?:/i.test(u) || /\s\S*:\/\//.test(u)) fallar("enlace_malo");
  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(u) && !/^(https?|javascript|data|file|blob):/i.test(u)) return { dice: u, completo: false };
  const con = /^https?:\/\//i.test(u), todo = con ? u : "https://" + u.replace(/^\/+/, "");
  let r;
  try {
    r = new URL(todo);
  } catch (e) {
    return fallar("enlace_malo", e);
  }
  const sitio = /^https?:\/\/(?:[^/?#]*@)?([^/?#:]*)/i.exec(todo)?.[1] ?? "";
  if (!/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(r.hostname) && !/^\d+(\.\d+){3}$/.test(sitio)) fallar("enlace_malo");
  if (!con && (/^[^/?#]*@/.test(u) || /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(r.hostname))) fallar("enlace_malo");
  return { dice: /^[\x21-\x7e]+$/.test(todo) ? todo : r.href, completo: !con };
}
function renglones(s) {
  const L2 = s.replace(/\r\n?/g, "\n").split("\n"), R2 = [];
  for (let i = 0; i < L2.length; i++) {
    const l = L2[i];
    let celdas = null, hasta = i + 1;
    const q = l.startsWith('"') ? 0 : l.search(/[\t;,] *"/);
    if (q >= 0) {
      const resto = L2.slice(i, i + 10).join("\n"), abre = resto.indexOf('"', q), m = /^"((?:[^"]|"")*)" *(?=[\t;,\n]|$)/.exec(resto.slice(abre));
      if (m) {
        const sep = q > 0 ? l[q] : resto[m[0].length] ?? "", c = [];
        let p = 0;
        for (; ; ) {
          const e = /^ *"((?:[^"]|"")*)" */.exec(resto.slice(p)), y = e && p + e[0].length;
          if (e && (y === resto.length || resto[y] === "\n" || resto[y] === sep)) {
            c.push(e[1].replace(/""/g, '"'));
            p = y;
          } else {
            let z = p;
            while (z < resto.length && resto[z] !== "\n" && resto[z] !== sep) z++;
            c.push(resto.slice(p, z));
            p = z;
          }
          if (resto[p] !== sep || sep === "\n") break;
          p++;
        }
        hasta = i + resto.slice(0, p).split("\n").length;
        celdas = c;
      }
    }
    if (!celdas && l.includes("	")) celdas = l.split("	");
    const crudo = visible(celdas ? celdas.join("	") : l);
    if (crudo.trim().replace(/[,;]/g, "")) R2.push({ desde: i, hasta, crudo, celdas: celdas && celdas.map((c) => visible(c).replace(/\s+/g, " ").trim()) });
    i = hasta - 1;
  }
  return R2;
}
var TITULOS = new Set("nombre nombres name names enlace enlaces link links liga ligas url urls local locales sede sedes sucursal sucursales mesa mesas store stores location locations table codigo codigos code codes texto text destino destination direccion web website pagina page sitio producto productos product products articulo item items referencia referencias ref sku ean upc gtin barcode barcodes barras numero number descripcion description etiqueta label qr ciudad city zona pais precio precios price cantidad telefono phone nota notas notes".split(" "));
var SUELTAS = /* @__PURE__ */ new Set(["de", "del", "la", "el", "los", "las", "the", "of", "to", "para", "a"]);
var esTitulo = (r) => {
  const c = (r.celdas ?? r.crudo.split(/[;,]/)).map((x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\d ]/g, " ").trim()).filter(Boolean);
  return c.length > 0 && c.length < 4 && c.every((x) => {
    const p = x.split(/ +/);
    return p.some((w) => TITULOS.has(w)) && p.every((w) => TITULOS.has(w) || SUELTAS.has(w));
  });
};
var sinCola = (s) => s.replace(/[\s,;|]+$/, "").replace(/\s+[-–—]$|\s*:$/, "").trim();
var sinPunta = (s) => s.replace(/^[\s,;|]+/, "").trim();
var otraColumna = (d) => {
  const m = /^([^,]+),(.+)$/.exec(d);
  if (!m || /maps|waze|^(?:https?:\/\/)?www\.[^./]+$/i.test(m[1])) return false;
  const cola2 = d.slice(d.lastIndexOf(",") + 1);
  return /\s/.test(m[2]) || (/[?#@]/.test(m[1]) ? /^\p{L}[^/=&?%@#.]*$/u : /^(?:[\p{L}\d][^/=&?%@#.]*|[\d.]+)$/u).test(cola2);
};
var conCola = (b) => {
  const m = /^([^\s;,]+)\s*[;,]\s*\S/.exec(b);
  return !!m && pareceEnlace(m[1]);
};
var WIFI = /^(?:(.+?)\s*[,;]\s*)?(WIFI:.+;;)$/i;
function partirEnlace(r) {
  const celdas = r.celdas && (r.celdas.length === 1 ? null : r.celdas), s = (r.celdas?.length === 1 ? r.celdas[0] : r.crudo).trim();
  if (celdas) {
    const c = celdas.filter(Boolean);
    if (c.length > 2) return { nombre: c[0], dato: c.slice(1).join(" \xB7 "), problema: "sobra_dato" };
    if (c.length === 1) return pareceEnlace(c[0]) || !celdas[0] ? { nombre: "", dato: c[0] } : { nombre: c[0], dato: "", problema: "falta_codigo" };
    const a = pareceEnlace(c[0]), b = pareceEnlace(c[1]), conA = a && /^[a-z]+:\/\//i.test(c[0]) && !(b && /^[a-z]+:\/\//i.test(c[1]));
    return conA || a && !b ? { nombre: c[1], dato: c[0] } : { nombre: c[0], dato: c[1] };
  }
  const w = WIFI.exec(s);
  if (w) return { nombre: w[1] ?? "", dato: w[2] };
  const e = ESQUEMA.exec(s), en = e ? e.index + e[1].length : -1;
  if (en > 0) {
    const antes = s.slice(0, en), nombre = sinCola(antes), dato = s.slice(en).replace(/[\s,;]+$/, ""), pc = /;\s*$/.test(antes);
    return { nombre: sinPunta(nombre), dato, problema: /[,;]\s+\S/.test(dato) || pc && dato.includes(";") || otraColumna(dato) ? "sobra_dato" : void 0 };
  }
  if (en === 0) {
    const t2 = s.replace(/[\s,;]+$/, ""), m = /^([^\s;]+?)\s*[;,]\s+(.+)$/.exec(t2) ?? /^([^\s;]+)\s*;\s*(.+)$/.exec(t2);
    if (m) return { nombre: m[2], dato: m[1], problema: ESQUEMA.test(m[2]) || /;/.test(m[2]) ? "sobra_dato" : void 0 };
    const x = /^(\S+)\s+(.+)$/.exec(t2);
    if (x && !/:\/\//.test(x[2])) {
      const k = x[1].lastIndexOf(",");
      return k > 0 ? { nombre: sinPunta(t2.slice(k + 1)), dato: x[1].slice(0, k), aviso: "separado" } : { nombre: x[2], dato: x[1], aviso: "separado" };
    }
    const y = /^(.+),([^,]+)$/.exec(t2);
    return !x && y && /^\p{L}[^/=&?%@#]*$/u.test(y[2]) ? { nombre: y[2], dato: y[1], aviso: "separado", problema: otraColumna(y[1]) ? "sobra_dato" : void 0 } : { nombre: "", dato: t2, problema: otraColumna(t2) ? "sobra_dato" : void 0 };
  }
  const t = s.replace(/[\s,;]+$/, "");
  if (pareceEnlace(t)) return { nombre: "", dato: t, problema: otraColumna(t) ? "sobra_dato" : void 0 };
  const cortes = [...t.matchAll(/[;,]/g)].map((m) => m.index);
  for (const k of cortes) {
    const b = t.slice(k + 1).trim();
    if (pareceEnlace(b) || conCola(b)) return { nombre: sinPunta(t.slice(0, k)), dato: b, problema: conCola(b) && (!pareceEnlace(b) || otraColumna(b)) ? "sobra_dato" : void 0 };
  }
  for (const k of cortes) {
    const a = t.slice(0, k).trim();
    if (pareceEnlace(a)) return { nombre: t.slice(k + 1).trim(), dato: a, problema: t[k] === ";" && t.slice(k + 1).includes(";") ? "sobra_dato" : void 0 };
  }
  const p = /^(.+?)\s+(\S+)$/.exec(t);
  if (p && SITIO.test(p[2])) return { nombre: sinCola(p[1]), dato: p[2], aviso: "separado" };
  if (cortes.length) return { nombre: sinPunta(t.slice(0, cortes[0])), dato: t.slice(cortes[0] + 1).trim() };
  return t !== s ? { nombre: t, dato: "", problema: "falta_codigo" } : { nombre: "", dato: t };
}
var DE_EXCEL = /\d(?:[.,]\d+)?E\+\d+/i;
var comoNumero = (s) => DE_EXCEL.test(s) ? 99 : /^'?[\d\s-]+$/.test(s) ? s.replace(/\D/g, "").length : 0;
var celdasDe = (r) => {
  if (r.celdas) return r.celdas;
  const s = r.crudo.trim().replace(/(\d),(\d+E\+\d+)/gi, "$1.$2");
  return s.split(s.includes(";") ? ";" : ",").map((x) => x.trim());
};
var tresColumnas = (r) => !r.celdas && celdasDe(r).filter(Boolean).length > 2 && (r.crudo.includes(";") || !/,\s/.test(r.crudo.trim()));
var juntas = (c) => c.filter(Boolean).join(", ");
var deCodigo = (s) => !s || /[^\x21-\x7e]/.test(s) ? 0 : /\d/.test(s) ? 2 : /^[A-Z_-]+$/.test(s) ? 1 : 0;
function partirBarras(R2, clase, orden) {
  const T = R2.map(celdasDe);
  if (clase !== "interno") return T.map((c, i) => {
    const mejor = c.reduce((m, x, k) => comoNumero(x) > comoNumero(c[m]) ? k : m, c.length - 1), alReves3 = mejor === 0 && c.length > 1, otras = c.filter((_, k) => k !== mejor);
    return { nombre: juntas(otras), dato: c[mejor], alReves: alReves3, problema: !c[mejor] ? "falta_codigo" : R2[i].celdas && otras.filter(Boolean).length > 1 || mejor > 0 && mejor < c.length - 1 && c[c.length - 1] ? "sobra_dato" : void 0 };
  });
  const dos = T.filter((c) => c.length > 1), suma = (f) => dos.reduce((n2, c) => n2 + deCodigo(f(c)), 0);
  const alReves2 = orden === "codigo" || orden === "auto" && suma((c) => c[0]) > suma((c) => c.at(-1));
  return T.map((c, i) => {
    if (c.length === 1) return { nombre: "", dato: c[0], alReves: alReves2 };
    while (!alReves2 && c.length > 2 && !c.at(-1)) c.pop();
    const dato = alReves2 ? c[0] : c.at(-1), otras = alReves2 ? c.slice(1) : c.slice(0, -1);
    return { nombre: juntas(otras), dato, alReves: alReves2, problema: !dato ? "falta_codigo" : R2[i].celdas && otras.filter(Boolean).length > 1 || tresColumnas(R2[i]) ? "sobra_dato" : void 0 };
  });
}
function revisarCodigo(clase, escrito, respuestas) {
  const s = visible(escrito).trim(), simb = clase === "interno" ? "code128" : clase === "upc" ? "upca" : "ean13";
  const mal = (problema, vars = {}) => ({ dice: "", simbologia: simb, problema, avisos: [], vars });
  if (!s) return mal("vacio");
  if (DE_EXCEL.test(s)) return mal("numero_de_excel", { CODIGO: s });
  if (clase === "interno") {
    const x = Array.from(s).filter((c) => !/[\x20-\x7e]/.test(c));
    return x.length ? mal("letra_mala", { LETRA: [...new Set(x)].slice(0, 5).join(" ") }) : { dice: s, simbologia: simb, avisos: [], vars: {} };
  }
  const d = s.replace(/^'/, "").replace(/[\s\-\u2010-\u2015\u2212]/g, ""), raro = Array.from(d).find((c) => !/\d/.test(c)), n2 = d.length;
  if (raro) return mal("no_es_numero", { LETRA: raro });
  const bien = (simbologia, dice2, calculado = false) => {
    const avisos = calculado ? ["calculado"] : [], t = simbologia === "upca" ? "0" + dice2 : dice2;
    if (simbologia !== "ean8" && /^(02|2)/.test(t)) avisos.push("no_unico");
    return { dice: dice2, simbologia, avisos, vars: calculado ? { N: dice2.at(-1) } : {} };
  };
  const completo = (simbologia) => cuadra(d) ? bien(simbologia, d) : mal("ultimo_mal", { A: d.at(-1), B: control(d.slice(0, -1)) }), calcula = (simbologia) => bien(simbologia, d + control(d), true);
  const cero = (largo2, simbologia, si) => {
    const todo = d.padStart(largo2, "0"), r = respuestas["duda_cero:" + d];
    return !cuadra(todo) || r === false ? si() : r ? bien(simbologia, todo) : mal("duda_cero", { CODIGO: todo, CLAVE: "duda_cero:" + d });
  };
  const largo = () => mal("cifras_mal", { N: n2 });
  if (clase === "upc") {
    if (n2 === 12) return completo("upca");
    if (n2 === 11) return cero(12, "upca", () => calcula("upca"));
    if (n2 === 13 && cuadra(d)) return mal("es_ean");
    return n2 === 10 || n2 === 9 ? cero(12, "upca", largo) : largo();
  }
  if (n2 === 13) return completo("ean13");
  if (n2 === 8) return completo("ean8");
  if (n2 === 12) {
    const r = respuestas["duda_upc:" + d];
    return !cuadra(d) || r === false ? calcula("ean13") : r ? bien("upca", d) : mal("duda_upc", { CODIGO: d, CLAVE: "duda_upc:" + d });
  }
  if (n2 === 7) return cero(8, "ean8", () => calcula("ean8"));
  return n2 === 10 || n2 === 11 ? cero(13, "ean13", largo) : n2 === 6 ? cero(8, "ean8", largo) : largo();
}
function leerLista(pegado, como) {
  let R2 = renglones(pegado), encabezado = null;
  if (R2.length > 1 && esTitulo(R2[0])) {
    encabezado = R2[0].crudo.replace(/\t+/g, ", ").trim();
    R2 = R2.slice(1);
  }
  const P = como.que === "enlaces" ? R2.map(partirEnlace) : partirBarras(R2, como.clase, como.orden);
  const sin = /* @__PURE__ */ new Map(), doce = (s) => {
    const d = visible(s).replace(/[\s-]/g, "");
    return /^\d{12}$/.test(d) ? d : "";
  };
  if (como.que === "barras" && como.clase === "ean") for (const p of P) {
    const d = doce(p.dato);
    if (d && !cuadra(d)) sin.set(d.slice(0, 3), (sin.get(d.slice(0, 3)) ?? 0) + 1);
  }
  const respuestasDe = (s, r) => {
    const d = doce(s);
    return d && (sin.get(d.slice(0, 3)) ?? 0) > 1 ? { ["duda_upc:" + d]: false, ...r } : r;
  };
  const filas = P.map((p, i) => {
    const base = { desde: R2[i].desde, hasta: R2[i].hasta, nombre: unaLinea(p.nombre), escrito: entero(p.dato), alReves: p.alReves };
    if (p.problema) return { ...base, dice: "", simbologia: como.que === "enlaces" ? "qr" : "code128", problema: p.problema, avisos: [], vars: {} };
    if (como.que === "barras") return { ...base, ...revisarCodigo(como.clase, base.escrito, respuestasDe(base.escrito, como.respuestas)) };
    const avisos = p.aviso ? [p.aviso] : [];
    if (!pareceEnlace(p.dato) && !/:\/\/|^www\.|^https?[:/]/i.test(p.dato)) return { ...base, dice: base.escrito, simbologia: "qr", avisos: [...avisos, "es_texto"], vars: {} };
    try {
      const e = enlace(p.dato);
      return { ...base, dice: e.dice, simbologia: "qr", avisos: e.completo ? [...avisos, "se_completo"] : avisos, vars: {} };
    } catch (e) {
      apuntar(e);
      return { ...base, dice: "", simbologia: "qr", problema: e instanceof Fallo ? e.message : "enlace_malo", avisos: [], vars: {} };
    }
  });
  const cuenta = (f) => {
    const m = /* @__PURE__ */ new Map();
    for (const x of filas) {
      const k = f(x);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, dicen = cuenta((x) => x.dice), nombres = cuenta((x) => x.nombre.toLowerCase());
  for (const x of filas) {
    if (x.problema) continue;
    if (dicen.get(x.dice) > 1) x.avisos.push("repetido");
    else if (x.nombre && nombres.get(x.nombre.toLowerCase()) > 1) x.avisos.push("mismo_nombre");
  }
  return { filas, encabezado };
}
function cambiarRenglon(pegado, f, va) {
  const L2 = pegado.replace(/\r\n?/g, "\n").split("\n"), limpio = (s) => s.replace(/\s+/g, " ").trim();
  L2.splice(f.desde, f.hasta - f.desde, ...va ? [(f.alReves ? [va.dato, va.nombre] : [va.nombre, va.dato]).map(limpio).join("	")] : []);
  return L2.join("\n");
}
async function abrirTexto(f) {
  if (!f.size) fallar("vacio");
  if (f.size > 2e6) fallar("muy_grande");
  const u = new Uint8Array(await f.arrayBuffer());
  if (u[0] === 80 && u[1] === 75 && u[2] < 9 || u[0] === 208 && u[1] === 207) fallar("es_excel");
  let cod = u[0] === 255 && u[1] === 254 ? "utf-16le" : u[0] === 254 && u[1] === 255 ? "utf-16be" : "utf-8";
  if (cod === "utf-8") try {
    new TextDecoder("utf-8", { fatal: true }).decode(u);
  } catch (e) {
    apuntar(e);
    try {
      if (!/[^\x00-\x7f]/.test(new TextDecoder("utf-8", { fatal: true }).decode(u, { stream: true }))) cod = "windows-1252";
    } catch (x) {
      apuntar(x);
      cod = "windows-1252";
    }
  }
  const t = new TextDecoder(cod).decode(u).replace(/^\ufeff/, "").replace(/^sep=.\r?\n/i, "");
  if (/[\0-\x08\x0e-\x1f]/.test(t) || t.startsWith("%PDF")) fallar("no_es_csv");
  if (!t.trim()) fallar("vacio");
  return t;
}

// contenido/motores/codigos-en-hoja/motor.ts
var unaFila = (x) => ({ desde: 0, hasta: 1, nombre: "", escrito: "", dice: "", simbologia: "qr", avisos: [], vars: {}, ...x });
var conProblema = (f, problema, vars = {}) => {
  f.problema = problema;
  f.vars = vars;
  f.avisos = [];
};
var recuerda = (f) => {
  let va = -1, p;
  return (i) => {
    if (i !== va) {
      p = f(i);
      va = i;
    }
    return p;
  };
};
function leer(o) {
  let filas, encabezado = null, plan = null, pieza = () => fallar("no_se_pudo"), problema = null, vars = {};
  const E = espacio(o.hoja);
  if (o.accion === "fotos") {
    const f = unaFila({ escrito: o.enlace });
    try {
      const e = enlace(o.enlace);
      f.dice = e.dice;
      if (e.completo) f.avisos.push("se_completo");
      if (!/^https?:/i.test(e.dice) || /\s/.test(o.enlace.trim())) fallar("enlace_malo");
      if (bytesDe(e.dice).length > TOPE_BYTES) fallar("texto_largo");
    } catch (e) {
      conProblema(f, codigoDe(e, "enlace_malo"));
    }
    filas = [f];
    const cartel = o.forma === "cartel", w = cartel ? E.w : E.w / 2, h = cartel ? PAPELES[o.hoja][1] - 2 * MARGEN : E.h / 2;
    if (!f.problema) try {
      const p = piezaFotos(f.dice, o, w, h);
      pieza = () => p;
      plan = planear(o.hoja, w, h, 1, cartel ? 1 : null, cartel);
    } catch (e) {
      conProblema(f, codigoDe(e, "nombre_largo"));
    }
  } else {
    if (o.accion === "lista") {
      ({ filas, encabezado } = leerLista(o.pegado, { que: "enlaces" }));
      const nombres = /* @__PURE__ */ new Map();
      filas.forEach((f, i) => {
        f.nombre || (f.nombre = rellenar(o.numerado, { N: i + 1 }));
        if (f.problema) return;
        const bytes = bytesDe(f.dice).length, cm = tamanoPara(bytes);
        if (bytes > TOPE_BYTES || !cm) return conProblema(f, "texto_largo");
        if (cm > o.tamano) return conProblema(f, "codigo_denso", { CM: cm });
        if (!nombres.has(f.nombre)) nombres.set(f.nombre, !!nombreQr(f.nombre, o.tamano));
        if (!nombres.get(f.nombre)) conProblema(f, "nombre_largo");
      });
      const buenas = filas.filter((f) => !f.problema), { w, h } = medidaQr(o.tamano), t = o.tamano;
      if (buenas.length) plan = planear(o.hoja, w, h, Math.min(buenas.length, TOPE2), Math.min(o.copias, TOPE2));
      pieza = recuerda((i) => piezaQr(buenas[i].dice, buenas[i].nombre, t));
    } else {
      if (o.varios) ({ filas, encabezado } = leerLista(o.pegado, { que: "barras", clase: o.clase, orden: o.orden, respuestas: o.respuestas }));
      else filas = [unaFila({ nombre: o.nombre.replace(/\s+/g, " ").trim(), escrito: o.codigo, ...revisarCodigo(o.clase, o.codigo, o.respuestas) })];
      const piezas = [];
      for (const f of filas) {
        if (f.problema) continue;
        try {
          const p = piezaBarras(f.simbologia, f.dice, f.nombre, o.tamano);
          if (p.w > E.w) fallar("codigo_largo");
          if (piezas.length < TOPE2) piezas.push(p);
        } catch (e) {
          conProblema(f, codigoDe(e, "codigo_largo"));
        }
      }
      const w = Math.max(0, ...piezas.map((p) => p.w)), h = Math.max(0, ...piezas.map((p) => p.h));
      if (piezas.length) plan = planear(o.hoja, w, h, piezas.length, o.copias === null && piezas.length > 1 ? 1 : o.copias === null ? null : Math.min(o.copias, TOPE2));
      pieza = (i) => enRecuadro(piezas[i], w, h);
    }
  }
  const malas = filas.filter((f) => f.problema), uno = o.accion === "fotos" || o.accion === "barras" && !o.varios, total = o.accion === "fotos" || uno && plan ? plan?.puestos.length ?? 0 : filas.length * (o.copias ?? 1);
  if (!filas.length) problema = "vacio";
  else if (malas.length) {
    problema = uno ? malas[0].problema : "hay_malos";
    vars = uno ? malas[0].vars : { N: malas.length };
  } else if (total > TOPE2) {
    problema = "muchos_codigos";
    vars = { N: total };
  }
  return { filas, encabezado, total, problema, vars, plan, pieza };
}
function albumDe(dice2) {
  let h = "";
  try {
    h = new URL(dice2).hostname;
  } catch (e) {
    apuntar(e);
  }
  return /(^|\.)photos\.(google\.com|app\.goo\.gl)$/.test(h) ? "google" : /(^|\.)drive\.google\.com$/.test(h) ? "drive" : /(^|\.)icloud\.com$/.test(h) ? "icloud" : "otro";
}
var CON_CARTA = ["US", "CA", "MX", "CO", "CL", "VE", "PH", "GT", "SV", "HN", "NI", "CR", "PA", "DO", "PR"];
function papelDe(lang, idiomas) {
  for (const l of idiomas) {
    const r = /^([a-z]{2,3})(?:-[A-Z][a-z]{3})?-([A-Z]{2})\b/.exec(l);
    if (r && r[1] === lang.split("-")[0]) return CON_CARTA.includes(r[2]) ? "carta" : "a4";
  }
  return /^(es|en)\b/.test(lang) ? "carta" : "a4";
}
var preparar = cargarQr;
var motor = {
  precargar: async () => {
    await Promise.all([cargarQr(), cargarLector(), cargarPdfLib(), precargarPdfjs(), import("jszip")]);
  },
  convertir: (_, extra) => sinLanzar(async () => {
    await cargarQr();
    const o = extra.opciones, l = leer(o);
    if (l.problema) fallar(l.problema);
    const plan = l.plan ?? fallar("no_se_pudo");
    return { ...l, plan, pdf: await enPdf(plan, l.pieza, o.regla, extra.avance), archivo: o.archivo, malos: [] };
  }, "no_se_pudo"),
  armar: (h) => new File([h.pdf], h.archivo + ".pdf", { type: "application/pdf" }),
  /** Lee cada código del PDF en su sitio. Si uno solo falla, no hay sello, y en `malos` queda cuál. */
  comprobar: async (salida, h) => {
    try {
      const r = await revisarPdf(salida, h.plan, h.pieza, h.avance);
      h.malos = r.malos.map((i) => {
        const b = h.filas.filter((f) => !f.problema)[i];
        return b?.nombre || b?.dice || "";
      });
      return { completa: r.bien, miniatura: null };
    } catch (e) {
      apuntar(e);
      return { completa: false, miniatura: null };
    }
  }
};
var leida = async (b, p) => {
  if (!await diceImagen(b, p)) fallar("no_se_lee");
  return b;
};
var imagen = (h, o, tipo) => sinLanzar(async () => {
  const E = espacio(o.hoja), p = o.accion === "fotos" ? piezaFotos(h.filas[0].dice, o, E.w, E.h) : h.pieza(0);
  const b = await leida(tipo === "svg" ? enSvg(p) : await enPng(p, o.accion === "fotos" ? 1080 : 900), p);
  return new File([b], `${h.archivo}.${tipo}`, { type: b.type });
}, "no_se_pudo");
var sueltos = (h, avance) => sinLanzar(async () => {
  const Zip = (await import("jszip")).default, z = new Zip(), usados = /* @__PURE__ */ new Set(), F = h.filas;
  for (let i = 0; i < F.length; i++) {
    const p = h.pieza(i), base = Array.from(limpiaNombre(F[i].nombre || F[i].dice).replace(/[\u0000-\u001f]/g, "").replace(/^\.+|[. ]+$/g, "")).slice(0, 80).join("").trim().replace(/^(con|prn|aux|nul|com\d|lpt\d)$/i, "$1_") || String(i + 1), clave = (s) => s.normalize("NFC").toLowerCase();
    let n2 = base;
    for (let k = 2; usados.has(clave(n2)); k++) n2 = `${base} (${k})`;
    usados.add(clave(n2));
    z.file(n2 + ".png", await leida(await enPng(p, 900), p));
    avance?.((i + 1) / F.length);
  }
  return new File([await z.generateAsync({ type: "blob", compression: "STORE" })], h.archivo + ".zip", { type: "application/zip" });
}, "no_se_pudo");
export {
  TOPE2 as TOPE,
  abrirTexto,
  albumDe,
  cambiarRenglon,
  imagen,
  leer,
  motor,
  papelDe,
  pintarHoja,
  pintarPieza,
  preparar,
  revisarPdf,
  sueltos
};
