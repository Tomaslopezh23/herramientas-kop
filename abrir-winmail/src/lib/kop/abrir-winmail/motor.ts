// src/lib/kop/abrir-winmail/motor.ts — hk10 · El motor de Abrir winmail.dat. Da un informe: la lista de lo que venía adentro y el
// mensaje, siempre como texto. El trabajo está en ./abrir.ts.

import type { MotorArchivo } from "../contrato";
import { sinLanzar } from "../fallo";
import { nom } from "../fotos";
import { abrirWinmail, mensajeEnTexto, type Adjunto } from "./abrir";

export type Codigo = "vacio" | "no_es_winmail" | "danado" | "sin_contenido" | "no_se_pudo";
export interface Hecho { archivos: Adjunto[]; asunto: string; de: string; mensaje: string; /** El mensaje solo venía con formato de Outlook: se ofrece como archivo. */ rtf: File | null; cortado: boolean }

export const motor: MotorArchivo<Record<string, never>, Hecho, Codigo> = {
  convertir: (archivo) => sinLanzar<Hecho, Codigo>(async () => {
    const { archivos, mensaje: m } = await abrirWinmail(archivo), texto = mensajeEnTexto(m);
    return { archivos, asunto: m.asunto?.trim() ?? "", de: m.de?.trim() ?? "", mensaje: texto, rtf: !texto && m.rtf?.length ? new File([m.rtf as BlobPart], nom(archivo, "-mensaje.rtf"), { type: "application/rtf" }) : null, cortado: !!m.cortado };
  }, "no_se_pudo"),
};
