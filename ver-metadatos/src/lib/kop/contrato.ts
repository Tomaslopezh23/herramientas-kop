// src/lib/kop/contrato.ts — hk6 · Lo que cumple cualquier motor de una Herramienta Kop. Va aparte de la caja porque también sale
// en el código abierto (scripts/kop-repo-herramientas.mjs).

/** El motor de una herramienta. Se carga con import(), nunca en el JavaScript inicial. */
export interface MotorArchivo<Opciones, Interno, Codigo extends string> {
  /** Baja lo pesado cuando la página queda quieta, para funcionar sin internet. */
  precargar?(): Promise<void> | void;
  /** Hace el trabajo. Nunca lanza: un fallo es un código que los textos saben decir. */
  convertir(archivo: File): Promise<{ ok: true; interno: Interno } | { ok: false; codigo: Codigo }>;
  /** Arma el archivo final. No existe en las que solo dan un informe. */
  armar?(interno: Interno, opciones: Opciones): Promise<File> | File;
  /** Vuelve a abrir el resultado. Sin esto no hay sello «Verificado por Kop». */
  comprobar?(salida: File, interno: Interno): Promise<{ completa: boolean; miniatura: string | null }>;
  /** Al cambiar una opción solo se vuelve a armar: la revisión corta de ese archivo. Sin esto, se comprueba completo. */
  comprobarCorto?(salida: File, interno: Interno): Promise<boolean>;
}
