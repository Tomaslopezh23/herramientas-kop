// contenido/motores/documento-de-negocio/problemas.ts — Lo que falta o no se entiende, con su lugar: la pantalla lo señala en su campo.
import { esDia } from "./fechas";
import { enlace, limpio, noDibuja } from "./letra";
import { B10, leer, leerCantidad, type Leido, type Miles, type Num } from "./numeros";

export type CodigoCampo =
  | "falta_nombre" | "falta_renglon" | "falta_descripcion" | "falta_cantidad" | "falta_precio" | "falta_porcentaje" | "falta_red" | "falta_numero" | "falta_titulo" | "numero_malo" | "numero_largo" | "numero_dudoso"
  | "texto_alto" | "porcentaje_malo" | "descuento_mayor" | "fecha_mala" | "fecha_antes" | "enlace_malo" | "letra_no";
export interface Problema { codigo: CodigoCampo | "vacio"; /** «renglones.0.precio» */ ruta: string; /** Las letras que no se pueden escribir. */ que?: string[] }

/** Los campos que llevan un número: no van al PDF como se escribieron, sino ya leídos. «₡ 4.500» vale aunque la letra no tenga ese signo. */
export const ES_NUMERO = /(?:^|\.)(?:cantidad|tasa|descuento|anticipo|valor|sin|con|todo|antes(?:Sin|Con|Todo)|vis|alcance|inter|clics|invertido|usos|ventas)$|^renglones\.\d+\.precio$/;
/** Saltos de línea que caben en la descripción de un renglón: un renglón no se parte entre dos hojas. */
export const LINEAS = 25;

const DE: Record<string, CodigoCampo> = { mal: "numero_malo", largo: "numero_largo", dudoso: "numero_dudoso" };
/** Junta los problemas de un documento mientras lo lee. */
export class Revision {
  lista: Problema[] = [];
  constructor(public miles: Miles) {}
  pon(codigo: Problema["codigo"], ruta: string, que?: string[]) { if (!this.lista.some((p) => p.ruta === ruta)) this.lista.push({ codigo, ruta, que }); }
  private de(r: Leido, ruta: string): Num | null { if (r.que === "bien") return r.v; if (r.que !== "vacio") this.pon(DE[r.que], ruta); return null; }
  /** Null: vacío, o no se entiende (y quedó anotado). */
  num(s: string, ruta: string) { return this.de(leer(s, this.miles), ruta); }
  porcentaje(s: string, ruta: string, max = 100) { const v = this.num(s.replace(/\s*%\s*$/, ""), ruta); if (v && v.n > BigInt(max) * B10 ** BigInt(v.d)) { this.pon(ruta === "descuento" ? "descuento_mayor" : "porcentaje_malo", ruta); return null; } return v; }
  /** Un número de redes, entero. */
  entero(s: string, ruta: string, signo = false) { const v = this.de(leerCantidad(s, this.miles, { signo }), ruta); if (v?.d) { this.pon("numero_malo", ruta); return null; } return v; }
  cantidad(s: string, ruta: string) { const r = leerCantidad(s, this.miles, { porcentaje: true }), v = this.de(r, ruta); return v && { v, porcentaje: !!r.porcentaje }; }
  dia(s: string, ruta: string, desde?: string) { if (!s) return ""; if (!esDia(s)) { this.pon("fecha_mala", ruta); return ""; } if (desde && s < desde) this.pon("fecha_antes", ruta); return s; }
  enlace(s: string, ruta: string) { if (!limpio(s)) return null; const e = enlace(s); if (!e) this.pon("enlace_malo", ruta); return e; }
  /** Todos los textos del documento: que se puedan dibujar. */
  letras(x: unknown, ruta = "") {
    if (typeof x === "string") { if (ES_NUMERO.test(ruta) || /^data:/.test(x)) return; const q = noDibuja(x); if (q.length) this.pon("letra_no", ruta, q); }
    else if (Array.isArray(x)) x.forEach((y, i) => this.letras(y, `${ruta}.${i}`));
    else if (x && typeof x === "object" && !("url" in x)) for (const [k, v] of Object.entries(x)) this.letras(v, ruta ? `${ruta}.${k}` : k);
  }
}
/** ¿Escribió algo? Lo que ya viene elegido no cuenta. */
export const hayAlgo = (x: unknown, base: unknown): boolean => typeof x === "string" ? !!limpio(x) && x !== base : Array.isArray(x) ? x.some((y) => hayAlgo(y, Array.isArray(base) ? base[0] : undefined)) : !!x && typeof x === "object" ? Object.entries(x).some(([k, v]) => k !== "id" && hayAlgo(v, (base as Record<string, unknown> | undefined)?.[k])) : false;
