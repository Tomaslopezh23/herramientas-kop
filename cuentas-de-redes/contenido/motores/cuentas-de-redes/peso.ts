// contenido/motores/cuentas-de-redes/peso.ts — Cuánto va a pesar un video: Mbps × segundos ÷ 8, con 1 MB = 1.000.000 de bytes. Siempre «más o
// menos»: el peso de verdad cambia con el movimiento.
import { copiable, di, estiloPara, falta, Lector, num, par, type Sale } from "./comun";
import type { DePeso } from "./datos";
import { tiempo } from "./guion";
import { aNumero, fr, type Estilo, type Num } from "./numeros";
import type { Dice } from "./textos";

/** Los de subida de YouTube para SDR (support.google.com/youtube/answer/1722171), a 30 y 60 cuadros: un punto de partida. */
export const MBPS: Record<DePeso["calidad"], readonly [number, number]> = { "720": [5, 7.5], "1080": [8, 12], "4k": [40, 60] };
export const AUDIO = 0.128;
/** Lo que se deja libre para que de verdad quepa. */
const DEJA = 0.95;
const pesa = (mb: number, e: Estilo, t: Dice) => (mb >= 1e6 ? di(t.peso.tb, { N: num(mb / 1e6, 2, e) }) : mb >= 1000 ? di(t.peso.gb, { N: num(mb / 1000, 2, e) }) : di(t.peso.mb, { N: num(mb, mb < 0.1 ? 4 : 2, e) }));
const abajo = (x: number, dec: number) => Math.floor(x * 10 ** dec + 1e-7) / 10 ** dec;

export function peso(d: DePeso, t: Dice, lang: string): Sale {
  const T = t.peso, L = new Lector(d.miles), C = T.campos, v = (x: Num | null) => (x ? aNumero(fr(x)) : 0);
  if (![d.h, d.m, d.s].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "m" }]);
  const s = v(L.lee(d.h, "numero", "h", C.h)) * 3600 + v(L.lee(d.m, "numero", "m", C.m)) * 60 + v(L.lee(d.s, "numero", "s", C.s));
  if (!L.problemas.length && !s) L.mal("divide_cero", "m", C.duracion); else if (s > 3.6e6) L.mal("numero_largo", "h", C.duracion);
  const propio = d.video ? null : L.lee(d.mbps, "numero", "mbps", C.mbps, { algo: true }), libre = L.lee(d.libre, "numero", "libre", C.libre), menos = L.lee(d.menos, "numero", "menos", C.menos, { algo: true });
  if (v(propio) > 10000) L.mal("numero_largo", "mbps", C.mbps);
  if (L.problemas.length) return falta(L.problemas);
  const e = estiloPara(lang, d.miles), N = (x: number, k = 2) => num(x, k, e), video = propio ? v(propio) : MBPS[d.calidad][d.cuadros === 60 ? 1 : 0];
  const total = d.video ? (d.video.bytes * 8) / 1e6 / d.video.segundos : video + AUDIO, mb = (total * s) / 8, dura = tiempo(s, t), igual = (x: number, k = 2) => (Math.abs(x * 10 ** k - Math.round(x * 10 ** k)) < 1e-6 ? "=" : "≈");
  const cuenta: string[] = [], notas: string[] = [], pesoDe = pesa(mb, e, t), exacto = mb >= 1000 ? igual(mb / 1000) : igual(mb);
  if (d.video) { const x = d.video.bytes / 1e6; cuenta.push(di(T.cuentaVideo, { MB: pesa(x, e, t), S: N(d.video.segundos), I: "≈", R: N(total) })); }
  cuenta.push(`${di(T.cuenta, { R: d.video ? N(total) : `(${N(video)} + ${N(AUDIO, 3)})`, S: N(s) })} ${d.video ? "≈" : exacto} ${pesoDe}`, di(T.porMinuto, { P: pesa((total * 60) / 8, e, t) }));
  notas.push(d.video ? T.notaVideo : propio ? T.notaPropio : T.nota);
  // Windows cuenta de a 1.024 y muestra un número más chico.
  notas.push(di(T.windows, { P: mb >= 1073.741824 ? di(T.gb, { N: N((mb * 1e6) / 2 ** 30) }) : di(T.mb, { N: N((mb * 1e6) / 2 ** 20, 1) }) }));
  let caben: string | undefined, poner: string | undefined;
  if (libre) { const n = Math.floor((v(libre) * 1000 * DEJA) / mb + 1e-9); caben = n ? par(n, T.caben, { N: N(n, 0), D: dura, L: N(v(libre)) }) : di(T.noCabeUno, { P: pesoDe, L: N(v(libre)) }); }
  if (menos) {
    const M = v(menos), hasta = (M * DEJA * 8) / s - AUDIO, r = abajo(hasta, 2), q = { M: N(M), D: dura, R: N(r), A: num(AUDIO, 3, e), CUENTA: `${N(M)} × 0${e.coma}95 × 8 ÷ ${N(s)} − ${num(AUDIO, 3, e)}`, P: pesoDe };
    // En 4K hay cuatro veces más puntos que en 1080p: se ve mal con cuatro veces más Mbps. Con los Mbps propios no se sabe la calidad.
    const esa = d.video || propio ? "" : d.calidad, pocos = esa === "4k" ? 4 : 1;
    poner = mb <= M * DEJA ? di(T.yaCabe, q) : r <= 0 ? di(T.noCabe, q) : di(T.poner, q) + (r < pocos ? " " + (esa === "720" ? T.seVeMalCorto : T.seVeMal) : "") + (s < 30 ? " " + T.esCorto : "");
  }
  return { hecho: copiable({ grande: pesoDe, frase: di(T.frase, { D: dura, COMO: d.video ? "" : (propio ? di(T.conMbps, { R: N(video) }) : di(T.conCalidad, { C: T.calidades[d.calidad], F: d.cuadros })) }), cuenta, notas, caben, poner }, [caben, poner].filter((x): x is string => !!x)), problemas: [] };
}
