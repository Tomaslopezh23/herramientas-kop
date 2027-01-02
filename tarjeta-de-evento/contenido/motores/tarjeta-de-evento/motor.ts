// contenido/motores/tarjeta-de-evento/motor.ts — Invitación, hora en varios países, aviso, partido y salidas por ritmo: de unos campos a
// una tarjeta en PNG o en PDF, y a su texto para pegar.
//
// Aquí no entra ningún archivo: lo escrito llega en `opciones.x`. Todo pasa en el navegador. Qué lleva cada tarjeta, ./tarjetas.ts; cómo se
// dibuja, ./dibujo.ts; las fechas y las zonas, ./fechas.ts y ./paises.ts; las cuentas, ./ritmo.ts. Nunca lanza: un fallo es un código, y
// sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { codigoDe } from "../../../src/lib/kop/fallo";
import { abrirReducida, aImagen, cx, lz, suelta, type Foco, type Foto } from "../../../src/lib/kop/fotos";
import { abrirImagen, reabrir } from "../../../src/lib/kop/lienzo";
import { cargarPdfLib, guardarPdf } from "../../../src/lib/kop/pdf/pdf-lib";
import { medidas, NoCabe, PAPEL, pintarTarjeta, revisarTrazos, type Estilo } from "./dibujo";
import type { Reloj } from "./fechas";
import { armar as armarTarjeta, cuadran, enTexto, type Bloque, type CodigoDato, type Datos, type Ojo } from "./tarjetas";
import type { Palabras } from "./textos";

export { contraste, medidas, NoCabe, pintarTarjeta, tonos, type Estilo } from "./dibujo";
export { aUtc, hojaDe, hoyDe, masDias, regionDe, relojDe, escritor } from "./fechas";
export { alla, instantes, reglasViejas } from "./fechas";
export { ciudadesDe, esPais, horasBuenas, lugarDe, MAX_PAISES, nombrePais, paises, sugeridos, zonaDe } from "./paises";
export { FORMACIONES, leerJugadores, leerRitmo, pide, salidas, tiempo } from "./ritmo";
export { armar as armarTarjeta, enTexto, MAX_GRUPOS } from "./tarjetas";
export { mini, miniDe } from "../../../src/lib/kop/fotos";

export type Codigo = CodigoDato | "texto_largo" | "danado" | "imagen_grande" | "no_compatible" | "avif_no_compatible" | "no_se_pudo";
export interface Opciones {
  x: Datos; estilo: Estilo; lang: string; reloj: Reloj; palabras: Palabras; /** El nombre del archivo, sin la extensión. */ archivo: string;
  foto?: File | null; foco?: Foco; escudos?: [File | null, File | null]; ahora?: number;
}
export interface Hecho { salida: Blob; nombre: string; w: number; h: number; /** Lo mismo que dice la tarjeta. */ texto: string; bloques: Bloque[]; ojos: Ojo[]; /** Cada texto completo, adentro y sin montarse. */ mal: string | null; estilo: Estilo }

const rtlDe = (lang: string) => /^(ar|he|fa|ur|ps|sd|ug|yi|dv|ckb)\b/.test(lang);

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await cargarPdfLib(); },
  // Como sinLanzar(), y además dice qué campo arreglar.
  convertir: async (_, extra) => {
    const abiertas: Foto[] = [], o = extra!.opciones;
    try {
      const { bloques, falta, ojos } = armarTarjeta(o.x, { lang: o.lang, reloj: o.reloj, p: o.palabras, ahora: o.ahora ?? Date.now() });
      if (falta.length) return { ok: false as const, codigo: falta[0].codigo, campo: falta[0].campo };
      const abre = async (f: File | null | undefined, lado: number) => { if (!f) return null; const a = await abrirReducida(f, lado); abiertas.push(a); return a; };
      const foto = o.x.accion === "invitacion" ? await abre(o.foto, 2000) : null, escudos: [Foto | null, Foto | null] = o.x.accion === "partido" ? [await abre(o.escudos?.[0], 700), await abre(o.escudos?.[1], 700)] : [null, null];
      const [W, H] = medidas(o.estilo), hoja = o.estilo.tamano === "hoja";
      // Cada hora de allá, devuelta a la hora de origen, tiene que dar el mismo instante.
      let mal = o.x.accion === "paises" && !cuadran(o.x.d) ? "horas" : null;
      const img = await aImagen(W, H, (x) => { mal ??= revisarTrazos(pintarTarjeta(x, bloques, o.estilo, { foto: foto && { ...foto, ...o.foco }, escudos }, rtlDe(o.lang)).trazos, bloques, o.estilo); }, hoja ? "image/jpeg" : "image/png", 0.95);
      const salida = hoja ? await enHoja(img.blob, o.estilo, bloques) : img.blob;
      return { ok: true as const, interno: { salida, nombre: `${o.archivo}.${hoja ? "pdf" : "png"}`, w: W, h: H, texto: enTexto(bloques), bloques, ojos, mal, estilo: o.estilo } };
    } catch (e) {
      return { ok: false as const, codigo: codigoDe<Codigo>(e, "no_se_pudo"), ...(e instanceof NoCabe ? { campo: e.campo } : {}) };
    } finally { suelta(...abiertas.map((a) => a.img as HTMLCanvasElement)); }
  },
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** Abre otra vez lo que se va a guardar: que sea una imagen (o un PDF de una hoja con su imagen), con sus medidas, que no esté en blanco y que no falte ningún texto. */
  comprobar: async (f, h) => {
    const img = h.estilo.tamano === "hoja" ? await imagenDe(f, h.estilo) : f, r = img && (await reabrir(img));
    return { completa: !!r && r.w === h.w && r.h === h.h && !h.mal && (await tieneAlgo(img!)), miniatura: r?.miniatura ?? null };
  },
};

async function enHoja(jpg: Blob, e: Estilo, bs: Bloque[]): Promise<Blob> {
  const { PDFDocument } = await cargarPdfLib(), d = await PDFDocument.create(), [w, h] = PAPEL[e.hoja], t = bs.find((b) => b.t === "titulo");
  if (t && "s" in t) d.setTitle(t.s.replace(/\n/g, " "));
  d.addPage([w, h]).drawImage(await d.embedJpg(await jpg.arrayBuffer()), { x: 0, y: 0, width: w, height: h });
  return guardarPdf(d);
}
/** La imagen que quedó dentro del PDF, si es de una hoja y del tamaño prometido. */
async function imagenDe(f: Blob, e: Estilo): Promise<Blob | null> {
  try {
    const { PDFDocument, PDFName, PDFRawStream, PDFDict } = await cargarPdfLib(), d = await PDFDocument.load(await f.arrayBuffer()), [w, h] = PAPEL[e.hoja], p = d.getPage(0), m = p.getSize();
    if (d.getPageCount() !== 1 || Math.abs(m.width - w) > 0.5 || Math.abs(m.height - h) > 0.5) return null;
    const xs = p.node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict), q = xs?.keys().map((k) => xs.lookup(k)).find((v) => v instanceof PDFRawStream);
    return q instanceof PDFRawStream ? new Blob([q.contents as BlobPart], { type: "image/jpeg" }) : null;
  } catch { return null; }
}
/** ¿Se ve algo? En chiquito, tiene que haber claros y oscuros. */
async function tieneAlgo(b: Blob): Promise<boolean> {
  const u = URL.createObjectURL(b), c = lz(108, 108);
  try {
    const x = cx(c); x.drawImage(await abrirImagen(u), 0, 0, 108, 108);
    const d = x.getImageData(0, 0, 108, 108).data; let a = 255, z = 0;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1; a = Math.min(a, l); z = Math.max(z, l); }
    return z - a > 30;
  } finally { suelta(c); URL.revokeObjectURL(u); }
}
