// src/lib/kop/documento/medidas-letra.ts — hk1 · Cuánto mide un texto en una letra (para el PDF).
//
// pdfmake no sabe poner un dibujo en medio de un renglón. Para que una fórmula
// quede dentro de su párrafo, a-pdf.ts parte él mismo en renglones los párrafos
// que traen fórmulas, y para eso necesita saber cuánto mide cada palabra.
//
// Aquí se lee lo mínimo de un archivo .ttf (el de la letra que trae pdfmake):
// el tamaño del cuadro, la altura sobre el renglón, y el ancho de cada letra.
// No se mira el ajuste entre pares de letras: la medida sale igual o un pelo
// más ancha que la real, que es el lado seguro (el renglón nunca se sale).

export interface Medidas {
  /** Altura sobre el renglón y bajo el renglón, como parte del tamaño de la letra (0,93 y 0,24 en Roboto). */
  sube: number;
  baja: number;
  /** El ancho de un texto a un tamaño dado (en puntos). */
  ancho(texto: string, tamano: number): number;
}

function aBytes(base64: string): Uint8Array {
  const crudo = atob(base64);
  const b = new Uint8Array(crudo.length);
  for (let i = 0; i < crudo.length; i++) b[i] = crudo.charCodeAt(i);
  return b;
}

/** Lee las medidas de una letra TrueType (el archivo viene en base64, como en el vfs de pdfmake). */
export function leerMedidas(base64: string): Medidas {
  const b = aBytes(base64);
  const u16 = (o: number) => (b[o] << 8) | b[o + 1];
  const i16 = (o: number) => { const v = u16(o); return v > 0x7fff ? v - 0x10000 : v; };
  const u32 = (o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;

  const tablas: Record<string, number> = {};
  const cuantas = u16(4);
  for (let i = 0; i < cuantas; i++) {
    const o = 12 + i * 16;
    tablas[String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3])] = u32(o + 8);
  }
  const head = tablas["head"], hhea = tablas["hhea"], hmtx = tablas["hmtx"], cmap = tablas["cmap"];
  if (head === undefined || hhea === undefined || hmtx === undefined || cmap === undefined) throw new Error("ttf");
  const porCuadro = u16(head + 18) || 1000;
  const sube = i16(hhea + 4) / porCuadro;
  const baja = -i16(hhea + 6) / porCuadro;
  const conAncho = u16(hhea + 34);
  const avance = (glifo: number) => u16(hmtx + 4 * Math.min(glifo, conAncho - 1));

  // La tabla de «qué dibujo le toca a cada carácter»: se prefiere la completa (formato 12) y, si no, la básica (formato 4).
  let t12 = -1, t4 = -1;
  const subtablas = u16(cmap + 2);
  for (let i = 0; i < subtablas; i++) {
    const o = cmap + 4 + i * 8;
    const donde = cmap + u32(o + 4);
    const formato = u16(donde);
    if (formato === 12) t12 = donde;
    else if (formato === 4 && (t4 < 0 || u16(o) === 3)) t4 = donde;
  }

  function glifo(cp: number): number {
    if (t12 >= 0) {
      const grupos = u32(t12 + 12);
      let a = 0, z = grupos - 1;
      while (a <= z) {
        const m = (a + z) >> 1, o = t12 + 16 + m * 12;
        if (cp < u32(o)) z = m - 1;
        else if (cp > u32(o + 4)) a = m + 1;
        else return u32(o + 8) + (cp - u32(o));
      }
      return 0;
    }
    if (t4 >= 0 && cp <= 0xffff) {
      const segmentos = u16(t4 + 6) >> 1;
      const fin = t4 + 14, inicio = fin + segmentos * 2 + 2, delta = inicio + segmentos * 2, rango = delta + segmentos * 2;
      for (let i = 0; i < segmentos; i++) {
        if (cp > u16(fin + i * 2)) continue;
        const desde = u16(inicio + i * 2);
        if (cp < desde) return 0;
        const r = u16(rango + i * 2);
        if (!r) return (cp + u16(delta + i * 2)) & 0xffff;
        const g = u16(rango + i * 2 + r + (cp - desde) * 2);
        return g ? (g + u16(delta + i * 2)) & 0xffff : 0;
      }
    }
    return 0;
  }

  const sabidos = new Map<number, number>();
  const anchoDe = (cp: number) => {
    let a = sabidos.get(cp);
    if (a === undefined) { a = avance(glifo(cp)) / porCuadro; sabidos.set(cp, a); }
    return a;
  };

  return {
    sube,
    baja,
    ancho(texto: string, tamano: number): number {
      let total = 0;
      for (const letra of texto) total += anchoDe(letra.codePointAt(0) || 0);
      return total * tamano;
    },
  };
}

/** Las medidas de Courier (la letra del código): todas las letras miden lo mismo. */
export const COURIER: Medidas = {
  sube: 0.629,
  baja: 0.157,
  ancho: (texto: string, tamano: number) => Array.from(texto).length * 0.6 * tamano,
};
