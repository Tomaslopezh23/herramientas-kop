// contenido/motores/tarjeta-para-responder/dibujo.ts — La tarjeta. Primero se acomoda (qué tamaño y qué lugar lleva cada renglón) y después se
// pinta: la vista en vivo y la imagen que se guarda salen del mismo plano. El texto baja de tamaño y pasa de renglón; nunca se corta.
import { Fallo } from "../../../src/lib/kop/fallo";
import { FUENTE, cx, liso, llenar, lz } from "../../../src/lib/kop/fotos";
import { DIAS, dichos, type Lista, type Puesta, type Rotulos } from "./datos";
import { alReves, pedazos, renglones, type Renglon } from "./letras";
import { pintarQr, type Cuadros } from "./qr";

type X = CanvasRenderingContext2D;
/** Ancho, alto y lo que queda libre para lo importante. En la historia, las aplicaciones tapan arriba y abajo. */
export const FORMAS = { historia: { w: 1080, h: 1920, arriba: 250, abajo: 340 }, chat: { w: 1080, h: 1350, arriba: 64, abajo: 64 } } as const;
export type Forma = keyof typeof FORMAS;
/** `sobre`: el color vivo cuando va de letra encima del fondo. */
export const TEMAS = {
  noche: { fondo: "#17171b", tinta: "#ffffff", caja: "#2b2b33", letra: "#ffffff", vivo: "#ffd84d", enVivo: "#17171b", sobre: "#ffd84d" },
  crema: { fondo: "#fff1e0", tinta: "#3a2415", caja: "#ffffff", letra: "#3a2415", vivo: "#b93815", enVivo: "#ffffff", sobre: "#b93815" },
  violeta: { fondo: "#4c1d95", tinta: "#ffffff", caja: "#ffffff", letra: "#2e1065", vivo: "#fcd34d", enVivo: "#2e1065", sobre: "#fcd34d" },
  verde: { fondo: "#d9f2e3", tinta: "#0b3b2a", caja: "#ffffff", letra: "#0b3b2a", vivo: "#0f6b4a", enVivo: "#ffffff", sobre: "#0f6b4a" },
} as const;
export type Color = keyof typeof TEMAS;
/** La letra más chica, en la imagen de 1.080 de ancho: en un celular se ve de unos 11 puntos. */
export const MINIMO = 32;
const LADO = 72;
/** Un texto así de largo no cabe nunca. Se dice sin acomodarlo: medir un libro pegado por error congelaba la página. */
const ENORME = 2000;

export class NoCabe extends Fallo { constructor(codigo: string, public campo: string) { super(codigo); } }

interface Medida { izq: number; der: number; asc: number; desc: number }
interface Bloque { campo: string; texto: string; letra: string; rtl: boolean; l: (Renglon & Medida)[]; asc: number; desc: number; lh: number; alto: number; ancho: number; w: number }
/** Un renglón ya puesto: dónde queda su tinta y en qué recuadro tenía que quedar. */
export interface Trazo { campo: string; t: string; antes: string; tinta: [number, number, number, number]; caja: [number, number, number, number]; tam: number }
export interface Marco { x: number; y: number; w: number; h: number }
export interface Plano { w: number; h: number; pinta: (x: X) => void; trazos: Trazo[]; marcos: Record<string, Marco>; /** Los días chuleados. */ chulos: number[]; /** Los tramos llenos de la barra. */ tramos: number; qr: Marco | null }

let regla: X | null = null;
const medidor = () => (regla ||= cx(lz(4, 4)));
const poner = (x: X, letra: string, rtl: boolean) => { x.font = letra; x.textAlign = "left"; x.textBaseline = "alphabetic"; x.direction = rtl ? "rtl" : "ltr"; };
function mide(x: X, s: string): Medida { const m = x.measureText(s); return { izq: Math.max(0, m.actualBoundingBoxLeft || 0), der: Math.max(m.width, m.actualBoundingBoxRight || 0), asc: m.actualBoundingBoxAscent || 0, desc: m.actualBoundingBoxDescent || 0 }; }

/** Un intento de acomodar todo a una escala. */
class Mesa {
  mal = false; todos: Bloque[] = []; x = medidor();
  constructor(public k: number, public partir: boolean) {}
  /** Una separación: se encoge menos que la letra. */
  g(v: number) { return Math.round(v * Math.max(0.5, this.k)); }
  /** `parejo`: renglones de largo parecido, sin una palabra sola al final. */
  t(campo: string, texto: string, base: number, peso: number, w: number, parejo = false): Bloque {
    const x = this.x, tam = Math.max(MINIMO, Math.round(base * this.k)), letra = `${peso} ${tam}px ${FUENTE}`, rtl = alReves(texto);
    poner(x, letra, rtl);
    const ancho = (s: string) => { const m = mide(x, s); return m.izq + m.der; }, ps = texto ? pedazos(texto) : [];
    let r = renglones(ps, w, ancho, this.partir);
    if (parejo && r && r.length > 1) for (let a = w * 0.45, b = w, i = 0; i < 6; i++) { const q = (a + b) / 2, z = renglones(ps, q, ancho, false); if (z && z.length <= r.length) { r = z; b = q; } else a = q; }
    if (!r) this.mal = true;
    const l = (r ?? []).map((q) => ({ ...q, ...mide(x, q.t) })), asc = Math.max(tam * 0.74, ...l.map((q) => q.asc)), desc = Math.max(tam * 0.22, ...l.map((q) => q.desc)), lh = Math.max(tam * 1.18, asc + desc + tam * 0.06);
    const b: Bloque = { campo, texto, letra, rtl, l, asc, desc, lh, w, alto: l.length ? asc + desc + (l.length - 1) * lh : 0, ancho: Math.max(0, ...l.map((q) => q.izq + q.der)) };
    if (l.length) this.todos.push(b);
    return b;
  }
}
interface Intento { alto: number; /** Lo pone desde `y`, con `libre` píxeles de más para repartir. */ arma: (y: number, libre: number) => void }

/** Lo más grande que quepa. Una palabra larguísima se parte solo si achicándola un poco no alcanza. */
function resolver(alto: number, intento: (m: Mesa) => Intento, conFoto: boolean): Intento {
  const prueba = (k: number, partir: boolean) => { const m = new Mesa(k, partir), r = intento(m); return { m, r, va: !m.mal && r.alto <= alto }; };
  for (let k = 1; k > 0.6; k -= 0.04) { const p = prueba(k, false); if (p.va) return p.r; }
  for (let k = 1; k > 0.2; k -= 0.04) { const p = prueba(k, true); if (p.va) return p.r; }
  const p = prueba(0, true);
  if (p.va) return p.r;
  throw new NoCabe(conFoto ? "no_cabe" : "texto_largo", p.m.todos.filter((b) => !/^(letra|rot|num|avance|escanea|pedir)/.test(b.campo)).sort((a, b) => b.alto - a.alto)[0]?.campo ?? "");
}

export function planear(l: Lista, r: Rotulos, forma: Forma, color: Color, qr: Cuadros | null): Plano {
  const F = FORMAS[forma], C = TEMAS[color], W = F.w - LADO * 2, alto = F.h - F.arriba - F.abajo, pasos: ((x: X) => void)[] = [], trazos: Trazo[] = [], marcos: Plano["marcos"] = {}, chulos: number[] = [];
  const principal = l.accion === "encuesta" ? l.pregunta || l.opciones[0]?.texto : l.accion === "reto" ? l.nombre : l.lista[0]?.nombre, rtl = alReves(principal || "");
  const dice = (campo: string) => rot.get(campo) ?? "", rot = new Map(dichos(l, r).map((d) => [d.campo, d.texto])), enorme = [...rot].find(([, t]) => t.length > ENORME);
  if (enorme) throw new NoCabe("texto_largo", enorme[0]);
  let barra = 0, lugarQr: Marco | null = null;
  /** En árabe o en hebreo la tarjeta entera va al revés. */
  const lado = (x: number, w: number) => (rtl ? F.w - x - w : x);
  const caja = (x: number, y: number, w: number, h: number, fondo: string, radio = 32) => pasos.push((c) => { c.fillStyle = fondo; c.beginPath(); c.roundRect(lado(x, w), y, w, h, radio); c.fill(); });
  /** Escribe un bloque en el recuadro (x, y, w, h), centrado a lo alto. */
  const pon = (b: Bloque, x: number, y: number, w: number, h: number, tinta: string, centro = false) => {
    const X0 = lado(x, w), y0 = y + (h - b.alto) / 2 + b.asc;
    b.l.forEach((q, i) => {
      const a = q.izq + q.der, px = (centro ? X0 + (w - a) / 2 : rtl ? X0 + w - a : X0) + q.izq, base = y0 + i * b.lh;
      trazos.push({ campo: b.campo, t: q.t, antes: q.antes, tam: parseInt(b.letra.split(" ")[1]), tinta: [px - q.izq, base - q.asc, px + q.der, base + q.desc], caja: [X0, y, X0 + w, y + h] });
      pasos.push((c) => { poner(c, b.letra, b.rtl); c.fillStyle = tinta; c.fillText(q.t, px, base); });
    });
  };
  const redondo = (b: Bloque, x: number, y: number, d: number) => { caja(x, y, d, d, C.vivo, d / 2); pon(b, x, y, d, d, C.enVivo, true); };
  const foto = (campo: string, p: Puesta, x: number, y: number, w: number, h: number, radios: number | number[] = 32) => {
    const X0 = lado(x, w);
    marcos[campo] = { x: X0, y, w, h };
    pasos.push((c) => { c.save(); c.beginPath(); c.roundRect(X0, y, w, h, radios); c.clip(); c.fillStyle = C.caja; c.fill(); llenar(c, p.img, X0, y, w, h, p.fx, p.fy); c.restore(); });
  };
  const chulo = (x: number, y: number, d: number, tinta: string) => { const X0 = lado(x, d); pasos.push((c) => { c.strokeStyle = tinta; c.lineWidth = d * 0.17; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(X0 + d * 0.14, y + d * 0.54); c.lineTo(X0 + d * 0.4, y + d * 0.78); c.lineTo(X0 + d * 0.86, y + d * 0.24); c.stroke(); }); };
  /** Uno debajo de otro, sin dejar hueco donde no hay nada. */
  const pila = (v: ({ h: number; pinta: (y: number, h: number) => void; antes?: number; /** Cuánto puede crecer si sobra lugar. */ crece?: number } | null | false)[]): Intento => {
    const q = v.filter((z): z is Exclude<typeof z, null | false> => !!z && z.h > 0), total = q.reduce((s, z, i) => s + z.h + (i ? z.antes ?? 0 : 0), 0);
    return { alto: total, arma: (y, libre) => {
      const puede = q.reduce((s, z) => s + (z.crece ?? 0), 0), usa = Math.min(libre, puede), resto = libre - usa, aire = q.length > 1 ? Math.min(resto / (q.length + 1), 40) : 0;
      y += (resto - aire * (q.length - 1)) / 2;
      q.forEach((z, i) => { const h = z.h + (puede ? (usa * (z.crece ?? 0)) / puede : 0); y += i ? (z.antes ?? 0) + aire : 0; z.pinta(y, h); y += h; });
    } };
  };
  const texto = (b: Bloque, tinta: string, antes = 0) => ({ h: b.alto, antes, pinta: (y: number, h: number) => pon(b, LADO, y, W, h, tinta, true) });

  const encuesta = (e: Extract<Lista, { accion: "encuesta" }>) => (m: Mesa): Intento => {
    const P = m.t("pregunta", e.pregunta, 96, 800, W, true), pie = m.t("pie", e.pie, 48, 700, W), n = e.opciones.length, badge = Math.max(72, m.g(96)), letra = (o: (typeof e.opciones)[number], d: number) => { const b = m.t("letra" + o.campo.slice(2), o.letra, d * 0.56 / Math.max(m.k, 0.01), 800, d); return b; };
    if (!e.opciones.some((o) => o.foto)) {
      const pad = m.g(28), filas = e.opciones.map((o) => ({ b: m.t(o.campo, o.texto, 62, 700, W - badge - pad * 3), a: letra(o, badge) })), h = Math.max(badge + pad * 2, ...filas.map((f) => f.b.alto + pad * 2)), gap = m.g(26);
      return pila([texto(P, C.tinta), n > 0 && { h: n * h + (n - 1) * gap, antes: m.g(64), crece: n * 64, pinta: (y, alto) => {
        const hh = (alto - (n - 1) * gap) / n;
        filas.forEach((f, i) => { const yy = y + i * (hh + gap); caja(LADO, yy, W, hh, C.caja, 36); redondo(f.a, LADO + pad, yy + (hh - badge) / 2, badge); pon(f.b, LADO + badge + pad * 2, yy, W - badge - pad * 3, hh, C.letra); });
      } }, texto(pie, C.sobre, m.g(60))]);
    }
    // Con fotos: de a dos por fila; si son tres, la última va a todo el ancho. En la historia, dos van una sobre otra.
    const gap = 24, cols = n === 2 && forma === "historia" ? 1 : 2, filas = Math.ceil(n / cols), ancho = (i: number) => (cols === 1 || (n % 2 && i === n - 1) ? W : (W - gap) / 2);
    const celdas = e.opciones.map((o, i) => ({ o, w: ancho(i), b: m.t(o.campo, o.texto, 50, 700, ancho(i) - 48, true), a: letra(o, o.foto ? 84 : 130) })), banda = (f: number) => { const a = Math.max(...celdas.filter((_, i) => Math.floor(i / cols) === f).map((c) => c.b.alto)); return a ? a + 36 : 0; };
    const bandas = Array.from({ length: filas }, (_, f) => banda(f)), minimo = 190, h = filas * minimo + bandas.reduce((s, v) => s + v, 0) + (filas - 1) * gap;
    return pila([texto(P, C.tinta), { h, antes: m.g(48), crece: filas * 460, pinta: (y, alto) => {
      const fh = (alto - bandas.reduce((s, v) => s + v, 0) - (filas - 1) * gap) / filas;
      let yy = y;
      for (let f = 0; f < filas; f++) {
        celdas.forEach((c, i) => {
          if (Math.floor(i / cols) !== f) return;
          const x = LADO + (i % cols) * ((W - gap) / 2 + gap), todo = fh + bandas[f], ph = c.b.alto ? fh : todo, r = c.b.alto ? [32, 32, 0, 0] : 32;
          caja(x, yy, c.w, todo, C.caja);
          if (c.o.foto) { foto(c.o.campo, c.o.foto, x, yy, c.w, ph, r); caja(x + 14, yy + 14, 92, 92, C.enVivo, 46); redondo(c.a, x + 18, yy + 18, 84); }
          else { const X0 = lado(x, c.w), y1 = yy; pasos.push((q) => { q.fillStyle = C.vivo; q.beginPath(); q.roundRect(X0, y1, c.w, ph, r); q.fill(); }); pon(c.a, x, yy, c.w, ph, C.enVivo, true); }
          if (c.b.alto) pon(c.b, x + 24, yy + fh, c.w - 48, bandas[f], C.letra, true);
        });
        yy += fh + bandas[f] + gap;
      }
    } }, texto(pie, C.sobre, m.g(44))]);
  };

  const reto = (e: Extract<Lista, { accion: "reto" }>) => (m: Mesa): Intento => {
    const T = m.t("nombre", e.nombre, 90, 800, W, true), va = m.t("avance", dice("avance"), 46, 800, W), regla = m.t("regla", e.regla, 42, 600, W, true), rots = e.dias.map((d) => m.t("rot" + (d.n - 1), dice("rot" + (d.n - 1)), 36, 700, 300));
    const ch = e.hechos ? 34 : 0, pw = Math.max(...rots.map((b) => b.ancho)) + 44 + (ch ? ch + 14 : 0), pad = m.g(18), filas = e.dias.map((d) => m.t(d.campo, d.texto, 48, 600, W - pw - pad * 2 - 28)), h = Math.max(...filas.map((b) => b.alto), rots[0].alto + 30) + pad * 2, gap = 14;
    return pila([texto(T, C.tinta), texto(va, C.sobre, m.g(30)), e.hechos > 0 && { h: 16, antes: m.g(20), pinta: (y) => { const s = (W - 6 * 10) / DIAS; e.dias.forEach((d, i) => { if (d.hecho) barra++; caja(LADO + i * (s + 10), y, s, 16, d.hecho ? C.vivo : color === "violeta" ? "#7c5bb8" : C.caja, 8); }); } },
      { h: DIAS * h + (DIAS - 1) * gap, antes: m.g(44), crece: DIAS * 34, pinta: (y, alto) => {
        const hh = (alto - (DIAS - 1) * gap) / DIAS, ph = Math.min(hh - 20, rots[0].alto + 40);
        e.dias.forEach((d, i) => {
          const yy = y + i * (hh + gap), py = yy + (hh - ph) / 2;
          caja(LADO, yy, W, hh, C.caja, 26);
          if (d.hecho) { chulos.push(d.n); caja(LADO + pad, py, pw, ph, C.vivo, ph / 2); chulo(LADO + pad + 20, py + (ph - ch) / 2, ch, C.enVivo); }
          pon(rots[i], LADO + pad + (ch ? ch + 34 : 22), py, pw - (ch ? ch + 54 : 44) + 0.5, ph, d.hecho ? C.enVivo : color === "violeta" ? C.letra : C.sobre, !ch);
          pon(filas[i], LADO + pad + pw + (d.hecho || ch ? 24 : 6), yy, W - pw - pad * 2 - (d.hecho || ch ? 24 : 6), hh, C.letra);
        });
      } }, texto(regla, C.tinta, m.g(44))]);
  };

  const recomendar = (e: Extract<Lista, { accion: "recomendar" }>) => (m: Mesa): Intento => {
    const varios = e.lista.length > 1, K = m.t("para", dice("para"), 48, 700, W), pad = m.g(40), Q = m.t("porque", e.porque, varios ? 44 : 50, 600, W - pad * 2, true), A = m.t("pedir", dice("pedir"), 52, 800, W), f = e.foto;
    const laFoto = f && { h: varios ? 220 : 260, antes: m.g(36), crece: 440, pinta: (y: number, h: number) => foto("foto", f, LADO, y, W, h) };
    const porque = Q.alto > 0 && { h: Q.alto + pad * 2, antes: m.g(44), pinta: (y: number, h: number) => { caja(LADO, y, W, h, C.caja, 36); pon(Q, LADO + pad, y, W - pad * 2, h, C.letra, true); } };
    if (varios) {
      const d = Math.max(58, m.g(76)), p = m.g(24), w = W - d - p * 3, filas = e.lista.map((x) => ({ a: m.t("num" + x.i, dice("num" + x.i), (d * 0.52) / Math.max(m.k, 0.01), 800, d), b: m.t(x.campo, x.nombre, 52, 700, w), c: m.t("de" + x.i, x.de, 40, 500, w) }));
      return pila([texto(K, C.sobre), laFoto, ...filas.map((q, i) => { const junto = q.b.alto && q.c.alto ? 12 : 0, alto = q.b.alto + q.c.alto + junto; return { h: Math.max(d, alto) + p * 2, antes: i ? 16 : m.g(36), crece: 36, pinta: (y: number, h: number) => {
        const y0 = y + (h - alto) / 2;
        caja(LADO, y, W, h, C.caja, 30); redondo(q.a, LADO + p, y + (h - d) / 2, d);
        pon(q.b, LADO + d + p * 2, y0, w, q.b.alto, C.letra); pon(q.c, LADO + d + p * 2, y0 + q.b.alto + junto, w, q.c.alto, C.letra);
      } }; }), porque, texto(A, C.sobre, m.g(44))]);
    }
    const x = e.lista[0], N = m.t(x?.campo ?? "nom0", x?.nombre ?? "", 110, 800, W, true), D = m.t("de" + (x?.i ?? 0), x?.de ?? "", 56, 500, W), S = e.qr && qr ? m.t("escanea", dice("escanea"), 40, 600, W - qr.lado - 48, true) : null;
    return pila([texto(K, C.sobre), laFoto, texto(N, C.tinta, m.g(36)), texto(D, C.tinta, m.g(24)), porque, texto(A, C.sobre, m.g(44)), S && qr && { h: qr.lado, antes: m.g(44), pinta: (y) => {
      // El código empieza en un píxel par: también a la mitad de tamaño sus bordes quedan nítidos.
      const total = qr.lado + 48 + S.ancho + 1, x0 = Math.round((F.w - total) / 2), par = (v: number) => Math.round(v / 2) * 2, X0 = par(lado(x0, qr.lado)), Y0 = par(y);
      lugarQr = { x: X0, y: Y0, w: qr.lado, h: qr.lado };
      pasos.push((c) => pintarQr(c, qr, X0, Y0));
      pon(S, x0 + qr.lado + 48, y, S.ancho + 1, qr.lado, C.tinta);
    } }]);
  };

  const conFoto = l.accion === "encuesta" ? l.opciones.some((o) => o.foto) : l.accion === "recomendar" && !!l.foto;
  const va = resolver(alto, l.accion === "encuesta" ? encuesta(l) : l.accion === "reto" ? reto(l) : recomendar(l), conFoto);
  va.arma(F.arriba, alto - va.alto);
  return { w: F.w, h: F.h, trazos, marcos, chulos, tramos: barra, qr: lugarQr, pinta: (x) => { liso(x, F.w, F.h, C.fondo); for (const p of pasos) p(x); } };
}

/** ¿Cada renglón quedó dentro de su recuadro y de lo que se ve, y juntos dicen todo lo escrito, sin nada de más? */
export function cuadra(p: Plano, l: Lista, r: Rotulos, forma: Forma): boolean {
  const F = FORMAS[forma], va = new Map<string, string>(), pide = dichos(l, r);
  for (const t of p.trazos) {
    const [a, b, c, d] = t.tinta, [e, f, g, h] = t.caja;
    if (a < e - 1 || b < f - 1 || c > g + 1 || d > h + 1 || b < F.arriba - 1 || d > F.h - F.abajo + 1 || a < 0 || c > F.w || t.tam < MINIMO) return false;
    va.set(t.campo, (va.get(t.campo) ?? "") + t.antes + t.t);
  }
  return va.size === pide.length && pide.every((x) => va.get(x.campo) === x.texto) && (l.accion !== "reto" || (p.chulos.length === l.hechos && p.tramos === l.hechos && l.dias.every((x) => x.hecho === p.chulos.includes(x.n))));
}

