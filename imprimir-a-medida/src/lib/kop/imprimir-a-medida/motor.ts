// src/lib/kop/imprimir-a-medida/motor.ts — hk10 · El motor de Imagen a tamaño exacto, Fotos 3×4 en una hoja e Imagen en varias
// hojas. El trabajo está en ./hoja.ts.

import { apuntar } from "../rastro";
import type { MotorArchivo } from "../contrato";
import { fallar, sinLanzar } from "../fallo";
import { mirarFoto, soltarFotos, type CodigoFoto } from "../fotos";
import { precargar as precargarHeic } from "../heic/convertir";
import { abrir as abrirDoc, cargarPdfLib } from "../pdf/pdf-lib";
import { cartel, hojaAMedida, type Impreso, type OpcionesCartel, type OpcionesHoja, type Pieza } from "./hoja";

export type Codigo = CodigoFoto | "opcion_mala" | "no_cabe" | "muchas_hojas";
export type Opciones = ({ accion: "hoja"; piezas: Omit<Pieza, "f">[] } & OpcionesHoja) | ({ accion: "cartel" } & OpcionesCartel);

export const motor: MotorArchivo<Opciones, Impreso, Codigo> = {
  precargar: async () => { await Promise.all([cargarPdfLib(), precargarHeic()]); },
  soltar: soltarFotos,
  mirar: async (f) => { const r = await sinLanzar<Awaited<ReturnType<typeof mirarFoto>>, Codigo>(() => mirarFoto(f), "danado"); return r.ok ? { ok: true, visto: r.interno } : r; },
  convertir: (archivo, extra) => sinLanzar<Impreso, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), fotos = extra?.archivos ?? [archivo];
    return o.accion === "cartel" ? cartel(archivo, o) : hojaAMedida(o.piezas.map((p, i) => ({ ...p, f: fotos[i] })), o, extra?.avance);
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "application/pdf" }),
  // Se vuelve a abrir: las hojas que se prometieron, y cada una con la medida del papel.
  comprobar: async (salida, h) => {
    try { const P = (await abrirDoc(salida)).getPages(); return { completa: P.length === h.paginas && P.every((p) => Math.abs(p.getWidth() - h.W) < 0.1 && Math.abs(p.getHeight() - h.H) < 0.1), miniatura: null }; }
    catch (e_) { apuntar(e_); return { completa: false, miniatura: null }; }
  },
};
