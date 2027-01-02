// contenido/motores/colores/color.ts — Lo que comparten las dos acciones: un color en números, en HEX y en OKLab, que mide las diferencias
// como las ve el ojo.
export type Lab = readonly [number, number, number];

export const LINEAL = Float64Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const aByte = (v: number) => { const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(c * 255))); };

/** Un color en un solo entero: 0xRRGGBB. */
export const hexDe = (n: number) => "#" + n.toString(16).padStart(6, "0").toUpperCase();
export const numeroDe = (hex: string) => parseInt(hex.slice(1), 16);
export const partes = (n: number): [number, number, number] => [n >> 16, (n >> 8) & 255, n & 255];
/** «26, 43, 60» */
export const rgbDe = (hex: string) => partes(numeroDe(hex)).join(", ");

export function labDe(n: number): Lab {
  const r = LINEAL[n >> 16], g = LINEAL[(n >> 8) & 255], b = LINEAL[n & 255];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** De OKLab a 0xRRGGBB, o null si una pantalla no puede mostrarlo. */
export function deLab([L, a, b]: Lab): number | null {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const c = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return c.some((v) => v < -0.0005 || v > 1.0005) ? null : (aByte(c[0]) << 16) | (aByte(c[1]) << 8) | aByte(c[2]);
}
export const lejos = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
