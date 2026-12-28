// src/lib/kop/fotos-con-precio/motor.ts — hk9 · El motor de las fotos con precio. Cada publicación y cada historia es un trabajo; el
// catálogo, uno con todas las fotos. Lo que no cambió no se vuelve a hacer: corregir un precio rehace solo lo de ese producto.

import type { MotorArchivo } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { abrir, miniDe, mirarFoto, soltarFotos, type CodigoFoto, type Foco, type Foto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import { cargarPdfLib, tienePaginas } from "../pdf/pdf-lib";
import { catalogo, tarjetaPrecio, type DatosTarjeta, type EnCatalogo, type OpcionesCatalogo } from "./tarjeta";

export type Codigo = CodigoFoto | "texto_largo" | "opcion_mala";
export type Opciones =
  | { sale: "tarjeta"; datos: DatosTarjeta & Foco }
  | { sale: "catalogo"; items: (Omit<EnCatalogo, "foto">)[]; catalogo: OpcionesCatalogo };
export interface Hecho { blob: Blob; nombre: string; w?: number; h?: number; paginas?: number; precioSeLee?: boolean; /** Se reusó: no cambió nada. */ igual?: boolean }

let hechas = new WeakMap<File, Map<string, Hecho>>();
let ultima: { f: File; a: Promise<Foto> } | null = null;
const grande = (f: File) => { if (ultima?.f !== f) { ultima = { f, a: abrir(f) }; ultima.a.catch(() => { ultima = null; }); } return ultima.a; };
// Los archivos del catálogo, para saber si son los mismos y en el mismo orden.
const numeros = new WeakMap<File, number>();
let sigue = 0;
const numero = (f: File) => numeros.get(f) ?? (numeros.set(f, ++sigue), sigue);

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => { precargarHeic(); void cargarPdfLib(); },
  soltar: () => { ultima = null; hechas = new WeakMap(); soltarFotos(); },
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), fotos = extra?.archivos ?? [archivo];
    const suyas = hechas.get(archivo) ?? hechas.set(archivo, new Map()).get(archivo)!, clave = JSON.stringify([o, o.sale === "catalogo" ? fotos.map(numero) : 0]), ya = suyas.get(clave);
    if (ya) return { ...ya, igual: true };
    const h: Hecho = o.sale === "tarjeta"
      ? await tarjetaPrecio({ ...(await grande(archivo)), fx: o.datos.fx, fy: o.datos.fy }, o.datos)
      // En una hoja, cada foto sale a menos de 1.000 px: basta la copia chica.
      : await catalogo(o.items.map((it, i) => ({ ...it, foto: () => miniDe(fotos[i]) })), o.catalogo, extra?.avance);
    suyas.set(clave, h);
    return h;
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => {
    if (h.paginas) return { completa: await tienePaginas(salida, h.paginas), miniatura: null };
    const r = await reabrir(salida);
    return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null };
  },
};
