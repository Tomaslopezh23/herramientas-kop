// contenido/motores/documento-con-diseno/motor.ts — Lo escrito, en una hoja diseñada: menú, receta, boletín familiar y programa de reunión.
//
// No entra ningún archivo (salvo fotos, en los datos): lo que la persona escribe llega en `opciones.datos`. Qué forma tiene, ./datos.ts; una
// lista pegada, ./leer.ts; qué va en cada cara, ./componer.ts; el dibujo y el PDF, ./pintar.ts; la revisión, ./comprobar.ts. Todo pasa en el
// navegador. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { mini, mirarFoto, type Foto } from "../../../src/lib/kop/fotos";
import { cargarPdfLib } from "../../../src/lib/kop/pdf/pdf-lib";
import { componer, type Medidas, type Opciones, type Plan } from "./componer";
import { revisarArchivos, revisarPlan } from "./comprobar";
import type { Boletin, Receta } from "./datos";
import { abrirFotos, hacer } from "./pintar";

export * from "./datos"; // la prueba los usa desde aquí
export * from "./leer";
export { componer, sobrante, COLORES, HOJAS, MINIMOS, type Aviso, type EstiloHoja, type Letreros, type Opciones, type Plan } from "./componer";
export { revisarArchivos, revisarPlan } from "./comprobar";
export { abrirFotos, crudoDeLienzo, crudoDePng, pintarHoja } from "./pintar";

export { mirarFoto };

export type Codigo = "vacio" | "falta_plato" | "muchos_platos" | "falta_sede" | "sin_platos" | "falta_invitado" | "no_cabe" | "texto_largo" | "muchas_hojas" | "opcion_mala" | "danado" | "imagen_grande" | "avif_no_compatible" | "no_compatible" | "no_se_pudo";
export interface Hecho { archivos: File[]; plan: Plan }

/** Las fotos de lo escrito. */
export const fotosDe = (o: Pick<Opciones, "accion" | "datos">): File[] =>
  (o.accion === "receta" ? [(o.datos as Receta).foto] : o.accion === "boletin" ? (o.datos as Boletin).noticias.map((n) => n.foto) : []).filter((f): f is File => !!f);
/** Las medidas de una foto que ya se abrió con abrirFotos(). */
export const medidas: Medidas = (f) => (mini(f) as Foto | null) ?? fallar("danado");

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await cargarPdfLib(); },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones;
    await abrirFotos(fotosDe(o));
    const plan = componer(o, medidas), titulo = plan.docs[0][o.accion === "receta" ? "titulo" : "nombre"] ?? "", l = await hacer(plan, titulo, extra!.avance);
    // El nombre del archivo es el nuestro: nada de lo escrito sale ahí.
    return { plan, archivos: l.map((b, i) => new File([b], `${o.nombre}${l.length > 1 ? `-${i + 1}` : ""}.${plan.tipo}`, { type: b.type })) };
  }, "no_se_pudo"),
  armar: (h) => h.archivos[0],
  /** El sello sale solo si está todo lo escrito y el archivo, abierto otra vez, lo muestra. Con una historia de varias partes, todas. */
  comprobar: async (salida, h) => ({ completa: !revisarPlan(h.plan).length && (await revisarArchivos([salida, ...h.archivos.slice(1)], h.plan)), miniatura: null }),
};
