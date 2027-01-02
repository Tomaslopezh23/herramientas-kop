// contenido/motores/cuentas-de-redes/video.ts — Cuánto pesa y cuánto dura un video que la persona ya exportó. Se lee por partes: uno de 4 GB
// nunca está entero en memoria. Lanza Fallo con su código; lo envuelve ./motor.ts.
import { fallar } from "../../../src/lib/kop/fallo";
import type { Video } from "./datos";
/** La extensión del archivo. Va aquí porque el repo público solo recibe una parte de `archivos.ts`. */
const ext = (n: string) => (n.match(/\.([^.]+)$/) || [, ""])[1]!.toLowerCase();

export const cargarMediabunny = () => import("mediabunny");
const VIEJOS = /^(avi|wmv|flv|mpe?g|3gp|vob|rm|rmvb|divx)$/, DE_VIDEO = /^(mp4|mov|m4v|mkv|webm|ts|mts|m2ts|qt)$/;

export async function leerVideo(f: File): Promise<Video> {
  if (!f.size) fallar("vacio");
  const M = await cargarMediabunny().catch((e) => fallar("carga", e)), input = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }), x = ext(f.name);
  try {
    const pista = await input.getPrimaryVideoTrack().catch((e) => fallar(VIEJOS.test(x) ? "no_compatible" : f.type.startsWith("video/") || DE_VIDEO.test(x) ? "danado" : "no_es_video", e));
    if (!pista) return fallar("no_es_video");
    // La última imagen tiene que poderse leer. (De uno cortado, mediabunny cuenta solo lo que sí está: los Mbps siguen siendo los suyos.)
    const ultimo = await new M.EncodedPacketSink(pista).getPacket(Infinity).catch((e) => fallar("danado", e));
    if (!ultimo?.data.byteLength) fallar("danado");
    // Algunos (.ts, los de una cámara) no empiezan en cero: lo de antes no es video.
    const empieza = await input.getFirstTimestamp().catch((e) => fallar("danado", e)), segundos = (await input.computeDuration().catch((e) => fallar("danado", e))) - Math.max(0, empieza);
    if (!(segundos > 0) || !Number.isFinite(segundos)) fallar("danado");
    return { nombre: f.name, bytes: f.size, segundos };
  } finally { input.dispose(); }
}
