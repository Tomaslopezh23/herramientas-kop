// src/lib/kop/peso-exacto/foto.ts — hk9 · Una foto por debajo de un peso, con la mejor calidad que quepa.
import { fallar } from "../fallo";
import { cabe, cx, liso, lz, nom, suelta, type Foto } from "../fotos";
import { aBlob } from "../lienzo";

/** 1 KB = 1.000 bytes: así cumple también con quien cuenta 1.024. */
export interface FotoLigera { blob: Blob; w: number; h: number; nombre: string; calidad?: number; achicada?: boolean; yaCumplia?: boolean }
/** Primero baja la calidad (hasta 0,5); si no alcanza, las medidas. */
export async function fotoAPeso(a: Foto, max: number, { minLado = 200, avance }: { minLado?: number; avance?: (p: number) => void } = {}): Promise<FotoLigera> {
  if (!(max >= 5000)) fallar("peso_muy_bajo");
  if (a.f.size <= max && /jpe?g/i.test(a.f.type || a.f.name)) return { blob: a.f, w: a.w, h: a.h, yaCumplia: true, nombre: nom(a.f, ".jpg") };
  let e = cabe(a.w, a.h).e;
  for (let v = 0; v < 24; v++) {
    const m = cabe(a.w, a.h, e), c = lz(m.w, m.h);
    let b: Blob;
    try {
      const x = cx(c);
      liso(x, c.width, c.height, "#fff");
      x.drawImage(a.img, 0, 0, c.width, c.height);
      let ok: Blob | null = null, lo = 0.5, hi = 0.95;
      b = await aBlob(c, "image/jpeg", lo);
      if (b.size <= max) {
        ok = b;
        for (let k = 0; k < 6; k++) { const q = (lo + hi) / 2, d = await aBlob(c, "image/jpeg", q); if (d.size <= max) { ok = d; lo = q; } else hi = q; avance?.((k + 1) / 6); }
      }
      if (ok) return { blob: ok, w: c.width, h: c.height, calidad: lo, achicada: c.width < a.w, nombre: nom(a.f, "-ligera.jpg") };
    } finally { suelta(c); }
    e *= Math.max(0.5, Math.min(0.9, Math.sqrt(max / b.size)));
    if (Math.min(a.w, a.h) * e < Math.min(minLado, a.w, a.h)) fallar("no_baja_mas");
  }
  return fallar("no_baja_mas");
}
