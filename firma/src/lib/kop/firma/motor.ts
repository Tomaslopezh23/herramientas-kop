// src/lib/kop/firma/motor.ts — hk10 · El motor de Firma sin fondo y Firma de 10 a 20 KB, con el contrato de la caja común.
// El trabajo está en ./limpiar.ts.

import { apuntar } from "../rastro";
import type { MotorArchivo } from "../contrato";
import { Fallo, fallar, sinLanzar } from "../fallo";
import { abrirReducida, cx, mirarFoto, nom, soltarFotos, suelta, type CodigoFoto, type Foto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import { entrePesos, firmaSinFondo, type Limpia, type Limpieza, type Rango } from "./limpiar";

export type Codigo = CodigoFoto | "sin_firma" | "opcion_mala" | "no_baja_mas";
export type Opciones = ({ accion: "limpiar" } & Limpieza) | ({ accion: "peso"; /** Quitar el papel antes. */ papel?: Limpieza | null } & Rango);
export interface Hecho { blob: Blob; w: number; h: number; nombre: string; accion: Opciones["accion"]; min?: number; max?: number; /** Con qué limpieza salió. */ limpieza?: number; /** Para volver a limpiarla sin abrir la foto. */ base?: Foto; /** Con qué opciones está hecha. */ hecha?: string; /** Las últimas que se pidieron. */ pide?: string }

/** Con la limpieza pedida; si no encuentra nada, con menos: un lápiz claro también es una firma. */
export async function limpiar(a: Foto, o: Limpieza): Promise<Limpia & { limpieza: number }> {
  const pedida = o.limpieza ?? 0.6;
  for (const l of [pedida, pedida * 0.5, 0]) try { return { ...(await firmaSinFondo(a, { ...o, limpieza: l })), limpieza: l }; } catch (e) { if (!(e instanceof Fallo) || e.message !== "sin_firma" || l === 0) throw e; }
  return fallar("sin_firma");
}
/** ¿Tiene partes transparentes? Sin eso, no se le quitó nada. */
async function conTransparencia(b: Blob): Promise<boolean> {
  const f = await abrirReducida(new File([b], "x.png", { type: "image/png" }), 300);
  try { const d = cx(f.img, { willReadFrequently: true }).getImageData(0, 0, f.w, f.h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 10) n++; return n > (f.w * f.h) / 10; } finally { suelta(f.img); }
}

let ultimas: HTMLCanvasElement[] = [];
export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: () => { suelta(...ultimas); ultimas = []; soltarFotos(); },
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), base = await abrirReducida(archivo, 1600);
    if (o.accion === "limpiar") {
      ultimas.push(base.img);
      const { lienzo, limpieza, ...r } = await limpiar(base, o);
      suelta(lienzo);
      return { ...r, accion: o.accion, limpieza, base };
    }
    let l: Limpia | null = null;
    try {
      if (o.papel) l = await limpiar(base, o.papel);
      return { ...(await entrePesos(l ? { img: l.lienzo, w: l.w, h: l.h } : base, o)), accion: o.accion, nombre: nom(archivo, "-firma.jpg"), min: o.min ?? 0, max: o.max };
    } finally { suelta(base.img, l?.lienzo); }
  }, "no_se_pudo"),
  // Al cambiar la tinta o la limpieza se vuelve a limpiar desde la foto. Si con esa limpieza no queda nada, se deja la de antes.
  armar: async (h, o) => {
    const pide = (h.pide = JSON.stringify(o));
    if (o.accion === "limpiar" && h.base?.w && h.hecha !== undefined && h.hecha !== pide) {
      try { const { lienzo, ...r } = await limpiar(h.base, o); suelta(lienzo); if (h.pide === pide) Object.assign(h, r); } catch (e_) { apuntar(e_); /* la de antes */ }
    }
    if (h.pide === pide) h.hecha = pide;
    return new File([h.blob], h.nombre, { type: h.blob.type });
  },
  // Se vuelve a abrir: mide lo que debe y, según el caso, no tiene fondo o pesa lo que piden.
  comprobar: async (salida, h) => {
    const r = await reabrir(salida), mide = !!r && r.w === h.w && r.h === h.h;
    return { completa: mide && (h.accion === "limpiar" ? await conTransparencia(salida) : salida.size >= h.min! && salida.size <= h.max!), miniatura: r?.miniatura ?? null };
  },
};
