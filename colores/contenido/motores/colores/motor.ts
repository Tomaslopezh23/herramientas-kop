// contenido/motores/colores/motor.ts — El motor de «colores»: la paleta de una foto (./paleta.ts) y el contraste de dos colores (./contraste.ts).
//
// Todo pasa en el navegador. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts. El contraste son solo cuentas: lo usa su
// caja directamente, sin pasar por el contrato de los archivos. La prueba: ./prueba.mjs.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { Fallo, fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { abrir, aImagen, nom, soltarFotos, type CodigoFoto, type Foto } from "../../../src/lib/kop/fotos";
import { precargar as precargarHeic } from "../../../src/lib/kop/heic/convertir";
import { abrirImagen } from "../../../src/lib/kop/lienzo";
import { apuntar } from "../../../src/lib/kop/rastro";
import { escoger, estaBien, mirarColores, pintarPaleta, plano, type Grupo } from "./paleta";

export { ampliar, escoger, ladoDe, leerPunto, plano } from "./paleta";
export { contraste, cortado, leerColor, MINIMOS, parecido } from "./contraste";
export { hexDe, labDe, lejos, numeroDe, rgbDe } from "./color";

export type Codigo = CodigoFoto | "todo_transparente";
export interface Opciones { accion: "paleta"; /** 4, 6 u 8 */ cuantos: number; /** Los que la persona agregó desde la foto. */ mas?: string[]; /** Cómo termina el nombre del archivo. */ fin: string }
export interface Hecho { foto: Foto; grupos: Grupo[] }

/** Los códigos de la paleta: los principales y, después, los agregados. */
export const coloresDe = (h: Hecho, o: Opciones): string[] => [...new Set([...escoger(h.grupos, o.cuantos).map((g) => g.hex), ...(o.mas ?? [])])];
/** Lo que se armó, para comprobarlo contra eso mismo. */
const armados = new WeakMap<File, string[]>();

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: () => precargarHeic(),
  soltar: soltarFotos,
  convertir: (f, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const foto = await abrir(f), grupos = await mirarColores(foto, extra?.avance);
    if (!grupos.length) fallar("todo_transparente");
    return { foto, grupos };
  }, "no_se_pudo"),
  armar: async (h, o) => {
    const colores = coloresDe(h, o), p = plano(colores.length), { blob } = await aImagen(p.w, p.h, (x) => pintarPaleta(x, colores), "image/png");
    const sale = new File([blob], nom(h.foto.f, o.fin), { type: "image/png" });
    armados.set(sale, colores);
    return sale;
  },
  /** Vuelve a abrir la paleta: sus medidas, y en cada cuadro el color de su código. */
  comprobar: async (salida) => {
    const u = URL.createObjectURL(salida), colores = armados.get(salida);
    try {
      if (!colores) throw new Fallo("no_se_pudo");
      const img = await abrirImagen(u);
      return { completa: estaBien(img, img.naturalWidth, img.naturalHeight, colores), miniatura: null };
    } catch (e) { apuntar(e); return { completa: false, miniatura: null }; } finally { URL.revokeObjectURL(u); }
  },
};
