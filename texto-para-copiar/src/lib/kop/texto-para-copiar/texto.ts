// src/lib/kop/texto-para-copiar/texto.ts — hk9 · Letras decoradas, espacios que Instagram no borra y hashtags en grupos.
// Solo texto: entra una cadena y sale otra. Nada de aquí baja ni manda nada.

const cp = String.fromCodePoint, AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", az = AZ.toLowerCase();
type Mapa = Record<string, string>;
const HUECOS: Record<number, string> = { 0x1d49d: "ℬ", 0x1d4a0: "ℰ", 0x1d4a1: "ℱ", 0x1d4a3: "ℋ", 0x1d4a4: "ℐ", 0x1d4a7: "ℒ", 0x1d4a8: "ℳ", 0x1d4ad: "ℛ", 0x1d4ba: "ℯ", 0x1d4bc: "ℊ", 0x1d4c4: "ℴ", 0x1d455: "ℎ", 0x1d506: "ℭ", 0x1d50b: "ℌ", 0x1d50c: "ℑ", 0x1d515: "ℜ", 0x1d51d: "ℨ", 0x1d53a: "ℂ", 0x1d53f: "ℍ", 0x1d545: "ℕ", 0x1d547: "ℙ", 0x1d548: "ℚ", 0x1d549: "ℝ", 0x1d551: "ℤ" };
const serie = (M: number, m: number, d?: number): Mapa => { const o: Mapa = {}; [...AZ].forEach((c, i) => { o[c] = HUECOS[M + i] ?? cp(M + i); }); [...az].forEach((c, i) => { o[c] = HUECOS[m + i] ?? cp(m + i); }); if (d) [..."0123456789"].forEach((c, i) => { o[c] = cp(d + i); }); return o; };
const lista = (de: string, a: string): Mapa => Object.fromEntries([...de].map((c, i) => [c, [...a][i]]));
const encima = (m: string) => (t: string) => Array.from(t).map((c) => (/\s/.test(c) ? c : c + m)).join("");
const circ: Mapa = { ...serie(0x24b6, 0x24d0), 0: "⓪", ...Object.fromEntries([..."123456789"].map((c, i) => [c, cp(0x2460 + i)])) };
export const ESTILOS: [string, Mapa | ((t: string) => string)][] = [
  ["negrita", serie(0x1d5d4, 0x1d5ee, 0x1d7ec)], ["negrita-libro", serie(0x1d400, 0x1d41a, 0x1d7ce)], ["cursiva", serie(0x1d4d0, 0x1d4ea)], ["cursiva-fina", serie(0x1d49c, 0x1d4b6)],
  ["italica", serie(0x1d608, 0x1d622)], ["italica-negrita", serie(0x1d63c, 0x1d656)], ["italica-libro", serie(0x1d434, 0x1d44e)], ["gotica", serie(0x1d504, 0x1d51e)], ["gotica-negrita", serie(0x1d56c, 0x1d586)],
  ["doble", serie(0x1d538, 0x1d552, 0x1d7d8)], ["maquina", serie(0x1d670, 0x1d68a, 0x1d7f6)], ["sencilla", serie(0x1d5a0, 0x1d5ba, 0x1d7e2)], ["circulos", circ],
  ["circulos-negros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(0x1f150 + i)], [c.toLowerCase(), cp(0x1f150 + i)]]))],
  ["cuadros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(0x1f130 + i)], [c.toLowerCase(), cp(0x1f130 + i)]]))],
  ["cuadros-negros", Object.fromEntries([...AZ].flatMap((c, i) => [[c, cp(0x1f170 + i)], [c.toLowerCase(), cp(0x1f170 + i)]]))],
  ["ancha", (t: string) => Array.from(t).map((c) => { const k = c.codePointAt(0)!; return k > 32 && k < 127 ? cp(k + 0xfee0) : c === " " ? "\u3000" : c; }).join("")],
  ["versalitas", lista(az, "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ")], ["chiquita", { ...lista(az, "ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖᑫʳˢᵗᵘᵛʷˣʸᶻ"), ...lista(AZ, "ᴬᴮᶜᴰᴱᶠᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᑫᴿˢᵀᵁⱽᵂˣʸᶻ"), ...lista("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹") }],
  ["al-reves", (t: string) => { const m = lista("abcdefghijklmnopqrstuvwxyz.,?!¿¡'()", "ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz˙'¿¡?!,)("); return Array.from(t.toLowerCase()).reverse().map((c) => m[c] ?? c).join(""); }],
  ["tachada", encima("\u0336")], ["subrayada", encima("\u0332")], ["con-corazones", (t: string) => t.split(/(\s+)/).map((w) => (/\S/.test(w) ? Array.from(w).join("♡") : w)).join("")],
  ["separada", (t: string) => Array.from(t).join(" ")], ["entre-estrellas", (t: string) => `✦ ${t} ✦`], ["entre-lineas", (t: string) => `━━ ${t} ━━`],
];
/** Tildes y ñ: se separa la letra, se cambia y se le vuelve a poner la tilde. */
export function letras(t: string): { id: string; texto: string }[] {
  const N = String(t).slice(0, 2200);
  return ESTILOS.map(([id, m]) => {
    if (typeof m === "function") return { id, texto: m(N) };
    const texto = Array.from(N.normalize("NFD")).map((c) => m[c] ?? c).join("").normalize("NFC");
    return { id, texto };
  });
}
/** Cuántos caracteres cuenta Instagram: unidades UTF-16 es lo prudente (las letras decoradas valen 2). */
export const cuenta = (t: string) => ({ prudente: t.length, visibles: typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(t)].length : Array.from(t).length });
/** Conserva las líneas en blanco y los espacios seguidos con un carácter invisible que Instagram no borra (U+2800). */
export const espacios = (t: string) => !String(t).trim() ? "" : String(t).replace(/\r\n?/g, "\n").split("\n").map((l) => (l.trim() === "" ? "\u2800" : l.replace(/[ \t]+$/, "").replace(/^ +| {2,}/g, (s) => "\u2800".repeat(s.length)))).join("\n");
export const quitarEspacios = (t: string) => String(t).replace(/[\u2800\u200B\u2063]/g, "").replace(/[ \t]+$/gm, "");
/** Lo que se lee antes de «más», a tres anchos. Aproximado: depende del celular y del tamaño de letra. */
export function primeraLinea(t: string, anchos = [80, 110, 125]) {
  const s = String(t).trim(), cl = [...s.matchAll(/(?:[$€£]\s?\d[\d.,]*|\d[\d.,]*\s?(?:USD|COP|MXN|EUR|%|€))|https?:\/\/\S+|\bwa\.me\/\S+/gi)];
  return anchos.map((n) => { const g = Array.from(s), corte = g.length > n || s.slice(0, n).includes("\n"); const v = g.slice(0, n).join("").split("\n")[0]; return { n, visible: v, corta: corte && v.length < s.length, quedaFuera: cl.filter((m) => m.index! + m[0].length > v.length).map((m) => m[0].replace(/[.,;:)]+$/, "")) }; });
}
/** Hashtags: saca, limpia y agrupa. Nunca junta solo: #año y #ano se avisan, no se funden. */
export function hashtags(t: string, { tope = 5 }: { tope?: number } = {}) {
  const s = String(t), con = [...s.matchAll(/[#＃]([\p{L}\p{M}\p{N}_]+)/gu)].map((m) => m[1]);
  const v = con.length ? con : s.split(/[\s,;]+/).map((x) => x.replace(/[^\p{L}\p{M}\p{N}_]/gu, "")).filter(Boolean);
  const vistos = new Map<string, { tag: string; veces: number }>(), malos: string[] = [];
  for (const h of v) { if (/^\p{N}+$/u.test(h)) { malos.push(h); continue; } const k = h.normalize("NFC").toLowerCase(); if (!vistos.has(k)) vistos.set(k, { tag: h.normalize("NFC"), veces: 0 }); vistos.get(k)!.veces++; }
  const plano = (k: string) => k.normalize("NFD").replace(/\p{M}/gu, ""), g = new Map<string, string[]>();
  for (const k of vistos.keys()) (g.get(plano(k)) ?? g.set(plano(k), []).get(plano(k))!).push(k);
  const tags = [...vistos.values()];
  return { tags: tags.map((x) => "#" + x.tag), repetidos: tags.filter((x) => x.veces > 1).map((x) => ({ tag: "#" + x.tag, veces: x.veces })), parecidos: [...g.values()].filter((x) => x.length > 1).map((x) => x.map((k) => "#" + vistos.get(k)!.tag)), soloNumeros: malos, sobran: Math.max(0, tags.length - tope), bloques: Array.from({ length: Math.ceil(tags.length / tope) }, (_, i) => tags.slice(i * tope, (i + 1) * tope).map((x) => "#" + x.tag).join(" ")) };
}

