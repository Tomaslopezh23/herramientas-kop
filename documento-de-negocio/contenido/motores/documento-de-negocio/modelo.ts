// contenido/motores/documento-de-negocio/modelo.ts — Lo que la persona escribe, tal cual (textos), en las cuatro herramientas. Nada se
// interpreta aquí. De la muestra sale el documento vacío y con ella se revisa lo que se recuerda en el navegador.
import { hoy, mesPasado } from "./fechas";
import { esColor } from "./letra";
import { B1, leerCantidad, type Miles } from "./numeros";
import { ES_NUMERO } from "./problemas";

/** Una imagen ya reducida, lista para el PDF. */
export interface Imagen { url: string; w: number; h: number }
const COMUN = { color: "#1e3a8a", hoja: "carta" as "carta" | "a4", miles: "" as Miles, moneda: "USD", notas: "", logo: null as Imagen | null };

export const RENGLON = { id: 0, descripcion: "", cantidad: "1", unidad: "", precio: "", tasa: "" };
const NEGOCIO = {
  ...COMUN, presupuesto: false, emisor: { nombre: "", idNombre: "", idValor: "", telefono: "", correo: "", direccion: "" }, cliente: { nombre: "", datos: "" }, numero: "001", fecha: "",
  renglones: [RENGLON], impuesto: "no" as "no" | "suma" | "incluido", impuestoNombre: "", tasa: "", descuentoClase: "porcentaje" as "porcentaje" | "valor", descuento: "", anticipo: "",
  vence: "15" as "7" | "15" | "30" | "otra", venceFecha: "", incluye: "", entrega: "", pago: "",
  sinPrecios: false, entregaFecha: "", entregaLugar: "", cotizacion: "", autoriza: "", firma: null as Imagen | null,
};
export type Negocio = typeof NEGOCIO;

export const QUES = ["seguidores", "alcance", "visualizaciones", "interacciones", "otro"] as const;
export const NUMERO = { id: 0, que: "seguidores" as (typeof QUES)[number], otro: "", valor: "", origen: "", dias: "", visto: "" };
export const RED = { id: 0, red: "", usuario: "", numeros: [NUMERO] };
export const TRABAJO = { id: 0, tema: "", propio: false, nombre: "", hiciste: "", enlace: "", resultado: "" };
export const OFERTA = { id: 0, que: "", precio: "" };
export const ENLACE = { id: 0, enlace: "" };
export const FOTO = { id: 0, img: null as Imagen | null, pie: "" };
const MEDIA = {
  ...COMUN, nombre: "", usuario: "", tema: "", presentacion: "", redes: [RED], edades: "", paises: "", ciudades: "", trabajos: [TRABAJO], fotos: [FOTO], ofrece: [OFERTA],
  correo: "", telefono: "", enlaces: [ENLACE], conColor: false,
};
export type Media = typeof MEDIA;

export const METRICAS = ["vis", "alcance", "inter", "clics", "nuevos"] as const;
export type Metrica = (typeof METRICAS)[number];
/** Las que se pueden sumar. El alcance cuenta cuentas distintas: la misma puede estar en dos lados. */
export const SUMABLES: readonly Metrica[] = ["vis", "inter", "clics"];
export const MEDIDA = { junto: false, sin: "", con: "", todo: "", antesSin: "", antesCon: "", antesTodo: "" };
export const REDMES = { id: 0, red: "", vis: MEDIDA, alcance: MEDIDA, inter: MEDIDA, clics: MEDIDA, nuevos: MEDIDA, invertido: "" };
export const MEJOR = { id: 0, que: "", red: "", enlace: "", porque: "", img: null as Imagen | null };
export const PUBLICACION = { id: 0, red: "", formato: "", fecha: "", enlace: "", anuncios: "sin" as "sin" | "con" | "no", vis: "", alcance: "", inter: "", clics: "" };
const INFORME = {
  ...COMUN, campana: false, cliente: "", autor: "", mes: "", comparar: false, redes: [REDMES], mejores: [MEJOR], hizo: "", aprendio: "", sigue: "",
  nombreCampana: "", publicaciones: [PUBLICACION], invertido: "", cupon: "", usos: "", ventas: "", capturas: [FOTO],
};
export type Informe = typeof INFORME;
export type Accion = "cotizacion" | "orden" | "media-kit" | "informe";
export type Documento = Negocio | Media | Informe;

export const MUESTRA: Record<Accion, Documento> = { cotizacion: NEGOCIO, orden: NEGOCIO, "media-kit": MEDIA, informe: INFORME };
/** Cuántos caben de cada uno. */
export const TOPES: Record<string, number> = { renglones: 200, redes: 8, numeros: 6, trabajos: 30, fotos: 6, ofrece: 12, enlaces: 6, mejores: 6, publicaciones: 40, capturas: 12 };
/** Listas que empiezan sin nada adentro. */
const VACIAS = ["trabajos", "fotos", "ofrece", "enlaces", "mejores", "capturas"];

/**
 * Al cambiar cómo se escriben los números, los que ya están siguen valiendo lo mismo: «1.500», leído como 1500, no pasa a ser 1,5. Da qué
 * campos reescribir, y cómo.
 */
export function alCambiarMiles(d: unknown, antes: Miles, nuevo: Miles, ruta = ""): [string, string][] {
  if (!antes || antes === nuevo) return [];
  if (typeof d === "string") { const r = ES_NUMERO.test(ruta) ? leerCantidad(d, nuevo, { signo: true, porcentaje: true }) : null; return r?.que === "bien" && r.otra ? [[ruta, r.otra.texto]] : []; }
  return d && typeof d === "object" ? Object.entries(d).flatMap(([k, v]) => alCambiarMiles(v, antes, nuevo, ruta ? `${ruta}.${k}` : k)) : [];
}

let cuenta = 0;
export const nuevoId = () => ++cuenta;
export const copia = <T,>(x: T): T => (Array.isArray(x) ? (x.map(copia) as T) : x && typeof x === "object" ? (Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "id" ? nuevoId() : copia(v)])) as T) : x);
export function vacio(a: Accion, moneda = "USD", hoja: "carta" | "a4" = "carta"): Documento {
  const d = copia(MUESTRA[a]) as Record<string, unknown> & Documento;
  for (const k of VACIAS) if (k in d) (d as Record<string, unknown>)[k] = [];
  d.moneda = moneda; d.hoja = hoja;
  if ("fecha" in d) d.fecha = hoy();
  if ("mes" in d) d.mes = mesPasado();
  return d;
}

const ELEGIBLES: Record<string, readonly unknown[]> = {
  hoja: ["carta", "a4"], miles: ["", ".", ","], impuesto: ["no", "suma", "incluido"], descuentoClase: ["porcentaje", "valor"], vence: ["7", "15", "30", "otra"], que: QUES, anuncios: ["sin", "con", "no"],
};
const esImagen = (x: unknown): x is Imagen => { const i = x as Imagen | null; return !!i && typeof i === "object" && typeof i.url === "string" && /^data:image\/(png|jpeg);base64,/.test(i.url) && i.w > 0 && i.h > 0; };
const IMAGENES = ["logo", "firma", "img"];
const FORMAS: Record<string, (x: string) => boolean> = { color: esColor, mes: (x) => /^\d{4}-(0[1-9]|1[0-2])$/.test(x), moneda: (x) => /^[A-Z]{3}$/.test(x) };
/** Lo guardado, con la forma de la muestra: lo que no cuadre queda como al empezar. Nunca lanza. */
export function sano<T>(m: T, x: unknown, clave = "", base: unknown = m): T {
  if (IMAGENES.includes(clave)) return (esImagen(x) ? { url: x.url, w: x.w, h: x.h } : null) as T;
  if (Array.isArray(m)) return (Array.isArray(x) ? x.slice(0, TOPES[clave] ?? 50).filter((e) => e && typeof e === "object").map((e) => sano(m[0], e)) : base) as T;
  if (m && typeof m === "object") { const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, b = (base ?? m) as Record<string, unknown>; return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, k === "id" ? nuevoId() : k in o ? sano(v, o[k], k, b[k]) : b[k]])) as T; }
  const e = clave === "que" && typeof m === "string" && !QUES.includes(m as never) ? null : ELEGIBLES[clave];
  return (typeof x === typeof m && (!e || e.includes(x)) && (!FORMAS[clave] || FORMAS[clave](x as string)) ? (typeof x === "string" ? x.slice(0, 3000) : x) : base) as T;
}

/** «COT-009» → «COT-010». Sin un número al final, se le pone. */
export const siguiente = (n: string) => { const m = n.match(/^([\s\S]*?)(\d+)(\D*)$/); return m ? m[1] + String(BigInt(m[2]) + B1).padStart(m[2].length, "0") + m[3] : n ? n + "-2" : ""; };
/** Otra cotización: quedan tus datos y cómo la haces; se van el cliente, los renglones y lo que era de ese trabajo. */
export function otra(a: Accion, d: Documento): Documento {
  const n = vacio(a, d.moneda, d.hoja);
  if (a === "cotizacion" || a === "orden") {
    const x = d as Negocio, y = n as Negocio;
    return { ...y, color: x.color, miles: x.miles, notas: x.notas, logo: x.logo, presupuesto: x.presupuesto, emisor: x.emisor, numero: siguiente(x.numero), impuesto: x.impuesto, impuestoNombre: x.impuestoNombre, tasa: x.tasa, vence: x.vence === "otra" ? "15" : x.vence, anticipo: x.anticipo, incluye: a === "orden" ? x.incluye : "", entrega: x.entrega, pago: x.pago, sinPrecios: x.sinPrecios, entregaLugar: x.entregaLugar, autoriza: x.autoriza, firma: x.firma };
  }
  if (a === "media-kit") return copia(d);
  const x = d as Informe, y = n as Informe;
  return { ...y, color: x.color, miles: x.miles, logo: x.logo, campana: x.campana, cliente: x.cliente, autor: x.autor, comparar: x.comparar, redes: x.redes.map((r) => ({ ...copia(REDMES), red: r.red })) };
}
/** Lo que se recuerda: textos, color y la imagen principal. Las demás fotos, no. */
export function paraGuardar(a: Accion, d: Documento): unknown {
  if (a === "cotizacion" || a === "orden") { const x = d as Negocio; return { ...(otra(a, d) as Negocio), numero: x.numero, firma: null, renglones: undefined, cliente: undefined, fecha: undefined }; }
  const sin = (l: { img: Imagen | null }[]) => l.map((e) => ({ ...e, img: null }));
  if (a === "media-kit") return { ...(d as Media), fotos: [] };
  const x = d as Informe; return { ...x, mejores: sin(x.mejores), capturas: [] };
}
