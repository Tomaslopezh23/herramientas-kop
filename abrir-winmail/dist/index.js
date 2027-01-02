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

// src/lib/kop/abrir-winmail/abrir.ts
var decir = (q, e) => {
  let t;
  try {
    t = new TextDecoder(e).decode(q);
  } catch (e_) {
    apuntar(e_);
    t = new TextDecoder("windows-1252").decode(q);
  }
  return t.replace(/\0+$/, "");
};
var PELIGROSOS = /\.(exe|js|jse|vbs|vbe|wsf|scr|bat|cmd|com|pif|lnk|msi|jar|hta|ps1|reg|cpl)$/i;
async function abrirWinmail(f) {
  if (!f.size) fallar("vacio");
  const u = new Uint8Array(await f.arrayBuffer()), v = new DataView(u.buffer);
  if (u.length < 6 || v.getUint32(0, true) !== 574529400) fallar("no_es_winmail");
  const A = [], M = {};
  let p = 6, cp = "windows-1252", act = null;
  while (p + 9 <= u.length) {
    const id = v.getUint32(p + 1, true), n = v.getUint32(p + 5, true), d = u.subarray(p + 9, p + 9 + n);
    if (p + 9 + n > u.length + 2) {
      if (!A.length && !M.asunto) fallar("danado");
      M.cortado = true;
      break;
    }
    p += 9 + n + 2;
    if (id === 430087 && d.length >= 4) {
      const c = new DataView(d.buffer, d.byteOffset).getUint32(0, true);
      cp = c === 65001 ? "utf-8" : { 932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5" }[c] ?? `windows-${c}`;
    } else if (id === 98308) M.asunto = decir(d, cp);
    else if (id === 163852) M.texto = decir(d, cp);
    else if (id === 430083) {
      const q = mapi(d, cp), t = (k) => typeof q[k] === "string" ? q[k] : void 0, h = q[4115];
      M.asunto ?? (M.asunto = t(55));
      M.de = t(3098);
      if (t(4096)) M.texto = t(4096);
      if (h) M.html = typeof h === "string" ? h : h instanceof Uint8Array ? decir(h, cp) : void 0;
      if (q[4105] instanceof Uint8Array) M.rtf = rtf(q[4105]);
    } else if (id === 430082) A.push(act = {});
    else if (act && id === 98320) act.nombre = decir(d, cp);
    else if (act && id === 425999) act.datos = d;
    else if (act && id === 430085) {
      const q = mapi(d, cp), t = (k) => typeof q[k] === "string" && q[k] ? q[k] : void 0;
      act.nombre = t(14087) ?? t(12289) ?? t(14084) ?? act.nombre;
      act.mime = t(14094);
      act.oculto = !!q[14098] && !!M.html;
      if (q[14081] instanceof Uint8Array && !act.datos?.length) act.datos = q[14081];
    }
  }
  const visto = {};
  const archivos = A.filter((x) => x.datos?.length).map((x, i) => {
    let n = (x.nombre || `archivo-${i + 1}`).split(/[\\/]/).pop().replace(/[\x00-\x1f:*?"<>|\u202a-\u202e\u2066-\u2069]/g, "_").replace(/[. ]+$/, "") || `archivo-${i + 1}`;
    const k = n.toLowerCase();
    if (visto[k]) n = n.replace(/(\.[^.]+)?$/, `-${++visto[k]}$1`);
    else visto[k] = 1;
    return { nombre: n, blob: new Blob([x.datos.slice()], { type: "application/octet-stream" }), oculto: !!x.oculto, peligroso: PELIGROSOS.test(n) };
  });
  if (!archivos.length && !M.texto?.trim() && !M.html?.trim() && !M.rtf?.length) fallar("sin_contenido");
  return { archivos, mensaje: M };
}
function mapi(d, cp) {
  const v = new DataView(d.buffer, d.byteOffset, d.length), r = {}, FIJOS = { 2: 4, 3: 4, 4: 4, 10: 4, 11: 4, 5: 8, 6: 8, 7: 8, 20: 8, 64: 8, 72: 16 };
  let p = 0;
  const u32 = () => {
    const n = v.getUint32(p, true);
    p += 4;
    return n;
  };
  try {
    const n = u32();
    for (let i = 0; i < n; i++) {
      const w = u32(), t = w & 65535, id = w >>> 16;
      if (id >= 32768) {
        p += 16;
        if (u32() === 0) p += 4;
        else {
          const l = u32();
          p += l + 3 & ~3;
        }
      }
      const b = t & 4095, varia = [30, 31, 258, 13].includes(b), k = t & 4096 || varia ? u32() : 1;
      let val;
      for (let j = 0; j < k; j++) {
        if (varia) {
          const l = u32(), q = d.subarray(p, p + l);
          p += l + 3 & ~3;
          val ?? (val = b === 31 ? decir(q, "utf-16le") : b === 30 ? decir(q, cp) : b === 13 ? q.subarray(16) : q);
        } else {
          const s = FIJOS[b];
          if (!s) return r;
          val ?? (val = s === 4 ? v.getUint32(p, true) : null);
          p += s;
        }
      }
      r[id] = val;
    }
  } catch (e_) {
    apuntar(e_);
  }
  return r;
}
function rtf(d) {
  if (d.length < 16) return null;
  const v = new DataView(d.buffer, d.byteOffset, d.length), crudo = v.getUint32(4, true), marca = v.getUint32(8, true);
  if (marca === 1095517517) return d.slice(16, 16 + crudo);
  if (marca !== 1967544908 || crudo > 5e7) return null;
  const pre = "{\\rtf1\\ansi\\mac\\deff0\\deftab720{\\fonttbl;}{\\f0\\fnil \\froman \\fswiss \\fmodern \\fscript \\fdecor MS Sans SerifSymbolArialTimes New RomanCourier{\\colortbl\\red0\\green0\\blue0\r\n\\par \\pard\\plain\\f0\\fs20\\b\\i\\u\\tab\\tx";
  const D = new Uint8Array(4096), R = new Uint8Array(crudo);
  for (let i = 0; i < pre.length; i++) D[i] = pre.charCodeAt(i);
  let w = pre.length, o = 0, p = 16;
  while (p < d.length && o < crudo) {
    const c = d[p++];
    for (let i = 0; i < 8 && o < crudo && p < d.length; i++) {
      if (!(c & 1 << i)) {
        R[o++] = D[w] = d[p++];
        w = w + 1 & 4095;
        continue;
      }
      const q = d[p] << 8 | d[p + 1], a = q >> 4, l = (q & 15) + 2;
      p += 2;
      if (a === w) return R.slice(0, o);
      for (let k = 0; k < l && o < crudo; k++) {
        const x = D[a + k & 4095];
        R[o++] = x;
        D[w] = x;
        w = w + 1 & 4095;
      }
    }
  }
  return R.slice(0, o);
}
function mensajeEnTexto(m) {
  if (m.texto?.trim()) return m.texto.replace(/\r\n?/g, "\n").trim();
  if (!m.html) return "";
  const d = new DOMParser().parseFromString(m.html.replace(/<(br|\/p|\/div|\/tr|\/li|\/h\d)\b[^>]*>/gi, "$&\n"), "text/html");
  d.querySelectorAll("script,style,title,head").forEach((x) => x.remove());
  return (d.body?.textContent ?? "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// src/lib/kop/abrir-winmail/motor.ts
var motor = {
  convertir: (archivo) => sinLanzar(async () => {
    const { archivos, mensaje: m } = await abrirWinmail(archivo), texto = mensajeEnTexto(m);
    return { archivos, asunto: m.asunto?.trim() ?? "", de: m.de?.trim() ?? "", mensaje: texto, rtf: !texto && m.rtf?.length ? new File([m.rtf], nom(archivo, "-mensaje.rtf"), { type: "application/rtf" }) : null, cortado: !!m.cortado };
  }, "no_se_pudo")
};
export {
  motor
};
