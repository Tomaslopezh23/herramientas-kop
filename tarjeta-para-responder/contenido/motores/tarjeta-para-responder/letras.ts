// contenido/motores/tarjeta-para-responder/letras.ts — Lo que la persona escribe: limpiarlo, contarlo como lo ve y partirlo en renglones sin perder nada.

/** Marcas que no se ven y llegan al pegar. Se dejan las que sí cambian lo que se lee: las que unen emojis y las del árabe, el persa y el hindi. */
const INVISIBLES = /[\u0000-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff\ufffe\uffff]/g;
/** Medio emoji: la mitad de un par. Sin mirar hacia atrás: los iPhone de antes de iOS 16.4 no lo entienden. */
const medios = (s: string) => Array.from(s).filter((c) => { const n = c.codePointAt(0)!; return n < 0xd800 || n > 0xdfff; }).join("");
/** Una sola línea, sin espacios de sobra ni letras que no se ven. */
export function limpio(s: string): string {
  const t = medios(s.replace(INVISIBLES, "")).replace(/[\s\u0085]+/g, " ").trim();
  return /[^\p{C}\p{Z}\p{M}\u115f\u1160\u2800\u3164\uffa0]/u.test(t) ? t : "";
}

type Corta = { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
const hace = (granularity: "grapheme" | "word"): Corta | null => { try { return new Intl.Segmenter(undefined, { granularity }); } catch { return null; } };
let porLetra: Corta | null | undefined, porPalabra: Corta | null | undefined;
/** Donde no hay Intl.Segmenter: lo que va pegado a la letra de antes (tildes, tonos de piel, uniones) y las banderas, de a dos. */
const PEGADA = /^[\p{M}\u200c\u200d\ufe0e\ufe0f\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]$/u, BANDERA = /^[\u{1f1e6}-\u{1f1ff}]$/u;
export function aMano(s: string): string[] {
  const r: string[] = [];
  for (const c of Array.from(s)) {
    const u = r[r.length - 1];
    if (u !== undefined && (PEGADA.test(c) || u.endsWith("\u200d") || (BANDERA.test(c) && BANDERA.test(u)))) r[r.length - 1] = u + c; else r.push(c);
  }
  return r;
}
/** Las letras como las ve la persona: una familia o una bandera es una. */
export function letras(s: string): string[] {
  if (porLetra === undefined) porLetra = hace("grapheme");
  return porLetra ? Array.from(porLetra.segment(s), (x) => x.segment) : aMano(s);
}
export const cuantas = (s: string) => letras(s).length;

/** ¿Se lee de derecha a izquierda? Lo dice la primera letra que lo deja claro. */
export const alReves = (s: string) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(s);

/** Un pedazo que no conviene partir, con lo que lo separa del anterior. */
export interface Pedazo { t: string; antes: "" | " " }
const SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const ABRE = /^[\p{Ps}\p{Pi}¿¡]+$/u;
/** Las palabras. En japonés, chino o tailandés, que no llevan espacios, las dice el navegador; un signo nunca queda solo al empezar un renglón. */
export function pedazos(texto: string): Pedazo[] {
  const r: Pedazo[] = [];
  for (const q of texto.split(" ")) {
    if (!SIN_ESPACIOS.test(q)) { r.push({ t: q, antes: r.length ? " " : "" }); continue; }
    if (porPalabra === undefined) porPalabra = hace("word");
    let primero = true, abre = "";
    for (const { segment: s, isWordLike } of porPalabra ? porPalabra.segment(q) : letras(q).map((segment) => ({ segment, isWordLike: !/^[\p{P}ー]$/u.test(segment) }))) {
      if (ABRE.test(s)) { abre += s; continue; }
      if (!primero && !isWordLike && !abre) { r[r.length - 1].t += s; continue; }
      r.push({ t: abre + s, antes: primero && r.length ? " " : "" });
      primero = false; abre = "";
    }
    if (abre) { if (primero) r.push({ t: abre, antes: r.length ? " " : "" }); else r[r.length - 1].t += abre; }
  }
  return r;
}

export interface Renglon { t: string; antes: "" | " " }
/** Los renglones que caben en `w`. Null si una palabra no cabe entera y no se puede partir. */
export function renglones(ps: Pedazo[], w: number, ancho: (s: string) => number, partir: boolean): Renglon[] | null {
  const r: Renglon[] = [];
  let l = "", antes: Renglon["antes"] = "";
  const baja = (sigue: Renglon["antes"]) => { r.push({ t: l, antes }); l = ""; antes = sigue; };
  for (const p of ps) {
    if (l) { const s = l + p.antes + p.t; if (ancho(s) <= w) { l = s; continue; } baja(p.antes); } else antes = p.antes;
    if (ancho(p.t) <= w) { l = p.t; continue; }
    if (!partir) return null;
    for (const c of letras(p.t)) { if (l && ancho(l + c) > w) baja(""); l += c; }
  }
  if (l) baja("");
  return r;
}
