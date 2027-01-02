// contenido/motores/colores/paleta.ts — Los colores principales de una imagen. Cada código que sale es de un color que SÍ está en ella: nunca
// un promedio. Sin azar: el mismo archivo da siempre la misma paleta.
import { cx, FUENTE, lz, suelta, type Foto } from "../../../src/lib/kop/fotos";
import { fallar } from "../../../src/lib/kop/fallo";
import { sigue } from "../../../src/lib/kop/rastro";
import { hexDe, labDe, lejos, numeroDe, partes, rgbDe, type Lab } from "./color";

/** Cuántos puntos se miran, repartidos por toda la imagen. */
const PUNTOS = 250_000;
/** Se lee por franjas de este alto, en su tamaño original: la imagen completa nunca se copia a un lienzo. */
const FRANJA = 256;
/** Más de esto a lo ancho no cabe en un lienzo, y saldría vacío sin avisar (Safari, 32.767). */
const ANCHO = 32_000;
/** Más transparente que esto (de 255), no se cuenta. */
const VISIBLE = 26;
/** Dos colores más cerca que esto (OKLab) son el mismo para el ojo. */
const IGUALES = 0.045;
/** Lo que ocupa menos que esto de la imagen no es un color suyo: es ruido. */
const MINIMO = 0.008;
/** Sobre un fondo de un solo color (LISO de la imagen o más: un logo, un letrero) no hay ruido que temer, y unas letras delgadas ocupan muy
    poco: basta con FINO, si es claramente otro color (OTRO) y no un tono del borde, a medio camino entre el fondo y otro que ya está (BORDE). */
const LISO = 0.4, FINO = 0.001, OTRO = 0.13, BORDE = 0.06;
/** Un color más vivo que VIVO pesa al menos RESERVA al escoger: un logo rojo chico no se pierde en mucho blanco. */
const VIVO = 0.1, RESERVA = 0.15;

/** Un color de la imagen y qué parte ocupa. */
export interface Grupo { hex: string; lab: Lab; parte: number }

/** Cuántas veces sale cada color. Los tonos que inventa un borde suavizado (a medio camino entre los dos lados) no se cuentan. */
async function contar(a: Foto, avance?: (p: number) => void): Promise<Map<number, number>> {
  const { w, h } = a, paso = Math.max(1, Math.ceil(Math.sqrt((w * h) / PUNTOS))), firmes = new Map<number, number>(), todos = new Map<number, number>();
  if (w > ANCHO) fallar("imagen_grande");
  // De cada cuadro de `paso` × `paso`, un punto en un lugar distinto (siempre el mismo para el mismo cuadro): con un salto parejo, unas rayas o
  // una trama finas caían siempre entre dos puntos y su color no salía.
  const lugar = (qx: number, qy: number) => { let k = Math.imul(qx + 1, 0x9e3779b1) ^ Math.imul(qy + 1, 0x85ebca6b); k = Math.imul(k ^ (k >>> 15), 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39); return (k ^ (k >>> 15)) >>> 0; };
  const c = lz(w, Math.min(h, FRANJA + 4)), x = cx(c, { willReadFrequently: true });
  let nFirmes = 0, nTodos = 0;
  try {
    for (let y0 = 0; y0 < h; y0 += FRANJA) {
      const top = Math.max(0, y0 - 2), fin = Math.min(h, y0 + FRANJA), alto = Math.min(h, fin + 2) - top;
      x.clearRect(0, 0, w, c.height);
      x.drawImage(a.img, 0, top, w, alto, 0, 0, w, alto);
      const d = x.getImageData(0, 0, w, alto).data;
      /** Lo que separa dos puntos, contando lo transparentes que son. */
      const dist = (i: number, j: number) => {
        const p = d[i + 3] / 255, q = d[j + 3] / 255;
        return Math.hypot(d[i] * p - d[j] * q, d[i + 1] * p - d[j + 1] * q, d[i + 2] * p - d[j + 2] * q, d[i + 3] - d[j + 3]);
      };
      const enMedio = (i: number, m: number, n: number) => { const t = dist(m, n); if (t < 40) return false; const p = dist(i, m), q = dist(i, n); return p > 8 && q > 8 && p + q < t * 1.05; };
      for (let cy = Math.floor(y0 / paso); cy * paso < fin; cy++) for (let qx = 0; qx * paso < w; qx++) {
        const k0 = lugar(qx, cy), px = qx * paso + (k0 % paso), y = cy * paso + ((k0 >>> 12) % paso);
        if (px >= w || y < y0 || y >= fin) continue;
        const i = ((y - top) * w + px) * 4;
        if (d[i + 3] < VISIBLE) continue;
        const n = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        todos.set(n, (todos.get(n) ?? 0) + 1); nTodos++;
        let borde = false;
        for (let k = 1; k <= 2 && !borde; k++) borde = (px >= k && px + k < w && enMedio(i, i - 4 * k, i + 4 * k)) || (y >= k && y + k < h && enMedio(i, i - 4 * k * w, i + 4 * k * w));
        if (!borde) { firmes.set(n, (firmes.get(n) ?? 0) + 1); nFirmes++; }
      }
      avance?.(fin / h);
      sigue();
      await new Promise((r) => setTimeout(r)); // la pantalla sigue viva
    }
  } finally { suelta(c); }
  return nFirmes < nTodos * 0.05 ? todos : firmes;
}

interface Monton { n: number; lab: Lab; /** Los colores exactos: [color, veces]. */ son: [number, number][] }
const medio = (ms: Monton[]): Lab => { const n = ms.reduce((s, m) => s + m.n, 0), de = (k: 0 | 1 | 2) => ms.reduce((s, m) => s + m.lab[k] * m.n, 0) / n; return [de(0), de(1), de(2)]; };
const juntar = (ms: Monton[]): Monton => ({ n: ms.reduce((s, m) => s + m.n, 0), lab: medio(ms), son: ms.flatMap((m) => m.son) });
const masCerca = (p: Lab, l: { lab: Lab }[]) => { let i = 0, d = Infinity; l.forEach((q, k) => { const e = lejos(p, q.lab); if (e < d) { d = e; i = k; } }); return { i, d }; };

/** Lo que separa dos colores para el ojo. OKLab exagera en lo casi negro: ahí #000000 y #0A0000, que un JPG mezcla, se ven iguales. */
const separa = (p: Lab, q: Lab) => lejos(p, q) * Math.min(1, Math.max(p[0], q[0]) / 0.25) ** 2;
/** Lo que separa un color de la recta entre otros dos. */
function deLaRecta(p: Lab, a: Lab, b: Lab): number {
  const v = b.map((x, i) => x - a[i]), k = Math.max(0, Math.min(1, v.reduce((s, x, i) => s + x * (p[i] - a[i]), 0) / (v.reduce((s, x) => s + x * x, 0) || 1)));
  return lejos(p, [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k]);
}
/** Los colores de letras y líneas delgadas, del más notorio al menos. */
function finos(hay: Monton[], resto: Monton[], total: number): Monton[] {
  const fondo = hay.reduce((p, q) => (q.n > p.n ? q : p)), l = [...hay], pueden = resto.filter((g) => g.n >= Math.max(8, total * FINO));
  for (;;) {
    let va: Monton | null = null, mejor = 0;
    for (const g of pueden) {
      const d = Math.min(...l.map((x) => separa(g.lab, x.lab))), p = g.n * d ** 2;
      if (p > mejor && d >= OTRO && !l.some((a) => a !== fondo && deLaRecta(g.lab, fondo.lab, a.lab) < BORDE)) { mejor = p; va = g; }
    }
    if (!va) return l;
    l.push(va);
  }
}

/** El color que representa a un montón: el que más se repite, si es liso; si no, el que de verdad está y queda más cerca del centro. */
function suyo(m: Monton): number {
  const [n, veces] = m.son.reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
  if (veces >= m.n * 0.08) return n;
  return m.son.map(([c, v]) => ({ c, v, d: lejos(labDe(c), m.lab) })).reduce((a, b) => (b.d < a.d || (b.d === a.d && (b.v > a.v || (b.v === a.v && b.c < a.c))) ? b : a)).c;
}

/** Los colores distintos de la imagen, del que más ocupa al que menos. Vacío: todo es transparente. */
export async function mirarColores(a: Foto, avance?: (p: number) => void): Promise<Grupo[]> {
  const cuenta = await contar(a, avance), cubos = new Map<number, Monton & { s: [number, number, number] }>();
  if (!cuenta.size) return [];
  for (const [n, v] of cuenta) {
    const [r, g, b] = partes(n), k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3), l = labDe(n);
    let m = cubos.get(k);
    if (!m) cubos.set(k, (m = { n: 0, lab: l, son: [], s: [0, 0, 0] }));
    m.n += v; m.son.push([n, v]); l.forEach((q, i) => { m.s[i] += q * v; });
  }
  const ms: Monton[] = [...cubos].sort(([p], [q]) => p - q).map(([, m]) => ({ n: m.n, son: m.son, lab: [m.s[0] / m.n, m.s[1] / m.n, m.s[2] / m.n] }));
  // Los centros: el que más ocupa y, cada vez, el que más falta hace. Después se acomodan (k-medias).
  const cerca = ms.map(() => Infinity);
  let centros: { lab: Lab }[] = [], van: number[] = [];
  for (let k = 0; k < 28; k++) {
    let i = 0, mejor = -1;
    ms.forEach((m, j) => { const p = k ? m.n * cerca[j] ** 2 : m.n; if (p > mejor) { mejor = p; i = j; } });
    if (k && mejor <= 0) break;
    centros.push({ lab: ms[i].lab });
    ms.forEach((m, j) => { cerca[j] = Math.min(cerca[j], lejos(m.lab, ms[i].lab)); });
  }
  let grupos: Monton[] = [];
  for (let v = 0; v < 12; v++) {
    const ahora = ms.map((m) => masCerca(m.lab, centros).i);
    if (v && ahora.every((x, i) => x === van[i])) break;
    van = ahora;
    grupos = centros.map((_, i) => ms.filter((_m, j) => van[j] === i)).filter((l) => l.length).map(juntar);
    if (grupos.length < centros.length) van = [];
    centros = grupos;
  }
  // Los casi iguales son uno.
  for (;;) {
    let d = IGUALES, par: [number, number] | null = null;
    for (let i = 0; i < grupos.length; i++) for (let j = i + 1; j < grupos.length; j++) { const e = separa(grupos[i].lab, grupos[j].lab); if (e < d) { d = e; par = [i, j]; } }
    if (!par) break;
    const [i, j] = par;
    grupos[i] = juntar([grupos[i], grupos[j]]);
    grupos.splice(j, 1);
  }
  const total = grupos.reduce((s, g) => s + g.n, 0), l = grupos.filter((g) => g.n >= total * MINIMO), mayor = l.length ? l : [grupos.reduce((p, q) => (q.n > p.n ? q : p))];
  const quedan = [...cuenta.values()].reduce((p, q) => Math.max(p, q), 0) >= total * LISO ? finos(mayor, grupos.filter((g) => !mayor.includes(g)), total) : mayor;
  return ordenar(quedan.map((g) => { const c = suyo(g); return { hex: hexDe(c), lab: labDe(c), parte: g.n / total }; }));
}
const ordenar = (l: Grupo[]) => [...l].sort((p, q) => q.parte - p.parte || (p.hex < q.hex ? -1 : 1));

/** Los `n` que mejor cuentan la imagen. Si hay menos, da los que hay: no inventa. */
export function escoger(grupos: Grupo[], n: number): Grupo[] {
  const l = grupos.map((g) => ({ ...g, peso: Math.hypot(g.lab[1], g.lab[2]) >= VIVO ? Math.max(RESERVA, g.parte) : g.parte }));
  while (l.length > n) {
    let menos = Infinity, a = 0, b = 1;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = l[i].peso, q = l[j].peso, e = ((p * q) / (p + q)) * lejos(l[i].lab, l[j].lab) ** 2; if (e < menos) { menos = e; a = i; b = j; } }
    const [si, no] = l[a].peso >= l[b].peso ? [a, b] : [b, a]; // se queda uno de los dos, no la mezcla
    l[si] = { ...l[si], parte: l[si].parte + l[no].parte, peso: Math.max(l[si].peso, l[si].parte + l[no].parte) };
    l.splice(no, 1);
  }
  return ordenar(l.map(({ hex, lab, parte }) => ({ hex, lab, parte })));
}

// ── Un punto de la foto ─────────────────────────────────────────────────────
/** El color de un punto de la imagen original: el que más se repite en su cuadro de 5 × 5, entre los que se parecen al del centro (así, en
    una línea delgada, no gana el fondo). Null si ahí es transparente. */
export function leerPunto(a: Foto, px: number, py: number): string | null {
  const x0 = Math.max(0, px - 2), y0 = Math.max(0, py - 2), w = Math.min(a.w, px + 3) - x0, h = Math.min(a.h, py + 3) - y0, c = lz(w, h);
  try {
    const x = cx(c, { willReadFrequently: true });
    x.drawImage(a.img, x0, y0, w, h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, en = ((py - y0) * w + px - x0) * 4, color = (i: number) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    if (d[en + 3] < VISIBLE) return null;
    const centro = color(en), l = labDe(centro), veces = new Map<number, number>();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= VISIBLE && lejos(labDe(color(i)), l) < IGUALES) veces.set(color(i), (veces.get(color(i)) ?? 0) + 1);
    return hexDe([...veces].sort(([p, n], [q, m]) => m - n || lejos(labDe(p), l) - lejos(labDe(q), l) || p - q)[0][0]);
  } finally { suelta(c); }
}
/** Cuántos píxeles de la imagen se ven en la ampliación, a lo ancho. Siempre impar: hay uno en el centro. */
export const ladoDe = (a: Foto) => Math.max(15, Math.round(Math.max(a.w, a.h) / 60)) | 1;
/** La ampliación alrededor de un punto, en un cuadro de S × S, con cada píxel a la vista. */
export function ampliar(x: CanvasRenderingContext2D, a: Foto, px: number, py: number, S: number) {
  const n = ladoDe(a), k = S / n, izq = px - (n >> 1), arr = py - (n >> 1), x0 = Math.max(0, izq), y0 = Math.max(0, arr), w = Math.min(a.w, izq + n) - x0, h = Math.min(a.h, arr + n) - y0, r = Math.max(k, 9);
  x.imageSmoothingEnabled = false;
  x.drawImage(a.img, x0, y0, w, h, (x0 - izq) * k, (y0 - arr) * k, w * k, h * k);
  for (const [color, ancho] of [["#000", 5], ["#fff", 2]] as const) { x.strokeStyle = color; x.lineWidth = ancho; x.strokeRect((S - r) / 2 - 2, (S - r) / 2 - 2, r + 4, r + 4); }
}

// ── La paleta como imagen ───────────────────────────────────────────────────
const LADO = 360, ESP = 40, LETRERO = 120;
/** Dónde va cada cuadro. */
export function plano(n: number) {
  const col = n <= 3 ? n : n === 4 ? 2 : n <= 6 || n === 9 ? 3 : 4, filas = Math.ceil(n / col);
  return { w: ESP + col * (LADO + ESP), h: ESP + filas * (LADO + LETRERO + ESP), en: Array.from({ length: n }, (_, i) => ({ x: ESP + (i % col) * (LADO + ESP), y: ESP + Math.floor(i / col) * (LADO + LETRERO + ESP) })) };
}
export function pintarPaleta(x: CanvasRenderingContext2D, colores: string[]) {
  const p = plano(colores.length);
  x.fillStyle = "#FFFFFF";
  x.fillRect(0, 0, p.w, p.h);
  x.textBaseline = "top";
  colores.forEach((hex, i) => {
    const { x: cxx, y } = p.en[i];
    x.fillStyle = hex;
    x.fillRect(cxx, y, LADO, LADO);
    x.strokeStyle = "#D4D4D8"; x.lineWidth = 2;
    x.strokeRect(cxx, y, LADO, LADO);
    x.fillStyle = "#1B1B1F"; x.font = `700 52px ${FUENTE}`;
    x.fillText(hex, cxx, y + LADO + 16, LADO);
    x.fillStyle = "#55555E"; x.font = `400 30px ${FUENTE}`;
    x.fillText(`RGB ${rgbDe(hex)}`, cxx, y + LADO + 78, LADO);
  });
}
/** ¿La imagen guardada mide lo que debe y cada cuadro tiene el color de su código? */
export function estaBien(img: CanvasImageSource, w: number, h: number, colores: string[]): boolean {
  const p = plano(colores.length);
  if (w !== p.w || h !== p.h) return false;
  const c = lz(w, h), x = cx(c, { willReadFrequently: true });
  try {
    x.drawImage(img, 0, 0);
    return colores.every((hex, i) => [0.1, 0.5, 0.9].every((k) => { const d = x.getImageData(p.en[i].x + LADO * k, p.en[i].y + LADO * k, 1, 1).data; return ((d[0] << 16) | (d[1] << 8) | d[2]) === numeroDe(hex); }));
  } finally { suelta(c); }
}
