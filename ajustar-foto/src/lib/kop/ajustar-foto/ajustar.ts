// src/lib/kop/ajustar-foto/ajustar.ts — hk9 · Una foto (o varias) al formato que pide Instagram.
//
// Cada resultado tiene su `pintar…`, que dibuja en las medidas finales sobre el lienzo que le den: la caja lo usa con uno chico
// para la vista en vivo y el motor con el de verdad. Así lo que se ve es lo que sale.
// El carrusel va lámina por lámina: 20 no caben en un solo lienzo de iPhone (16,7 megapíxeles).

import { aBlob } from "../lienzo";
import { fallar } from "../fallo";
import { PROP, FUENTE, aImagen, caber, conHueco, cx, enChico, fondoDe, limpiaNombre, liso, llenar, lz, medida, nom, suelta, textoEnCaja, type Foco, type Foto } from "../fotos";

export { PROP };
type X = CanvasRenderingContext2D;
export interface Imagen { w: number; h: number; blob: Blob; nombre: string }

// ── Carrusel ────────────────────────────────────────────────────────────────
export interface OpcionesTira extends Foco { n: number; prop?: string; modo?: "recortar" | "completa"; fondo?: string }

/** Cuántas láminas le van bien a esta foto: las que menos recortan. */
export function laminasIdeales(w: number, h: number, prop: string) { const [pw, ph] = medida(prop); return Math.min(20, Math.max(2, Math.round((w / h) / (pw / ph)))); }

/** Dónde cae la foto sobre la tira completa de n láminas. `e`: cuánto se agranda. */
function lugar(a: { w: number; h: number }, W: number, H: number, modo: string, fx: number, fy: number) {
  const todo = modo === "completa", e = todo ? Math.min(W / a.w, H / a.h) : Math.max(W / a.w, H / a.h), w = a.w * e, h = a.h * e;
  return { e, w, h, ox: todo ? (W - w) / 2 : (W - w) * fx, oy: todo ? (H - h) / 2 : (H - h) * fy };
}
export function pintarLamina(x: X, a: Foto, i: number, { n, prop = "4:5", modo = "recortar", fondo = "#ffffff", fx = 0.5, fy = 0.5 }: OpcionesTira) {
  const [pw, ph] = medida(prop), g = lugar(a, pw * n, ph, modo, fx, fy);
  liso(x, pw, ph, modo === "completa" ? (fondo === "borroso" ? "#111" : fondo) : "#ffffff");
  x.drawImage(a.img, g.ox - i * pw, g.oy, g.w, g.h);
}
/** ¿La foto se agranda para llenar las láminas? */
export const seAgranda = (a: Foto, o: OpcionesTira) => { const [pw, ph] = medida(o.prop ?? "4:5"); return lugar(a.real, pw * o.n, ph, o.modo ?? "recortar", 0, 0).e > 1.05; };
export async function lamina(a: Foto, i: number, o: OpcionesTira): Promise<Imagen & { n: number; ampliada: boolean }> {
  if (!(o.n >= 2 && o.n <= 20)) fallar("opcion_mala");
  const [pw, ph] = medida(o.prop ?? "4:5");
  return { n: i + 1, ...(await aImagen(pw, ph, (x) => pintarLamina(x, a, i, o))), nombre: nom(a.f, `-${String(i + 1).padStart(2, "0")}.jpg`), ampliada: seAgranda(a, o) };
}
/** Una foto → n láminas en orden, que se deslizan sin corte. */
export async function* carrusel(a: Foto, o: OpcionesTira) { for (let i = 0; i < Math.max(1, o.n); i++) yield await lamina(a, i, o); }

/** Qué tan «ocupada» está cada unión, de 0 a 1. Es una pista: no reconoce caras ni letras. Recibe el mismo corrimiento que el corte. */
export function revisarUniones(a: Foto, { n, prop = "4:5", modo = "recortar", fondo = "#ffffff", fx = 0.5, fy = 0.5 }: OpcionesTira) {
  const [pw, ph] = medida(prop), e = 200 / ph, c = lz(pw * n * e, ph * e), x = cx(c), W = c.width, H = c.height, g = lugar(a, W, H, modo, fx, fy);
  liso(x, W, H, modo === "completa" && fondo !== "borroso" ? fondo : "#ffffff");
  x.drawImage(a.img, g.ox, g.oy, g.w, g.h);
  const d = x.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  suelta(c);
  // Una letra o una cara cruzada deja muchos cambios cortos juntos: se mira el peor pedazo de 24 px de alto a cada unión.
  const borde = (px: number, y: number) => (Math.abs(L[y * W + px] - L[y * W + px - 1]) + Math.abs(L[y * W + px] - L[(y - 1) * W + px]) > 45 ? 1 : 0);
  const nota = (px: number) => { let peor = 0; for (let y = 1; y + 24 <= H; y += 6) { let s = 0, k = 0; for (let j = y; j < y + 24; j++) for (let i = Math.max(1, px - 10); i < Math.min(W, px + 10); i++) { s += borde(i, j); k++; } peor = Math.max(peor, s / k); } return peor; };
  return Array.from({ length: n - 1 }, (_, i) => { const v = nota(Math.round((W * (i + 1)) / n)); return { union: i + 1, ocupada: Math.round(v * 100) / 100, aviso: v > 0.12 }; });
}

// ── Cuadrícula ──────────────────────────────────────────────────────────────
export interface OpcionesCuadricula extends Foco { filas: number; prop?: string }
/** `subir` (desde 1) es el turno de publicación: la de abajo a la derecha va primero. */
export function lugarDe(subir: number, filas: number) { const k = 3 * filas - subir; return { columna: k % 3, fila: Math.floor(k / 3) }; }
export function pintarPieza(x: X, a: Foto, subir: number, { filas, prop = "3:4", fx = 0.5, fy = 0.5 }: OpcionesCuadricula) {
  const [pw, ph] = medida(prop), { columna, fila } = lugarDe(subir, filas), g = lugar(a, pw * 3, ph * filas, "recortar", fx, fy);
  liso(x, pw, ph, "#ffffff");
  x.drawImage(a.img, g.ox - columna * pw, g.oy - fila * ph, g.w, g.h);
}
export const piezaSeAgranda = (a: Foto, { filas, prop = "3:4" }: OpcionesCuadricula) => { const [pw, ph] = medida(prop); return lugar(a.real, pw * 3, ph * filas, "recortar", 0, 0).e > 1.05; };
export async function pieza(a: Foto, subir: number, o: OpcionesCuadricula) {
  if (!(o.filas >= 1 && o.filas <= 6)) fallar("opcion_mala");
  const [pw, ph] = medida(o.prop ?? "3:4");
  return { subir, ...lugarDe(subir, o.filas), ...(await aImagen(pw, ph, (x) => pintarPieza(x, a, subir, o))), nombre: nom(a.f, `-subir-${String(subir).padStart(2, "0")}.jpg`) };
}
export async function* cuadricula(a: Foto, o: OpcionesCuadricula) { for (let s = 1; s <= Math.max(1, 3 * o.filas); s++) yield await pieza(a, s, o); }

// ── Completa ────────────────────────────────────────────────────────────────
export interface OpcionesCompleta { prop?: string; fondo?: string; /** 0..0.2 */ margen?: number }
export function pintarCompleta(x: X, a: Foto, { prop = "4:5", fondo = "#ffffff", margen = 0 }: OpcionesCompleta) {
  const [W, H] = medida(prop), m = Math.round(W * margen);
  fondoDe(x, a, W, H, fondo);
  caber(x, a, m, m, W - 2 * m, H - 2 * m);
}
/** Qué parte se habría perdido al recortar, de 0 a 100. */
export const perdida = (a: Foto, prop = "4:5") => { const [W, H] = medida(prop), r = a.w / a.h, q = W / H; return Math.round(100 * (1 - Math.min(r, q) / Math.max(r, q))); };
export async function completa(a: Foto, o: OpcionesCompleta = {}): Promise<Imagen & { perdida: number }> {
  const [W, H] = medida(o.prop ?? "4:5");
  return { ...(await aImagen(W, H, (x) => pintarCompleta(x, a, o))), nombre: nom(a.f, "-completa.jpg"), perdida: perdida(a, o.prop) };
}

// ── Foto de perfil ──────────────────────────────────────────────────────────
/** zoom < 1 deja aire (para logos). */
export interface OpcionesPerfil extends Foco { zoom?: number; fondo?: string; transparente?: boolean; lado?: number }
export function pintarPerfil(x: X, a: Foto, { zoom = 1, fx = 0.5, fy = 0.5, fondo = "#ffffff", transparente = false, lado = 1080 }: OpcionesPerfil) {
  if (transparente) { x.beginPath(); x.arc(lado / 2, lado / 2, lado / 2, 0, 7); x.clip(); }
  const e = Math.max(lado / a.w, lado / a.h) * zoom, w = a.w * e, h = a.h * e;
  if (!(transparente && zoom >= 1)) liso(x, lado, lado, fondo);
  x.drawImage(a.img, (lado - w) * fx, (lado - h) * fy, w, h);
}
/** Cuadrada para subir; `transparente` da el círculo en PNG. `chicas`: cómo se ve en la app. */
export async function perfil(a: Foto, o: OpcionesPerfil = {}): Promise<Imagen & { chicas: { t: number; u: string }[] }> {
  const lado = o.lado ?? 1080;
  let chicas: { t: number; u: string }[] = [];
  const r = await aImagen(lado, lado, (x, c) => { pintarPerfil(x, a, o); chicas = [150, 77, 32].map((t) => ({ t, u: enChico(c, t, t, { circulo: true }) })); }, o.transparente ? "image/png" : "image/jpeg");
  return { ...r, nombre: nom(a.f, o.transparente ? "-circulo.png" : "-perfil.jpg"), chicas };
}

// ── Vista del perfil ────────────────────────────────────────────────────────
/** El menor número de arrastres para pasar del orden de hoy al que se quiere. `fijas`: clavadas arriba, que no se mueven. */
export function movimientos<T extends string | number>(hoy: T[], quiero: T[], fijas: T[] = []): { pasos: { mueve: T; despuesDe: T | null }[]; final: T[] } {
  const F = new Set(fijas), a = hoy.filter((x) => !F.has(x)), b = quiero.filter((x) => !F.has(x));
  if (a.length !== b.length || a.some((x) => !b.includes(x))) fallar("opcion_mala");
  if (hoy.some((x, i) => F.has(x) && quiero[i] !== x)) fallar("fija_movida");
  const pos = new Map(b.map((x, i) => [x, i])), s = a.map((x) => pos.get(x)!), L = s.map(() => 1), P = s.map(() => -1);
  let fin = s.length ? 0 : -1;
  for (let i = 0; i < s.length; i++) { for (let j = 0; j < i; j++) if (s[j] < s[i] && L[j] + 1 > L[i]) { L[i] = L[j] + 1; P[i] = j; } if (L[i] > L[fin]) fin = i; }
  const quieta = new Set<T>();
  for (let i = fin; i >= 0; i = P[i]) quieta.add(a[i]);
  const pasos: { mueve: T; despuesDe: T | null }[] = [], v = [...a];
  b.forEach((id, i) => {
    if (quieta.has(id)) return;
    v.splice(v.indexOf(id), 1);
    const ant = i ? b[i - 1] : null;
    v.splice(ant === null ? 0 : v.indexOf(ant) + 1, 0, id);
    pasos.push({ mueve: id, despuesDe: ant });
    quieta.add(id);
  });
  return { pasos, final: v };
}
/** Cómo va quedando el perfil. `quiero`: el orden final; `hoy`: las ya publicadas, en su orden; las demás se publican de la última a la primera. */
export function pasoAPaso<T extends string | number>(quiero: T[], hoy: T[], fijas: T[] = []) {
  const F = new Set(fijas), P = new Set(hoy), arriba = quiero.filter((x) => F.has(x) && P.has(x)), publicadas = hoy.filter((x) => !F.has(x)), nuevas = quiero.filter((x) => !P.has(x));
  const vistas: { orden: T[]; publica: T | null }[] = [{ orden: [...arriba, ...publicadas], publica: null }];
  for (let i = nuevas.length - 1; i >= 0; i--) vistas.push({ orden: [...arriba, ...nuevas.slice(i), ...publicadas], publica: nuevas[i] });
  // Una nueva que se fija al publicarla sube a su puesto: eso ya lo hace la app.
  const nuevasFijas = nuevas.filter((x) => F.has(x)), antes = [...quiero.filter((x) => F.has(x)), ...nuevas.filter((x) => !F.has(x)), ...publicadas];
  return { vistas, nuevasFijas, mover: movimientos(antes, quiero, fijas).pasos };
}
const CELDA = 270, CALLE = 4;
export const medidaVista = (n: number): [number, number] => [CELDA * 3 + CALLE * 2, Math.ceil(n / 3) * (CELDA * 4 / 3 + CALLE) - CALLE];
/** La cuadrícula como una sola imagen, con los recortes 3:4 del perfil. Las fotos se piden de a una. */
export async function vistaPerfil(cuantas: number, foto: (i: number) => Promise<Foto> | Foto): Promise<Imagen> {
  const [W, H] = medidaVista(cuantas), c = lz(W, H), x = cx(c), h = (CELDA * 4) / 3;
  try {
    liso(x, W, H, "#ffffff");
    for (let i = 0; i < cuantas; i++) llenar(x, await foto(i), (i % 3) * (CELDA + CALLE), Math.floor(i / 3) * (h + CALLE), CELDA, h);
    return { w: W, h: H, blob: await aBlob(c, "image/jpeg", 0.92), nombre: "perfil.jpg" };
  } finally { suelta(c); }
}

// ── Portada de Reel ─────────────────────────────────────────────────────────
/** Lo que tapan los botones. Guía aproximada: cambia según el celular. */
export const ZONA = { arriba: 0.14, abajo: 0.35, izq: 0.06, der: 0.06 };
export interface OpcionesPortada extends Foco { titulo?: string; color?: string; placa?: string | null; y?: number }
export function pintarPortada(x: X, a: Foto, { titulo = "", color = "#ffffff", placa = "rgba(0,0,0,.55)", fx = 0.5, fy = 0.5, y = 0.45 }: OpcionesPortada) {
  const W = 1080, H = 1920, m = (H - 1440) / 2;
  liso(x, W, H, "#ffffff");
  llenar(x, a, 0, 0, W, H, fx, fy);
  if (titulo.trim()) textoEnCaja(x, titulo, 90, m + 60, W - 180, 1440 - 120, { color, placa, max: 120, y });
}
export async function portadaReel(a: Foto, o: OpcionesPortada = {}): Promise<Imagen & { enPerfil: string }> {
  let enPerfil = "";
  const r = await aImagen(1080, 1920, (x, c) => { pintarPortada(x, a, o); enPerfil = enChico(c, 270, 360, { sy: 240, sh: 1440 }); });
  return { ...r, nombre: nom(a.f, "-portada.jpg"), enPerfil };
}

// ── Portadas de destacadas ──────────────────────────────────────────────────
export interface Destacada { nombre: string; icono?: string; foto?: Foto | null }
export interface EstiloDestacadas { fondo?: string; tinta?: string; conNombre?: boolean }
/** Lo importante cabe en el círculo del centro. */
export function pintarDestacada(x: X, it: Destacada, { fondo = "#F3E8DC", tinta = "#2B2320", conNombre = false }: EstiloDestacadas) {
  const W = 1080, H = 1920;
  liso(x, W, H, fondo);
  if (it.foto) return llenar(x, it.foto, 0, (H - W) / 2, W, W);
  x.fillStyle = tinta; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `400 ${conNombre ? 300 : 380}px ${FUENTE}`;
  if (it.icono) x.fillText(it.icono, W / 2, H / 2 - (conNombre ? 70 : 0));
  if ((conNombre || !it.icono) && it.nombre.trim()) textoEnCaja(x, it.nombre, W / 2 - 300, it.icono ? H / 2 + 110 : H / 2 - 160, 600, it.icono ? 140 : 320, { color: tinta, max: it.icono ? 100 : 170 });
}
export async function destacada(it: Destacada, i: number, o: EstiloDestacadas = {}): Promise<Imagen & { n: number; circulo: string }> {
  let circulo = "";
  const r = await aImagen(1080, 1920, (x, c) => { pintarDestacada(x, it, o); circulo = enChico(c, 154, 154, { sy: 420, sh: 1080, circulo: true }); }, "image/png");
  return { n: i + 1, ...r, nombre: `${String(i + 1).padStart(2, "0")}-${limpiaNombre(it.nombre) || "destacada"}.png`, circulo };
}
export async function* destacadas(items: Destacada[], o: EstiloDestacadas = {}) {
  if (!items.length) fallar("vacio");
  for (const [i, it] of items.entries()) yield await destacada(it, i, o);
}

// ── Collage ─────────────────────────────────────────────────────────────────
type Hueco = [number, number, number, number];
/** Plantillas en fracciones [x, y, w, h]. */
export const COLLAGES: Record<number, Record<string, Hueco[]>> = {
  2: { filas: [[0, 0, 1, .5], [0, .5, 1, .5]], columnas: [[0, 0, .5, 1], [.5, 0, .5, 1]] },
  3: { "una-y-dos": [[0, 0, 1, .56], [0, .56, .5, .44], [.5, .56, .5, .44]], filas: [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]] },
  4: { cuadros: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]], "una-y-tres": [[0, 0, 1, .6], [0, .6, 1 / 3, .4], [1 / 3, .6, 1 / 3, .4], [2 / 3, .6, 1 / 3, .4]] },
  5: { mixto: [[0, 0, .5, .4], [.5, 0, .5, .4], [0, .4, 1, .3], [0, .7, .5, .3], [.5, .7, .5, .3]] },
  6: { cuadros: [0, 1, 2].flatMap((f) => [0, 1].map((c): Hueco => [c * .5, f / 3, .5, 1 / 3])) },
};
export interface OpcionesCollage { prop?: string; plantilla?: string; espacio?: number; fondo?: string; redondo?: number }
/** Los huecos en píxeles de la imagen final. */
export function huecos(n: number, { prop = "9:16", plantilla, espacio: g = 16 }: OpcionesCollage) {
  const P = COLLAGES[n] ?? fallar("cantidad"), q = P[plantilla ?? ""] ?? Object.values(P)[0], [W, H] = medida(prop), iw = W - g, ih = H - g;
  return q.map(([a, b, w, h]) => ({ x: g + a * iw, y: g + b * ih, w: w * iw - g, h: h * ih - g }));
}
export function pintarCollage(x: X, fotos: (Foto & Foco)[], o: OpcionesCollage = {}) {
  const [W, H] = medida(o.prop ?? "9:16"), q = huecos(fotos.length, o);
  liso(x, W, H, o.fondo ?? "#ffffff");
  q.forEach((r, i) => { x.save(); x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, o.redondo ?? 0); x.clip(); llenar(x, fotos[i], r.x, r.y, r.w, r.h, fotos[i].fx, fotos[i].fy); x.restore(); });
}
export async function collage(fotos: (Foto & Foco)[], o: OpcionesCollage = {}): Promise<Imagen> {
  if (!COLLAGES[fotos.length]) fallar("cantidad");
  const [W, H] = medida(o.prop ?? "9:16");
  return { ...(await aImagen(W, H, (x) => pintarCollage(x, fotos, o), "image/jpeg", 0.94)), nombre: "collage.jpg" };
}

// ── Tira de cabina ──────────────────────────────────────────────────────────
/** 5 × 15 cm a 300 ppp. `doble`: dos iguales en una hoja de 10 × 15, para imprimir y cortar. */
export interface OpcionesTiraFotos { fondo?: string; tinta?: string; pie?: string; bn?: boolean; doble?: boolean }
export const TIRA: [number, number] = [591, 1772];
/** `k`: cuánto está encogido el lienzo (la vista en vivo). El blanco y negro toca los píxeles de verdad, no los del dibujo. */
export function pintarTira(x: X, fotos: (Foto & Foco)[], { fondo = "#ffffff", tinta = "#222222", pie = "", bn = false }: OpcionesTiraFotos, k = 1) {
  const [W, H] = TIRA, m = 34, zona = 150, n = fotos.length, fh = (H - zona - m * (n + 0.5)) / n;
  liso(x, W, H, fondo);
  fotos.forEach((f, i) => {
    const y = m + i * (fh + m);
    llenar(x, f, m, y, W - 2 * m, fh, f.fx, f.fy);
    if (!bn) return;
    const px = Math.ceil(m * k), py = Math.ceil(y * k), d = x.getImageData(px, py, Math.max(1, Math.floor((W - 2 * m) * k)), Math.max(1, Math.floor(fh * k))), p = d.data;
    for (let j = 0; j < p.length; j += 4) p[j] = p[j + 1] = p[j + 2] = Math.min(255, (0.3 * p[j] + 0.59 * p[j + 1] + 0.11 * p[j + 2] - 128) * 1.12 + 132);
    x.putImageData(d, px, py);
  });
  if (pie.trim()) textoEnCaja(x, pie, m, H - zona, W - 2 * m, zona - 20, { color: tinta, max: 52, min: 16, peso: 600 });
}
export async function tira(fotos: (Foto & Foco)[], o: OpcionesTiraFotos = {}): Promise<Imagen> {
  if (fotos.length < 2 || fotos.length > 4) fallar("cantidad");
  const [W, H] = TIRA, una = lz(W, H);
  try {
    pintarTira(cx(una), fotos, o);
    if (!o.doble) return { w: W, h: H, blob: await aBlob(una, "image/jpeg", 0.95), nombre: "tira.jpg" };
    return { ...(await aImagen(W * 2, H, (y) => { y.drawImage(una, 0, 0); y.drawImage(una, W, 0); y.strokeStyle = "rgba(128,128,128,.5)"; y.setLineDash([12, 12]); y.beginPath(); y.moveTo(W, 0); y.lineTo(W, H); y.stroke(); })), nombre: "tira-doble.jpg" };
  } finally { suelta(una); }
}
/** El círculo en PNG: ¿las esquinas quedaron transparentes? */
export async function esquinasVacias(b: Blob): Promise<boolean> {
  const i = await createImageBitmap(b), c = lz(8, 8), x = cx(c);
  x.drawImage(i, 0, 0, 8, 8, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data;
  i.close(); suelta(c);
  return d.every((v, k) => k % 4 !== 3 || v === 0);
}
export { conHueco };
