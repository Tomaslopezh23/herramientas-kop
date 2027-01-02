// contenido/motores/documento-de-negocio/pdf.ts — pdfmake, sus letras, y lo que comparten los cuatro documentos: la hoja, los textos (que
// quedan anotados para comprobarlos después) y la tabla que no parte un renglón ni deja solos los totales.
import { leerMedidas, type Medidas } from "../../../src/lib/kop/documento/medidas-letra";
import { rellenar } from "../../../src/lib/kop/archivos";
import { fallar } from "../../../src/lib/kop/fallo";
import { claro, encima, legible, limpio } from "./letra";
import type { Imagen } from "./modelo";
import type { TextosPdf } from "./textos";

export type Nodo = Record<string, unknown>;
interface Pdfmake { createPdf(d: unknown): { getBlob(): Promise<Blob> }; addFontContainer(l: unknown): void; setUrlAccessPolicy?(f: () => boolean): void; setLocalAccessPolicy?(f: () => boolean): void }
interface Taller { pdfmake: Pdfmake; normal: Medidas; fuerte: Medidas }
let taller: Promise<Taller> | null = null;
/** Baja pdfmake y Roboto una sola vez. Si falla, la próxima vez lo vuelve a intentar. */
export const cargarTaller = () => (taller ||= (async () => {
  const de = <T,>(x: unknown) => ((x as { default?: T }).default ?? x) as T, [m, r] = await Promise.all([import("pdfmake/build/pdfmake"), import("pdfmake/build/fonts/Roboto")]);
  const pdfmake = de<Pdfmake>(m), letra = de<{ vfs: Record<string, string | { data: string }> }>(r), b64 = (n: string) => { const v = letra.vfs[n]; return typeof v === "string" ? v : v.data; };
  pdfmake.addFontContainer(letra);
  // El documento no trae nada de fuera: ni direcciones ni archivos.
  pdfmake.setUrlAccessPolicy?.(() => false); pdfmake.setLocalAccessPolicy?.(() => false);
  return { pdfmake, normal: leerMedidas(b64("Roboto-Regular.ttf")), fuerte: leerMedidas(b64("Roboto-Medium.ttf")) };
})().catch((e) => { taller = null; throw e; }));

/** ¿Es corto? Entonces no se parte entre dos hojas. Algo más alto que la hoja se perdería si no se dejara partir. */
export const junto = (s: string) => limpio(s).split("\n").length <= 20;
export const GRIS = "#5f6368", TINTA = "#1f1f1f", RAYA = "#dadce0", MARGEN = 46, ABAJO = 54;
const HOJAS = { carta: { width: 612, height: 792 }, a4: { width: 595.28, height: 841.89 } };

export interface Columna { ancho: number; derecha?: boolean }
/** Una cuenta que se puede volver a hacer leyendo el papel. */
export interface Suma { partes: string[]; total: string }

export class Papel {
  /** Todo lo que se escribió, en orden: al comprobar tiene que estar en el PDF. */
  escrito: string[] = [];
  sumas: Suma[] = [];
  imagenes = 0;
  ancho: number; alto: number; color: string; encima: string; acento: string; claro: string;
  constructor(public taller: Taller, public hoja: "carta" | "a4", color: string, public t: TextosPdf) {
    this.ancho = HOJAS[hoja].width - MARGEN * 2; this.alto = HOJAS[hoja].height - MARGEN - ABAJO;
    this.color = color; this.encima = encima(color); this.acento = legible(color); this.claro = claro(color);
  }
  x(s: string, mas: Nodo = {}): Nodo { const text = limpio(s); if (text) this.escrito.push(text); return { text, ...mas }; }
  /** Lo que mide un texto, con un pelo de más. */
  mide(s: string, tam: number, fuerte = false) { return Math.max(0, ...limpio(s).split("\n").map((l) => (fuerte ? this.taller.fuerte : this.taller.normal).ancho(l, tam))) * 1.01 + 0.5; }
  /** El tamaño con que cabe en una línea. */
  cabe(s: string, tam: number, ancho: number, min = 7, fuerte = true) { let x = tam; while (x > min && this.mide(s, x, fuerte) > ancho) x -= 0.5; return x; }
  imagen(i: Imagen, w: number, h: number, mas: Nodo = {}): Nodo { const e = Math.min(w / i.w, h / i.h); this.imagenes++; return { image: i.url, width: i.w * e, height: i.h * e, ...mas }; }
  titulo(s: string, mas: Nodo = {}): Nodo { return this.x(s, { fontSize: 12.5, bold: true, color: this.acento, margin: [0, 14, 0, 4], ...mas }); }
  /** Un título con lo suyo: si es corto, no se separan. */
  seccion(titulo: string, texto: string): Nodo[] { const s = limpio(texto); return s ? [{ stack: [this.titulo(titulo), this.x(s)], unbreakable: s.length < 900 && s.split("\n").length < 14 }] : []; }
  /** Una lista de piezas de a `n` por fila, sin partir ninguna. */
  rejilla(l: Nodo[], n: number, hueco = 12): Nodo {
    const w = (this.ancho - hueco * (n - 1)) / n, body: Nodo[][] = [];
    for (let i = 0; i < l.length; i += n) body.push(Array.from({ length: n }, (_, k) => ({ stack: l[i + k] ? [l[i + k]] : [], margin: [0, 0, k < n - 1 ? hueco : 0, 10] })));
    return { table: { widths: Array.from({ length: n }, (_, k) => w + (k < n - 1 ? hueco : 0)), body, dontBreakRows: true }, layout: SIN };
  }
  /**
   * Una tabla con encabezado que se repite. Cada fila es una tabla de una fila con los mismos anchos: así la última puede llevar los
   * totales pegados y pasan juntos a la hoja siguiente.
   */
  tabla(cols: Columna[], encabezado: string[], filas: Nodo[][], o: { tam: number; pegado?: Nodo | null }): Nodo {
    const fila = (celdas: Nodo[], cabeza = false): Nodo => ({
      table: { widths: cols.map((c) => c.ancho - 12), body: [celdas.map((c, i) => ({ alignment: cols[i].derecha ? "right" : "left", ...c }))], dontBreakRows: true },
      layout: { hLineWidth: (i: number) => (cabeza || i === 0 ? 0 : 0.6), vLineWidth: () => 0, hLineColor: () => RAYA, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 4.5, paddingBottom: () => 4.5 },
    });
    const body: Nodo[][] = [[fila(encabezado.map((e) => this.x(e, { bold: true, fontSize: Math.min(9, o.tam), color: this.encima })), true)]];
    Object.assign(body[0][0], { fillColor: this.color }); // un solo fondo: por celdas se ven las uniones
    filas.forEach((f, i) => body.push([i === filas.length - 1 && o.pegado ? { stack: [fila(f), o.pegado] } : fila(f)]));
    return { table: { widths: [this.ancho], headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, body }, layout: SIN, fontSize: o.tam };
  }
  async listo(content: Nodo[], o: { titulo: string; lang: string; arriba?: Nodo }): Promise<Blob> {
    const pie = limpio(o.titulo); // en «Propiedades», creador y productor van en blanco: con "" pdfmake pone su propio nombre
    return this.taller.pdfmake.createPdf({
      pageSize: HOJAS[this.hoja], pageMargins: [MARGEN, MARGEN, MARGEN, ABAJO], language: o.lang, info: { title: pie, creator: " ", producer: " " },
      defaultStyle: { font: "Roboto", fontSize: 10, lineHeight: 1.2, color: TINTA }, content, ...(o.arriba ? { background: (n: number) => (n === 1 ? o.arriba : null) } : {}),
      footer: (n: number, de: number) => (de > 1 ? { text: `${pie} · ${rellenar(this.t.pagina, { A: n, B: de })}`, fontSize: 8, color: GRIS, alignment: "center", margin: [MARGEN, 22, MARGEN, 0] } : null),
    }).getBlob();
  }
}
/** Una tabla sin rayas ni espacios: solo acomoda. */
export const SIN = { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 };
export async function papel(hoja: "carta" | "a4", color: string, t: TextosPdf) { let x: Taller; try { x = await cargarTaller(); } catch (e) { return fallar("carga", e); } return new Papel(x, hoja, color, t); }
