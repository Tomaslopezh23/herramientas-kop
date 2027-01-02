// contenido/motores/tarjeta-de-venta/motor.ts — De pocos datos a una o varias imágenes listas para publicar, y su texto para copiar.
//
// Aquí no entra un archivo para empezar: lo que la persona escribe llega en `opciones.datos` (solo «promocion» lleva una foto, si quiere).
// Cómo se lee, ./numeros.ts y ./leer.ts; qué lleva cada imagen, ./planes.ts; cómo se acomoda y se pinta, ./dibujo.ts. Todo pasa en el
// navegador. Nunca lanza: un fallo es un código, y sus palabras están en ./textos.ts.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { aBlob, abrirImagen, lienzo, soltarLienzo } from "../../../src/lib/kop/lienzo";
import { MINIMO, pintar, type Lamina } from "./dibujo";
import { planear, type Aviso, type Codigo, type Opciones, type Plan } from "./planes";

export { pintar, type Lamina } from "./dibujo";
export { leerGanador, lineasDe, separar, type Fila, type Par } from "./leer";
export { comoSeLeyo, leerCantidad, leerPrecio, leerPrecios, type Producto, type Unidad } from "./numeros";
export { CONDICIONES, planear, revisar, TOPES, type Aviso, type Codigo, type Condicion, type Datos, type Mal, type Opciones, type Plan, type Tipo } from "./planes";

export interface Imagen { blob: Blob; nombre: string; w: number; h: number; alt: string }
export interface Hecho { imagenes: Imagen[]; texto: string; privados: Plan["privados"]; avisos: Aviso[]; /** Todo lo escrito quedó dibujado, y nada por debajo del mínimo. */ entero: boolean; zip: string }

const conZip = () => import("jszip").then((m) => (m as unknown as { default?: typeof import("jszip") }).default ?? (m as unknown as typeof import("jszip")));
/** Solo «promocion» abre fotos: lo demás no lo baja. */
export const precargarFotos = async () => { const [f, h] = await Promise.all([import("../../../src/lib/kop/fotos"), import("../../../src/lib/kop/heic/convertir")]); void h.precargar(); return f; };
type Fotos = typeof import("../../../src/lib/kop/fotos");
type Foto = Awaited<ReturnType<Fotos["abrirReducida"]>> | Awaited<ReturnType<Fotos["miniDe"]>>;
/** La foto en su lugar, con la parte que eligió la persona. */
export const ponerFoto = (f: Fotos, a: Foto, encuadre: number) => (x: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) => f.llenar(x, a, r.x, r.y, r.w, r.h, encuadre, encuadre);
/** Un lienzo chico, solo para medir letras. */
let regla: CanvasRenderingContext2D | null = null;
export const reglaDe = () => (regla ??= lienzo(8, 8).getContext("2d") ?? fallar("no_se_pudo"));

async function pintada(l: Lamina, foto?: Parameters<typeof pintar>[2]): Promise<Blob> {
  const c = lienzo(l.w, l.h);
  try { const x = c.getContext("2d") ?? fallar("imagen_grande"); x.imageSmoothingQuality = "high"; pintar(x, l, foto); return await aBlob(c, "image/png"); } finally { soltarLienzo(c); }
}
/** «Cuál sale más barato» → cual-sale-mas-barato, en cualquier idioma. */
const nombreDe = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
/** Abre una imagen que salió: mide lo que debe y no está en blanco. */
async function bien(b: Blob, w: number, h: number): Promise<boolean> {
  const u = URL.createObjectURL(b), c = lienzo(108, Math.round((108 * h) / w));
  try {
    const i = await abrirImagen(u);
    if (i.naturalWidth !== w || i.naturalHeight !== h) return false;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(i, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let k = 4; k < d.length; k += 4) if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 60) return true;
    return false;
  } catch { return false; } finally { URL.revokeObjectURL(u); soltarLienzo(c); }
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await conZip(); },
  convertir: (_, extra) => sinLanzar<Hecho, Codigo>(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), p = planear(reglaDe(), o), n = p.laminas.length, d = o.datos, base = nombreDe(o.t.archivos[d.accion]) + (o.tamano === "historia" ? `-${nombreDe(o.t.archivos.historia)}` : ""), imagenes: Imagen[] = [];
    let foto: Parameters<typeof pintar>[2], suya: Awaited<ReturnType<Fotos["abrirReducida"]>> | null = null;
    if (d.accion === "promocion" && d.foto) { const f = await import("../../../src/lib/kop/fotos"); suya = await f.abrirReducida(d.foto, 2000); foto = ponerFoto(f, suya, d.encuadre); }
    try {
      // Una a la vez: cada lienzo se suelta antes de hacer el siguiente.
      for (const [i, l] of p.laminas.entries()) { imagenes.push({ blob: await pintada(l, foto), nombre: `${base}${n > 1 ? `-${String(i + 1).padStart(2, "0")}` : ""}.png`, w: l.w, h: l.h, alt: l.alt }); extra?.avance?.((i + 1) / n); }
    } finally { if (suya) soltarLienzo(suya.img); }
    return { imagenes, texto: p.texto, privados: p.privados, avisos: p.avisos, entero: p.entero && p.laminas.every((l) => l.pedido === l.escrito && l.menor >= MINIMO), zip: `${base}.zip` };
  }, "no_se_pudo"),
  /** Una sola sale en PNG; varias, en un ZIP con los nombres numerados. */
  armar: async (h) => {
    if (h.imagenes.length === 1) return new File([h.imagenes[0].blob], h.imagenes[0].nombre, { type: "image/png" });
    const Zip = await conZip(), z = new Zip();
    for (const i of h.imagenes) z.file(i.nombre, i.blob);
    return new File([await z.generateAsync({ type: "blob", compression: "STORE" })], h.zip, { type: "application/zip" });
  },
  /** Vuelve a abrir lo que se va a guardar: todas las imágenes, en su orden, con sus medidas y sin ninguna en blanco. */
  comprobar: async (salida, h) => {
    let completa = h.entero && h.imagenes.length > 0;
    try {
      if (h.imagenes.length === 1) completa &&= await bien(salida, h.imagenes[0].w, h.imagenes[0].h);
      else {
        const z = await (await conZip()).loadAsync(salida), nombres = Object.keys(z.files);
        completa &&= nombres.join() === h.imagenes.map((i) => i.nombre).join();
        for (const i of h.imagenes) completa &&= await bien(new Blob([await z.file(i.nombre)!.async("arraybuffer")], { type: "image/png" }), i.w, i.h);
      }
    } catch { completa = false; }
    return { completa, miniatura: null };
  },
};
