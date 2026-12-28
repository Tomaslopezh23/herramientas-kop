// src/lib/kop/contrato.ts — hk6 · Lo que cumple cualquier motor de una Herramienta Kop. Va aparte de la caja porque también sale
// en el código abierto (scripts/kop-repo-herramientas.mjs).

/** hk8 · Lo que la caja le pasa al motor además del archivo. Quien no lo necesita, no lo mira. */
export interface Extra<Opciones> {
  opciones: Opciones;
  /** Cuánto va de verdad, de 0 a 1. */
  avance?: (parte: number) => void;
  /** Cuando de varios sale uno solo (un PDF): todos, en orden. `archivo` es el primero. */
  archivos?: File[];
}

/** El motor de una herramienta. Se carga con import(), nunca en el JavaScript inicial. */
export interface MotorArchivo<Opciones, Interno, Codigo extends string> {
  /** Baja lo pesado cuando la página queda quieta, para funcionar sin internet. */
  precargar?(): Promise<void> | void;
  /** Hace el trabajo. Nunca lanza: un fallo es un código que los textos saben decir. */
  convertir(archivo: File, extra?: Extra<Opciones>): Promise<{ ok: true; interno: Interno } | { ok: false; codigo: Codigo }>;
  /** Arma el archivo final. No existe en las que solo dan un informe. */
  armar?(interno: Interno, opciones: Opciones): Promise<File> | File;
  /** Vuelve a abrir el resultado. Sin esto no hay sello «Verificado por Kop». */
  comprobar?(salida: File, interno: Interno): Promise<{ completa: boolean; miniatura: string | null }>;
  /** Al cambiar una opción solo se vuelve a armar: la revisión corta de ese archivo. Sin esto, se comprueba completo. */
  comprobarCorto?(salida: File, interno: Interno): Promise<boolean>;
  /** hk8 · Abre un archivo antes de empezar, para que la persona lo vea y lo acomode (sus páginas, su miniatura). */
  mirar?(archivo: File): Promise<{ ok: true; visto: Visto } | { ok: false; codigo: Codigo }>;
  /** hk8 · Suelta lo que haya quedado abierto: la persona empezó de nuevo. */
  soltar?(): void;
}

/** hk8 · Lo que se sabe de un archivo antes de empezar. */
export interface Visto {
  /** La miniatura de una foto, o de la primera página. */
  url?: string | null;
  /** Las páginas de un PDF: sus medidas en puntos, ya derechas (con el giro que traen). */
  paginas?: { ancho: number; alto: number }[];
}
