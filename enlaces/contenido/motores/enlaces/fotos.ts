// contenido/motores/enlaces/fotos.ts — Las fotos de una dedicatoria, tan chicas que caben en el enlace. Se vuelven a dibujar: no llevan
// ubicación ni ningún otro dato. Siempre en JPEG: Safari no sabe guardar WebP, y un celular de antes no lo abre.
import { fallar } from "../../../src/lib/kop/fallo";
import { abrirReducida, cx, lz, suelta } from "../../../src/lib/kop/fotos";
import { aBlob, abrirImagen } from "../../../src/lib/kop/lienzo";
import { comoBlob, escribirEnlace, TOPE_ENLACE, TOPE_FOTOS, type Carta } from "./carta";

/** El lado más largo y la calidad, de mejor a peor: se usa lo primero que quepa, igual para todas. */
export const PASOS = [[320, 0.6], [320, 0.5], [320, 0.4], [280, 0.4], [240, 0.4], [200, 0.4], [160, 0.4]] as const;
interface Chica { c: HTMLCanvasElement; ya: Map<number, Uint8Array> }
let chicas = new WeakMap<File, Promise<Chica>>();
export const soltarChicas = () => { chicas = new WeakMap(); };
/** Abre la foto una vez y se queda con su copia de 320. Lanza danado, no_compatible… */
export function chicaDe(f: File): Promise<Chica> {
  let p = chicas.get(f);
  if (!p) {
    p = (async () => {
      if (!f.size) fallar("danado");
      const a = await abrirReducida(f, PASOS[0][0]), c = lz(a.w, a.h), x = cx(c);
      x.fillStyle = "#fff"; // lo transparente, en blanco
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(a.img, 0, 0);
      suelta(a.img);
      return { c, ya: new Map<number, Uint8Array>() };
    })();
    chicas.set(f, p);
    p.catch(() => chicas.delete(f));
  }
  return p;
}
/** Sin el perfil de color que le pone Chrome: el lienzo ya es sRGB, que es lo que se entiende sin perfil, y son 600 letras por foto. */
function pelar(b: Uint8Array): Uint8Array {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), deja: Uint8Array[] = [b.subarray(0, 2)];
  for (let i = 2; i + 4 < b.length && b[i] === 0xff;) {
    if (b[i + 1] === 0xda) { deja.push(b.subarray(i)); return new Uint8Array(deja.flatMap((x) => [...x])); }
    const j = i + 2 + v.getUint16(i + 2);
    if (b[i + 1] < 0xe1 || b[i + 1] > 0xef) deja.push(b.subarray(i, j));
    i = j;
  }
  return b;
}
async function enPaso(f: File, i: number): Promise<Uint8Array> {
  const { c, ya } = await chicaDe(f), [lado, q] = PASOS[i];
  let b = ya.get(i);
  if (!b) {
    const e = Math.min(1, lado / Math.max(c.width, c.height)), d = lz(Math.max(1, c.width * e), Math.max(1, c.height * e));
    try {
      cx(d).drawImage(c, 0, 0, d.width, d.height);
      const s = await aBlob(d, "image/jpeg", q);
      if (s.type !== "image/jpeg") fallar("no_se_pudo"); // manda el tipo que salió, no el que se pidió
      ya.set(i, (b = pelar(new Uint8Array(await s.arrayBuffer()))));
    } finally { suelta(d); }
  }
  return b;
}
/** El enlace con sus fotos, lo mejor que quepa. */
export async function conFotos(base: string, c: Carta, fotos: File[]): Promise<{ url: string; carta: Carta }> {
  if (fotos.length > TOPE_FOTOS) fallar("cantidad");
  for (let i = 0; i < (fotos.length ? PASOS.length : 1); i++) {
    const carta: Carta = { ...c, fotos: [] };
    for (const f of fotos) carta.fotos.push(await enPaso(f, i));
    const url = await escribirEnlace(base, carta);
    if (url.length <= TOPE_ENLACE) return { url, carta };
  }
  return fallar("no_cabe");
}
/** ¿El navegador abre estos bytes? */
export async function abre(b: Uint8Array): Promise<boolean> {
  const u = URL.createObjectURL(comoBlob(b));
  try { return (await abrirImagen(u)).naturalWidth > 0; } catch { return false; } finally { URL.revokeObjectURL(u); }
}
