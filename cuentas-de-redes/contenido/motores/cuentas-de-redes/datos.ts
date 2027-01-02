// contenido/motores/cuentas-de-redes/datos.ts — Lo que la persona escribe en cada calculadora, tal como lo escribió, y lo que sale.
import type { Miles } from "./numeros";

export type Accion = "engagement" | "cobrar" | "guion" | "peso";
export type Divisor = "alcance" | "vistas" | "seguidores";
export const METRICAS = ["gusta", "comentarios", "compartidos", "guardados"] as const, DE_HISTORIA = ["respuestas", "gusta", "compartidos"] as const;
export const TIPOS = ["reel", "carrusel", "foto", "historia", "video"] as const;
export const PIEZAS = ["reel", "historia", "foto", "inedito", "otro"] as const;
export const CASOS = ["mal", "normal", "bien"] as const;
export type Que = "publicaciones" | "tipos" | "perfiles";
type Textos<K extends string> = Record<K, string>;
type Uno = Textos<Divisor | (typeof METRICAS)[number] | "respuestas">;
export type Fila = Uno & { id: number; nombre: string; tipo: string };
/** Hasta 50 filas. */
export const FILAS = 50;
/** Un guion más largo que esto casi siempre es un libro pegado por error. */
export const LETRAS = 100_000;

export interface DeEngagement { accion: "engagement"; miles: Miles; modo: "una" | "varias"; historia: boolean; divisor: Divisor; post: Uno; story: Uno; que: Que; filas: Fila[]; perfiles: Fila[]; cuantas: string; /** Lo que no cupo al pegar. */ sobran: number }
export interface DeCobrar {
  accion: "cobrar"; miles: Miles; modo: "crea" | "marca"; moneda: string;
  piezas: Record<(typeof PIEZAS)[number], number>; otro: string; horas: string; hora: string; gastos: string; alMes: string; horasMes: string;
  vistas: string; porMil: string; antesCobro: string; antesVistas: string;
  anuncios: boolean; meses: string; porcentaje: string; exclusiva: boolean; deja: string; propio: string; ofrecen: string;
  precio: string; otros: string; ganancia: string; ventas: Textos<(typeof CASOS)[number]>; recibes: string; sirven: string;
}
export interface DeGuion { accion: "guion"; miles: Miles; texto: string; ritmo: "pausado" | "normal" | "rapido" | "mio"; /** Palabras por minuto, medidas. */ mio: number; limite: "0" | "15" | "30" | "60" | "90" | "otro"; otro: string }
export interface Video { nombre: string; bytes: number; segundos: number }
export interface DePeso { accion: "peso"; miles: Miles; h: string; m: string; s: string; calidad: "720" | "1080" | "4k"; cuadros: 30 | 60; mbps: string; video: Video | null; libre: string; menos: string }
export type Datos = DeEngagement | DeCobrar | DeGuion | DePeso;

let van = 0;
const uno = (): Uno => ({ alcance: "", vistas: "", seguidores: "", gusta: "", comentarios: "", compartidos: "", guardados: "", respuestas: "" });
export const filaNueva = (): Fila => ({ id: ++van, nombre: "", tipo: "", ...uno() });
export function vacio(a: Accion, moneda = "USD"): Datos {
  if (a === "cobrar") return { accion: a, miles: "", modo: "crea", moneda, piezas: { reel: 1, historia: 0, foto: 0, inedito: 0, otro: 0 }, otro: "", horas: "", hora: "", gastos: "", alMes: "", horasMes: "", vistas: "", porMil: "", antesCobro: "", antesVistas: "", anuncios: false, meses: "1", porcentaje: "25", exclusiva: false, deja: "", propio: "", ofrecen: "", precio: "", otros: "", ganancia: "", ventas: { mal: "", normal: "", bien: "" }, recibes: "", sirven: "" };
  if (a === "guion") return { accion: a, miles: "", texto: "", ritmo: "normal", mio: 0, limite: "0", otro: "" };
  if (a === "peso") return { accion: a, miles: "", h: "", m: "1", s: "", calidad: "1080", cuadros: 30, mbps: "", video: null, libre: "", menos: "" };
  return { accion: "engagement", miles: "", modo: "una", historia: false, divisor: "alcance", post: uno(), story: uno(), que: "publicaciones", filas: [filaNueva(), filaNueva()], perfiles: [filaNueva(), filaNueva()], cuantas: "6", sobran: 0 };
}

export type CodigoCampo = "vacio" | "falta_dato" | "numero_malo" | "numero_entero" | "numero_largo" | "numero_dudoso" | "divide_cero" | "sin_interacciones" | "pocas_filas" | "sin_comun" | "sin_piezas" | "piezas_malas" | "sin_palabras" | "sin_ritmo" | "texto_largo";
/** Qué falta o no se entiende, y en qué casilla. */
export interface Problema { codigo: CodigoCampo; ruta: string; que?: string }
export interface Renglon { titulo: string; valor: string; cuenta: string; /** Qué tan lejos está del que sigue. */ sigue?: { clara: boolean; dice: string } }
export interface Frase { texto: string; segundos: string; desde: string; pausa: string; larga: boolean; /** Aquí se acabó el tiempo: la línea va antes de esta frase. */ corte: boolean }
/** El resultado de cualquiera de las cuatro: el número, qué significa y la cuenta. `texto` es lo que se copia. */
export interface Hecho {
  grande: string; frase: string; cuenta: string[]; notas: string[]; texto: string;
  lista?: Renglon[]; detalle?: string[];
  mensaje?: string; frases?: Frase[]; corte?: string; aviso?: string; marcas?: string[];
  caben?: string; poner?: string; ofrecen?: string;
}
