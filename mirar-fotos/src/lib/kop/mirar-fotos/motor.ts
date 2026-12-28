// src/lib/kop/mirar-fotos/motor.ts — hk9 · El motor de las cinco que miran fotos: archivo → informe. Aquí solo se abre y se mide; lo que
// la persona hace después (escribir, tocar, elegir destino) lo resuelve la caja con las funciones de ./mirar.ts.
import type { MotorArchivo, Visto } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { miniDe, mirarFoto, soltarFotos, type CodigoFoto, type Foto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { comparar, fichaDe, type Ficha } from "./mirar";

export type Codigo = CodigoFoto | "cantidad";
export type Accion = "zonas" | "logo" | "comparar" | "torneo" | "lote";
export interface Hecho { fotos: Foto[]; comparada?: Awaited<ReturnType<typeof comparar>>; ficha?: Ficha }

/** El lote va de a una: aquí se espera mientras esté en pausa. Al parar, las que faltan pasan sin mirarse. */
export const pausa = { en: false, parada: false, sigue: () => undefined as void, cambiar(en: boolean) { this.en = en; if (!en) this.sigue(); }, parar() { this.parada = true; this.cambiar(false); }, limpiar() { this.parada = false; this.cambiar(false); } };
const siSigue = () => (pausa.en ? new Promise<void>((r) => { pausa.sigue = () => r(); }) : undefined);

export const motor: MotorArchivo<{ accion: Accion }, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: () => { pausa.limpiar(); soltarFotos(); },
  mirar: async (f) => { const r = await sinLanzar<Visto, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const accion = extra?.opciones.accion, archivos = extra?.archivos ?? [f];
    // Una foto dañada en un lote no es un fallo: es lo que el informe tiene que decir.
    if (accion === "lote") { await siSigue(); if (pausa.parada) return { fotos: [] }; return { fotos: [], ficha: await fichaDe(f) }; }
    if ((accion === "comparar" && archivos.length !== 2) || (accion === "torneo" && (archivos.length < 2 || archivos.length > 30))) fallar("cantidad");
    const fotos: Foto[] = [];
    for (const [i, x] of archivos.entries()) { fotos.push(await miniDe(x)); extra?.avance?.((i + 1) / archivos.length); }
    return { fotos, comparada: accion === "comparar" ? await comparar(fotos[0], fotos[1]) : undefined };
  }, "no_se_pudo"),
};
