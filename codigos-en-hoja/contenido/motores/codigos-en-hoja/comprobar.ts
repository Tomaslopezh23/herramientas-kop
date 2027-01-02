// contenido/motores/codigos-en-hoja/comprobar.ts — Abre el PDF que se va a entregar, dibuja cada hoja y LEE cada código en su sitio: tiene que decir lo
// que se escribió y tener debajo su propio nombre. Las imágenes sueltas se leen igual.
import { abrirImagen, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { enLienzo, medidas, soltarPdf } from "../../../src/lib/kop/pdf/pdfjs";
import { leerFila } from "./barras";
import { lienzoDe, lugar, medidaLienzo, type Plan } from "./hoja";
import { bytesDe, type Pieza, type Texto } from "./pieza";
import { pintarPieza } from "./pintar";

type Lector = (typeof import("jsqr"))["default"];
let lector: Lector | null = null;
export const cargarLector = async () => { lector ??= (await import("jsqr")).default; };

/** El pedazo de una página, en píxeles enteros. */
function recorte(d: ImageData, x: number, y: number, w: number, h: number): ImageData {
  const r = new ImageData(w, h);
  for (let f = 0; f < h; f++) { const de = ((y + f) * d.width + x) * 4; r.data.set(d.data.subarray(de, de + w * 4), f * w * 4); }
  return r;
}
/** `px`: lo que mide un cuadrito. Con más de cinco píxeles no se lee mejor, solo más despacio. */
function diceQr(d: ImageData, texto: string, px: number): boolean {
  const va = bytesDe(texto), bien = (i: ImageData) => { const r = lector!(i.data, i.width, i.height, { inversionAttempts: "dontInvert" }); return !!r && r.binaryData.length === va.length && va.every((v, k) => v === r.binaryData[k]); };
  if (px < 7 && bien(d)) return true;
  // Como quien acerca o aleja el celular.
  const c = lienzo(d.width, d.height), x = c.getContext("2d")!;
  try {
    x.putImageData(d, 0, 0);
    return [...(px < 7 ? [] : [5 / px, 1]), 1.5, 0.75, 2, 1.25, 0.6, 3].some((e) => {
      const g = lienzo(Math.round(d.width * e), Math.round(d.height * e)), y = g.getContext("2d", { willReadFrequently: true })!;
      try { y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, g.width, g.height); return bien(y.getImageData(0, 0, g.width, g.height)); } finally { soltarLienzo(g); }
    });
  } finally { soltarLienzo(c); }
}
/** En cinco alturas, como si el lector pasara por distintas partes. También mira la medida de la barra y el blanco de los lados. */
function diceBarras(d: ImageData, p: Pieza, k: number): boolean {
  // Un EAN-13 que empieza por 0 es el mismo dibujo que su UPC.
  const X = p.modulo * k, cero = p.simbologia === "ean13" && p.dice[0] === "0", va = cero ? p.dice.slice(1) : p.dice, que = cero ? "upca" : p.simbologia;
  return [0.05, 0.3, 0.5, 0.7, 0.95].every((a) => {
    const f = Math.min(d.height - 1, Math.floor(d.height * a)), v = Array.from({ length: d.width }, (_, i) => { const o = (f * d.width + i) * 4; return 0.299 * d.data[o] + 0.587 * d.data[o + 1] + 0.114 * d.data[o + 2]; }), r = leerFila(v);
    // EAN y UPC: el blanco es de al menos 7 a cada lado; Code 128, de 10.
    return !!r && r.valor === va && r.simbologia === que && Math.abs(r.modulo / X - 1) < 0.02 && r.desde >= 7 * X - 1.5 && d.width - r.hasta >= 7 * X - 1.5;
  });
}
/** ¿Dice lo suyo? `k`: píxeles por punto. Del código sale su zona completa, con el blanco. */
function dice(d: ImageData, p: Pieza, ox: number, oy: number, k: number): boolean {
  const x = Math.max(0, Math.round(ox + p.zona[0] * k)), y = Math.max(0, Math.round(oy + p.zona[1] * k)), r = recorte(d, x, y, Math.min(d.width - x, Math.round(p.zona[2] * k)), Math.min(d.height - y, Math.round(p.zona[3] * k)));
  return p.simbologia === "qr" ? diceQr(r, p.dice, p.modulo * k) : diceBarras(r, p, k);
}

const gris = (d: Uint8ClampedArray, o: number) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
/** De 0 a 255: el cuadro de 4 × 4 píxeles que más cambia entre lo que salió y lo que tenía que salir. Un número distinto en el nombre ya se nota. */
export function masDistinto(a: ImageData, b: ImageData): number {
  let peor = 0;
  for (let y = 0; y + 4 <= a.height; y += 2) for (let x = 0; x + 4 <= a.width; x += 2) {
    let s = 0;
    for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) { const o = ((y + f) * a.width + x + c) * 4; s += gris(a.data, o) - gris(b.data, o); }
    peor = Math.max(peor, Math.abs(s) / 16);
  }
  return peor;
}
/** Medido el 2027-01-02 (./prueba.mjs lo cuida): bien puesto cambia hasta 40; con un solo número distinto en el nombre, desde 75. */
export const DISTINTO = 57;
const CORRIDAS = [0, 0.5, -0.5, 1, -1].flatMap((a) => [0, 0.5, -0.5, 1, -1].map((b) => [a, b] as const)).sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
/** El recuadro, con ese texto, como tenía que quedar, a la medida de la página dibujada. */
function esperado(p: Pieza, este: Texto, ox: number, oy: number, k: number, w: number, h: number, dx: number, dy: number): ImageData {
  const c = lienzo(w, h), x = c.getContext("2d", { willReadFrequently: true })!;
  try {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, w, h);
    x.imageSmoothingQuality = "high";
    pintarPieza(x, p, ox, oy, k, { nitido: false, letras: (t) => { if (t !== este) return; const l = lienzoDe(t), m = medidaLienzo(l); x.drawImage(l, ox + t.caja[0] * k + dx, oy + t.caja[1] * k + dy, m.w * k, m.h * k); soltarLienzo(l); } });
    return x.getImageData(0, 0, w, h);
  } finally { soltarLienzo(c); }
}

const ESCALA = 200 / 72;
export interface Revision { bien: boolean; /** Los que no dicen lo suyo o no tienen su nombre: de qué código son. */ malos: number[]; /** Cuántos se leyeron bien. */ leidos: number; /** El nombre que más cambió. */ peor: number }
/** Abre el PDF y revisa el papel, cuántas hojas son, y cada recuadro. */
export async function revisarPdf(f: File, p: Plan, pieza: (i: number) => Pieza, avance?: (parte: number) => void): Promise<Revision> {
  await cargarLector();
  const r: Revision = { bien: false, malos: [], leidos: 0, peor: 0 };
  try {
    const m = await medidas(f);
    if (m.length !== p.hojas || m.some((x) => Math.abs(x.ancho - p.W) > 0.5 || Math.abs(x.alto - p.H) > 0.5)) return r;
    for (let n = 0; n < p.hojas; n++) {
      await enLienzo(f, n + 1, { escala: ESCALA }, async (c) => {
        const k = c.width / p.W, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height), ultimo = Math.min(p.puestos.length, (n + 1) * p.porHoja);
        for (let i = n * p.porHoja; i < ultimo; i++) {
          const q = pieza(p.puestos[i]), l = lugar(p, i), ox = l.x * k, oy = l.y * k;
          // Cada texto en su caja: el nombre, los números de las barras, el título.
          let cambia = 0;
          for (const t of q.textos) {
            const x = Math.max(0, Math.floor(ox + t.caja[0] * k)), y = Math.max(0, Math.floor(oy + t.caja[1] * k)), w = Math.min(d.width - x, Math.ceil(t.caja[2] * k)), h = Math.min(d.height - y, Math.ceil(t.caja[3] * k));
            const sale = recorte(d, x, y, w, h);
            let uno = 255;
            // pdf.js corre las imágenes hasta un píxel para que caigan enteras: se busca cuál.
            for (const [a, b] of CORRIDAS) if ((uno = Math.min(uno, masDistinto(sale, esperado(q, t, ox - x, oy - y, k, w, h, a, b)))) < DISTINTO / 2) break;
            cambia = Math.max(cambia, uno);
          }
          r.peor = Math.max(r.peor, cambia);
          if (dice(d, q, ox, oy, k) && cambia < DISTINTO) r.leidos++; else if (!r.malos.includes(p.puestos[i])) r.malos.push(p.puestos[i]);
          if (i % 8 === 7) { avance?.((i + 1) / p.puestos.length); await new Promise((ok) => setTimeout(ok)); }
        }
        avance?.(ultimo / p.puestos.length);
      });
    }
    r.bien = !r.malos.length && r.leidos === p.puestos.length;
    return r;
  } finally { soltarPdf(f); }
}
/** Abre una imagen suelta (PNG o SVG) y la lee. */
export async function diceImagen(b: Blob, p: Pieza): Promise<boolean> {
  await cargarLector();
  const url = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(url), ancho = b.type === "image/png" ? (p.simbologia === "qr" ? Math.min(img.naturalWidth, Math.ceil((p.w / p.modulo) * 5)) : img.naturalWidth) : Math.round(p.w * Math.max(4, Math.round(4 * p.modulo)) / p.modulo), k = ancho / p.w, c = lienzo(ancho, Math.round(p.h * k));
    try {
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      return dice(x.getImageData(0, 0, c.width, c.height), p, 0, 0, k);
    } finally { soltarLienzo(c); }
  } finally { URL.revokeObjectURL(url); }
}
