// contenido/motores/cuentas-de-atencion/cuentas.ts — Las cuentas de las cinco herramientas: funciones puras, solo números, con toda la precisión.
// Las palabras van aparte (./personas.ts y ./otras.ts). La prueba hace las mismas cuentas por otro camino (./prueba.mjs).
import { piso, techo } from "./numeros";

// ── Personas ──
/** Cuántas personas a la vez, y cuántos chats alcanza a responder cada cantidad. El tiempo por chat ya es solo el propio: no se divide otra vez. */
export function necesita(chats: number, min: number, horas: number, utiles: number) {
  const trabajo = chats * min, deUna = horas * utiles, exacto = trabajo / deUna, n = techo(exacto);
  return { trabajo, deUna, exacto, n, llenas: n ? Math.min(1, exacto / n) : 0, caben: (p: number) => piso((p * deUna) / min) };
}

export const DIA = 1440;
/** «22:30» → 1350. */
export const aMinutos = (s: string): number | null => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export interface Franja { desde: number; hasta: number; chats: number; personas: number }
export const dura = (f: { desde: number; hasta: number }) => (f.hasta - f.desde + DIA) % DIA;
/** Las parejas que se cruzan. Una franja puede pasar de medianoche. */
export function cruces(l: { desde: number; hasta: number }[]): [number, number][] {
  const r: [number, number][] = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = (l[j].desde - l[i].desde + DIA) % DIA, b = (l[i].desde - l[j].desde + DIA) % DIA;
    if (a < dura(l[i]) || b < dura(l[j])) r.push([i, j]);
  }
  return r;
}
export interface DeFranja { i: number; pide: number; esperan: number; sinNadie: boolean }
/**
 * El día, franja por franja. Empieza después del hueco más largo (cuando cierran), así no importa en qué orden se escribieron. Lo que no se
 * alcanza pasa a la siguiente; el tiempo que sobra, no. Sin cruces: eso se mira antes.
 */
export function porFranjas(l: Franja[], min: number, utiles: number): { orden: DeFranja[]; huecos: [number, number][]; quedan: number } {
  const o = l.map((_, i) => i).sort((a, b) => l[a].desde - l[b].desde), hueco = (k: number) => (l[o[(k + 1) % o.length]].desde - l[o[k]].hasta + DIA) % DIA;
  let mayor = o.length - 1;
  o.forEach((_, k) => { if (hueco(k) > hueco(mayor)) mayor = k; });
  // Las 24 horas cubiertas: no hay hueco, y el día empieza donde lo empezó la persona.
  const desde = hueco(mayor) ? (mayor + 1) % o.length : o.indexOf(0), va = o.map((_, k) => o[(desde + k) % o.length]);
  let falta = 0;
  const orden = va.map((i): DeFranja => {
    const f = l[i], trabajo = f.chats * min, deUna = (dura(f) / 60) * utiles;
    falta = Math.max(0, falta + trabajo - f.personas * deUna);
    return { i, pide: techo(trabajo / deUna), esperan: techo(falta / min), sinNadie: f.chats > 0 && f.personas === 0 };
  });
  const huecos = va.slice(1).flatMap((i, k): [number, number][] => (l[va[k]].hasta === l[i].desde ? [] : [[l[va[k]].hasta, l[i].desde]]));
  return { orden, huecos, quedan: orden.at(-1)?.esperan ?? 0 };
}

/** Horas para dejar la bandeja al día; null si no se alcanza nunca. `hacenFalta`: las personas con que sí se alcanza. */
export function alDia(pendientes: number, nuevos: number, personas: number, min: number, utiles: number) {
  const trabajo = pendientes * min, entra = nuevos * min, sale = personas * utiles, libre = sale - entra;
  return { trabajo, entra, sale, libre, horas: !pendientes ? 0 : libre > 1e-9 ? trabajo / libre : null, hacenFalta: piso(entra / utiles) + 1 };
}

export function ventasDelTurno(personas: number, horas: number, utiles: number, min: number, compran: number, extra: number) {
  const porChat = min + (compran / 10) * extra, tiempo = personas * horas * utiles, chats = piso(tiempo / porChat);
  return { porChat, tiempo, chats, ventas: piso((chats * compran) / 10) };
}

export interface Reparto { /** La persona de cada cuenta. */ de: number[]; /** Minutos que quedan por fuera. */ falta: number; carga: number[]; sobra: number[] }
/** Prueba todas las combinaciones: primero la que deja menos trabajo sin hacer; después, la más pareja según el tiempo de cada quien. */
export function repartir(trabajos: number[], tiempos: number[]): Reparto {
  const P = tiempos.length, C = trabajos.length, de = Array<number>(C).fill(0), carga = tiempos.map(() => 0);
  let mejor: number[] = [...de], falta = Infinity, pareja = Infinity;
  const todo = trabajos.reduce((a, b) => a + b, 0), casi = 1e-9 * (1 + todo);
  const mira = (c: number) => {
    if (c < C) { for (let p = 0; p < P; p++) { const antes = carga[p]; de[c] = p; carga[p] = antes + trabajos[c]; mira(c + 1); carga[p] = antes; } return; }
    let f = 0, q = 0;
    for (let p = 0; p < P; p++) { f += Math.max(0, carga[p] - tiempos[p]); q += (carga[p] * carga[p]) / tiempos[p]; }
    if (f < falta - casi || (f < falta + casi && q < pareja - 1e-9 * (1 + pareja))) { mejor = [...de]; falta = f; pareja = q; }
  };
  mira(0);
  const suya = tiempos.map((_, p) => trabajos.reduce((a, t, c) => a + (mejor[c] === p ? t : 0), 0));
  return { de: mejor, falta: falta <= casi ? 0 : falta, carga: suya, sobra: suya.map((x, p) => tiempos[p] - x) };
}
/** Las cuentas que no alcanza a terminar: la más chica que cubre lo que falta; si ninguna lo cubre sola, de la más grande en adelante. */
export function noCaben(suyas: number[], trabajos: number[], falta: number): number[] {
  const l = [...suyas].sort((a, b) => trabajos[a] - trabajos[b] || a - b), una = l.find((c) => trabajos[c] >= falta - 1e-9);
  if (una !== undefined) return [una];
  const r: number[] = [];
  for (let f = falta; f > 1e-9 && l.length; ) { const c = l.pop()!; r.push(c); f -= trabajos[c]; }
  return r;
}

// ── Chats que terminan en venta ──
export const Z95 = 1.959964;
/** Entre qué valores puede estar la parte verdadera (Wilson). Con 0 o con todas, el margen no es cero. */
export function margen(x: number, n: number, z = Z95): [number, number] {
  const p = x / n, z2 = z * z, d = 1 + z2 / n, c = p + z2 / (2 * n), r = z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return [x === 0 ? 0 : Math.max(0, (c - r) / d), x === n ? 1 : Math.min(1, (c + r) / d)];
}
export interface Ventas { escribieron: number; compraron: number; abiertas: number }
/** Con más campañas se pide más diferencia: así no gana una por azar. */
export const Z_DE: Record<number, number> = { 2: 1.96, 3: 2.394, 4: 2.638, 5: 2.807, 6: 2.935 };
/** ¿`a` vende más que `b`, aunque a `a` no le compre nadie más y a `b` le compren todos los que no han decidido? (Newcombe) */
export function vendeMas(a: Ventas, b: Ventas, z: number): boolean {
  const xb = b.compraron + b.abiertas, pa = a.compraron / a.escribieron, pb = xb / b.escribieron, la = margen(a.compraron, a.escribieron, z)[0], ub = margen(xb, b.escribieron, z)[1];
  return pa - pb - Math.sqrt((pa - la) ** 2 + (ub - pb) ** 2) > 0;
}
/** De mayor a menor; `leGana[k]`: si la primera vende más, de verdad, que la que quedó en el lugar k. */
export function comparar(l: Ventas[]): { orden: number[]; leGana: boolean[]; clara: boolean } {
  const parte = (v: Ventas) => v.compraron / v.escribieron, orden = l.map((_, i) => i).sort((a, b) => parte(l[b]) - parte(l[a]) || a - b), z = Z_DE[l.length] ?? Z_DE[6];
  const leGana = orden.map((i, k) => k > 0 && vendeMas(l[orden[0]], l[i], z));
  return { orden, leGana, clara: leGana.slice(1).every(Boolean) };
}

// ── Sin el pico ──
export const mediana = (l: number[]) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const suma = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** ¿Se sale de los demás? Al doble, o más, de su mitad. Y con números chicos, algo más: con unos 3 al día, llegar a 7 pasa en una semana normal. */
const seSale = (x: number, mitad: number) => x >= 2 * mitad && x >= mitad + 3 * Math.sqrt(Math.max(1, mitad));
/** Cuántos se pueden sacar: nunca más de la mitad, y siempre quedan 3. */
export const cuantosSalen = (n: number) => Math.max(0, Math.min(Math.floor(n / 2), n - 3));
/** `fuera`: los que sacó la persona; null, solo el más alto (si hay dos iguales, el primero). */
export function sinPico(l: number[], fuera: number[] | null) {
  const alto = l.indexOf(Math.max(...l)), salen = fuera ?? [alto], dejan = l.filter((_, i) => !salen.includes(i)), s = suma(dejan), media = s / dejan.length;
  const otros = l.filter((_, i) => i !== alto), mitad = mediana(otros);
  return {
    salen, dejan, suma: s, media, todo: suma(l) / l.length, min: Math.min(...dejan), max: Math.max(...dejan), deMas: suma(salen.map((i) => l[i])) - media * salen.length,
    empate: fuera === null && otros.includes(l[alto]), /** ¿El más alto sí se sale? */ esPico: seSale(l[alto], mitad),
  };
}
/** Un viral suele durar varios días: de los que quedan, el más alto, si también se sale de los demás. null: no hay otro. */
export function otroAlto(l: number[], salen: number[]): number | null {
  const q = l.map((_, i) => i).filter((i) => !salen.includes(i)), k = q.reduce((a, i) => (l[i] > l[a] ? i : a), q[0]), mitad = mediana(q.filter((i) => i !== k).map((i) => l[i]));
  return seSale(l[k], mitad) ? k : null;
}

// ── Respuesta guardada (todo en segundos) ──
export const SEMANAS = 52;
export function guardada(veces: number, escribir: number, usar: number, preparar: number) {
  const ahorra = escribir - usar;
  if (ahorra <= 0) return null;
  const desde = Math.max(1, techo(preparar / ahorra)), anio = veces * SEMANAS * ahorra - preparar;
  return { ahorra, desde, semanas: techo(desde / veces), semana: veces * ahorra, anio, recupera: anio > 0 };
}

// ── Preguntas por cada mil ──
/** ln(n!) : exacto para los chicos, Stirling para los demás. */
const CHICOS = [0, 0]; for (let i = 2; i < 256; i++) CHICOS[i] = CHICOS[i - 1] + Math.log(i);
const lnFact = (n: number) => (n < 256 ? CHICOS[n] : (n + 0.5) * Math.log(n) - n + 0.9189385332046727 + 1 / (12 * n) - 1 / (360 * n ** 3));
/** Qué tan fácil sale por azar un reparto así o más raro (binomial exacta de dos lados): `k` de `n`, cuando le tocaba la parte `p`. */
export function porAzar(k: number, n: number, p: number): number {
  if (!n) return 1;
  const a = Math.log(p), b = Math.log1p(-p), ln = (i: number) => lnFact(n) - lnFact(i) - lnFact(n - i) + i * a + (n - i) * b, tope = ln(k) + 1e-7;
  const centro = Math.min(n, Math.floor((n + 1) * p));
  // Sube hasta el centro y baja después: de cada lado, desde dónde es igual de raro que lo que pasó.
  let lo = -1, hi = centro; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ln(m) <= tope) lo = m; else hi = m; }
  const izq = ln(centro) <= tope ? centro : lo;
  let lo2 = centro, hi2 = n + 1; while (hi2 - lo2 > 1) { const m = (lo2 + hi2) >> 1; if (ln(m) <= tope) hi2 = m; else lo2 = m; }
  let s = 0;
  for (let i = izq; i >= 0; i--) { const t = Math.exp(ln(i)); s += t; if (t < 1e-18 * (s || 1) || t === 0) break; }
  for (let i = izq === centro ? centro + 1 : hi2; i <= n; i++) { const t = Math.exp(ln(i)); s += t; if (t < 1e-18 * (s || 1) || t === 0) break; }
  return Math.min(1, s);
}
export interface Lado { preguntas: number; personas: number }
export const CLARA = 0.05;
export function antesYDespues(a: Lado, d: Lado) {
  const ra = (a.preguntas / a.personas) * 1000, rd = (d.preguntas / d.personas) * 1000, igual = a.preguntas * d.personas === d.preguntas * a.personas;
  const azar = porAzar(a.preguntas, a.preguntas + d.preguntas, a.personas / (a.personas + d.personas));
  return { antes: ra, despues: rd, cambio: a.preguntas ? rd / ra - 1 : null, habrian: (a.preguntas / a.personas) * d.personas, igual, azar, clara: !igual && azar < CLARA };
}

// ── Medir cuánto tardo en escribir ──
/** Solo los tiempos y cuántas letras van: nunca el texto. */
export interface Medida { letras: number; primera: number; ultima: number; teclas: number; golpe: boolean }
export const MEDIDA: Medida = { letras: 0, primera: 0, ultima: 0, teclas: 0, golpe: false };
const PEGADO = /^insertFrom(?!Composition)|^insertReplacementText$|^insertDictation/;
/** Una entrada en el cuadro. Un bloque que entra de golpe (pegado, dictado, autocompletado) no es escribir. `nuevo`: lo que entró. */
export function teclea(m: Medida, x: { largo: number; nuevo: string; tipo: string; ms: number }): Medida {
  if (!x.largo) return MEDIDA; // lo borró todo: empieza otra vez
  if (m.golpe) return m;
  const entro = x.largo - m.letras, golpe = PEGADO.test(x.tipo) || entro > 15 || (entro > 2 && /\S\s+\S/.test(x.nuevo.trim()));
  return { letras: x.largo, primera: m.teclas ? m.primera : x.ms, ultima: x.ms, teclas: m.teclas + 1, golpe };
}
/** Más de 12 letras por segundo no las escribe una persona: fue dictado o entró solo. */
export function medido(m: Medida): { ok: true; segundos: number } | { ok: false; por: "golpe" | "corta" } {
  const s = (m.ultima - m.primera) / 1000;
  if (m.golpe || (m.letras >= 20 && m.letras / Math.max(s, 0.001) > 12)) return { ok: false, por: "golpe" };
  return m.teclas < 2 || m.letras < 5 || s < 1 ? { ok: false, por: "corta" } : { ok: true, segundos: Math.max(1, Math.round(s)) };
}
