// contenido/motores/enlaces/qr.ts — El QR de un enlace corto, ya leído. Con fotos no cabe: los cuadritos saldrían tan chicos que no se leen.
import { aBlob, abrirImagen, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";

/** Medido en crear-qr: desde unos 1.000, algunos lectores fallan. */
export const TOPE_QR = 800;
const cargarQr = () => import("qrcode-generator").then((m) => m.default), cargarLector = () => import("jsqr").then((m) => m.default);
export const precargarQr = async () => { await Promise.all([cargarQr(), cargarLector()]); };

export async function hacerQr(url: string): Promise<Blob | null> {
  if (url.length > TOPE_QR) return null;
  const q = (await cargarQr())(0, "M");
  q.addData(url, "Byte");
  q.make();
  const n = q.getModuleCount(), px = Math.max(8, Math.floor(1000 / (n + 8))), c = lienzo((n + 8) * px, (n + 8) * px), x = c.getContext("2d");
  if (!x) return null;
  try {
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000";
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * px, (i + 4) * px, px, px);
    return await aBlob(c, "image/png");
  } finally { soltarLienzo(c); }
}
/** Lo abre y lo lee como lo haría un celular. */
export async function diceQr(b: Blob, url: string): Promise<boolean> {
  const leer = await cargarLector(), u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u);
    for (const lado of [1, 0.6]) {
      const c = lienzo(Math.round(img.naturalWidth * lado), Math.round(img.naturalHeight * lado)), x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return false;
      try { x.drawImage(img, 0, 0, c.width, c.height); if (leer(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data === url) return true; } finally { soltarLienzo(c); }
    }
    return false;
  } finally { URL.revokeObjectURL(u); }
}
