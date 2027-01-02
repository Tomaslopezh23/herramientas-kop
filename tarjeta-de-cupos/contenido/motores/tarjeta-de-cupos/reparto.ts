// contenido/motores/tarjeta-de-cupos/reparto.ts — Una sola función reparte el espacio y da cajas: la vista en vivo, el archivo y la hoja
// dibujan las mismas. Prueba de lo más grande a lo más chico y se queda con lo primero que cabe. La letra de la lista no baja de
// 32 px en 1080: si ni así cabe, no se encoge más ni se corta nada; se dice qué hacer.
import { FUENTE } from "../../../src/lib/kop/fotos";
import { lienzo } from "../../../src/lib/kop/lienzo";
import { sin, type Cuerpo, type Foto, type Modelo } from "./modelo";

export type Tono = "fondo" | "tinta" | "suave" | "acento" | "sobre" | "pista";
interface Lugar { x: number; y: number; w: number; h: number }
export interface CajaTexto extends Lugar { que: "texto"; rol: string; dato: string; lineas: string[]; tam: number; peso: number; tono: Tono; al: "left" | "center" | "right"; tachado?: boolean }
/** `llena`: la parte llena, de 0 a 1, desde abajo o desde donde se empieza a leer. */
export interface CajaForma extends Lugar { que: "forma"; rol: string; r: number; relleno?: Tono; borde?: Tono; grosor?: number; llena?: number; hacia?: "arriba" | "derecha" | "izquierda" }
export interface CajaFoto extends Lugar { que: "foto"; foto: Foto }
export type Caja = CajaTexto | CajaForma | CajaFoto;
export interface Reparto { W: number; H: number; /** Donde va todo lo importante. */ zona: Lugar; cajas: Caja[]; /** La letra más chica de la lista. */ letra: number }

export const MINIMA = 32;
/** En historia quedan libres 250 px arriba y 340 abajo, como en fotos-con-precio. La hoja, a dos píxeles por punto. */
export const MEDIDAS = { historia: [1080, 1920], publicacion: [1080, 1350], carta: [1224, 1584], a4: [1190, 1684] } as const;
export function marcoDe(m: Modelo): { W: number; H: number; zona: Lugar } {
  const [W, H] = MEDIDAS[m.medida === "hoja" ? m.papel : m.medida], [a, b, x] = m.medida === "historia" ? [250, 340, 64] : m.medida === "hoja" ? [84, 84, 84] : [64, 64, 64];
  return { W, H, zona: { x, y: a, w: W - 2 * x, h: H - a - b } };
}

// ── Medir y partir ──────────────────────────────────────────────────────────
let regla: CanvasRenderingContext2D | null = null;
const anchos = new Map<string, number>();
function ancho(t: string, tam: number, peso: number): number {
  const k = peso + t;
  let w = anchos.get(k);
  if (w === undefined) {
    regla ??= lienzo(1, 1).getContext("2d")!;
    regla.font = `${peso} 100px ${FUENTE}`;
    w = regla.measureText(t).width;
    if (anchos.size > 4000) anchos.clear();
    anchos.set(k, w);
  }
  return (w * tam) / 100 * 1.01;
}
/** Escrituras que no separan las palabras con espacios. */
const PEGADA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const trozos = (t: string, de: "word" | "grapheme"): string[] => (typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter(undefined, { granularity: de }).segment(t), (s) => s.segment) : Array.from(t));
/** En líneas que caben en `max`. Lo unido con un espacio duro («118 %», «3:45 p. m.») no se separa. Una palabra más ancha que la línea solo se parte con `fuerza`; sin ella, null. Nunca se corta. */
export function partir(t: string, tam: number, peso: number, max: number, fuerza: boolean): string[] | null {
  const r: string[] = [];
  let l = "";
  for (const q of t.split(/[ \t\n]+/).filter(Boolean)) {
    let piezas = [q];
    if (PEGADA.test(q)) { piezas = []; for (const s of trozos(q, "word")) if (piezas.length && /^[\p{P}\p{M}ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u.test(s)) piezas[piezas.length - 1] += s; else piezas.push(s); }
    for (const [i, p] of piezas.entries()) {
      const une = l + (l && !i ? " " : "") + p;
      if (ancho(une, tam, peso) <= max) { l = une; continue; }
      if (ancho(p, tam, peso) <= max) { r.push(l); l = p; continue; }
      if (!fuerza) return null;
      if (l) { r.push(l); l = ""; }
      for (const g of trozos(p, "grapheme")) { if (l && ancho(l + g, tam, peso) > max) { r.push(l); l = ""; } l += g; }
    }
  }
  if (l) r.push(l);
  return r;
}

// ── Armar ───────────────────────────────────────────────────────────────────
const ALTO = 1.3;
const entre = (a: number, b: number, k: number) => a + (b - a) * k;
interface Bloque { dato: string; lineas: string[]; tam: number; peso: number; w: number; h: number }
/** No cabe a este tamaño. */
class No extends Error {}
const no = (): never => { throw new No(); };
function bloque(t: string, tam: number, peso: number, max: number, k: number): Bloque {
  const lineas = partir(t, tam, peso, max, k === 0) ?? no();
  return { dato: t, lineas, tam, peso, w: Math.max(0, ...lineas.map((l) => ancho(l, tam, peso))), h: lineas.length * tam * ALTO };
}
type Al = CajaTexto["al"];
/** Pone un bloque en un ancho: la caja mide lo que mide el texto, no el ancho entero. */
const texto = (b: Bloque, rol: string, x: number, y: number, w: number, al: Al, tono: Tono, tachado = false): CajaTexto => ({ que: "texto", rol, dato: b.dato, lineas: b.lineas, tam: b.tam, peso: b.peso, tono, al, ...(tachado ? { tachado } : {}), x: al === "left" ? x : al === "right" ? x + w - b.w : x + (w - b.w) / 2, y, w: b.w, h: b.h });
const raya = (x: number, y: number, w: number): CajaForma => ({ que: "forma", rol: "linea", x, y, w, h: 2, r: 0, relleno: "pista" });
interface Parte { cajas: Caja[]; alto: number }
/** Dibuja el cuerpo desde (x, 0) en `w` de ancho. `alto`: lo que hay, para lo que se estira. */
type Hacer = (x: number, w: number, k: number, alto: number) => Parte;

/** Una pastilla por hora o por talla. Lo libre va lleno; lo que no está, sin relleno y tachado. */
function pastilla(x: number, y: number, w: number, h: number, b: Bloque, libre: boolean, rol: string, debajo?: Bloque): Caja[] {
  const hh = b.h + (debajo?.h ?? 0), y0 = y + (h - hh) / 2, tono: Tono = libre ? "sobre" : "suave";
  return [
    { que: "forma", rol: libre ? "libre" : "no", x, y, w, h, r: Math.min(h / 2, 30), ...(libre ? { relleno: "acento" as const } : { borde: "pista" as const, grosor: 3 }) },
    texto(b, rol, x, y0, w, "center", tono, !libre),
    ...(debajo ? [texto(debajo, "queda", x, y0 + b.h, w, "center", tono)] : []),
  ];
}
/** Pastillas iguales, en filas centradas o desde la izquierda. */
function rejilla(items: { b: Bloque; libre: boolean; debajo?: Bloque }[], x: number, w: number, s: number, rol: string, centro: boolean, min = 0): Parte {
  const pw = Math.max(min, ...items.map((i) => Math.max(i.b.w, i.debajo?.w ?? 0))) + s * 0.8, ph = Math.max(...items.map((i) => i.b.h + (i.debajo?.h ?? 0))) + s * 0.5, g = s * 0.32;
  if (pw > w + 0.5) no();
  const caben = Math.min(items.length, Math.floor((w + g) / (pw + g))), filas = Math.ceil(items.length / caben);
  // Que la última no quede con una sola: 5 en filas de 4 se ve mejor en 3 y 2.
  const por = Math.ceil(items.length / filas), cajas: Caja[] = [];
  items.forEach((it, i) => {
    const f = Math.floor(i / por), en = Math.min(por, items.length - f * por), x0 = centro ? x + (w - en * pw - (en - 1) * g) / 2 : x;
    cajas.push(...pastilla(x0 + (i % por) * (pw + g), f * (ph + g), pw, ph, it.b, it.libre, rol, it.debajo));
  });
  return { cajas, alto: filas * ph + (filas - 1) * g };
}
const baja = (c: Caja[], dy: number) => c.map((q) => ({ ...q, y: q.y + dy }));
/** Una cosa debajo de otra, con aire entre ellas. */
function pila(l: (Parte | null)[], aire: number): Parte {
  let y = 0;
  const cajas: Caja[] = [];
  for (const p of l) if (p?.alto) { if (y) y += aire; cajas.push(...baja(p.cajas, y)); y += p.alto; }
  return { cajas, alto: y };
}
const suelto = (b: Bloque, rol: string, x: number, w: number, al: Al, tono: Tono): Parte => ({ cajas: [texto(b, rol, x, 0, w, al, tono)], alto: b.h });

type De<Q> = Extract<Cuerpo, { que: Q }>;
function citas(c: De<"citas">): Hacer[] {
  const tam = (k: number) => entre(MINIMA, c.dias.length === 1 ? 104 : 72, k);
  const horas = (d: De<"citas">["dias"][number], s: number, max: number, k: number, pw: number) => d.horas.map((h) => ({ b: { ...bloque(h.dice, s, 700, max, k) }, libre: !h.ocupada, pw }));
  const apilado: Hacer = (x, w, k) => {
    const s = tam(k), pw = Math.max(...c.dias.flatMap((d) => d.horas.map((h) => ancho(h.dice, s, 700))));
    return pila(c.dias.map((d) => pila([suelto(bloque(d.nombre, Math.max(MINIMA, s * 0.9), 700, w, k), "dia", x, w, "center", "tinta"), rejilla(horas(d, s, w - s * 0.8, k, pw), x, w, s, "hora", true, pw)], s * 0.35)), s * 1.05);
  };
  const alLado: Hacer = (x, w, k) => {
    const s = tam(k), a = w * 0.3, g = 32, pw = Math.max(...c.dias.flatMap((d) => d.horas.map((h) => ancho(h.dice, s, 700)))), l: Parte[] = [];
    c.dias.forEach((d, i) => {
      const n = bloque(d.nombre, s, 700, a, k), r = rejilla(horas(d, s, w - a - g - s * 0.8, k, pw), x + a + g, w - a - g, s, "hora", false, pw), h = Math.max(n.h, r.alto);
      if (i) l.push({ cajas: [raya(x, 0, w)], alto: 2 });
      l.push({ cajas: [texto(n, "dia", x, (h - n.h) / 2, a, "left", "tinta"), ...baja(r.cajas, (h - r.alto) / 2)], alto: h });
    });
    return pila(l, entre(10, 26, k));
  };
  return [apilado, alLado];
}
function cupos(c: De<"cupos">): Hacer[] {
  const insignia = (f: De<"cupos">["filas"][number], b: Bloque, x: number, y: number, w: number, h: number, s: number): Caja[] => {
    const pw = b.w + s * 0.9;
    return [{ que: "forma", rol: f.lleno ? "no" : "libre", x: x + w - pw, y, w: pw, h, r: Math.min(h / 2, 30), ...(f.lleno ? { borde: "suave" as const, grosor: 3 } : { relleno: "acento" as const }) }, texto(b, "cupos", x + w - pw, y + (h - b.h) / 2, pw, "center", f.lleno ? "suave" : "sobre")];
  };
  const filas: Hacer = (x, w, k) => {
    const s = entre(MINIMA, 60, k), g = 28, l: Parte[] = [], bs = c.filas.map((f) => (f.dice ? bloque(f.dice, s, 700, w * 0.47 - s * 0.9, k) : null)), bw = Math.max(0, ...bs.map((b) => (b ? b.w + s * 0.9 : 0)));
    if (k && bs.some((b) => b && b.lineas.length > 2)) no();
    c.filas.forEach((f, i) => {
      const a = w - bw - g, t = pila([f.nombre ? suelto(bloque(f.nombre, s, 700, a, k), "nombre", x, a, "left", "tinta") : null, f.cuando ? suelto(bloque(f.cuando, Math.max(MINIMA, s * 0.8), 500, a, k), "cuando", x, a, "left", "suave") : null], 0), b = bs[i], bh = b ? b.h + s * 0.4 : 0, h = Math.max(t.alto, bh);
      if (i) l.push({ cajas: [raya(x, 0, w)], alto: 2 });
      l.push({ cajas: [...baja(t.cajas, (h - t.alto) / 2), ...(b ? insignia(f, b, x, (h - bh) / 2, w, bh, s) : [])], alto: h });
    });
    return pila(l, entre(8, 34, k));
  };
  const apilado: Hacer = (x, w, k) => {
    const s = entre(MINIMA, c.filas.length === 1 ? 92 : 64, k);
    return pila(c.filas.map((f) => pila([pila([f.nombre ? suelto(bloque(f.nombre, s, 700, w, k), "nombre", x, w, "center", "tinta") : null, f.cuando ? suelto(bloque(f.cuando, Math.max(MINIMA, s * 0.72), 500, w, k), "cuando", x, w, "center", "suave") : null], 0),
      f.dice ? ((b) => ({ cajas: insignia(f, b, x - (w - b.w - s * 0.9) / 2, 0, w, b.h + s * 0.45, s), alto: b.h + s * 0.45 }))(bloque(f.dice, s, 700, w - s * 0.9, k)) : null], s * 0.4)), s * 1.3);
  };
  return c.filas.length <= 3 ? [apilado, filas] : [filas];
}
function tallas(c: De<"tallas">): Hacer[] {
  const conFoto = (h: Hacer): Hacer => (x, w, k, alto) => {
    if (!c.foto) return h(x, w, k, alto);
    // Entera y sin recortar: toma lo que dejan las tallas, y nunca menos de lo que se alcanza a ver.
    const g = entre(24, 44, k), p = h(x, w, k, alto), hay = alto - p.alto - g, fh = Math.min(hay, 760, (w * c.foto.h) / c.foto.w), fw = (fh * c.foto.w) / c.foto.h;
    if (hay < entre(280, 460, k)) no();
    return pila([{ cajas: [{ que: "foto", foto: c.foto, x: x + (w - fw) / 2, y: 0, w: fw, h: fh }], alto: fh }, p], g);
  };
  const [pNo, pHay, pUna] = c.palabras;
  if (!c.columnas) return [conFoto((x, w, k) => {
    const s = entre(MINIMA, c.filas.length <= 4 ? 112 : 92, k), chica = Math.max(MINIMA, s * 0.42);
    if (!c.filas.length) return { cajas: [], alto: 0 };
    return rejilla(c.filas.map((f) => ({ b: bloque(f.talla, s, 800, w - s * 0.8, k), libre: f.estados[0] > 0, debajo: f.estados[0] === 2 ? bloque(pUna, chica, 600, w - s * 0.8, k) : undefined })), x, w, s, "talla", true, s * 1.1);
  })];
  return [conFoto((x, w, k) => {
    const s = entre(MINIMA, 54, k), g = entre(10, 18, k), n = c.columnas!.length, ts = c.filas.map((f) => bloque(f.talla, s, 800, w * 0.3, k)), a = Math.max(s * 1.6, ...ts.map((b) => b.w)) + 8, cw = (w - a - g * n) / n, en = (i: number) => x + a + g + i * (cw + g);
    const nombres = c.columnas!.map((t) => bloque(t, Math.max(MINIMA, s * 0.86), 700, cw, k)), nh = Math.max(...nombres.map((b) => b.h)), l: Parte[] = [{ cajas: nombres.map((b, i) => texto(b, "columna", en(i), nh - b.h, cw, "center", "tinta")), alto: nh }];
    c.filas.forEach((f, j) => {
      const bs = f.estados.map((e) => bloque(e === 2 ? pUna : e ? pHay : pNo, Math.max(MINIMA, s * 0.8), e ? 700 : 500, cw - 12, k)), h = Math.max(ts[j].h, ...bs.map((b) => b.h)) + s * 0.3;
      l.push({ alto: h, cajas: [texto(ts[j], "talla", x, (h - ts[j].h) / 2, a, "left", f.estados.some(Boolean) ? "tinta" : "suave", !f.estados.some(Boolean)),
        ...bs.flatMap((b, i): Caja[] => { const e = f.estados[i]; return [...(e ? [{ que: "forma" as const, rol: "libre", x: en(i), y: 0, w: cw, h, r: Math.min(h / 2, 22), ...(e === 1 ? { relleno: "acento" as const } : { borde: "acento" as const, grosor: 4 }) }] : []), texto(b, e === 2 ? "queda" : e ? "hay" : "nohay", en(i), (h - b.h) / 2, cw, "center", e === 1 ? "sobre" : e ? "tinta" : "suave")]; })] });
    });
    return pila(l, entre(7, 16, k));
  })];
}
/** El porcentaje, tan grande como deje el ancho: «118 %» no se parte ni achica lo demás. */
function grande(t: string, tam: number, w: number, k: number): Bloque {
  for (let s = tam; s > 60; s -= 6) { const l = partir(t, s, 800, w, false); if (l && l.length <= 2) return bloque(t, s, 800, w, k); }
  return bloque(t, 60, 800, w, k);
}
function colecta(c: De<"colecta">): Hacer[] {
  const dichos = (x: number, w: number, k: number, al: Al): Parte[] => [
    ...(c.pct ? [suelto(grande(c.pct, entre(84, 190, k), w, k), "pct", x, w, al, "tinta")] : []),
    ...(c.cifras ? [suelto(bloque(c.cifras, entre(36, 56, k), 600, w, k), "cifras", x, w, al, "tinta")] : []),
    ...(c.falta ? [suelto(bloque(c.falta, entre(36, 56, k), 700, w, k), "falta", x, w, al, "tinta")] : []),
  ];
  const equipos = (x: number, w: number, k: number): Parte | null => (!c.equipos.length ? null : pila(c.equipos.map((e) => {
    const s = entre(MINIMA, 44, k), d = bloque(e.dice, s, 700, w * 0.5, k), n = bloque(e.nombre || " ", s, 600, w - d.w - 20, k), t = Math.max(n.h, d.h), bh = entre(14, 26, k);
    return { cajas: [...(e.nombre ? [texto(n, "equipo", x, 0, w, "left", "tinta")] : []), texto(d, "lleva", x, 0, w, "right", "tinta"), { que: "forma", rol: "medidor", x, y: t + 4, w, h: bh, r: bh / 2, relleno: "pista", llena: e.parte, hacia: "derecha" } as CajaForma], alto: t + 4 + bh };
  }), entre(12, 30, k)));
  if (c.forma === "barra" && !c.vacio) return [(x, w, k) => {
    const bh = entre(64, 130, k), d = dichos(x, w, k, "center");
    return pila([pila(c.pct ? d.slice(0, 1) : [], 0), { cajas: [{ que: "forma", rol: "medidor", x, y: 0, w, h: bh, r: bh / 2, relleno: "pista", borde: "tinta", grosor: 4, llena: c.parte, hacia: "derecha" }], alto: bh }, pila(c.pct ? d.slice(1) : d, 6), equipos(x, w, k)], entre(22, 56, k));
  }];
  // El termómetro (o, para colorear, la barra de pie): a la izquierda, con sus marcas; a la derecha, lo que dice.
  return [(x, w, k, alto) => {
    const s = entre(MINIMA, c.vacio ? 46 : 40, k), marcas = c.rayas.map((r) => bloque(r.dice, s, c.vacio ? 700 : 600, w * 0.5, k)), mw = Math.max(...marcas.map((b) => b.w)), bulbo = c.forma === "termometro", tw = entre(84, 132, k), R = bulbo ? tw * 0.86 : 0;
    const arriba = c.vacio ? dichos(x, w, k, "center") : [], cab = pila(arriba, 8), y0 = (cab.alto ? cab.alto + 30 : 0) + s * 0.7, H = Math.min(alto - (y0 - s * 0.7), c.vacio ? 1200 : 1000);
    const y1 = y0 - s * 0.7 + H - (bulbo ? R * 1.75 : s * 0.7), tubo = y1 - y0;
    if (tubo < Math.max(300, c.rayas.length * s * ALTO)) no();
    const largo = 34, ancha = (bulbo ? R * 2 : tw), todo = ancha + 16 + largo + 14 + mw, lado = !c.vacio, ix = lado ? x : x + (w - todo) / 2, cx = ix + ancha / 2, cajas: Caja[] = [...cab.cajas];
    // El bulbo va siempre lleno y por debajo del cero: lo que se mide es el tubo.
    if (bulbo) cajas.push({ que: "forma", rol: "bulbo", x: cx - R, y: y1 - R * 0.25, w: R * 2, h: R * 2, r: R, ...(c.vacio ? { relleno: "fondo" as const } : { relleno: "acento" as const }), borde: "tinta", grosor: 4 });
    cajas.push({ que: "forma", rol: "medidor", x: cx - tw / 2, y: y0, w: tw, h: tubo, r: bulbo ? tw / 2 : 18, relleno: c.vacio ? "fondo" : "pista", borde: "tinta", grosor: 4, llena: c.vacio ? 0 : c.parte, hacia: "arriba" });
    c.rayas.forEach((r, i) => {
      const y = y1 - tubo * r.en, tx = ix + ancha + 16;
      cajas.push({ que: "forma", rol: "marca", x: cx + tw / 2 + 4, y: y - 2, w: tx + largo - cx - tw / 2 - 4, h: 4, r: 0, relleno: "tinta" }, texto(marcas[i], "marca", tx + largo + 14, y - marcas[i].h / 2, mw, "left", c.vacio ? "tinta" : "suave"));
    });
    if (!lado) return { cajas, alto: y0 - s * 0.7 + H };
    const dx = todo + 48, aw = w - dx, d = pila([pila(dichos(x + dx, aw, k, "left"), entre(4, 16, k)), equipos(x + dx, aw, k)], entre(24, 56, k));
    if (d.alto > H) no();
    return { cajas: [...cajas, ...baja(d.cajas, (H - d.alto) / 2)], alto: H };
  }];
}
function cuerpoDe(c: Cuerpo): Hacer[] {
  return c.que === "citas" ? citas(c) : c.que === "cupos" ? cupos(c) : c.que === "tallas" ? tallas(c) : colecta(c);
}
const hayCuerpo = (c: Cuerpo) => (c.que === "citas" ? c.dias.length : c.que === "cupos" || c.que === "tallas" ? c.filas.length : 1) > 0;

/** Todo, a un tamaño `k` (0: el mínimo; 1: el máximo). Null si no cabe. */
function aTamano(m: Modelo, hacer: Hacer | null, k: number): Reparto | null {
  const { W, H, zona: z } = marcoDe(m);
  try {
    const una = (t: string, rol: string, tam: number, peso: number, tono: Tono) => (t ? suelto(bloque(t, tam, peso, z.w, k), rol, z.x, z.w, "center", tono) : null);
    const cab = pila([una(m.negocio, "negocio", entre(MINIMA, 42, k), 600, "suave"), una(m.titulo, "titulo", entre(56, 104, k), 800, "tinta"), ...m.sub.map((s) => una(s, "sub", entre(34, 50, k), 600, "tinta"))], entre(2, 12, k));
    const pie = pila([una(m.hacer, "hacer", entre(36, 54, k), 700, "tinta"), una(m.hasta, "hasta", entre(MINIMA, 40, k), 600, "tinta"), una(m.actualizado, "actualizado", entre(28, 32, k), 500, "suave")], entre(4, 12, k));
    const aire = entre(22, 64, k), alto = z.h - cab.alto - pie.alto - (cab.alto ? aire : 0) - (pie.alto ? aire : 0);
    if (alto < 0) return null;
    const c = hacer ? hacer(z.x, z.w, k, alto) : { cajas: [], alto: 0 };
    if (c.alto > alto + 0.5) return null;
    // Lo que sobra se reparte: un poco entre las partes y el resto arriba y abajo, todo centrado.
    const sobra = alto - c.alto, junta = Math.min(sobra / 4, 70), y = z.y + (sobra - 2 * junta) / 2;
    let cajas = [...baja(cab.cajas, y), ...baja(c.cajas, y + cab.alto + (cab.alto ? aire : 0) + junta), ...baja(pie.cajas, z.y + z.h - pie.alto - (sobra - 2 * junta) / 2)];
    // De derecha a izquierda: el mismo reparto, en espejo.
    if (m.rtl) cajas = cajas.map((q) => ({ ...q, x: W - q.x - q.w, ...(q.que === "texto" && q.al !== "center" ? { al: q.al === "left" ? ("right" as const) : ("left" as const) } : {}), ...(q.que === "forma" && q.hacia === "derecha" ? { hacia: "izquierda" as const } : {}) }));
    const LISTA = new Set(["dia", "hora", "nombre", "cuando", "cupos", "talla", "queda", "hay", "nohay", "columna", "cifras", "falta", "equipo", "lleva", "marca"]);
    return { W, H, zona: z, cajas, letra: Math.min(200, ...cajas.flatMap((q) => (q.que === "texto" && LISTA.has(q.rol) ? [q.tam] : []))) };
  } catch (e) { if (e instanceof No) return null; throw e; }
}
const PASOS = 20;
/** El reparto más grande que cabe, o null. */
export function repartir(m: Modelo): Reparto | null {
  const l: (Hacer | null)[] = hayCuerpo(m.cuerpo) ? cuerpoDe(m.cuerpo) : [null];
  let mejor: [number, Reparto] | null = null;
  for (const h of l) {
    for (let i = PASOS; i >= 0; i--) {
      if (mejor && i <= mejor[0] + 2) break; // el primero manda, si el otro no se lee bastante más grande
      const r = aTamano(m, h, i / PASOS);
      if (r) { mejor = [i, r]; break; }
    }
  }
  return mejor?.[1] ?? null;
}
const cabe = (m: Modelo) => (hayCuerpo(m.cuerpo) ? cuerpoDe(m.cuerpo) : [null]).some((h) => aTamano(m, h, 0));
/** Qué hacer cuando no cabe: otra medida donde sí, cuántas cosas quitar, o quitar la foto. Vacío: lo que sobra es texto. */
export function consejo(m: Modelo): { historia: boolean; sinFoto: boolean; quita: number } {
  const c = m.cuerpo, n = c.que === "citas" ? c.dias.reduce((a, d) => a + d.horas.length, 0) : c.que === "colecta" ? c.equipos.length : c.filas.length;
  let quita = 0;
  for (let i = 1; i < n; i++) { const x = sin(m, i); if (!x) break; if (cabe(x)) { quita = i; break; } }
  return { historia: m.medida === "publicacion" && cabe({ ...m, medida: "historia" }), sinFoto: c.que === "tallas" && !!c.foto && cabe({ ...m, cuerpo: { ...c, foto: null } }), quita };
}
