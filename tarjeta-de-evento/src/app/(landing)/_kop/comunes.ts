// Las palabras que se repiten en todas las herramientas.
export const COMUNES = {
  verificado: "Verificado por Kop",
  guardado: { compartido: "Listo", descargado: "Descargado", descargados: "Descargados", fallo: "No se pudo guardar" },
};
/** Los textos de seguridad de la página, que aquí no hacen falta. */
export const seguridadLocal = (cosa: string, prueba: string, nunca: string) => ({ cosa, prueba, nunca });
