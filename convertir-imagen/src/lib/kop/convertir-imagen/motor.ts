// src/lib/kop/convertir-imagen/motor.ts — hk8 · El motor de WebP, AVIF, JFIF, PNG → JPG y de SVG → PNG, con el contrato de la caja común.
// El trabajo está en ./convertir.ts. No baja nada: abre y guarda con lo que trae el navegador.

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { conExtension, reabrir } from "../lienzo";
import { convertirImagen, type Salida } from "./convertir";

export type Codigo = "vacio" | "danado" | "no_es_jpg" | "avif_no_compatible" | "imagen_grande" | "no_compatible" | "no_se_pudo";
export interface Opciones { a: "jpg" | "png"; exacta?: boolean; /** Solo SVG. */ ancho?: number }
export interface Hecho extends Salida { nombre: string; antes: number; /** Un SVG se puede volver a dibujar a otro ancho. */ svg?: { archivo: File; ancho: number } }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? { a: "jpg" };
    const r = await convertirImagen(archivo, { a: o.a, exacta: o.exacta, anchoSvg: o.ancho });
    return { ...r, nombre: conExtension(archivo.name, o.a, "imagen"), antes: archivo.size, ...(/svg/i.test(archivo.type) || /\.svg$/i.test(archivo.name) ? { svg: { archivo, ancho: o.ancho ?? 2000 } } : {}) };
  }, "no_se_pudo"),
  armar: async (h, o) => {
    if (h.svg && o?.ancho && o.ancho !== h.svg.ancho) {
      const r = await convertirImagen(h.svg.archivo, { a: o.a, anchoSvg: o.ancho }).catch(() => null);
      if (r) Object.assign(h, r, { svg: { archivo: h.svg.archivo, ancho: o.ancho } });
    }
    return new File([h.blob], h.nombre, { type: h.blob.type });
  },
  // Se vuelve a abrir lo que salió: tiene que medir lo mismo que el original (o lo que se pidió, si era un SVG).
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  },
  comprobarCorto: async (salida, h) => {
    const r = await reabrir(salida);
    if (r?.miniatura) URL.revokeObjectURL(r.miniatura);
    return !!r && r.w === h.w && r.h === h.h;
  },
};
