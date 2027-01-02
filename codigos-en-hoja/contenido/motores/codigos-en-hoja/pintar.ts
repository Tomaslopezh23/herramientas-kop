// contenido/motores/codigos-en-hoja/pintar.ts — Un recuadro en un lienzo (la vista, la imagen suelta) y en SVG.
import { FUENTE } from "../../../src/lib/kop/fotos";
import { aBlob, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { fallar } from "../../../src/lib/kop/fallo";
import { letraDe, MM, RENGLON, type Pieza, type Texto } from "./pieza";

type X = CanvasRenderingContext2D;
/** Dónde se apoyan las letras de un renglón, en partes de su tamaño. */
const BASE = 0.9;
const alReves = (s: string) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(s);
/** Las letras en su lugar. `k`: píxeles por punto; (ox, oy), la esquina del recuadro en píxeles. */
export function pintarTexto(x: X, t: Texto, ox: number, oy: number, k: number) {
  const [cx, cy, w] = t.caja;
  x.fillStyle = t.color;
  x.font = letraDe(t, t.tam * k);
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  if (t.sueltas) for (const [c, en] of t.sueltas) x.fillText(c, ox + (cx + en) * k, oy + (cy + t.tam * BASE) * k);
  else t.lineas!.forEach((l, i) => { x.direction = alReves(l) ? "rtl" : "ltr"; x.fillText(l, ox + (cx + w / 2) * k, oy + (cy + t.tam * (BASE + i * RENGLON)) * k); });
}
/** `nitido`: cada barra termina en un píxel entero. Sin eso, queda como la dibuja el PDF. */
export function pintarPieza(x: X, p: Pieza, ox: number, oy: number, k: number, { nitido = true, letras }: { nitido?: boolean; letras?: (t: Texto) => void } = {}) {
  for (const t of p.textos) if (letras) letras(t); else pintarTexto(x, t, ox, oy, k);
  for (const m of p.marcos) { x.strokeStyle = m.color; x.lineWidth = Math.max(0.5, m.grueso * k); x.strokeRect(ox + m.caja[0] * k, oy + m.caja[1] * k, m.caja[2] * k, m.caja[3] * k); }
  const r = nitido ? Math.round : (v: number) => v;
  x.fillStyle = "#000";
  x.beginPath(); // de una vez: por separado, entre dos filas se ve una raya clara
  for (const [a, b, w, h] of p.negros) { const x0 = r(ox + a * k), y0 = r(oy + b * k); x.rect(x0, y0, r(ox + (a + w) * k) - x0, r(oy + (b + h) * k) - y0); }
  x.fill();
}

/** El recuadro solo, como PNG: cada cuadrito o barra fina mide píxeles enteros. `ancho`: más o menos cuántos píxeles. */
export async function enPng(p: Pieza, ancho: number): Promise<Blob> {
  const m = Math.max(3, Math.round((ancho / p.w) * p.modulo)), k = m / p.modulo, c = lienzo(Math.round(p.w * k), Math.round(p.h * k));
  try {
    const x = c.getContext("2d") ?? fallar("no_se_pudo");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    // La esquina del código cae en un píxel entero.
    pintarPieza(x, p, Math.round(p.zona[0] * k) - p.zona[0] * k, Math.round(p.zona[1] * k) - p.zona[1] * k, k);
    return await aBlob(c, "image/png");
  } finally { soltarLienzo(c); }
}
const xml = (s: string) => s.replace(/[\u0000-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!), n = (v: number) => String(Math.round(v * 1000) / 1000);
/** El recuadro solo, como SVG, con su medida real en milímetros. */
export function enSvg(p: Pieza): Blob {
  const letra = (t: Texto, s: string, x: number, y: number) => `<text x="${n(x)}" y="${n(y)}" font-size="${n(t.tam)}" font-weight="${t.peso}" fill="${t.color}" xml:space="preserve">${xml(s)}</text>`;
  const textos = p.textos.flatMap((t) => (t.sueltas ? t.sueltas.map(([c, en]) => letra(t, c, t.caja[0] + en, t.caja[1] + t.tam * BASE)) : t.lineas!.map((l, i) => letra(t, l, t.caja[0] + t.caja[2] / 2, t.caja[1] + t.tam * (BASE + i * RENGLON)))));
  const d = p.negros.map(([a, b, w, h]) => `M${n(a)} ${n(b)}h${n(w)}v${n(h)}h${n(-w)}z`).join("");
  return new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${n(p.w / MM)}mm" height="${n(p.h / MM)}mm" viewBox="0 0 ${n(p.w)} ${n(p.h)}"><path fill="#fff" d="M0 0h${n(p.w)}v${n(p.h)}H0z"/><g text-anchor="middle" font-family="${xml(FUENTE).replace(/&quot;/g, "'")}">${textos.join("")}</g><path fill="#000" d="${d}"/></svg>`], { type: "image/svg+xml" });
}
