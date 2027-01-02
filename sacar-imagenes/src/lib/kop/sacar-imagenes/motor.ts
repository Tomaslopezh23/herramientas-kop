// src/lib/kop/sacar-imagenes/motor.ts — hk10 · El motor de Imágenes de PowerPoint y Cuadros de un GIF.
// Office da un informe: las imágenes ya están hechas y se guardan las que la persona marque. Del GIF se ven todos los cuadros en
// chico, y los elegidos se vuelven a sacar completos, uno por trabajo: así nunca están todos en memoria.

import { apuntar } from "../rastro";
import type { MotorArchivo, Visto } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { cx, lz, nom, suelta } from "../fotos";
import { aBlob, reabrir } from "../lienzo";
import { cuadrosGif, type Cuadro } from "./gif";
import { imagenesDeOffice, type ImagenOffice } from "./office";

export type Codigo = "vacio" | "danado" | "formato_viejo" | "con_contrasena" | "no_es_office" | "sin_imagenes" | "muy_grande" | "no_es_gif" | "imagen_grande" | "opcion_mala" | "no_se_pudo";
export interface Office { tipo: string; imagenes: ImagenOffice[] }

export const office: MotorArchivo<Record<string, never>, Office, Codigo> = {
  precargar: async () => { await import("jszip"); },
  convertir: (archivo) => sinLanzar<Office, Codigo>(() => imagenesDeOffice(archivo), "no_se_pudo"),
  // Salen tal como estaban guardadas. Se comprueba que abren las que un navegador sabe abrir.
  comprobar: async (_, h) => {
    let bien = true;
    for (const x of h.imagenes.filter((i) => i.seVe)) {
      const u = URL.createObjectURL(x.blob), img = new Image();
      img.src = u;
      try { await img.decode(); } catch (e_) { apuntar(e_); x.seVe = false; bien = false; } finally { URL.revokeObjectURL(u); }
    }
    return { completa: bien, miniatura: null };
  },
};

export interface OpcionesGif { n: number; de: number; jpg?: boolean }
export interface VistoGif extends Visto { cuadros: { url: string; ms: number }[]; w: number; h: number }
export interface UnCuadro { blob: Blob; w: number; h: number; nombre: string }
let vistas: string[] = [];
/** Por dónde va el que se está sacando: los trabajos llegan en orden y no se empieza de cero en cada uno. */
let va: { f: File; g: Generator<Cuadro, void, undefined>; n: number } | null = null;
const leer = async (f: File) => (f.size ? new Uint8Array(await f.arrayBuffer()) : fallar("vacio"));

export const gif: MotorArchivo<OpcionesGif, UnCuadro, Codigo> = {
  soltar: () => { vistas.forEach((u) => URL.revokeObjectURL(u)); vistas = []; va?.g.return(); va = null; },
  mirar: async (f) => {
    const r = await sinLanzar<VistoGif, Codigo>(async () => {
      const cuadros: VistoGif["cuadros"] = [];
      let w = 0, h = 0;
      for (const q of cuadrosGif(await leer(f))) {
        const e = Math.min(1, 240 / Math.max(q.w, q.h)), c = lz(Math.max(1, q.w * e), Math.max(1, q.h * e));
        [w, h] = [q.w, q.h];
        cx(c).drawImage(q.lienzo, 0, 0, c.width, c.height);
        const url = URL.createObjectURL(await aBlob(c, "image/png"));
        suelta(c);
        vistas.push(url);
        cuadros.push({ url, ms: q.ms });
      }
      return { cuadros, w, h };
    }, "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar<UnCuadro, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala");
    if (va?.f !== archivo || va.n >= o.n) { va?.g.return(); va = { f: archivo, g: cuadrosGif(await leer(archivo)), n: 0 }; }
    for (;;) {
      const r = va.g.next();
      if (r.done) { va = null; return fallar("danado"); }
      va.n = r.value.n;
      if (r.value.n < o.n) continue;
      const q = r.value, nombre = nom(archivo, `-${String(o.n).padStart(Math.max(2, String(o.de).length), "0")}.${o.jpg ? "jpg" : "png"}`);
      if (!o.jpg) return { blob: await aBlob(q.lienzo, "image/png"), w: q.w, h: q.h, nombre };
      const c = lz(q.w, q.h), x = cx(c); // el JPG no guarda transparencia: va sobre blanco
      try { x.fillStyle = "#fff"; x.fillRect(0, 0, q.w, q.h); x.drawImage(q.lienzo, 0, 0); return { blob: await aBlob(c, "image/jpeg", 0.95), w: q.w, h: q.h, nombre }; } finally { suelta(c); }
    }
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  comprobar: async (salida, h) => { const r = await reabrir(salida); return { completa: !!r && r.w === h.w && r.h === h.h, miniatura: r?.miniatura ?? null }; },
};
