// contenido/motores/tarjeta-para-responder/qr.ts — El código QR del enlace y la lectura que comprueba que dice exactamente ese enlace.
import { fallar } from "../../../src/lib/kop/fallo";
import { lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";

const cargarQr = () => import("qrcode-generator").then((m) => m.default);
const cargarLector = () => import("jsqr").then((m) => m.default);
export const precargarQr = async () => { await Promise.all([cargarQr(), cargarLector()]); };
const bytesDe = (s: string) => new TextEncoder().encode(s);
/** Cuadritos por lado: más que esto sale tan menudo que un celular no lo lee en la tarjeta. */
export const MAX_CUADROS = 85;
export const MARGEN = 4, LADO = 320, MIN_PX = 6;
export interface Cuadros { n: number; /** Píxeles por cuadrito. */ px: number; /** El recuadro blanco, con su margen. */ lado: number; negro: (f: number, c: number) => boolean }

export async function cuadrosDe(texto: string): Promise<Cuadros> {
  const bytes = bytesDe(texto);
  if (bytes.length > 600) fallar("enlace_largo");
  const qr = await cargarQr(), hace = (nivel: "L" | "M") => {
    const q = qr(0, nivel), antes = qr.stringToBytes;
    qr.stringToBytes = () => [...bytes]; // la librería solo escribe la mitad de las letras que no son del inglés
    try { q.addData(texto, "Byte"); q.make(); } finally { qr.stringToBytes = antes; }
    return q;
  };
  let q = hace("M");
  if (q.getModuleCount() > MAX_CUADROS) q = hace("L");
  const n = q.getModuleCount();
  if (n > MAX_CUADROS) fallar("enlace_largo");
  const px = Math.max(MIN_PX, Math.ceil(LADO / (n + MARGEN * 2)));
  return { n, px, lado: px * (n + MARGEN * 2), negro: (f, c) => q.isDark(f, c) };
}
export function pintarQr(x: CanvasRenderingContext2D, q: Cuadros, X: number, Y: number) {
  x.fillStyle = "#ffffff";
  x.fillRect(X, Y, q.lado, q.lado);
  x.fillStyle = "#000000";
  const o = MARGEN * q.px;
  for (let i = 0; i < q.n; i++) for (let j = 0; j < q.n; j++) { const d = j; while (j < q.n && q.negro(i, j)) j++; if (j > d) x.fillRect(X + o + d * q.px, Y + o + i * q.px, (j - d) * q.px, q.px); }
}
/** ¿La imagen que salió dice, byte por byte, ese enlace? A tamaño completo y a la mitad, como la ve quien la recibe. */
export async function dice(img: CanvasImageSource, w: number, h: number, texto: string): Promise<boolean> {
  const leer = await cargarLector(), va = bytesDe(texto);
  for (const e of [1, 0.5]) {
    const c = lienzo(Math.round(w * e), Math.round(h * e));
    try {
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return false;
      x.imageSmoothingQuality = "high";
      x.drawImage(img, 0, 0, c.width, c.height);
      const r = leer(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" });
      if (!r || r.binaryData.length !== va.length || !va.every((v, i) => v === r.binaryData[i])) return false;
    } finally { soltarLienzo(c); }
  }
  return true;
}
