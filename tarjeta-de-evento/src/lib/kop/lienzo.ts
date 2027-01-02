// src/lib/kop/lienzo.ts — hk8 · Lo que comparten los motores que dibujan: lienzos, sus medidas y las miniaturas.
import { apuntar } from "./rastro";
import { Fallo } from "./fallo";

/** El lienzo máximo que aguanta un iPhone: 16,7 megapíxeles. */
export const TOPE = 16_777_216;

export const lienzo = (w: number, h: number): HTMLCanvasElement => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Suelta la memoria del lienzo (Safari la guarda hasta que se achica). */
export const soltarLienzo = (c: HTMLCanvasElement) => { c.width = c.height = 0; };

export const aBlob = (c: HTMLCanvasElement, tipo: string, calidad?: number) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b?.size ? ok(b) : no(new Fallo("imagen_grande"))), tipo, calidad));

/** ¿El lienzo de verdad pinta? Uno demasiado grande no avisa: en Safari se queda vacío y saldría una imagen en blanco. */
export function pinta(x: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    x.fillStyle = "#fff";
    x.fillRect(w - 1, h - 1, 1, 1);
    const bien = x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255;
    x.clearRect(w - 1, h - 1, 1, 1);
    return bien;
  } catch (e_) { apuntar(e_); return false; }
}

/** La miniatura (hasta 360 px de ancho) de algo ya abierto. */
export async function miniaturaDe(de: CanvasImageSource, w: number, h: number, tipo = "image/jpeg"): Promise<string | null> {
  const mw = Math.max(1, Math.min(360, Math.round(w))), mh = Math.max(1, Math.round((h * mw) / w)), c = lienzo(mw, mh);
  try {
    c.getContext("2d")!.drawImage(de, 0, 0, mw, mh);
    return URL.createObjectURL(await aBlob(c, tipo, 0.82));
  } catch (e_) { apuntar(e_); return null; } finally { soltarLienzo(c); }
}

/** Abre una imagen en un <img>, ya derecha. Lanza si el navegador no puede. */
export async function abrirImagen(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** Vuelve a abrir una imagen que salió: sus medidas y su miniatura. */
export async function reabrir(b: Blob): Promise<{ w: number; h: number; miniatura: string | null } | null> {
  const url = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(url), w = img.naturalWidth, h = img.naturalHeight;
    return w && h ? { w, h, miniatura: await miniaturaDe(img, w, h, b.type === "image/png" ? "image/png" : "image/jpeg") } : null;
  } catch (e_) { apuntar(e_); return null; } finally { URL.revokeObjectURL(url); }
}

/** «foto.webp» → «foto.jpg». */
export const conExtension = (nombre: string, ext: string, otro = "archivo") => (nombre.replace(/\.[^.\\/]+$/, "") || otro) + "." + ext;
