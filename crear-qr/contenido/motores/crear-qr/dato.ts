// contenido/motores/crear-qr/dato.ts — Lo que va adentro del código: de lo que la persona escribe al texto exacto que lee un celular.
import { fallar } from "../../../src/lib/kop/fallo";

export type Dato =
  | { tipo: "enlace"; url: string }
  | { tipo: "texto"; texto: string }
  | { tipo: "wifi"; red: string; clave: string; seguridad: "WPA" | "WEP" | "nopass"; oculta: boolean }
  | { tipo: "contacto"; nombre: string; telefono: string; correo: string }
  | { tipo: "whatsapp"; pais: string; numero: string; mensaje: string; /** Solo México: el enlace sin el 1 después del 52. */ sinUno?: boolean };
export type Aviso = "se_completo" | "espacio" | "clave_abierta" | "poco_contraste" | "al_reves" | "mucho" | "numero_raro" | "margen";
export interface Armado { texto: string; avisos: Aviso[]; /** El número como se lee: «+57 300 123 4567». */ numero?: string; pais?: string }

const CORREO = /^[^\s@/:,;]+@(?:[^\s@/:.,;]+\.)+[^\s@/:.,;]{2,}$/;
/** Un emoji partido (medio par) haría fallar encodeURIComponent. Sin mirar hacia atrás en la expresión: un iPhone de antes de iOS 16.4 no la entiende y no abriría nada. */
const entero = (s: string) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => (x.length > 1 ? x : ""));
/** Al copiar de un chat o de los contactos se pegan marcas que no se ven: en un enlace, una clave o un teléfono, lo dañan. */
const visible = (s: string) => entero(s).replace(/[\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, "");
const lineas = (s: string) => entero(s).replace(/\r\n?/g, "\n");
/** El formato del wifi usa \ ; , : y " para separar: en el nombre y en la clave van con \ adelante. */
const wifi = (s: string) => s.replace(/[\\;,:"]/g, "\\$&");
const tarjeta = (s: string) => s.trim().replace(/[\\;,]/g, "\\$&").replace(/\s*\n\s*/g, " ");
/** encodeURIComponent deja sueltos ! ' ( ) *: al pegar el enlace, algunas aplicaciones lo cortan ahí. */
const enUrl = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

function enlace(s: string): Armado {
  const u = visible(s).trim();
  if (!u) fallar("vacio");
  if (CORREO.test(u)) return { texto: "mailto:" + u, avisos: ["se_completo"] };
  if (/^(mailto|tel|sms|smsto|geo):\S/i.test(u)) return { texto: u.replace(/\s+/g, /^mailto/i.test(u) ? "%20" : ""), avisos: [] };
  // «htps://», «htttp://»: un https mal escrito, no otra aplicación. Y dos enlaces pegados no son uno.
  if ((/^[htps]+:\/\//i.test(u) && !/^https?:/i.test(u)) || /\s\S*:\/\//.test(u)) fallar("enlace_malo");
  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(u) && !/^(https?|javascript|data|file|blob):/i.test(u)) return { texto: u, avisos: [] };
  const con = /^https?:\/\//i.test(u), todo = con ? u : "https://" + u.replace(/^\/+/, "");
  let r: URL;
  try { r = new URL(todo); } catch (e) { return fallar("enlace_malo", e); }
  // El navegador acepta de más: «3001234567» lo vuelve una dirección de red y «@mi.negocio», una página. Aquí, no.
  const sitio = /^https?:\/\/(?:[^/?#]*@)?([^/?#:]*)/i.exec(todo)?.[1] ?? "";
  if (!/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(r.hostname) && !/^\d+(\.\d+){3}$/.test(sitio)) fallar("enlace_malo");
  if (!con && (/^[^/?#]*@/.test(u) || /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp|heic|mp[34])$/i.test(r.hostname))) fallar("enlace_malo");
  // Con tildes o espacios se guarda como lo entiende cualquier lector; si no, tal cual se escribió.
  return { texto: /^[\x21-\x7e]+$/.test(todo) ? todo : r.href, avisos: con ? [] : ["se_completo"] };
}

function red(d: Extract<Dato, { tipo: "wifi" }>): Armado {
  const nombre = entero(d.red), clave = visible(d.clave), libre = d.seguridad === "nopass";
  if (!nombre.trim()) fallar("vacio");
  if (new TextEncoder().encode(nombre).length > 32) fallar("red_larga");
  if (!libre && !clave) fallar("falta_clave");
  // Hasta 63; con 64 solo es válida la clave en hexadecimal.
  if (d.seguridad === "WPA" && (clave.length < 8 || new TextEncoder().encode(clave).length > 63) && !/^[\da-f]{64}$/i.test(clave)) fallar("clave_corta");
  return {
    texto: `WIFI:T:${d.seguridad};S:${wifi(nombre)};${libre ? "" : `P:${wifi(clave)};`}${d.oculta ? "H:true;" : ""};`,
    avisos: [...(nombre !== nombre.trim() || (!libre && clave !== clave.trim()) ? ["espacio" as const] : []), ...(libre ? [] : ["clave_abierta" as const])],
  };
}

function contacto(d: Extract<Dato, { tipo: "contacto" }>): Armado {
  const nombre = tarjeta(entero(d.nombre)), correo = visible(d.correo).trim(), escrito = visible(d.telefono).normalize("NFKC").replace(/[\u2010-\u2015\u2212]/g, "-").trim(), tel = escrito.replace(/[^\d+*#]/g, "").replace(/(?!^)\+/g, ""), cifras = tel.replace(/\D/g, "").length;
  if (!nombre && !correo && !escrito) fallar("vacio");
  if (!nombre) fallar("falta_nombre");
  if (!escrito && !correo) fallar("falta_dato");
  if (escrito && (/[^\d\s()+.*#-]/.test(escrito) || cifras < 3 || cifras > 20)) fallar("telefono_malo");
  if (correo && !CORREO.test(correo)) fallar("correo_malo");
  return { texto: ["BEGIN:VCARD", "VERSION:3.0", `N:;${nombre};;;`, `FN:${nombre}`, ...(tel ? [`TEL;TYPE=CELL:${tel}`] : []), ...(correo ? [`EMAIL:${tarjeta(correo)}`] : []), "END:VCARD"].join("\r\n"), avisos: [] };
}

export const cargarNumeros = () => import("./numeros");
async function whatsapp(d: Extract<Dato, { tipo: "whatsapp" }>): Promise<Armado> {
  if (!/\d/.test(d.numero)) fallar(d.numero.trim() ? "numero_malo" : "vacio");
  const n = (await cargarNumeros()).paraWhatsapp(d.numero, d.pais, d.sinUno) ?? fallar("numero_malo"), mensaje = lineas(d.mensaje).trim();
  return { texto: `https://wa.me/${n.digitos}${mensaje ? `?text=${enUrl(mensaje)}` : ""}`, avisos: n.seguro ? [] : ["numero_raro"], numero: n.visible, pais: n.pais };
}

/** El texto que va en el código. Lanza el código del error. */
export async function armarDato(d: Dato): Promise<Armado> {
  switch (d.tipo) {
    case "enlace": return enlace(d.url);
    case "texto": { const t = lineas(d.texto); return t.trim() ? { texto: t, avisos: [] } : fallar("vacio"); }
    case "wifi": return red(d);
    case "contacto": return contacto(d);
    case "whatsapp": return whatsapp(d);
  }
}
