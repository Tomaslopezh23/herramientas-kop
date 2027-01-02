// contenido/motores/cuentas-de-redes/guion.ts — Cuánto dura un guion leído en voz alta: palabras ÷ palabras por minuto × 60, más las pausas
// escritas ([pausa 2]). Lo que va entre corchetes no se lee. Es aproximado: siempre sale también de cuánto a cuánto va.
import { copiable, di, estiloPara, falta, Lector, lista, num, par, type Sale } from "./comun";
import { LETRAS, type DeGuion, type Frase } from "./datos";
import { aNumero, fr } from "./numeros";
import type { Dice } from "./textos";

export const RITMOS = { pausado: 130, normal: 150, rapido: 170 } as const;
export const MEDIR = { palabras: 40, min: 60, max: 260 } as const;
export interface Parte { texto: string; palabras: number; pausa: number }
export interface Partido { frases: Parte[]; palabras: number; pausa: number; /** Cifras, enlaces y siglas: una palabra escrita, varias al leer. */ raras: string[]; /** Japonés, chino, tailandés…: aquí no hay ritmos que valgan. */ sinRitmo: boolean }

interface Trozo { segment: string; isWordLike?: boolean }
type Cortador = { segment(s: string): Iterable<Trozo> } | null;
const cortador = (lang: string, g: "word" | "sentence"): Cortador => { try { return typeof Intl.Segmenter === "function" ? new Intl.Segmenter(lang, { granularity: g }) : null; } catch { return null; } };
const LETRA = /[\p{L}\p{N}]/u, SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/gu;
const ENLACE = /^(?:https?:\/\/|www\.)|^[@#]?[\w.-]+@[\w-]+\.\w|^[\w-]+(?:\.[\w-]+)*\.(?:com|co|net|org|io|app|es|mx|ar|cl|pe|me|tv|shop|store|dev|ai)(?:\/|$)/i;
/** Se abrevian y siguen: el punto no termina la frase. */
const ABREVIA = /(?:^|[\s(«“"¿¡])(?:sra?s?|dra?s?|prof|profa|ing|lic|arq|uds?|vds?|d|dña|av|avda|núm|nro|pág|cía|ee|aprox|máx|mín|tel|ej|mr|mrs|ms|st|jr|vs|e\.g|i\.e|approx|dept)\.\s*$/i;
/** Estas solo se abrevian delante de un número: «No. 5», pero «Te digo que no. Ahora mira». Y el «1.» de una lista va con lo que sigue. */
const CON_CIFRA = /(?:^|\s)(?:no|art|est|ext)\.\s*$/i, DE_LISTA = /^\s*\d{1,3}[.)]\s*$/;
const INICIAL = /(?:^|\p{Lu}[\p{L}.]*\s+|^[¡¿«“"]?)\p{Lu}\.\s*$/u;
const COMUNES = new Set("NO SI SÍ YA HOY MÁS TÚ TU YO EL LA UN Y O A DE EN ES QUE QUÉ VA VEN SOLO GRATIS NOW NOT YES FREE THE AND YOU ALL ONE NEW I WE IT IS OK".split(" "));

/** Los emoji con cifra (1️⃣) no se leen. */
const TECLA = /[\d#*]\ufe0f?\u20e3/g;
/** Más de 200 letras sin un espacio no es una palabra: se mira el comienzo. */
const limpia = (x: string) => x.slice(0, 200).replace(TECLA, "").replace(/^[^\p{L}\p{N}@#$€£¥]+|[^\p{L}\p{N}%$€£¥]+$/gu, "");
/** Las palabras de un trozo sin espacios. Una cifra, un enlace o una sigla es una sola. */
function palabrasDe(todo: string, w: Cortador): number {
  const x = todo.replace(TECLA, "");
  if (!LETRA.test(x)) return 0;
  const l = limpia(x);
  if (ENLACE.test(l) || /^[^\p{L}]*$/u.test(l) || (/\d/.test(l) && !l.match(SIN_ESPACIOS))) return 1;
  if (!w) return 1;
  let n = 0; for (const s of w.segment(x)) if (s.isWordLike) n++;
  return n || 1;
}
const esRara = (x: string, mayus: boolean) => { const l = limpia(x); return ENLACE.test(l) || (/\d/.test(l) && LETRA.test(l)) || (!mayus && /^(?:\p{Lu}{2,6}|(?:\p{Lu}\.){2,})$/u.test(l) && !COMUNES.has(l)) ? l : null; };

/** Quita lo que va entre corchetes y deja una marca donde había una pausa. Uno que no se cierra es texto. */
function sinCorchetes(s: string): { texto: string; pausas: number[] } {
  const pausas: number[] = []; let sale = s, antes = "";
  for (let k = 0; k < 20 && antes !== sale; k++) {
    antes = sale;
    sale = sale.replace(/\[([^[\]]*)\]/g, (_, d: string) => { const m = d.trim().match(/^(?:pausa|pause)\s*:?\s*(?:(?:de|of|for)\s+)?(\d{1,3}(?:[.,]\d+)?)\s*(?:s|seg|segs|sec|secs|segundos?|seconds?|(m|min|mins|minutos?|minutes?))?\.?$/i); if (!m) return " "; pausas.push(Number(m[1].replace(",", ".")) * (m[2] ? 60 : 1)); return ` \u0001${pausas.length - 1}\u0002 `; });
  }
  return { texto: sale, pausas };
}
export function partir(guion: string, lang: string): Partido {
  const { texto, pausas } = sinCorchetes(guion.replace(/[\u0001\u0002\u200b\ufeff\u00ad]/g, "")), f = cortador(lang, "sentence"), w = cortador(lang, "word");
  const letras = texto.match(/\p{L}/gu)?.length ?? 0, mayus = letras > 0 && (texto.match(/\p{Lu}/gu)?.length ?? 0) > letras / 2, sinRitmo = (texto.match(SIN_ESPACIOS)?.length ?? 0) > letras * 0.3;
  const frases: Parte[] = [], raras = new Set<string>(); let pendiente = 0;
  for (const linea of texto.split(/\r\n?|\n|\u2028|\u2029/)) {
    if (!linea.trim()) continue;
    const trozos = f ? [...f.segment(linea)].map((x) => x.segment) : linea.split(/(?<=[.!?…]["»”')]*\s)(?=\S)/u), juntos: string[] = [];
    // Solo se mira el final de lo que va: con miles de «...» seguidos, mirarlo todo cada vez trababa la página.
    for (const x of trozos) { const u = juntos.at(-1)?.slice(-80); if (u !== undefined && (ABREVIA.test(u) || INICIAL.test(u) || DE_LISTA.test(u) || (CON_CIFRA.test(u) && /^\s*\d/.test(x)) || /(?:\.\.\.|…)["»”')]*\s*$/.test(u) || !LETRA.test(x.replace(/\u0001\d+\u0002/g, "")))) juntos[juntos.length - 1] += x; else juntos.push(x); }
    juntos.forEach((x, k) => {
      let pausa = 0; const dice = x.replace(/\u0001(\d+)\u0002/g, (_, i) => { pausa += pausas[Number(i)]; return " "; }).replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();
      let palabras = 0; for (const p of dice.split(" ")) { palabras += palabrasDe(p, w); const r = p && esRara(p, mayus); if (r) raras.add(r); }
      if (palabras) { frases.push({ texto: dice, palabras, pausa: pausa + pendiente }); pendiente = 0; }
      else if (k && frases.length) { const u = frases.at(-1)!; u.pausa += pausa; if (dice) u.texto += " " + dice; }
      else if (frases.length) frases.at(-1)!.pausa += pausa;
      else pendiente += pausa;
    });
  }
  return { frases, palabras: frases.reduce((a, x) => a + x.palabras, 0), pausa: frases.reduce((a, x) => a + x.pausa, 0), raras: [...raras], sinRitmo };
}
/** El pedazo que se lee para medir: las primeras frases, hasta 40 palabras, o todo si es más corto. De una frase larguísima, el comienzo. */
export function pedazo(p: Partido, lang = "es"): { texto: string; palabras: number } {
  const l: string[] = []; let n = 0;
  for (const f of p.frases) { if (n >= MEDIR.palabras) break; l.push(f.texto); n += f.palabras; }
  const palabras = l.join("\n").split(" ");
  if (palabras.length > MEDIR.palabras * 2) { const texto = palabras.slice(0, MEDIR.palabras + 10).join(" "); return { texto, palabras: partir(texto, lang).palabras }; }
  return { texto: l.join("\n"), palabras: n };
}
/** Palabras por minuto, o null si el tiempo no puede ser el de alguien leyendo. */
export function ritmoDe(palabras: number, ms: number): number | null { const r = (palabras / ms) * 60000; return Number.isFinite(r) && r >= MEDIR.min && r <= MEDIR.max ? Math.round(r) : null; }

export function guion(d: DeGuion, t: Dice, lang: string, ya?: Partido): Sale {
  const T = t.guion, L = new Lector(d.miles);
  if (!d.texto.trim()) return falta([{ codigo: "vacio", ruta: "texto" }]);
  if (d.texto.length > LETRAS) return falta([{ codigo: "texto_largo", ruta: "texto" }]);
  const p = ya ?? partir(d.texto, lang);
  if (!p.palabras) return falta([{ codigo: "sin_palabras", ruta: "texto" }]);
  if (p.sinRitmo && d.ritmo !== "mio") return falta([{ codigo: "sin_ritmo", ruta: "medir" }]);
  const otro = d.limite === "otro" ? L.lee(d.otro, "numero", "otro", T.otroLimite, { falta: true, algo: true }) : null;
  if (L.problemas.length) return falta(L.problemas);
  const ppm = d.ritmo === "mio" ? d.mio : RITMOS[d.ritmo], limite = otro ? aNumero(fr(otro)) : Number(d.limite), e = estiloPara(lang, d.miles), total = (p.palabras / ppm) * 60 + p.pausa, con = (r: number) => tiempo((p.palabras / r) * 60 + p.pausa, t);
  const N = (x: number) => num(x, 0, e), palabras = par(p.palabras, T.palabras, { N: N(p.palabras) }), exacto = Math.abs(total * 10 - Math.round(total * 10)) < 1e-6;
  const cuenta = [di(T.cuenta, { PALABRAS: palabras, R: ppm, PAUSAS: p.pausa ? " + " + di(T.pausas, { N: num(p.pausa, 1, e) }) : "", S: exacto ? "=" : "≈", T: di(t.seg, { N: num(total, 1, e) }) })];
  const notas: string[] = []; let aviso: string | undefined;
  if (limite) {
    const cupo = Math.max(0, Math.floor(((limite - p.pausa) * ppm) / 60 + 1e-9)), dif = total - limite, pal = Math.abs(p.palabras - cupo), v = { S: di(t.seg, { N: num(Math.abs(dif), 1, e) }), P: par(pal, T.palabras, { N: N(pal) }), L: di(t.seg, { N: num(limite, 1, e) }) };
    if (dif > 1e-9 && dif < 0.05) v.S = di(t.seg, { N: num(0.1, 1, e) });
    aviso = dif > 1e-9 ? (p.pausa >= limite ? di(T.soloPausas, v) : par(pal, T.sobra, v)) : pal ? di(T.falta, v) : di(T.justo, v);
    cuenta.push(aviso);
  }
  if (p.raras.length) notas.push(di(T.raras, { QUE: lista(p.raras.slice(0, 5).map((x) => `«${x}»`), lang) }));
  // Las tres más largas, solo si hay de dónde escoger.
  const seg = p.frases.map((f) => (f.palabras / ppm) * 60 + f.pausa), largas = p.frases.length > 3 ? new Set(seg.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map((x) => x[1])) : new Set<number>();
  let va = 0, cortada = false;
  const frases: Frase[] = p.frases.map((f, i) => { const desde = va; va += seg[i]; const corte = !!limite && !cortada && va > limite + 1e-6; if (corte) cortada = true; return { texto: f.texto, segundos: di(t.seg, { N: num(seg[i], 1, e) }), desde: reloj(desde), pausa: f.pausa ? di(T.conPausa, { N: num(f.pausa, 1, e) }) : "", larga: largas.has(i), corte }; });
  // Quien lee más rápido o más despacio que los tres ritmos no cabe en ese «de cuánto a cuánto».
  const frase = p.sinRitmo || ppm > RITMOS.rapido || ppm < RITMOS.pausado ? di(T.fraseMio, { PALABRAS: palabras }) : di(T.frase, { PALABRAS: palabras, A: con(RITMOS.rapido), B: con(RITMOS.pausado) });
  return { hecho: copiable({ grande: tiempo(total, t), frase, cuenta, notas, frases, aviso, corte: limite ? di(T.corte, { L: di(t.seg, { N: num(limite, 1, e) }) }) : undefined }), problemas: [] };
}
/** «32 s», «1 min 5 s», «1 h 2 min». Menos de un segundo es 1. */
export function tiempo(s: number, t: Dice): string {
  const x = Math.max(1, Math.round(s + 1e-9)), h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), r = x % 60;
  return [h && di(t.hora, { N: h }), m && di(t.min, { N: m }), r && di(t.seg, { N: r })].filter(Boolean).join(" ") || di(t.seg, { N: 0 });
}
const reloj = (s: number) => { const x = Math.floor(s + 1e-6), h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), r = String(x % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`; };
