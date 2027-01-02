// contenido/motores/cuentas-de-redes/motor.ts — Cuatro calculadoras: engagement, cuánto cobrar, cuánto dura un guion y cuánto pesa un video.
//
// Lo que la persona escribe llega en `opciones.d`, tal como lo escribió. `calcular` hace la cuenta al momento (la usa la caja en cada letra) y dice
// qué falta; nada se guarda ni sale del dispositivo. Solo «peso» puede abrir un archivo, y es opcional (./video.ts). Nunca lanza: un fallo
// es un código, y sus palabras están en ./textos.ts. No hay archivo que entregar: el resultado se copia, así que no hay `armar`.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { cobrar } from "./cobrar";
import type { Sale } from "./comun";
import type { CodigoCampo, Datos, Hecho, Video } from "./datos";
import { engagement } from "./engagement";
import { guion, type Partido } from "./guion";
import { peso } from "./peso";
import type { Dice } from "./textos";
import { cargarMediabunny, leerVideo } from "./video";

export type Codigo = CodigoCampo | "danado" | "no_es_video" | "no_compatible" | "carga" | "no_se_pudo";
export interface Opciones { d: Datos; t: Dice; lang: string; /** El guion ya partido en frases. */ partido?: Partido }

export function calcular({ d, t, lang, partido }: Opciones): Sale {
  return d.accion === "engagement" ? engagement(d, t, lang) : d.accion === "cobrar" ? cobrar(d, t, lang) : d.accion === "guion" ? guion(d, t, lang, partido) : peso(d, t, lang);
}
/** El peso y la duración de un video ya exportado, para «peso». */
export const mirarVideo = (f: File) => sinLanzar<Video, Codigo>(() => leerVideo(f), "no_se_pudo");

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await cargarMediabunny(); },
  /** Con un archivo que no esté vacío, «peso» usa los Mbps de ese video. */
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra!.opciones, d = o.d.accion === "peso" && archivo?.size ? { ...o.d, video: await leerVideo(archivo) } : o.d, r = calcular({ ...o, d });
    return r.hecho ?? fallar(r.problemas[0].codigo);
  }, "no_se_pudo"),
};

export { monedaPara, plataDe, valorHora, valorMil } from "./cobrar";
export { vacio, filaNueva } from "./datos";
export { celdas, conPegadas, deExcel, esClara, mediana, varia, zeta } from "./engagement";
export { partir, pedazo, ritmoDe, tiempo } from "./guion";
export { escribir, leerComo, signoDe } from "./numeros";
