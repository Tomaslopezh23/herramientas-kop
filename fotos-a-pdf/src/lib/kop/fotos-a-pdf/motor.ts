// src/lib/kop/fotos-a-pdf/motor.ts — hk8 · El motor de JPG a PDF y HEIC a PDF, con el contrato de la caja común.
//
// El trabajo está en ./armar.ts. Cada foto se abre apenas la persona la elige: así se ve en la lista, se sabe ahí mismo si está
// dañada y una HEIC queda convertida una sola vez, aunque después cambien el orden o la hoja.

import type { MotorArchivo, Visto } from "../contrato";
import { convertirImagen } from "../convertir-imagen/convertir";
import { fallar, sinLanzar } from "../fallo";
import { convertir as abrirHeic, precargar as precargarHeic } from "../heic/convertir";
import { marcaHeif } from "../heic/exif";
import { conExtension, reabrir } from "../lienzo";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { fotosAPdf, type Hoja } from "./armar";

export type Codigo = "vacio" | "danado" | "imagen_grande" | "avif_no_compatible" | "no_compatible" | "no_se_pudo";
export interface Opciones { hoja: Hoja }
export interface Hecho { blob: Blob; nombre: string; paginas: number; primera: Blob }

/** La foto en algo que el navegador abre: las HEIC, ya en JPG. */
let abiertas = new WeakMap<File, Blob>();
const esHeic = async (f: File) => marcaHeif(new Uint8Array(await f.slice(0, 64).arrayBuffer())) === "heic";
async function abierta(f: File): Promise<Blob> {
  const ya = abiertas.get(f);
  if (ya) return ya;
  let b: Blob = f;
  if (await esHeic(f)) {
    const r = await abrirHeic(f);
    b = r.ok ? r.base : fallar("danado");
  }
  abiertas.set(f, b);
  return b;
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { precargarHeic(); await cargarPdfLib(); },
  soltar: () => { abiertas = new WeakMap(); },
  mirar: async (f) => {
    const r = await sinLanzar<Visto, Codigo>(async () => {
      if (!f.size) fallar("vacio");
      const b = await abierta(f);
      // El mismo filtro de las imágenes: una cortada se ve bien y no lo está.
      if (b === f) await convertirImagen(f, { a: "png", soloMirar: true });
      const m = await reabrir(b);
      return { url: m ? m.miniatura : fallar("danado") };
    }, "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const fotos = extra?.archivos ?? [archivo];
    const blob = await fotosAPdf(fotos, { hoja: extra?.opciones.hoja, heicAJpg: abierta, avance: extra?.avance });
    return { blob, nombre: conExtension(archivo.name, "pdf", "fotos"), paginas: fotos.length, primera: await abierta(archivo) };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir el PDF que salió: una página por foto.
  comprobar: async (salida, h) => ({ completa: await tienePaginas(salida, h.paginas), miniatura: (await reabrir(h.primera))?.miniatura ?? null }),
};
