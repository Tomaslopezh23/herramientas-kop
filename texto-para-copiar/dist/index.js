// src/lib/kop/texto-para-copiar/texto.ts
var cp = String.fromCodePoint;
var AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
var az = AZ.toLowerCase();
var HUECOS = { 119965: "\u212C", 119968: "\u2130", 119969: "\u2131", 119971: "\u210B", 119972: "\u2110", 119975: "\u2112", 119976: "\u2133", 119981: "\u211B", 119994: "\u212F", 119996: "\u210A", 120004: "\u2134", 119893: "\u210E", 120070: "\u212D", 120075: "\u210C", 120076: "\u2111", 120085: "\u211C", 120093: "\u2128", 120122: "\u2102", 120127: "\u210D", 120133: "\u2115", 120135: "\u2119", 120136: "\u211A", 120137: "\u211D", 120145: "\u2124" };
var serie = (M, m, d) => {
  const o = {};
  [...AZ].forEach((c, i) => {
    o[c] = HUECOS[M + i] ?? cp(M + i);
  });
  [...az].forEach((c, i) => {
    o[c] = HUECOS[m + i] ?? cp(m + i);
  });
  if (d) [..."0123456789"].forEach((c, i) => {
    o[c] = cp(d + i);
  });
  return o;
};
var lista = (de, a) => Object.fromEntries([...de].map((c, i) => [c, [...a][i]]));
var encima = (m) => (t) => Array.from(t).map((c) => /\s/.test(c) ? c : c + m).join("");
var circ = { ...serie(9398, 9424), 0: "\u24EA", ...Object.fromEntries([..."123456789"].map((c, i) => [c, cp(9312 + i)])) };
var ESTILOS = [
  ["negrita", serie(120276, 120302, 120812)],
  ["negrita-libro", serie(119808, 119834, 120782)],
  ["cursiva", serie(120016, 120042)],
  ["cursiva-fina", serie(119964, 119990)],
  ["italica", serie(120328, 120354)],
  ["italica-negrita", serie(120380, 120406)],
  ["italica-libro", serie(119860, 119886)],
  ["gotica", serie(120068, 120094)],
  ["gotica-negrita", serie(120172, 120198)],
  ["doble", serie(120120, 120146, 120792)],
  ["maquina", serie(120432, 120458, 120822)],
  ["sencilla", serie(120224, 120250, 120802)],
  ["circulos", circ],
  ["circulos-negros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(127312 + i)], [c.toLowerCase(), cp(127312 + i)]]))],
  ["cuadros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(127280 + i)], [c.toLowerCase(), cp(127280 + i)]]))],
  ["cuadros-negros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(127344 + i)], [c.toLowerCase(), cp(127344 + i)]]))],
  ["ancha", (t) => Array.from(t).map((c) => {
    const k = c.codePointAt(0);
    return k > 32 && k < 127 ? cp(k + 65248) : c === " " ? "\u3000" : c;
  }).join("")],
  ["versalitas", lista(az, "\u1D00\u0299\u1D04\u1D05\u1D07\uA730\u0262\u029C\u026A\u1D0A\u1D0B\u029F\u1D0D\u0274\u1D0F\u1D18\u01EB\u0280\uA731\u1D1B\u1D1C\u1D20\u1D21x\u028F\u1D22")],
  ["chiquita", { ...lista(az, "\u1D43\u1D47\u1D9C\u1D48\u1D49\u1DA0\u1D4D\u02B0\u2071\u02B2\u1D4F\u02E1\u1D50\u207F\u1D52\u1D56\u146B\u02B3\u02E2\u1D57\u1D58\u1D5B\u02B7\u02E3\u02B8\u1DBB"), ...lista(AZ, "\u1D2C\u1D2E\u1D9C\u1D30\u1D31\u1DA0\u1D33\u1D34\u1D35\u1D36\u1D37\u1D38\u1D39\u1D3A\u1D3C\u1D3E\u146B\u1D3F\u02E2\u1D40\u1D41\u2C7D\u1D42\u02E3\u02B8\u1DBB"), ...lista("0123456789", "\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079") }],
  ["al-reves", (t) => {
    const m = lista("abcdefghijklmnopqrstuvwxyz.,?!\xBF\xA1'()", "\u0250q\u0254p\u01DD\u025F\u0183\u0265\u1D09\u027E\u029El\u026Fuodb\u0279s\u0287n\u028C\u028Dx\u028Ez\u02D9'\xBF\xA1?!,)(");
    return Array.from(t.toLowerCase()).reverse().map((c) => m[c] ?? c).join("");
  }],
  ["tachada", encima("\u0336")],
  ["subrayada", encima("\u0332")],
  ["con-corazones", (t) => t.split(/(\s+)/).map((w) => /\S/.test(w) ? Array.from(w).join("\u2661") : w).join("")],
  ["separada", (t) => Array.from(t).join(" ")],
  ["entre-estrellas", (t) => `\u2726 ${t} \u2726`],
  ["entre-lineas", (t) => `\u2501\u2501 ${t} \u2501\u2501`]
];
function letras(t) {
  const N = String(t).slice(0, 2200);
  return ESTILOS.map(([id, m]) => {
    if (typeof m === "function") return { id, texto: m(N) };
    const texto = Array.from(N.normalize("NFD")).map((c) => m[c] ?? c).join("").normalize("NFC");
    return { id, texto };
  });
}
var cuenta = (t) => ({ prudente: t.length, visibles: typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(t)].length : Array.from(t).length });
var espacios = (t) => !String(t).trim() ? "" : String(t).replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim() === "" ? "\u2800" : l.replace(/[ \t]+$/, "").replace(/^ +| {2,}/g, (s) => "\u2800".repeat(s.length))).join("\n");
var quitarEspacios = (t) => String(t).replace(/[\u2800\u200B\u2063]/g, "").replace(/[ \t]+$/gm, "");
function primeraLinea(t, anchos = [80, 110, 125]) {
  const s = String(t).trim(), cl = [...s.matchAll(/(?:[$€£]\s?\d[\d.,]*|\d[\d.,]*\s?(?:USD|COP|MXN|EUR|%|€))|https?:\/\/\S+|\bwa\.me\/\S+/gi)];
  return anchos.map((n) => {
    const g = Array.from(s), corte = g.length > n || s.slice(0, n).includes("\n");
    const v = g.slice(0, n).join("").split("\n")[0];
    return { n, visible: v, corta: corte && v.length < s.length, quedaFuera: cl.filter((m) => m.index + m[0].length > v.length).map((m) => m[0].replace(/[.,;:)]+$/, "")) };
  });
}
function hashtags(t, { tope = 5 } = {}) {
  const s = String(t), con = [...s.matchAll(/[#＃]([\p{L}\p{M}\p{N}_]+)/gu)].map((m) => m[1]);
  const v = con.length ? con : s.split(/[\s,;]+/).map((x) => x.replace(/[^\p{L}\p{M}\p{N}_]/gu, "")).filter(Boolean);
  const vistos = /* @__PURE__ */ new Map(), malos = [];
  for (const h of v) {
    if (/^\p{N}+$/u.test(h)) {
      malos.push(h);
      continue;
    }
    const k = h.normalize("NFC").toLowerCase();
    if (!vistos.has(k)) vistos.set(k, { tag: h.normalize("NFC"), veces: 0 });
    vistos.get(k).veces++;
  }
  const plano = (k) => k.normalize("NFD").replace(/\p{M}/gu, ""), g = /* @__PURE__ */ new Map();
  for (const k of vistos.keys()) (g.get(plano(k)) ?? g.set(plano(k), []).get(plano(k))).push(k);
  const tags = [...vistos.values()];
  return { tags: tags.map((x) => "#" + x.tag), repetidos: tags.filter((x) => x.veces > 1).map((x) => ({ tag: "#" + x.tag, veces: x.veces })), parecidos: [...g.values()].filter((x) => x.length > 1).map((x) => x.map((k) => "#" + vistos.get(k).tag)), soloNumeros: malos, sobran: Math.max(0, tags.length - tope), bloques: Array.from({ length: Math.ceil(tags.length / tope) }, (_, i) => tags.slice(i * tope, (i + 1) * tope).map((x) => "#" + x.tag).join(" ")) };
}
export {
  ESTILOS,
  cuenta,
  espacios,
  hashtags,
  letras,
  primeraLinea,
  quitarEspacios
};
