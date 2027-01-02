// contenido/motores/documento-con-diseno/letras.ts — Medir, partir en renglones y repartir en caras. Aquí no se pinta: cada cara queda como
// una lista de textos con su caja, y con esa misma lista se dibujan la vista previa y la hoja, y se comprueba que no falte una letra.

/** 1 cm en puntos: muchas impresoras no llegan más al borde. */
export const MARGEN = 28.35;
/** El alto de un renglón, en tamaños de letra. */
export const ALTO = 1.28;
export type Tinta = "tinta" | "gris" | "color" | "linea";
/** `k`: de qué campo viene (vacía: un letrero nuestro, o algo que ya salió en otra cara). `y`: la base de las letras. */
export interface Texto { k: string; s: string; x: number; y: number; w: number; t: number; p: number; c: Tinta; rtl: boolean }
export interface Raya { x: number; y: number; w: number; h: number; c: Tinta; /** Puntitos, para llevar el ojo hasta el precio. */ puntos?: boolean; redonda?: boolean }
export interface EnFoto { f: File; x: number; y: number; w: number; h: number }
/** Una cara: lo que se lee de un lado. `doc`: de cuál sede o invitado es. `m`: el margen que nada pisa. */
export interface Cara { w: number; h: number; m: number; doc: number; textos: Texto[]; rayas: Raya[]; fotos: EnFoto[] }

const FAMILIAS = { sencilla: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', clasica: 'Georgia, "Times New Roman", "Noto Serif", serif' } as const;
export type Familia = keyof typeof FAMILIAS;
export const fuente = (t: number, p: number, e: number, f: Familia) => `${p} ${+(t * e).toFixed(2)}px ${FAMILIAS[f]}`;
export const esRtl = (s: string) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(s);

const NB = "\u00a0";
/** Lo que no se puede separar: un teléfono, «1 ½», «8:00 am», «$ 5». */
export const unir = (s: string) => s
  .replace(/\+?\(?\d[\d ().–-]{5,}\d/g, (m) => { const n = m.replace(/\D/g, "").length; return n >= 7 && n <= 15 ? m.replace(/ /g, NB) : m; })
  .replace(/(\d) (?=\d{1,2}\/\d|[¼-¾⅐-⅞])/g, "$1" + NB).replace(/(\d) (?=[ap]\.? ?m\b)/gi, "$1" + NB).replace(/([$€£¥₡₲₱]) (?=\d)/g, "$1" + NB);
const letras = (s: string): string[] => {
  const S = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  return S ? Array.from(new S(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment) : Array.from(s);
};

/** Mide con la misma letra y el mismo tamaño con que después se dibuja. `e`: píxeles por punto. */
export class Pluma {
  private ya = new Map<string, number>();
  private puesta = "";
  constructor(private x: CanvasRenderingContext2D, readonly e: number, readonly familia: Familia) {}
  ancho(s: string, t: number, p: number): number {
    const f = fuente(t, p, this.e, this.familia), k = f + "|" + s;
    let a = this.ya.get(k);
    if (a === undefined) {
      if (this.puesta !== f) { this.x.font = f; this.puesta = f; }
      a = this.x.measureText(s).width / this.e;
      this.ya.set(k, a);
    }
    return a;
  }
  /** En renglones. `w` puede cambiar en cada uno (al lado de una foto). Una palabra que no cabe sola se parte; nada se sale. */
  partir(texto: string, t: number, p: number, w: number | ((i: number) => number)): string[] {
    const r: string[] = [], de = (i: number) => (typeof w === "number" ? w : w(i)), cabe = (s: string) => this.ancho(s, t, p) <= de(r.length);
    for (const par of unir(texto).split("\n")) {
      let l = "";
      const pone = (q: string, sep: string): void => {
        if (cabe(l ? l + sep + q : q)) { l = l ? l + sep + q : q; return; }
        if (l) { r.push(l); l = ""; if (cabe(q)) { l = q; return; } }
        if (q.includes(NB)) { q.split(NB).filter(Boolean).forEach((z) => pone(z, " ")); return; }
        for (const c of letras(q)) { if (l && !cabe(l + c)) { r.push(l); l = ""; } l += c; }
      };
      par.split(/[^\S\u00a0\u202f]+/).filter(Boolean).forEach((q) => pone(q, " "));
      r.push(l);
    }
    return r;
  }
}

/** Una franja de la hoja. `antes`: el aire de arriba, que no cuenta al empezar una columna. `junto`: no se separa de la que sigue. */
export interface Fila { h: number; antes?: number; junto?: boolean; /** Si sobra hoja, aquí puede crecer el aire. */ aire?: boolean; pinta?: (c: Cara, x: number, y: number) => void }
export const altoDe = (l: Fila[]) => l.reduce((a, f, i) => a + f.h + (i ? f.antes ?? 0 : 0), 0);
export interface Estilo { t: number; p?: number; c?: Tinta; al?: "izq" | "centro" | "der"; /** Para dónde va el texto entero: un renglón que empieza en otro alfabeto no se voltea solo. */ rtl?: boolean }

/** Escribe un renglón ya medido dentro de una columna de ancho `w` que empieza en `x`, `y`. */
export function poner(P: Pluma, c: Cara, k: string, s: string, x: number, y: number, w: number, { t, p = 400, c: color = "tinta", al = "izq", rtl = esRtl(s) }: Estilo) {
  if (!s) return;
  const a = P.ancho(s, t, p), der = al === "der" || (al === "izq" && rtl);
  c.textos.push({ k, s, x: al === "centro" ? x + (w - a) / 2 : der ? x + w - a : x, y: y + t * ((ALTO - 1) / 2 + 0.82), w: a, t, p, c: color, rtl });
}
/** Un texto en franjas. Los cortos no se separan; en los largos no queda un renglón solo. */
export function parrafo(P: Pluma, k: string, s: string, w: number, e: Estilo & { dx?: number; antes?: number; aire?: boolean; junto?: boolean; anchoDe?: (i: number) => number }): Fila[] {
  const dx = e.dx ?? 0, de = e.anchoDe ?? (() => w - dx), L = P.partir(s, e.t, e.p ?? 400, de);
  // De qué párrafo es cada renglón: hacia dónde va lo dice el párrafo.
  const sin = (x: string) => x.replace(/\s+/g, "").length, pars = s.split("\n");
  let q = 0, van = 0;
  const rtl = L.map((l) => { while (q < pars.length - 1 && van >= sin(pars[q])) { q++; van = 0; } van += sin(l); return esRtl(pars[q]); });
  return L.map((l, i) => ({
    h: e.t * (l ? ALTO : 0.6), ...(i ? {} : { antes: e.antes, aire: e.aire }), junto: i === L.length - 1 ? !!e.junto : L.length <= 4 || !i || i === L.length - 2,
    pinta: (c, x, y) => poner(P, c, k, l, x + dx, y, de(i), { ...e, rtl: rtl[i] }),
  }));
}
/** Un título: lo más grande que quepa en dos renglones sin partir una palabra. */
export function titulo(P: Pluma, k: string, s: string, w: number, max: number, min: number, e: Omit<Estilo, "t"> & { junto?: boolean }): Fila[] {
  let t = Math.max(max, min);
  const p = e.p ?? 800;
  for (; t > min; t--) if (unir(s).split(/\s+/).every((q) => P.ancho(q, t, p) <= w) && P.partir(s, t, p, w).length <= 2) break;
  return parrafo(P, k, s, w, { ...e, t: Math.max(t, min), p });
}

/** Reparte en columnas. Lo que va junto pasa junto; si no cabe ni en una columna entera, se separa por renglones. Nunca se corta. */
export function repartir(l: Fila[], alto: (columna: number) => number): Fila[][] {
  const r: Fila[][] = [[]];
  let y = 0;
  for (let i = 0; i < l.length;) {
    let j = i;
    while (j < l.length - 1 && l[j].junto) j++;
    const va = r[r.length - 1], bloque = l.slice(i, j + 1), h = altoDe(bloque) + (va.length ? bloque[0].antes ?? 0 : 0);
    if (y + h <= alto(r.length - 1) + 0.01) { va.push(...bloque); y += h; i = j + 1; continue; }
    if (va.length) { r.push([]); y = 0; continue; }
    // Solo, y ni así: renglón por renglón, llenando esta y las que hagan falta.
    for (const f of bloque) {
      const col = r[r.length - 1], hf = f.h + (col.length ? f.antes ?? 0 : 0);
      if (col.length && y + hf > alto(r.length - 1) + 0.01) { r.push([f]); y = f.h; } else { col.push(f); y += hf; }
    }
    i = j + 1;
  }
  return r;
}
export function colocar(c: Cara, l: Fila[], x: number, y: number, extra = 0) {
  l.forEach((f, i) => { if (i) y += (f.antes ?? 0) + (f.aire ? extra : 0); f.pinta?.(c, x, y); y += f.h; });
  return y;
}

export interface Molde {
  w: number; h: number; /** Arriba, abajo y a los lados. */ m: { t: number; b: number; l: number };
  doc: number; /** Lo de arriba de la primera cara, y lo de las demás. */ cab: Fila[]; cabSig?: Fila[]; /** Abajo, en todas. */ pie?: Fila[];
  /** Cada grupo empieza en otra cara. */ grupos: Fila[][]; cols?: number; /** Entre lo de arriba y lo demás. */ sep?: number; anchoCol: number; entre?: number;
  /** Cuánto puede crecer el aire, y cuánto puede bajar todo, cuando sobra hoja. */ aire?: number; baja?: number;
}
/** Arma las caras. Null: lo de arriba y lo de abajo no dejan espacio para lo demás. */
export function paginar(M: Molde): Cara[] | null {
  const { w, h, m } = M, cols = M.cols ?? 1, entre = M.entre ?? 24, sep = M.sep ?? 14, alPie = M.pie?.length ? altoDe(M.pie) + sep : 0, r: Cara[] = [];
  const ancho = M.anchoCol * cols + entre * (cols - 1), x0 = (w - ancho) / 2;
  for (const g of M.grupos) {
    if (!g.length) continue;
    const primera = r.length, cabDe = (i: number) => (primera + i ? M.cabSig ?? [] : M.cab), altoCab = (i: number) => { const a = altoDe(cabDe(i)); return a ? a + sep : 0; };
    const libre = (i: number) => h - m.t - m.b - alPie - altoCab(i), alto = (col: number) => libre(Math.floor(col / cols));
    if (Math.min(libre(0), libre(1)) < (h - m.t - m.b) * 0.3) return null;
    const col = repartir(g, alto), n = Math.ceil(col.length / cols);
    for (let i = 0; i < n; i++) {
      let mias = col.slice(i * cols, i * cols + cols);
      if (cols > 1 && i === n - 1) { // la última, pareja: la altura más baja en que cabe
        const todo = mias.flat();
        let a = 0, b = libre(i);
        for (let v = 0; v < 12; v++) { const z = (a + b) / 2; if (repartir(todo, () => z).length <= cols) b = z; else a = z; }
        mias = repartir(todo, () => b);
      }
      const c: Cara = { w, h, m: Math.min(m.l, m.t, m.b), doc: M.doc, textos: [], rayas: [], fotos: [] }, usado = Math.max(...mias.map(altoDe)), sobra = libre(i) - usado;
      const aires = mias[0].filter((f, q) => q && f.aire).length, extra = cols === 1 && n === 1 && aires ? Math.min(M.aire ?? 0, (sobra * 0.7) / aires) : 0;
      const dy = n === 1 && M.grupos.length === 1 ? Math.min(M.baja ?? 0, Math.max(0, sobra - extra * aires) * 0.3) : 0;
      const y = m.t + altoCab(i) + dy;
      colocar(c, cabDe(i), x0, m.t + dy);
      mias.forEach((l, q) => colocar(c, l, x0 + q * (M.anchoCol + entre), y, extra));
      if (M.pie?.length) { const antes = c.textos.length; colocar(c, M.pie, x0, h - m.b - altoDe(M.pie)); if (r.length) c.textos.slice(antes).forEach((t) => (t.k = "")); }
      r.push(c);
    }
  }
  return r;
}
/** El tamaño más grande que no gasta más caras que el más chico: primero baja la letra y solo después se pasa a otra cara. */
export function mejor<T extends { n: number }>(tamanos: number[], f: (t: number) => T): T {
  const l = [...tamanos].sort((a, b) => a - b), min = f(l[0]);
  let r = min, a = 0, b = l.length - 1;
  while (a < b) { const q = Math.ceil((a + b) / 2), x = f(l[q]); if (x.n <= min.n) { r = x; a = q; } else b = q - 1; }
  return r;
}
