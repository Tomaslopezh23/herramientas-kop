// contenido/motores/documento-de-negocio/imagenes.ts — Logo, firma y fotos: se reducen al elegirlas, de a una, y solo queda la copia chica.
import { abrirReducida, suelta } from "../../../src/lib/kop/fotos";
import { abrirImagen, aBlob, lienzo } from "../../../src/lib/kop/lienzo";
import type { Imagen } from "./modelo";

/** El lado más largo de cada una, en píxeles. */
export const LADO = { logo: 700, foto: 1400 } as const;
let cola: Promise<unknown> = Promise.resolve();
const enFila = <T,>(f: () => Promise<T>): Promise<T> => { const p = cola.then(f, f); cola = p.catch(() => undefined); return p; };
const aUrl = (b: Blob) => new Promise<string>((si, no) => { const r = new FileReader(); r.onload = () => si(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });

function transparente(c: HTMLCanvasElement) { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; }
/** PNG solo si de verdad tiene partes transparentes; lo demás, JPG. */
async function deLienzo(c: HTMLCanvasElement): Promise<Imagen> {
  const w = c.width, h = c.height, hueco = transparente(c);
  try { return { url: await aUrl(await aBlob(c, hueco ? "image/png" : "image/jpeg", 0.88)), w, h }; } finally { suelta(c); }
}
/** Un archivo elegido (JPG, PNG, WebP, HEIC, SVG…) → su copia reducida. Lanza los códigos de src/lib/kop/fotos.ts. */
export const reducir = (f: File, para: keyof typeof LADO): Promise<Imagen> => enFila(async () => deLienzo((await abrirReducida(f, LADO[para])).img));

/** Recortada por el centro a esa forma (ancho entre alto); `redonda`, en círculo. */
export const recortar = (i: Imagen, forma: number, lado: number, redonda = false): Promise<Imagen> => enFila(async () => {
  const img = await abrirImagen(i.url), sw = Math.min(i.w, i.h * forma), sh = sw / forma, e = Math.min(1, lado / Math.max(sw, sh)), c = lienzo(Math.max(1, Math.round(sw * e)), Math.max(1, Math.round(sh * e))), x = c.getContext("2d")!;
  if (redonda) { x.beginPath(); x.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) / 2, 0, Math.PI * 2); x.clip(); }
  // Un retrato tiene la cara más arriba del centro.
  x.drawImage(img, (i.w - sw) / 2, (i.h - sh) * 0.35, sw, sh, 0, 0, c.width, c.height);
  return deLienzo(c);
});
