// contenido/motores/paginas-de-pdf/elegir.ts — Cuáles páginas: las que se escriben («2, 5-7») y las que están en blanco.
import { abrirPdf, enLienzo } from "../../../src/lib/kop/pdf/pdfjs";

/** «2, 5-7», «5 a 7», «8-» (hasta el final) → las páginas, desde 1, sin repetir. `malo`: algo no se entiende o no existe en el PDF. */
export function leerPaginas(s: string, total: number): { paginas: number[]; malo: boolean } {
  const van = new Set<number>();
  let malo = false;
  for (const x of s.toLowerCase().replace(/\b(?:p[aá]g(?:ina)?s?\b\.?|pages?\b|del?\b|from\b|las?\b)/g, " ").replace(/\s*(?:[-–—−]|\b(?:al?|to|hasta|through)\b)\s*/g, "-").replace(/\b(?:y|and)\b|&/g, ",").split(/[,;\s]+/).filter(Boolean)) {
    const m = x.match(/^(\d+)(?:(-)(\d+)?)?$/), a = m ? Number(m[1]) : 0, b = !m ? 0 : m[2] ? (m[3] ? Number(m[3]) : total) : a, [de, hasta] = a <= b ? [a, b] : [b, a];
    if (!m || de < 1 || hasta > total) { malo = true; continue; }
    for (let i = de; i <= hasta; i++) van.add(i);
  }
  return { paginas: [...van].sort((a, b) => a - b), malo };
}
/** [2, 5, 6, 7] → «2, 5-7». */
export function escribirPaginas(l: number[]): string {
  const r: string[] = [];
  for (let i = 0; i < l.length;) { let k = i; while (l[k + 1] === l[k] + 1) k++; r.push(k === i ? `${l[i]}` : k === i + 1 ? `${l[i]}, ${l[k]}` : `${l[i]}-${l[k]}`); i = k + 1; }
  return r.join(", ");
}

// Cuánto tiene que separarse un punto del papel para ser tinta (de 255), y cuántos juntos, en un cuadro de 12 × 12, para ser algo escrito.
// Lo que se trasluce del otro lado de la hoja y el polvo del escáner quedan por debajo; un número de página, por encima.
const TINTA = 48, JUNTOS = 14, CUADRO = 6, BLOQUE = 48, ORILLA = 0.02;
/** ¿No tiene nada? Ante la duda, no: es mejor dejar una en blanco que marcar una con algo. */
export function estaVacia({ data, width: w, height: h }: ImageData): boolean {
  const x0 = Math.round(w * ORILLA), y0 = Math.round(h * ORILLA), W = w - 2 * x0, H = h - 2 * y0;
  if (W < CUADRO || H < CUADRO) return false;
  const v = new Uint8Array(W * H);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const k = ((y + y0) * w + x + x0) * 4; v[i] = Math.min(data[k], data[k + 1], data[k + 2]); }
  // El tono del papel se mide por partes: una hoja escaneada no es igual de clara en todos lados.
  const bw = Math.ceil(W / BLOQUE), bh = Math.ceil(H / BLOQUE), papel = new Uint8Array(bw * bh);
  for (let b = 0; b < papel.length; b++) {
    const cuenta = new Uint32Array(256), bx = (b % bw) * BLOQUE, by = Math.floor(b / bw) * BLOQUE;
    let n = 0, s = 0, t = 0;
    for (let y = by; y < Math.min(H, by + BLOQUE); y++) for (let x = bx; x < Math.min(W, bx + BLOQUE); x++) { cuenta[v[y * W + x]]++; n++; }
    while (t < 255 && (s += cuenta[t]) * 2 < n) t++;
    papel[b] = t;
  }
  // Toda oscura es una hoja de color o una foto, no papel.
  if (Math.max(...papel) - Math.min(...papel) > 90 || Math.min(...papel) < 130) return false;
  const cw = Math.ceil(W / CUADRO), ch = Math.ceil(H / CUADRO), tinta = new Uint16Array(cw * ch);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (Math.abs(v[i] - papel[Math.floor(y / BLOQUE) * bw + Math.floor(x / BLOQUE)]) > TINTA) tinta[Math.floor(y / CUADRO) * cw + Math.floor(x / CUADRO)]++;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const de = (a: number, b: number) => (a < cw && b < ch ? tinta[b * cw + a] : 0);
    if (de(x, y) + de(x + 1, y) + de(x, y + 1) + de(x + 1, y + 1) >= JUNTOS) return false;
  }
  return true;
}
/** Una hoja sin ninguna imagen no trae polvo ni sombras: ahí cualquier cosa que se vea cuenta (un número pegado al borde, una línea fina, letras
 *  muy claras), y una hoja de color tampoco está en blanco. */
export function estaLimpia({ data }: ImageData): boolean {
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (Math.min(data[i], data[i + 1], data[i + 2]) < 247 && ++n > 2) return false;
  return true;
}
// Las órdenes de pdf.js que dibujan una imagen (OPS.paintImageMaskXObject a OPS.paintSolidColorImageMask). Traerlas de allá pesaría 500 KB.
const IMAGEN = [83, 90];
/** Las que están en blanco, desde 1. Dibuja una a la vez; `alMirar` dice por cuál va; con `vigente` en false, se detiene. */
export async function buscarVacias(f: File, total: number, alMirar: (n: number) => void = () => undefined, vigente: () => boolean = () => true): Promise<number[]> {
  const r: number[] = [], { doc } = await abrirPdf(f);
  for (let n = 1; n <= total && vigente(); n++) {
    alMirar(n);
    try {
      const p = await doc.getPage(n), v = p.getViewport({ scale: 1 });
      // Una casilla de formulario sin llenar casi no se ve, pero la hoja no está en blanco.
      if ((await p.getAnnotations()).some((a) => a.subtype === "Widget")) continue;
      const vacia = await enLienzo(f, n, { escala: Math.min(0.82, Math.sqrt(4e6 / (v.width * v.height))), vigente }, async (c) => {
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
        if (!estaVacia(d)) return false;
        const { fnArray } = await p.getOperatorList();
        return fnArray.some((x) => x >= IMAGEN[0] && x <= IMAGEN[1]) || estaLimpia(d);
      });
      if (vacia) r.push(n);
    } catch { /* Una que no se puede dibujar no se marca. */ }
  }
  return r;
}
