// Tipos mínimos del motor (nucleo.js), que queda en JavaScript tal cual se probó.
export interface Librerias {
  JSZip?: unknown;
  PDFLib?: unknown;
}
export interface Opciones {
  /** Conservar los datos de cámara y el copyright: solo se van C2PA y lo que nombra una IA. */
  conservar?: boolean;
}
/** mt8 · Los códigos estables de lo que se encontró, en el mismo orden que `hallazgos` e `ia`. */
export interface Codigos {
  /** { codigo, ...datos del archivo }: exif, xmp, c2pa, iptc, autor (autor, modificado), programa (programa, empresa)… */
  hallazgos: ({ codigo: string } & Record<string, unknown>)[];
  /** c2pa, iptc_ia_editado, iptc_ia_generado, openai, gemini, python_docx… («otra_ia» si no se conoce). */
  ia: string[];
}
export interface ResultadoLimpieza {
  datos: Uint8Array;
  tipo: string;
  hallazgos: string[];
  ia: string[];
  aviso: string;
  antes: number;
  despues: number;
  codigos: Codigos;
}
export interface ResultadoArchivo {
  blob: Blob;
  tipo: string;
  hallazgos: string[];
  ia: string[];
  aviso?: string;
  antes: number;
  despues: number;
  codigos?: Codigos;
}
/** Con HEIC/HEIF lanza un Error con `heif: true`. Cada error trae `codigo` (mt8): danado, zip, pdf_contrasena, pdf_ilegible, no_compatible, tiff, office_viejo, heif. */
export function limpiar(bytes: Uint8Array | ArrayBuffer, nombre: string, libs: Librerias, opc?: Opciones): Promise<ResultadoLimpieza>;
/** Recibe un File/Blob y devuelve un Blob. Los videos no se cargan enteros. */
export function limpiarArchivo(archivo: Blob, nombre: string, libs: Librerias, opc?: Opciones): Promise<ResultadoArchivo>;
export function limpiarTexto(texto: string): { texto: string; n: number };
export function detectar(bytes: Uint8Array): string;
/** Marcas de IA que quedan (vacía = limpio); null si no se pudo revisar. */
export function verificar(datos: Uint8Array, nombre: string, libs: Librerias): Promise<string[] | null>;
export function verificarArchivo(blob: Blob, nombre: string, libs: Librerias): Promise<string[] | null>;
