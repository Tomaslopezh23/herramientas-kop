// contenido/motores/crear-qr/numeros.ts — El número como lo pide un enlace de WhatsApp: código de país y número, solo cifras.
//
// Las reglas son las de la ayuda oficial (faq.whatsapp.com/1294841057948784, leída el 2027-01-01): sin ceros de marcado; en Argentina,
// un 9 después del 54 y sin el 15; en México, un 1 después del 52. Muchas guías dicen que en México ya no va el 1: por eso la
// persona puede cambiarlo y probarlo (`sinUno`). Largos y ceros de cada país: libphonenumber, que ya usa el sitio.
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";

export interface Numero { digitos: string; visible: string; pais?: string; /** false: puede existir, pero no parece de ese país. */ seguro: boolean }

export function paraWhatsapp(escrito: string, pais: string, sinUno = false): Numero | null {
  // Un número pegado trae de todo: marcas invisibles, guiones largos, «+57 (300)…». Con letras no es un número.
  // Y quien ya tenía su enlace de WhatsApp lo pega entero.
  const limpio = escrito.normalize("NFKC").replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").trim().replace(/^tel:/i, "").replace(/^(?:https?:\/\/)?(?:wa\.me\/|(?:api|web)\.whatsapp\.com\/send\/?\?phone=)\+?(\d+)(?:[/?&#].*)?$/i, "+$1");
  if (/\p{L}/u.test(limpio)) return null;
  const cifras = limpio.replace(/[^\d+]/g, "").replace(/^00/, "+"), p0 = leer(cifras, pais);
  // México: 521 y diez cifras, o el 1, el 01, el 044 y el 045 de antes.
  const mx = (cifras.startsWith("+") ? /^\+521?(\d{10})$/ : pais === "MX" ? /^(?:52)?(?:044|045|01|1)?(\d{10})$/ : /^$/).exec(cifras)?.[1];
  // 52 o 521 y diez cifras sin el +, con otro país elegido.
  if (pais !== "MX" && /^521?\d{10}$/.test(cifras) && !p0?.isValid()) return paraWhatsapp("+" + cifras, pais, sinUno);
  const p = mx ? leer("+52" + mx, "MX") : p0;
  if (!p?.isValid()) {
    // Un cero de más al empezar, donde el país no lo usa; o el código de otro país escrito sin el + (desde 12 cifras: con menos puede ser un error de dedo).
    const q = [leer(cifras.replace(/^0+/, ""), pais), ...(p ? [leer(`+${p.countryCallingCode}${(p.nationalNumber as string).replace(/^0+/, "")}`, pais)] : []), ...(/^\d{12,15}$/.test(cifras) ? [leer("+" + cifras, pais)] : [])].find((x) => x?.isValid());
    if (q) return cierra(q, sinUno);
  }
  return cierra(p, sinUno);
}
function cierra(p: ReturnType<typeof leer>, sinUno: boolean): Numero | null {
  if (!p || !p.isPossible()) return null;
  const cod = p.countryCallingCode as string;
  let nac = p.nationalNumber as string, visible = p.formatInternational();
  if (cod === "54" && nac.length === 10) { nac = "9" + nac; visible = leer("+54" + nac, "AR")?.formatInternational() ?? `+54 ${nac}`; }
  if (cod === "52" && nac.length === 10 && !sinUno) { nac = "1" + nac; visible = visible.replace(/^\+52 /, "+52 1 "); }
  return { digitos: cod + nac, visible, pais: p.country, seguro: p.isValid() };
}
/** Con o sin +. Los ceros que sí van (Italia, Costa de Marfil) los deja. */
const leer = (s: string, pais: string) => parsePhoneNumberFromString(s, { defaultCountry: pais as CountryCode, extract: false });

/** Los países con su nombre en el idioma de la página, en orden. */
export function paises(lang: string): { id: string; nombre: string; codigo: string }[] {
  const n = new Intl.DisplayNames(lang, { type: "region", fallback: "none" });
  return getCountries().flatMap((id) => { const nombre = n.of(id); return nombre ? [{ id, nombre, codigo: getCountryCallingCode(id) }] : []; }).sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
}

// El país sale de la hora del dispositivo, sin preguntarle nada a nadie. La persona lo puede cambiar.
const HORA: Record<string, string> = {
  Bogota: "CO", Mexico_City: "MX", Monterrey: "MX", Tijuana: "MX", Cancun: "MX", Merida: "MX", Chihuahua: "MX", Ciudad_Juarez: "MX", Hermosillo: "MX", Mazatlan: "MX", Matamoros: "MX", Bahia_Banderas: "MX",
  Lima: "PE", Santiago: "CL", Punta_Arenas: "CL", Guayaquil: "EC", Caracas: "VE", La_Paz: "BO", Asuncion: "PY", Montevideo: "UY", Panama: "PA", Costa_Rica: "CR", Guatemala: "GT", El_Salvador: "SV", Tegucigalpa: "HN", Managua: "NI",
  Santo_Domingo: "DO", Puerto_Rico: "PR", Havana: "CU", Sao_Paulo: "BR", Fortaleza: "BR", Recife: "BR", Bahia: "BR", Manaus: "BR", Madrid: "ES", Canary: "ES", London: "GB", Buenos_Aires: "AR", New_York: "US", Chicago: "US", Denver: "US", Los_Angeles: "US", Phoenix: "US",
};
export function paisDe(lang: string): string {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "", region = (navigator.language ?? "").match(/-([A-Z]{2})\b/)?.[1];
  const p = /^America\/Argentina\//.test(zona) ? "AR" : HORA[zona.split("/").at(-1) ?? ""] ?? region;
  return p && (getCountries() as string[]).includes(p) ? p : lang.startsWith("es") ? "CO" : "US";
}
