// contenido/motores/tarjeta-de-cupos/motor.ts — Una lista corta (horas, clases, tallas o el avance de una colecta) y sale UNA imagen PNG
// lista para publicar, o una hoja PDF para imprimir.
//
// Aquí no entra ningún archivo: lo escrito llega en `opciones.datos`. Todo pasa en el navegador. La forma de los datos, ./datos.ts; lo que
// dice la imagen, ./modelo.ts; dónde va cada cosa, ./reparto.ts; el dibujo, ./pintar.ts. Nunca lanza: un fallo es un código, y sus palabras
// están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { abrirReducida, aImagen, soltarFotos, suelta } from "../../../src/lib/kop/fotos";
import { reabrir } from "../../../src/lib/kop/lienzo";
import { abrir, cargarPdfLib, guardarPdf } from "../../../src/lib/kop/pdf/pdf-lib";
import type { Accion, Por } from "./datos";
import { dichos, exige, modeloDe, type Foto, type Modelo, type Textos } from "./modelo";
import { pintar } from "./pintar";
import { MINIMA, repartir, type Reparto } from "./reparto";

export * from "./datos";
export { dichos, dineroDe, faltaAlgo, modeloDe, pon, type Foto, type Modelo, type Textos } from "./modelo";
export { consejo, marcoDe, partir, repartir, type Caja, type Reparto } from "./reparto";
export { COLORES, pintar } from "./pintar";

export type Codigo = "vacio" | "todo_ocupado" | "falta_nombre" | "falta_cupos" | "quedan_mas" | "sin_tallas" | "muchas_tallas" | "meta_mala" | "monto_malo" | "falta_equipo" | "no_cabe" | "no_se_pudo";
export interface Opciones<A extends Accion = Accion> { accion: A; datos: Por[A]; t: Textos; lang: string; ahora: Date; foto?: Foto | null; /** Sin la medida ni la extensión. */ nombre: string }
export interface Hecho { modelo: Modelo; reparto: Reparto; salida: Blob; nombre: string }
/** La hoja, en puntos: carta o A4. */
export const HOJA = { carta: [612, 792], a4: [595.28, 841.89] } as const;

/** Cada dato escrito está en las cajas; ninguna caja se sale ni pisa a otra; la letra de la lista se lee. */
export function revisarReparto(m: Modelo, r: Reparto): string | null {
  const ts = r.cajas.filter((q) => q.que === "texto"), z = r.zona, E = 1;
  const quedan = ts.map((q) => q.dato);
  for (const d of dichos(m)) { const i = quedan.indexOf(d); if (i < 0) return `falta «${d}»`; quedan.splice(i, 1); }
  for (const q of ts) if (q.lineas.join("").replace(/\s/g, "") !== q.dato.replace(/\s/g, "")) return `se cortó «${q.dato}»`;
  for (const q of r.cajas) if (q.x < z.x - E || q.y < z.y - E || q.x + q.w > z.x + z.w + E || q.y + q.h > z.y + z.h + E) return `se sale ${q.que} ${"rol" in q ? q.rol : ""}`;
  const sueltas = r.cajas.filter((q) => q.que !== "forma" || q.rol === "medidor" || q.rol === "bulbo");
  for (const [i, a] of sueltas.entries()) for (const b of sueltas.slice(i + 1)) if (a.que !== "forma" || b.que !== "forma") if (a.x + a.w > b.x + E && b.x + b.w > a.x + E && a.y + a.h > b.y + E && b.y + b.h > a.y + E) return `se pisan «${"dato" in a ? a.dato : a.que}» y «${"dato" in b ? b.dato : b.que}»`;
  return r.letra < MINIMA - 0.01 ? "la letra quedó muy chica" : null;
}

async function enPdf(m: Modelo, r: Reparto): Promise<Blob> {
  const { PDFDocument } = await cargarPdfLib(), d = await PDFDocument.create(), [w, h] = HOJA[m.papel], e = 1.5;
  const img = await aImagen(r.W * e, r.H * e, (x) => { x.scale(e, e); pintar(x, r, "claro"); }, "image/png");
  d.addPage([w, h]).drawImage(await d.embedPng(await img.blob.arrayBuffer()), { x: 0, y: 0, width: w, height: h });
  return guardarPdf(d);
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await cargarPdfLib(); },
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones;
    exige(o.accion, o.datos, o.lang);
    const modelo = modeloDe(o.accion, o.datos, o.t, o.lang, o.ahora, o.foto), reparto = repartir(modelo) ?? fallar("no_cabe"), hoja = modelo.medida === "hoja";
    const salida = hoja ? await enPdf(modelo, reparto) : (await aImagen(reparto.W, reparto.H, (x) => pintar(x, reparto, modelo.diseno), "image/png")).blob;
    return { modelo, reparto, salida, nombre: `${o.nombre}-${o.t.medidas[modelo.medida]}.${hoja ? "pdf" : "png"}` };
  }, "no_se_pudo"),
  armar: (h) => new File([h.salida], h.nombre, { type: h.salida.type }),
  /** Vuelve a abrir el archivo y mira sus medidas, y que todo lo escrito esté en lo que se dibujó. */
  comprobar: async (salida, h) => {
    if (revisarReparto(h.modelo, h.reparto)) return { completa: false, miniatura: null };
    if (h.modelo.medida === "hoja") {
      const d = await abrir(salida), { width, height } = d.getPage(0).getSize(), [w, a] = HOJA[h.modelo.papel];
      return { completa: d.getPageCount() === 1 && Math.abs(width - w) < 0.1 && Math.abs(height - a) < 0.1, miniatura: null };
    }
    const r = await reabrir(salida);
    if (r?.miniatura) URL.revokeObjectURL(r.miniatura);
    return { completa: !!r && r.w === h.reparto.W && r.h === h.reparto.H, miniatura: null };
  },
  soltar: soltarFotos,
};

/** La foto de la prenda: derecha, también HEIC, y en una copia que cabe en la memoria de un celular. */
export const abrirFoto = (f: File) => sinLanzar(() => abrirReducida(f, 1400), "no_se_pudo");
export const soltarFoto = (a: Foto | null) => { if (a?.img instanceof HTMLCanvasElement) suelta(a.img); soltarFotos(); };
