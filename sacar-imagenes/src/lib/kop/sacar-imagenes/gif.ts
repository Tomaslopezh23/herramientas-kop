// src/lib/kop/sacar-imagenes/gif.ts — hk10 · Los cuadros de un GIF, ya compuestos (muchos guardan solo lo que cambia).
// Se decodifica aquí porque Safari no trae ImageDecoder. Uno a la vez y en el MISMO lienzo: quien lo pide lo copia o lo guarda antes
// de pedir el siguiente.

import { fallar } from "../fallo";
import { cx, lz, suelta } from "../fotos";
import { TOPE } from "../lienzo";

export interface Cuadro { n: number; ms: number; lienzo: HTMLCanvasElement; w: number; h: number }

/** Descomprime los puntos de un cuadro (LZW). Devuelve dónde sigue y cuántos puntos alcanzó a leer. */
function lzw(u: Uint8Array, p: number, px: Uint8Array): { p: number; leidos: number } {
  const min = u[p++], cl = 1 << min, fin = cl + 1, pre = new Int16Array(4096), suf = new Uint8Array(4096), pila = new Uint8Array(4097);
  let sz = min + 1, bits = 0, acc = 0, ant = -1, sig = cl + 2, o = 0, pri = 0;
  if (min < 1 || min > 11) return { p, leidos: 0 };
  for (let i = 0; i < Math.min(cl, 256); i++) suf[i] = i;
  fuera: while (p < u.length && u[p]) {
    const e = p + 1 + u[p];
    for (p++; p < e && p < u.length; p++) {
      acc |= u[p] << bits;
      bits += 8;
      while (bits >= sz) {
        let k = acc & ((1 << sz) - 1);
        acc >>= sz;
        bits -= sz;
        if (k === cl) { sz = min + 1; sig = cl + 2; ant = -1; continue; }
        if (k === fin) { p = e; break fuera; }
        if (ant < 0) { if (o < px.length) px[o++] = pri = suf[k]; ant = k; continue; }
        const ent = k;
        let s = 0;
        if (k >= sig) { if (k > sig) { p = e; break fuera; } pila[s++] = pri; k = ant; }
        while (k > fin) { pila[s++] = suf[k]; k = pre[k]; }
        pri = suf[k];
        pila[s++] = pri;
        while (s && o < px.length) px[o++] = pila[--s];
        if (sig < 4096) { pre[sig] = ant; suf[sig++] = pri; if (sig === 1 << sz && sz < 12) sz++; }
        ant = ent;
      }
    }
  }
  return { p, leidos: o };
}

export function* cuadrosGif(u: Uint8Array): Generator<Cuadro, void, undefined> {
  const t = String.fromCharCode(...u.subarray(0, 6));
  if (t !== "GIF89a" && t !== "GIF87a") fallar("no_es_gif");
  const W = u[6] | (u[7] << 8), H = u[8] | (u[9] << 8);
  if (!W || !H) fallar("danado");
  let p = 13;
  const tabla = (n: number) => { const r = u.subarray(p, p + 3 * n); p += 3 * n; return r; };
  const saltar = () => { while (p < u.length && u[p]) p += u[p] + 1; p++; };
  const gl = u[10] & 128 ? tabla(2 << (u[10] & 7)) : null, c = lz(W, H), x = cx(c, { willReadFrequently: true });
  let ms = 100, tr = -1, dis = 0, n = 0, prev: ImageData | null = null;
  try {
    while (p < u.length) {
      const b = u[p++];
      if (b === 0x3b) break;
      if (b === 0x21) {
        if (u[p++] === 0xf9) { const f = u[p + 1]; ms = (u[p + 2] | (u[p + 3] << 8)) * 10 || 100; tr = f & 1 ? u[p + 4] : -1; dis = (f >> 2) & 7; }
        saltar();
        continue;
      }
      if (b !== 0x2c) break;
      const [fx, fy, fw, fh] = [0, 2, 4, 6].map((k) => u[p + k] | (u[p + k + 1] << 8)), fl = u[p + 8];
      p += 9;
      const pal = fl & 128 ? tabla(2 << (fl & 7)) : gl;
      if (!pal || !fw || !fh || fw * fh > TOPE) break;
      const px = new Uint8Array(fw * fh), r = lzw(u, p, px);
      p = r.p;
      saltar();
      // Cortado: el cuadro que quedó a medias no sale, los de antes sí.
      if (!r.leidos || (p >= u.length && r.leidos < px.length && n)) break;
      if (dis === 3) prev = x.getImageData(0, 0, W, H);
      const im = x.getImageData(fx, fy, fw, fh), d = im.data, pasos = fl & 64 ? [[0, 8], [4, 8], [2, 4], [1, 2]] : [[0, 1]];
      let q = 0;
      for (const [a, s] of pasos) for (let y = a; y < fh; y += s) for (let i = 0; i < fw; i++) {
        const v = px[q++];
        if (v === tr || q > r.leidos) continue;
        const k = (y * fw + i) * 4;
        d[k] = pal[v * 3];
        d[k + 1] = pal[v * 3 + 1];
        d[k + 2] = pal[v * 3 + 2];
        d[k + 3] = 255;
      }
      x.putImageData(im, fx, fy);
      yield { n: ++n, ms, lienzo: c, w: W, h: H };
      if (dis === 2) x.clearRect(fx, fy, fw, fh);
      else if (dis === 3 && prev) x.putImageData(prev, 0, 0);
      tr = -1;
      dis = 0;
      ms = 100;
    }
    if (!n) fallar("danado");
  } finally { suelta(c); }
}
