// contenido/motores/tarjeta-de-evento/dibujo.ts — Dibuja los bloques de una tarjeta: cada cosa en su lugar, lo más grande que quepa.
//
// La letra baja, toda junta, hasta un mínimo que se lee; si ni así cabe, lanza NoCabe con el campo que conviene acortar. Nunca se corta
// nada en silencio: cada texto dibujado queda anotado en `trazos`, con sus renglones y su lugar, y ./motor.ts lo compara con lo escrito.
import { Fallo } from "../../../src/lib/kop/fallo";
import { caber, FUENTE, liso, llenar, type Foco, type Foto } from "../../../src/lib/kop/fotos";
import type { Jugador } from "./ritmo";
import type { Bloque } from "./tarjetas";

type X = CanvasRenderingContext2D;
export interface Estilo { tamano: "historia" | "cuadrada" | "hoja"; hoja: "carta" | "a4"; diseno: "claro" | "oscuro" | "color"; color: string }
/** Puntos del papel y píxeles por punto: 3 son 216 por pulgada. */
export const PAPEL = { carta: [612, 792], a4: [595.28, 841.89] } as const;
export const POR_PUNTO = 3;
export const medidas = (e: Estilo): [number, number] => (e.tamano === "historia" ? [1080, 1920] : e.tamano === "cuadrada" ? [1080, 1080] : (PAPEL[e.hoja].map((x) => Math.round(x * POR_PUNTO)) as [number, number]));
/** Lo que tapa la aplicación en una historia: lo mismo que usa src/lib/kop/fotos-con-precio/tarjeta.ts. */
export const ARRIBA = 250, ABAJO = 340;

export class NoCabe extends Fallo { constructor(public campo: string) { super("texto_largo"); } }
export interface Trazo { campo: string; /** Lo que había que escribir. */ s: string; lineas: string[]; x: number; y: number; w: number; h: number; tam: number }
export interface Pintado { trazos: Trazo[]; /** Dónde quedó la foto. */ foto?: { w: number; h: number }; tonos: Tonos }

// ── Colores ─────────────────────────────────────────────────────────────────
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const luz = (c: string) => { const [r, g, b] = rgb(c).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mezcla = (a: string, b: string, k: number) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
/** El mismo color, aclarado u oscurecido hasta que se lea encima de `fondo`. */
function legible(c: string, fondo: string) { const hacia = luz(fondo) > 0.18 ? "#000000" : "#ffffff"; let r = c; for (let k = 0.08; contraste(r, fondo) < 4.5 && k <= 1; k += 0.08) r = mezcla(c, hacia, k); return contraste(r, fondo) < 4.5 ? hacia : r; }
const sobre = (fondo: string) => (contraste("#1b1b1f", fondo) >= 4.5 ? "#1b1b1f" : contraste("#ffffff", fondo) >= contraste("#000000", fondo) ? "#ffffff" : "#000000");
export interface Tonos { fondo: string; letra: string; suave: string; acento: string; banda: string | null; placa: string }
export function tonos(e: Estilo): Tonos {
  const c = /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : "#5b21b6";
  if (e.diseno === "color") { const l = sobre(c); return { fondo: c, letra: l, suave: l, acento: l, banda: null, placa: "#ffffff" }; }
  const fondo = e.diseno === "oscuro" ? "#17171b" : "#ffffff", letra = e.diseno === "oscuro" ? "#ffffff" : "#1b1b1f";
  return { fondo, letra, suave: e.diseno === "oscuro" ? "#c9c9d1" : "#55555e", acento: legible(c, fondo), banda: c, placa: e.diseno === "oscuro" ? "#ffffff" : "#f1f1f4" };
}

// ── Letra ───────────────────────────────────────────────────────────────────
/** [mínimo, normal, grosor, alto del renglón], en un lienzo de 1080 de ancho. */
const ROLES = {
  titulo: [44, 104, 800, 1.1], sobre: [28, 38, 700, 1.25], sub: [30, 46, 600, 1.28], parrafo: [32, 50, 400, 1.36], palabra: [26, 33, 700, 1.25], valor: [32, 52, 700, 1.24], detalle: [26, 34, 500, 1.28], nota: [26, 31, 400, 1.35],
  fila: [32, 52, 700, 1.2], antes: [28, 40, 500, 1.25], ahora: [40, 84, 800, 1.14], equipo: [34, 66, 800, 1.14], gol: [96, 250, 800, 1.05], jugador: [24, 34, 600, 1.15], numero: [26, 36, 800, 1.1],
} as const;
type Rol = keyof typeof ROLES;
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, FUERTE = /[\p{L}]/u, ALTA = /[\u0590-\u0fff\u1000-\u109f\u1780-\u17ff]/, SIN_ESPACIOS = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/, NO_EMPIEZA = /^[，。、！？；：）」』】》〉…ー々,.!?;:)\]}»”’]/;
/** De derecha a izquierda, según su primera letra; null si no trae ninguna. */
export const esRtl = (s: string): boolean | null => { const m = FUERTE.exec(s); return m ? RTL.test(m[0]) : null; };
let seg: Intl.Segmenter | null | undefined;
const letras = (s: string): string[] => { if (seg === undefined) seg = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null; return seg ? [...seg.segment(s)].map((x) => x.segment) : Array.from(s); };

interface O { x: X; k: number; /** La escala de este tamaño: 1, o más en la hoja. */ e: number; x0: number; w: number; rtl: boolean; c: Tonos; pinta: Trazo[] | null; memo: Map<string, { l: string[]; roto: boolean }> }
const tamDe = (o: O, rol: Rol) => { const [a, b] = ROLES[rol]; return (o.k <= 1 ? a + (b - a) * o.k : b * o.k) * (o.e === 1 ? 1 : 1.1 + (o.e - 1.1) * Math.min(1, o.k)); };
const pone = (o: O, rol: Rol, tam: number) => { o.x.font = `${ROLES[rol][2]} ${tam}px ${FUENTE}`; };
/** Los renglones que caben en `w`. `roto`: hubo que partir una palabra. */
function enRenglones(o: O, s: string, rol: Rol, tam: number, w: number) {
  const clave = `${rol}|${tam.toFixed(2)}|${w.toFixed(1)}|${s}`, ya = o.memo.get(clave);
  if (ya) return ya;
  pone(o, rol, tam);
  const mide = (q: string) => o.x.measureText(q).width, l: string[] = [];
  let roto = false;
  for (const p of s.split("\n")) {
    let va = "";
    for (const q of p.split(" ")) {
      const junto = va ? `${va} ${q}` : q;
      if (mide(junto) <= w) { va = junto; continue; }
      const seguido = SIN_ESPACIOS.test(q);
      if (va && !seguido) { l.push(va); va = ""; if (mide(q) <= w) { va = q; continue; } }
      if (!seguido) roto = true;
      // Una palabra más ancha que el renglón, o un idioma que no separa palabras: letra por letra, sin partir un emoji.
      let n = va ? va + " " : "";
      for (const g of letras(q)) {
        if (n && mide(n + g) > w) {
          const a = letras(n); let pasa = "";
          if (NO_EMPIEZA.test(g) && a.length > 2) pasa = a.pop()!;
          l.push(a.join("").trimEnd()); n = pasa;
        }
        n += g;
      }
      va = n;
    }
    l.push(va);
  }
  const r = { l, roto }; o.memo.set(clave, r);
  return r;
}
interface Como { dx?: number; w?: number; color?: string; al?: "ini" | "fin" | "centro"; tacha?: boolean; /** Cuántos renglones, si se puede, antes de achicar la letra. */ renglones?: number; tam?: number }
/** Escribe (o solo mide) y devuelve el alto. Una palabra larga baja la letra de ese texto antes de partirse. */
function texto(o: O, campo: string, s: string, rol: Rol, y: number, { dx = 0, w = o.w - dx, color = o.c.letra, al = "ini", tacha, renglones = 99, tam: fijo }: Como = {}): { h: number; tam: number } {
  const piso = ROLES[rol][0] * (o.e === 1 ? 1 : 1.1);
  let tam = fijo ?? tamDe(o, rol), r = enRenglones(o, s, rol, tam, w);
  while ((r.roto || r.l.length > renglones) && tam > piso) { tam = Math.max(piso, tam * 0.94); r = enRenglones(o, s, rol, tam, w); }
  const alto = tam * ROLES[rol][3] * (ALTA.test(s) ? 1.14 : 1), h = alto * r.l.length;
  if (o.pinta) {
    const { x } = o, izq = o.rtl ? o.x0 + o.w - dx - w : o.x0 + dx, lado = al === "centro" ? "center" : (al === "ini") !== o.rtl ? "left" : "right", ax = lado === "center" ? izq + w / 2 : lado === "left" ? izq : izq + w;
    pone(o, rol, tam);
    x.fillStyle = color; x.textBaseline = "alphabetic"; x.textAlign = lado;
    const anchos: number[] = [];
    r.l.forEach((l, i) => {
      const d = esRtl(l) ?? esRtl(s) ?? o.rtl, by = y + alto * i + alto / 2 + tam * 0.35;
      x.direction = d ? "rtl" : "ltr";
      // Un teléfono entre letras árabes se queda en su orden.
      x.fillText(d ? l.replace(/\+?\d[\d ()/-]{4,}\d/g, "\u2066$&\u2069") : l, ax, by);
      const an = x.measureText(l).width; anchos.push(an);
      if (tacha && an) { const g = Math.max(2, tam * 0.07); x.fillRect(lado === "center" ? ax - an / 2 : lado === "left" ? ax : ax - an, by - tam * 0.29 - g / 2, an, g); }
    });
    const an = Math.max(...anchos);
    o.pinta.push({ campo, s, lineas: r.l, x: lado === "center" ? ax - an / 2 : lado === "left" ? ax : ax - an, y, w: an, h, tam });
    x.direction = "ltr"; x.textAlign = "left";
  }
  return { h, tam };
}
const ancho = (o: O, s: string, rol: Rol, tam = tamDe(o, rol)) => { pone(o, rol, tam); return Math.max(0, ...s.split("\n").map((l) => o.x.measureText(l).width)) + 1; };
const raya = (o: O, y: number) => { if (o.pinta) { o.x.save(); o.x.globalAlpha = 0.18; o.x.fillStyle = o.c.letra; o.x.fillRect(o.x0, y - o.e, o.w, 2 * o.e); o.x.restore(); } };

// ── Bloques ─────────────────────────────────────────────────────────────────
interface Forma { /** La palabra arriba de su dato, o al lado. */ palabra: "arriba" | "lado"; columnas: 1 | 2 }
export interface Imagenes { foto?: (Foto & Foco) | null; escudos?: [Foto | null, Foto | null] }
const aire = (o: O, a: number, b: number) => (a + (b - a) * Math.min(1, o.k)) * o.e;

/** Mide y, si `o.pinta`, dibuja un bloque desde `y`. Devuelve su alto. `mas`: lo que sobra, para el que se puede estirar. */
function bloque(o: O, b: Bloque, y: number, primero: boolean, f: Forma, lado: number, im: Imagenes, mas = 0): number {
  const y0 = y, sigue = (campo: string, s: string, rol: Rol, c?: Como) => { const r = texto(o, campo, s, rol, y, c); y += r.h; return r; };
  switch (b.t) {
    case "sobre": if (!primero) y += aire(o, 10, 20); sigue(b.campo, b.s, "sobre", { color: o.c.acento }); break;
    case "titulo": if (!primero) y += aire(o, 4, 10); sigue(b.campo, b.s, "titulo"); y += aire(o, 4, 12); break;
    case "sub": if (!primero) y += aire(o, 4, 10); sigue(b.campo, b.s, "sub", { color: o.c.suave }); y += aire(o, 2, 8); break;
    case "parrafo": if (!primero) y += aire(o, 12, 24); sigue(b.campo, b.s, "parrafo"); break;
    case "nota": y += aire(o, 12, 24); sigue(b.campo, b.s, "nota", { color: o.c.suave }); break;
    case "dato": {
      if (!primero) { y += aire(o, 8, 26); raya(o, y); y += aire(o, 7, 22); }
      if (f.palabra === "arriba") { sigue(b.campo + ":", b.palabra, "palabra", { color: o.c.acento }); y += 4 * o.e; sigue(b.campo, b.s, "valor"); break; }
      const a = texto(o, b.campo, b.s, "valor", y, { dx: lado }), baja = (a.tam - tamDe(o, "palabra")) * 0.45, p = texto(o, b.campo + ":", b.palabra, "palabra", y + Math.max(0, baja), { w: lado - 20 * o.e, color: o.c.acento });
      y += Math.max(a.h, p.h + Math.max(0, baja)); break;
    }
    case "cambio": {
      if (!primero) { y += aire(o, 9, 28); raya(o, y); y += aire(o, 8, 24); }
      if (b.palabra) { sigue(b.campo + ":", b.palabra, "palabra", { color: o.c.acento }); y += aire(o, 4, 10); }
      if (f.columnas === 2 && b.antes) {
        // Apretado: lo de antes a un lado y lo de ahora al otro, cada uno con su palabra.
        const sep = 30 * o.e, cw = (o.w - sep) / 2, a = texto(o, b.campo + ":", b.pAntes, "palabra", y, { w: cw, color: o.c.suave }), n = texto(o, b.campo + ":", b.pAhora, "palabra", y, { dx: cw + sep, w: cw }), yy = y + Math.max(a.h, n.h);
        y = yy + Math.max(texto(o, b.campo, b.antes, "antes", yy, { w: cw, tacha: true, color: o.c.suave }).h, texto(o, b.campo, b.ahora, "valor", yy, { dx: cw + sep, w: cw }).h);
        break;
      }
      const w1 = Math.min(o.w * 0.34, Math.max(ancho(o, b.pAntes, "antes"), ancho(o, b.pAhora, "antes")) + 26 * o.e);
      for (const [que, p, s] of [["antes", b.pAntes, b.antes], ["ahora", b.pAhora, b.ahora]] as const) {
        if (!s) continue;
        const a = texto(o, b.campo, s, que, y, { dx: w1, tacha: que === "antes", color: que === "antes" ? o.c.suave : o.c.letra }), baja = Math.max(0, (a.tam - tamDe(o, "antes")) * 0.5), q = texto(o, b.campo + ":", p, "antes", y + baja, { w: w1 - 12 * o.e, color: que === "antes" ? o.c.suave : o.c.letra });
        y += Math.max(a.h, q.h + baja) + (que === "antes" ? aire(o, 6, 14) : 0);
      }
      break;
    }
    case "lista": {
      if (!primero) y += aire(o, 12, 26);
      if (b.cabeza) { raya(o, y); y += aire(o, 7, 20); }
      const n = f.columnas, sep = n === 2 ? 44 * o.e : 0, cw = (o.w - sep * (n - 1)) / n, hay = b.filas.some((x) => x.der), nums = Math.max(0, ...b.filas.map((x) => (x.n ? ancho(o, x.n, "numero") : 0))), wn = nums ? nums + 22 * o.e : 0;
      const wd = hay ? Math.min(cw * 0.52, Math.max(...b.filas.map((x) => Math.max(ancho(o, x.der ?? "", "fila"), Math.min(cw * 0.42, ancho(o, x.derSub ?? "", "detalle")))))) : 0, g = hay ? 22 * o.e : 0;
      if (b.cabeza) { const a = texto(o, b.campo + ":", b.cabeza[0], "palabra", y, { w: cw - wd - g, color: o.c.acento }), c = texto(o, b.campo + ":", b.cabeza[1], "palabra", y, { dx: cw - wd, w: wd, al: "fin", color: o.c.acento }); y += Math.max(a.h, c.h) + 6 * o.e; }
      const porCol = Math.ceil(b.filas.length / n), pad = aire(o, 4, 17);
      let fondo = y;
      for (let c = 0; c < n; c++) {
        let yy = y; const dx = c * (cw + sep);
        b.filas.slice(c * porCol, (c + 1) * porCol).forEach((r, i) => {
          if (i || !c && !b.cabeza || c) { if (o.pinta) { o.x.save(); o.x.globalAlpha = 0.18; o.x.fillStyle = o.c.letra; o.x.fillRect(o.rtl ? o.x0 + o.w - dx - cw : o.x0 + dx, yy - o.e, cw, 2 * o.e); o.x.restore(); } }
          yy += pad;
          const a = texto(o, r.campo, r.izq, "fila", yy, { dx: dx + wn, w: cw - wn - wd - g }); let hi = a.h;
          if (r.n) texto(o, r.campo, r.n, "numero", yy + (tamDe(o, "fila") - tamDe(o, "numero")) * 0.55, { dx, w: wn, color: o.c.acento });
          if (r.izqSub) hi += texto(o, r.campo, r.izqSub, "detalle", yy + hi + 2 * o.e, { dx: dx + wn, w: cw - wn - wd - g, color: o.c.suave }).h + 2 * o.e;
          let hd = 0;
          if (r.der) hd = texto(o, r.campo, r.der, "fila", yy, { dx: dx + cw - wd, w: wd, al: "fin" }).h;
          if (r.derSub) hd += texto(o, r.campo, r.derSub, "detalle", yy + hd + 2 * o.e, { dx: dx + cw - wd, w: wd, al: "fin", color: o.c.acento }).h + 2 * o.e;
          yy += Math.max(hi, hd) + pad;
        });
        fondo = Math.max(fondo, yy);
      }
      y = fondo; break;
    }
    case "marcador": {
      if (!primero) y += aire(o, 14, 34);
      const cen = Math.max(70 * o.e, ancho(o, b.medio, "sub") + 56 * o.e), cw = (o.w - cen) / 2, es = im.escudos ?? [null, null], con = es.some(Boolean), lado2 = aire(o, 130, 250);
      if (con) {
        if (o.pinta) es.forEach((q, i) => {
          const izq = (i === 0) !== o.rtl ? o.x0 : o.x0 + cw + cen, cx = izq + cw / 2, { x } = o;
          x.fillStyle = o.c.placa; x.beginPath();
          x.roundRect(cx - lado2 / 2, y, lado2, lado2, lado2 * 0.16); x.fill();
          const m = lado2 * 0.1;
          // El escudo entra completo, sin recortarlo ni estirarlo. Si solo hay uno, el otro equipo lleva su inicial.
          if (q) caber(x, q, cx - lado2 / 2 + m, y + m, lado2 - 2 * m, lado2 - 2 * m);
          else { x.font = `800 ${lado2 * 0.5}px ${FUENTE}`; x.fillStyle = "#1b1b1f"; x.textAlign = "center"; x.fillText(letras(i ? b.b : b.a)[0].toLocaleUpperCase(), cx, y + lado2 * 0.68); x.textAlign = "left"; }
        });
        y += lado2 + aire(o, 12, 24);
      }
      // Los dos nombres, con la misma letra: la del más largo.
      const t1 = texto({ ...o, pinta: null }, "a", b.a, "equipo", y, { w: cw, renglones: 3 }).tam, t2 = texto({ ...o, pinta: null }, "b", b.b, "equipo", y, { w: cw, renglones: 3 }).tam, tam = Math.min(t1, t2);
      const h1 = texto(o, "a", b.a, "equipo", y, { w: cw, al: "centro", tam }).h, h2 = texto(o, "b", b.b, "equipo", y, { dx: cw + cen, w: cw, al: "centro", tam }).h;
      if (!b.goles) { const m = texto({ ...o, pinta: null }, "vs", b.medio, "sub", y, { w: cen }).h; texto(o, "vs", b.medio, "sub", y + Math.max(0, (Math.min(h1, h2) - m) / 2), { dx: cw, w: cen, al: "centro", color: o.c.suave }); }
      y += Math.max(h1, h2);
      if (b.goles) {
        y += aire(o, 2, 10);
        const a = texto(o, "golesA", b.goles[0], "gol", y, { w: cw, al: "centro" }), c = texto(o, "golesB", b.goles[1], "gol", y, { dx: cw + cen, w: cw, al: "centro" });
        if (o.pinta) { o.x.fillStyle = o.c.suave; o.x.fillRect(o.x0 + o.w / 2 - 22 * o.e, y + a.h / 2 - 4 * o.e, 44 * o.e, 8 * o.e); }
        y += Math.max(a.h, c.h);
      }
      break;
    }
    case "cancha": {
      y += aire(o, 14, 26);
      const radio = aire(o, 27, 40), filas = [...b.lineas].reverse(), m = 14 * o.e, nom = (j: Jugador) => j.nombre, tope = Math.max(...filas.map((l) => l.length)), celda = (l: Jugador[]) => (o.w - 2 * m) / Math.max(l.length, tope > 4 ? 1 : 2);
      // La misma letra para todos: la del nombre que más la baja.
      const sin = { ...o, pinta: null }, tam = Math.min(tamDe(o, "jugador"), ...filas.flatMap((l) => l.filter(nom).map((j) => texto(sin, "j", j.nombre, "jugador", 0, { w: celda(l) - 12 * o.e, renglones: 2 }).tam)));
      const altos = filas.map((l) => 2 * radio + 4 * o.e + Math.max(0, ...l.filter(nom).map((j) => texto(sin, "j", j.nombre, "jugador", 0, { w: celda(l) - 12 * o.e, tam }).h))), pad = 14 * o.e + mas / (filas.length + 1) , total = altos.reduce((a, q) => a + q, 0) + pad * (filas.length + 1);
      if (o.pinta) {
        const { x } = o, X0 = o.x0, W = o.w;
        x.save(); x.fillStyle = o.c.letra; x.globalAlpha = 0.06; x.beginPath(); x.roundRect(X0, y, W, total, 18 * o.e); x.fill();
        x.globalAlpha = 0.2; x.strokeStyle = o.c.letra; x.lineWidth = 3 * o.e; x.stroke();
        x.beginPath(); x.rect(X0 + W * 0.24, y + total - altos.at(-1)! - pad * 1.5, W * 0.52, altos.at(-1)! + pad * 1.5); x.rect(X0 + W * 0.3, y, W * 0.4, Math.min(total * 0.06, 60 * o.e)); x.stroke(); x.restore();
        let yy = y + pad;
        filas.forEach((l, i) => {
          const cw = celda(l), ini = X0 + (W - cw * l.length) / 2;
          l.forEach((j, q) => {
            const cx = ini + cw * (q + 0.5), t = sobre(o.c.acento);
            x.fillStyle = o.c.acento; x.beginPath(); x.arc(cx, yy + radio, j.n ? radio : radio * 0.55, 0, 7); x.fill();
            const p: O = { ...o, x0: cx - cw / 2 + 6 * o.e, w: cw - 12 * o.e };
            if (j.n) { const tn = radio * (j.n.length > 2 ? 0.78 : 1); texto(p, "jugadores", j.n, "numero", yy + radio - (tn * ROLES.numero[3]) / 2, { al: "centro", tam: tn, color: t }); }
            if (j.nombre) texto(p, "jugadores", j.nombre, "jugador", yy + 2 * radio + 4 * o.e, { al: "centro", tam });
          });
          yy += altos[i] + pad;
        });
      }
      y += total; break;
    }
  }
  return y - y0;
}

/** Lo que mide todo con esa letra. */
function medir(o: O, bs: Bloque[], f: Forma, im: Imagenes) {
  const palabras = bs.flatMap((b) => (b.t === "dato" ? [ancho(o, b.palabra, "palabra")] : [])), lado = f.palabra === "lado" && palabras.length ? Math.max(...palabras) + 24 * o.e : 0;
  const altos = bs.map((b, i) => bloque(o, b, 0, !i, f, lado, im));
  return { lado: Math.min(lado, o.w * 0.36), largo: lado > o.w * 0.36, altos, total: altos.reduce((a, b) => a + b, 0) };
}

/** Dibuja la tarjeta en un lienzo de medidas(e). Lanza NoCabe si ni con la letra mínima cabe. */
export function pintarTarjeta(x: X, bs: Bloque[], e: Estilo, im: Imagenes = {}, rtlPagina = false): Pintado {
  const [W, H] = medidas(e), hoja = e.tamano === "hoja", historia = e.tamano === "historia", c = tonos(e), esc = hoja ? W / 1080 : 1;
  const titulo = bs.find((b) => b.t === "titulo"), rtl = (titulo && "s" in titulo ? esRtl(titulo.s) : null) ?? rtlPagina, mx = Math.round(hoja ? 125 : 72), trazos: Trazo[] = [];
  liso(x, W, H, c.fondo);
  const foto = im.foto, arriba = historia ? ARRIBA + 10 : hoja ? 150 : foto ? 0 : 74, abajo = H - (historia ? ABAJO + 10 : hoja ? 125 : 58), fMin = foto ? Math.round(historia ? 520 - arriba : (abajo - arriba) * 0.26) : 0, fMax = foto ? (abajo - arriba) * (historia ? 0.52 : 0.46) : 0, fAire = foto ? 34 * esc : 0;
  const cabe = abajo - arriba - fMin - fAire, memo: O["memo"] = new Map(), base = (k: number): O => ({ x, k, e: esc, x0: mx, w: W - 2 * mx, rtl, c, pinta: null, memo });
  const conLista = bs.some((b) => b.t === "lista" && b.filas.length > 5) || bs.filter((b) => b.t === "cambio").length > 1, formas: Forma[] = [{ palabra: "arriba", columnas: 1 }, { palabra: "lado", columnas: 1 }, ...(conLista ? [{ palabra: "arriba", columnas: 2 }, { palabra: "lado", columnas: 2 }] as Forma[] : [])];
  if (e.tamano === "cuadrada") formas.sort((a, b) => a.columnas - b.columnas || (a.palabra === "lado" ? -1 : 1));
  const PASOS = 28, MAXK = hoja ? 1.5 : 1.35, kDe = (i: number) => (i / PASOS) * MAXK;
  /** La letra más grande con la que cabe esa forma (-1: ninguna). */
  const mayor = (f: Forma) => {
    const va = (i: number) => { const m = medir(base(kDe(i)), bs, f, im); return !(f.palabra === "lado" && m.largo) && m.total <= cabe; };
    if (!va(0)) return -1;
    let a = 0, b = PASOS + 1;
    while (b - a > 1) { const q = (a + b) >> 1; if (va(q)) a = q; else b = q; }
    return a;
  };
  let mejor: { f: Forma; i: number } | null = null;
  for (const f of formas) { const i = mayor(f); if (i >= 0 && (!mejor || i > mejor.i * 1.25)) mejor = { f, i }; if (mejor && kDe(mejor.i) >= 0.55) break; }
  if (!mejor) throw new NoCabe(queAcortar(base(0), bs, formas[0], im, cabe));
  const o = base(kDe(mejor.i)), m = medir(o, bs, mejor.f, im);
  let sobra = cabe - m.total, y = arriba, donde: Pintado["foto"];
  if (foto) {
    const mas = Math.min(Math.max(0, sobra), fMax - fMin); sobra -= mas;
    const fh = fMin + mas, fx = hoja ? mx : 0, fy = historia ? 0 : arriba, fw = W - 2 * fx, alto = arriba + fh - fy;
    x.save(); if (hoja) { x.beginPath(); x.roundRect(fx, fy, fw, alto, 24); x.clip(); }
    liso2(x, fx, fy, fw, alto, c.placa); llenar(x, foto, fx, fy, fw, alto, foto.fx, foto.fy); x.restore();
    y = arriba + fh + fAire; im = { ...im, foto: null };
    donde = { w: fw, h: alto };
  } else if (c.banda) liso2(x, 0, 0, W, historia ? 150 : hoja ? 48 : 24, c.banda);
  // Lo que sobra: primero a la cancha, después un poco entre bloques, y el resto arriba y abajo.
  const cancha = bs.findIndex((b) => b.t === "cancha"), estira = cancha >= 0 ? Math.min(sobra, 420 * esc) : 0; sobra -= estira;
  const entre = bs.length > 1 ? Math.min(sobra / (bs.length + 1), 26 * esc) : 0; sobra -= entre * (bs.length - 1);
  y += Math.max(0, sobra) * (foto ? 0.3 : hoja ? 0.25 : 0.45);
  o.pinta = trazos;
  bs.forEach((b, i) => { y += bloque(o, b, y, !i, mejor!.f, m.lado, im, i === cancha ? estira : 0) + entre; });
  return { trazos, tonos: c, foto: donde };
}
const liso2 = (x: X, a: number, b: number, w: number, h: number, c: string) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
/** El campo que más lugar pide de sobra. */
function queAcortar(o: O, bs: Bloque[], f: Forma, im: Imagenes, cabe: number): string {
  const m = medir(o, bs, f, im), pasa = m.total - cabe;
  const l = bs.map((b, i) => ({ campo: "campo" in b ? b.campo : b.a.length > b.b.length ? "a" : "b", alto: m.altos[i], extra: "s" in b ? m.altos[i] - bloque(o, { ...b, s: "." }, 0, !i, f, m.lado, im) : b.t === "cambio" ? m.altos[i] - bloque(o, { ...b, antes: b.antes && ".", ahora: "." }, 0, !i, f, m.lado, im) : 0 }));
  const x = [...l].sort((a, b) => b.extra - a.extra)[0];
  return x.extra >= pasa * 0.5 ? x.campo : [...l].filter((q) => !["competencia", "situacion", "aprox", "igual"].includes(q.campo)).sort((a, b) => b.alto - a.alto)[0]?.campo ?? x.campo;
}

const sinAire = (s: string) => s.replace(/\s+/g, "");
/** ¿Salió completo? Cada texto entero, dentro de la tarjeta (en la historia, sin lo que tapa la aplicación) y sin montarse en otro. */
export function revisarTrazos(t: Trazo[], bs: Bloque[], e: Estilo): string | null {
  const [W, H] = medidas(e), a = e.tamano === "historia" ? ARRIBA : 0, b = e.tamano === "historia" ? H - ABAJO : H;
  for (const q of t) {
    if (sinAire(q.lineas.join("")) !== sinAire(q.s)) return `cortado: ${q.campo}`;
    if (q.x < 0 || q.x + q.w > W + 1 || q.y < a - 1 || q.y + q.h > b + 1) return `por fuera: ${q.campo}`;
  }
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const p = t[i], q = t[j]; if (p.x + p.w > q.x + 1 && q.x + q.w > p.x + 1 && p.y + p.h > q.y + 2 && q.y + q.h > p.y + 2) return `encima: ${p.campo} y ${q.campo}`; }
  const hay = new Set(t.map((q) => q.s)), debe = bs.flatMap((x): string[] => (x.t === "dato" ? [x.palabra, x.s] : x.t === "cambio" ? [x.palabra, x.antes, x.ahora, x.pAhora, x.antes && x.pAntes] : x.t === "lista" ? x.filas.flatMap((f) => [f.n ?? "", f.izq, f.izqSub ?? "", f.der ?? "", f.derSub ?? ""]) : x.t === "marcador" ? [x.a, x.b, ...(x.goles ?? [])] : x.t === "cancha" ? x.lineas.flat().flatMap((j) => [j.n, j.nombre]) : [x.s])).filter(Boolean);
  const falta = debe.find((s) => !hay.has(s));
  return falta === undefined ? null : `no salió: ${falta.slice(0, 30)}`;
}
