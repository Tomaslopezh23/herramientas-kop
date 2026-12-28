// src/lib/kop/ajustar-foto/motor.ts — hk9 · El motor de las nueve herramientas que ajustan una foto a Instagram, con el contrato de la
// caja común. El trabajo está en ./ajustar.ts. Cada imagen que sale es un trabajo: una lámina, una pieza, una portada.

import type { MotorArchivo } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { abrir, abrirReducida, mini, mirarFoto, soltarFotos, suelta, type CodigoFoto, type Foco, type Foto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { reabrir } from "../lienzo";
import {
  collage, completa, destacada, esquinasVacias, lamina, perfil, pieza, portadaReel, tira, vistaPerfil,
  type EstiloDestacadas, type Imagen, type OpcionesCollage, type OpcionesCompleta, type OpcionesCuadricula, type OpcionesPerfil, type OpcionesPortada, type OpcionesTira, type OpcionesTiraFotos,
} from "./ajustar";

export type Codigo = CodigoFoto | "opcion_mala" | "cantidad" | "texto_largo";
export type Opciones =
  | ({ accion: "carrusel"; i: number } & OpcionesTira)
  | ({ accion: "cuadricula"; subir: number } & OpcionesCuadricula)
  | ({ accion: "completa" } & OpcionesCompleta)
  | ({ accion: "perfil" } & OpcionesPerfil)
  | { accion: "vista-perfil" }
  | ({ accion: "portada-reel" } & OpcionesPortada)
  | ({ accion: "destacadas"; i: number; nombre: string; icono?: string; conFoto: boolean } & EstiloDestacadas)
  | ({ accion: "collage"; focos: Foco[] } & OpcionesCollage)
  | ({ accion: "tira"; focos?: Foco[] } & OpcionesTiraFotos);
export interface Hecho extends Imagen { accion: Opciones["accion"]; ampliada?: boolean; perdida?: number; /** Otra forma de guardar lo mismo: el círculo sin fondo, la tira doble. */ otro?: File }

// La última foto grande: un carrusel de 20 láminas la abre una sola vez, y nunca hay dos.
let ultima: { f: File; a: Promise<Foto> } | null = null;
const grande = (f: File) => { if (ultima?.f !== f) { ultima = { f, a: abrir(f) }; ultima.a.catch(() => { ultima = null; }); } return ultima.a; };

async function hacer(archivo: File, o: Opciones, archivos: File[]): Promise<Hecho> {
  switch (o.accion) {
    case "carrusel": return { accion: o.accion, ...(await lamina(await grande(archivo), o.i, o)) };
    case "cuadricula": return { accion: o.accion, ...(await pieza(await grande(archivo), o.subir, o)) };
    case "completa": return { accion: o.accion, ...(await completa(await abrir(archivo), o)) };
    case "perfil": {
      const a = await grande(archivo), c = await perfil(a, { ...o, transparente: true });
      return { accion: o.accion, ...(await perfil(a, o)), otro: new File([c.blob], c.nombre, { type: "image/png" }) };
    }
    case "vista-perfil": return { accion: o.accion, ...(await vistaPerfil(archivos.length, (i) => mini(archivos[i]) ?? abrir(archivos[i]))) };
    case "portada-reel": return { accion: o.accion, ...(await portadaReel(await grande(archivo), o)) };
    case "destacadas": return { accion: o.accion, ...(await destacada({ nombre: o.nombre, icono: o.icono, foto: o.conFoto ? await abrir(archivo) : null }, o.i, o)) };
    case "collage": case "tira": {
      const fotos: (Foto & Foco)[] = [];
      try {
        for (const [i, f] of archivos.entries()) fotos.push({ ...(await abrirReducida(f, o.accion === "tira" ? 1400 : 2400)), ...o.focos?.[i] });
        if (o.accion === "collage") return { accion: o.accion, ...(await collage(fotos, o)) };
        const dos = await tira(fotos, { ...o, doble: true });
        return { accion: o.accion, ...(await tira(fotos, o)), otro: new File([dos.blob], dos.nombre, { type: "image/jpeg" }) };
      } finally { suelta(...fotos.map((f) => f.img as HTMLCanvasElement)); }
    }
  }
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: () => { ultima = null; soltarFotos(); },
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Hecho, Codigo>(async () => hacer(archivo, extra?.opciones ?? fallar("opcion_mala"), extra?.archivos ?? [archivo]), "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: h.blob.type }),
  // Se vuelve a abrir la imagen que salió: tiene que medir lo que se prometió. El círculo, además, sin nada en las esquinas.
  comprobar: async (salida, h) => {
    const r = await reabrir(salida);
    let bien = !!r && r.w === h.w && r.h === h.h;
    if (bien && h.otro) {
      const c = await reabrir(h.otro);
      if (c?.miniatura) URL.revokeObjectURL(c.miniatura);
      bien = !!c && c.h === h.h && (h.accion === "tira" ? c.w === 2 * h.w : c.w === h.w && (await esquinasVacias(h.otro)));
    }
    return { completa: bien, miniatura: r?.miniatura ?? null };
  },
};
