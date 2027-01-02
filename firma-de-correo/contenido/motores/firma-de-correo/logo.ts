// contenido/motores/firma-de-correo/logo.ts — El logo o la foto, en PNG y a la medida de una firma. Va aparte: Gmail no muestra una imagen pegada adentro.
import { abrir, cx, lz, nom, suelta } from "../../../src/lib/kop/fotos";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { aBlob, abrirImagen } from "../../../src/lib/kop/lienzo";

/** Lo que Gmail recomienda para una firma: hasta 300 de ancho y 100 de alto. */
export const CABE = [300, 100] as const;
export type CodigoLogo = "vacio" | "danado" | "imagen_grande" | "avif_no_compatible" | "no_compatible" | "no_se_pudo";
export interface Logo { archivo: File; w: number; h: number }

/** Cuántos puntos dejan ver lo de atrás. */
const claros = (x: CanvasRenderingContext2D, w: number, h: number) => { const d = x.getImageData(0, 0, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++; return n; };

/** `fin`: lo que se suma al nombre («-firma»). */
export const hacerLogo = (f: File, fin: string) => sinLanzar<Logo, CodigoLogo>(async () => {
  const a = await abrir(f), e = Math.min(1, CABE[0] / a.w, CABE[1] / a.h), w = Math.max(1, Math.round(a.w * e)), h = Math.max(1, Math.round(a.h * e));
  // Por mitades: achicar mucho de una sola vez deja los bordes dentados.
  let k = 1;
  while (k < 8 && w * k * 2 <= a.w && h * k * 2 <= a.h) k *= 2;
  let c = lz(w * k, h * k);
  cx(c).drawImage(a.img, 0, 0, c.width, c.height);
  for (; k > 1; k /= 2) { const d = lz(c.width / 2, c.height / 2); cx(d).drawImage(c, 0, 0, d.width, d.height); suelta(c); c = d; }
  const antes = claros(cx(c), w, h), b = await aBlob(c, "image/png");
  suelta(c);
  // Se vuelve a abrir: las mismas medidas y lo transparente, igual.
  const u = URL.createObjectURL(b);
  try {
    const img = await abrirImagen(u), v = lz(w, h);
    cx(v).drawImage(img, 0, 0);
    const bien = b.type === "image/png" && img.naturalWidth === w && img.naturalHeight === h && claros(cx(v), w, h) === antes;
    suelta(v);
    if (!bien) fallar("no_se_pudo");
  } finally { URL.revokeObjectURL(u); }
  return { archivo: new File([b], nom(f, fin + ".png"), { type: "image/png" }), w, h };
}, "no_se_pudo");
