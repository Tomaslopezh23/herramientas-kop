// contenido/motores/tarjeta-de-evento/paises.ts — Los países, sus ciudades con hora propia y la hora buena para todos.
//
// El nombre del país lo pone Intl.DisplayNames en el idioma de la página; el de la ciudad, ./textos.ts («ciudades», por su clave).
import { alla, conoce, instantes } from "./fechas";

/** Un lugar: el país y, si allá hay varias horas, la clave de la ciudad. */
export interface Lugar { p: string; c: string }
/** Hasta cuántos países de quienes lo van a ver. */
export const MAX_PAISES = 12;

const UNA = "AD:Europe/Andorra AE:Asia/Dubai AF:Asia/Kabul AG:America/Antigua AI:America/Anguilla AL:Europe/Tirane AM:Asia/Yerevan AO:Africa/Luanda AR:America/Argentina/Buenos_Aires AS:Pacific/Pago_Pago AT:Europe/Vienna AW:America/Aruba AX:Europe/Mariehamn AZ:Asia/Baku BA:Europe/Sarajevo BB:America/Barbados BD:Asia/Dhaka BE:Europe/Brussels BF:Africa/Ouagadougou BG:Europe/Sofia BH:Asia/Bahrain BI:Africa/Bujumbura BJ:Africa/Porto-Novo BL:America/St_Barthelemy BM:Atlantic/Bermuda BN:Asia/Brunei BO:America/La_Paz BQ:America/Kralendijk BS:America/Nassau BT:Asia/Thimphu BW:Africa/Gaborone BY:Europe/Minsk BZ:America/Belize CF:Africa/Bangui CG:Africa/Brazzaville CH:Europe/Zurich CI:Africa/Abidjan CK:Pacific/Rarotonga CM:Africa/Douala CN:Asia/Shanghai CO:America/Bogota CR:America/Costa_Rica CU:America/Havana CV:Atlantic/Cape_Verde CW:America/Curacao CY:Asia/Nicosia CZ:Europe/Prague DE:Europe/Berlin DJ:Africa/Djibouti DK:Europe/Copenhagen DM:America/Dominica DO:America/Santo_Domingo DZ:Africa/Algiers EE:Europe/Tallinn EG:Africa/Cairo EH:Africa/El_Aaiun ER:Africa/Asmera ET:Africa/Addis_Ababa FI:Europe/Helsinki FJ:Pacific/Fiji FK:Atlantic/Stanley FO:Atlantic/Faeroe FR:Europe/Paris GA:Africa/Libreville GB:Europe/London GD:America/Grenada GE:Asia/Tbilisi GF:America/Cayenne GG:Europe/Guernsey GH:Africa/Accra GI:Europe/Gibraltar GM:Africa/Banjul GN:Africa/Conakry GP:America/Guadeloupe GQ:Africa/Malabo GR:Europe/Athens GT:America/Guatemala GU:Pacific/Guam GW:Africa/Bissau GY:America/Guyana HK:Asia/Hong_Kong HN:America/Tegucigalpa HR:Europe/Zagreb HT:America/Port-au-Prince HU:Europe/Budapest IE:Europe/Dublin IL:Asia/Jerusalem IM:Europe/Isle_of_Man IN:Asia/Calcutta IQ:Asia/Baghdad IR:Asia/Tehran IS:Atlantic/Reykjavik IT:Europe/Rome JE:Europe/Jersey JM:America/Jamaica JO:Asia/Amman JP:Asia/Tokyo KE:Africa/Nairobi KG:Asia/Bishkek KH:Asia/Phnom_Penh KM:Indian/Comoro KN:America/St_Kitts KP:Asia/Pyongyang KR:Asia/Seoul KW:Asia/Kuwait KY:America/Cayman KZ:Asia/Almaty LA:Asia/Vientiane LB:Asia/Beirut LC:America/St_Lucia LI:Europe/Vaduz LK:Asia/Colombo LR:Africa/Monrovia LS:Africa/Maseru LT:Europe/Vilnius LU:Europe/Luxembourg LV:Europe/Riga LY:Africa/Tripoli MA:Africa/Casablanca MC:Europe/Monaco MD:Europe/Chisinau ME:Europe/Podgorica MF:America/Marigot MG:Indian/Antananarivo MH:Pacific/Majuro MK:Europe/Skopje ML:Africa/Bamako MM:Asia/Rangoon MO:Asia/Macau MP:Pacific/Saipan MQ:America/Martinique MR:Africa/Nouakchott MS:America/Montserrat MT:Europe/Malta MU:Indian/Mauritius MV:Indian/Maldives MW:Africa/Blantyre MY:Asia/Kuala_Lumpur MZ:Africa/Maputo NA:Africa/Windhoek NC:Pacific/Noumea NE:Africa/Niamey NG:Africa/Lagos NI:America/Managua NL:Europe/Amsterdam NO:Europe/Oslo NP:Asia/Katmandu NR:Pacific/Nauru NU:Pacific/Niue OM:Asia/Muscat PA:America/Panama PE:America/Lima PH:Asia/Manila PK:Asia/Karachi PL:Europe/Warsaw PM:America/Miquelon PR:America/Puerto_Rico PS:Asia/Gaza PW:Pacific/Palau PY:America/Asuncion QA:Asia/Qatar RE:Indian/Reunion RO:Europe/Bucharest RS:Europe/Belgrade RW:Africa/Kigali SA:Asia/Riyadh SB:Pacific/Guadalcanal SC:Indian/Mahe SD:Africa/Khartoum SE:Europe/Stockholm SG:Asia/Singapore SH:Atlantic/St_Helena SI:Europe/Ljubljana SK:Europe/Bratislava SL:Africa/Freetown SM:Europe/San_Marino SN:Africa/Dakar SO:Africa/Mogadishu SR:America/Paramaribo SS:Africa/Juba ST:Africa/Sao_Tome SV:America/El_Salvador SX:America/Lower_Princes SY:Asia/Damascus SZ:Africa/Mbabane TC:America/Grand_Turk TD:Africa/Ndjamena TG:Africa/Lome TH:Asia/Bangkok TJ:Asia/Dushanbe TL:Asia/Dili TM:Asia/Ashgabat TN:Africa/Tunis TO:Pacific/Tongatapu TR:Europe/Istanbul TT:America/Port_of_Spain TV:Pacific/Funafuti TW:Asia/Taipei TZ:Africa/Dar_es_Salaam UA:Europe/Kiev UG:Africa/Kampala UY:America/Montevideo UZ:Asia/Tashkent VA:Europe/Vatican VC:America/St_Vincent VE:America/Caracas VG:America/Tortola VI:America/St_Thomas VN:Asia/Saigon VU:Pacific/Efate WS:Pacific/Apia XK:Europe/Belgrade YE:Asia/Aden YT:Indian/Mayotte ZA:Africa/Johannesburg ZM:Africa/Lusaka ZW:Africa/Harare";
/** Donde hay varias horas se escoge la ciudad. La primera es la que más gente tiene en cuenta. */
const VARIAS: Record<string, string> = {
  US: "nueva_york:America/New_York miami:America/New_York chicago:America/Chicago houston:America/Chicago denver:America/Denver phoenix:America/Phoenix los_angeles:America/Los_Angeles anchorage:America/Anchorage honolulu:Pacific/Honolulu",
  MX: "ciudad_de_mexico:America/Mexico_City guadalajara:America/Mexico_City monterrey:America/Monterrey cancun:America/Cancun chihuahua:America/Chihuahua ciudad_juarez:America/Ciudad_Juarez hermosillo:America/Hermosillo mazatlan:America/Mazatlan tijuana:America/Tijuana matamoros:America/Matamoros",
  ES: "madrid:Europe/Madrid canarias:Atlantic/Canary", CL: "santiago:America/Santiago punta_arenas:America/Punta_Arenas isla_de_pascua:Pacific/Easter", EC: "quito:America/Guayaquil galapagos:Pacific/Galapagos",
  BR: "sao_paulo:America/Sao_Paulo fortaleza:America/Fortaleza manaos:America/Manaus cuiaba:America/Cuiaba rio_branco:America/Rio_Branco noronha:America/Noronha",
  CA: "toronto:America/Toronto halifax:America/Halifax st_johns:America/St_Johns winnipeg:America/Winnipeg regina:America/Regina calgary:America/Edmonton vancouver:America/Vancouver",
  AU: "sidney:Australia/Sydney melbourne:Australia/Melbourne brisbane:Australia/Brisbane adelaida:Australia/Adelaide darwin:Australia/Darwin perth:Australia/Perth hobart:Australia/Hobart",
  RU: "moscu:Europe/Moscow kaliningrado:Europe/Kaliningrad samara:Europe/Samara ekaterimburgo:Asia/Yekaterinburg omsk:Asia/Omsk novosibirsk:Asia/Novosibirsk irkutsk:Asia/Irkutsk yakutsk:Asia/Yakutsk vladivostok:Asia/Vladivostok magadan:Asia/Magadan kamchatka:Asia/Kamchatka",
  PT: "lisboa:Europe/Lisbon madeira:Atlantic/Madeira azores:Atlantic/Azores", ID: "yakarta:Asia/Jakarta bali:Asia/Makassar jayapura:Asia/Jayapura", NZ: "auckland:Pacific/Auckland chatham:Pacific/Chatham",
  MN: "ulan_bator:Asia/Ulaanbaatar hovd:Asia/Hovd", CD: "kinsasa:Africa/Kinshasa lubumbashi:Africa/Lubumbashi", PG: "port_moresby:Pacific/Port_Moresby bougainville:Pacific/Bougainville",
  GL: "nuuk:America/Godthab qaanaaq:America/Thule danmarkshavn:America/Danmarkshavn", PF: "tahiti:Pacific/Tahiti marquesas:Pacific/Marquesas gambier:Pacific/Gambier", FM: "pohnpei:Pacific/Ponape chuuk:Pacific/Truk", KI: "tarawa:Pacific/Tarawa kiritimati:Pacific/Kiritimati",
};
const partir = (s: string) => s.split(" ").map((x) => { const i = x.indexOf(":"); return [x.slice(0, i), x.slice(i + 1)] as const; });
const UNAS = new Map(partir(UNA)), MUCHAS = new Map(Object.entries(VARIAS).map(([p, s]) => [p, new Map(partir(s))]));

export const ciudadesDe = (p: string): string[] => [...(MUCHAS.get(p) ?? [])].filter(([, z]) => conoce(z)).map(([c]) => c);
export const lugarDe = (p: string): Lugar => ({ p, c: ciudadesDe(p)[0] ?? "" });
export const zonaDe = (l: Lugar): string | undefined => (MUCHAS.get(l.p)?.get(l.c) ?? UNAS.get(l.p));
export const esPais = (p: string) => UNAS.has(p) || MUCHAS.has(p);

const nombres = new Map<string, Intl.DisplayNames>();
export function nombrePais(p: string, lang: string): string {
  let n = nombres.get(lang);
  if (!n) nombres.set(lang, (n = new Intl.DisplayNames([lang], { type: "region" })));
  return n.of(p) ?? p;
}
/** Todos, en el orden del alfabeto de la página. */
export function paises(lang: string): { p: string; nombre: string }[] {
  const o = new Intl.Collator(lang);
  return [...UNAS.keys(), ...MUCHAS.keys()].filter((p) => MUCHAS.has(p) || conoce(UNAS.get(p)!)).map((p) => ({ p, nombre: nombrePais(p, lang) })).sort((a, b) => o.compare(a.nombre, b.nombre));
}
const CERCA: Record<string, string> = { es: "CO MX AR ES US PE CL EC VE GT DO CR", en: "US GB CA AU IN IE NZ ZA PH NG DE MX", pt: "BR PT US AO MZ ES GB FR JP" };
/** Los que se ofrecen con un toque. */
export const sugeridos = (lang: string) => (CERCA[lang.split("-")[0]] ?? "US GB DE FR ES IT BR IN JP AU CA MX").split(" ");

/** ¿Esa hora de allá está entre las horas en que la gente está despierta? */
const despierto = (hora: string, desde: number, hasta: number) => { const m = +hora.slice(0, 2) * 60 + +hora.slice(3); return m >= desde * 60 && m <= hasta * 60; };
export interface HoraBuena { hora: string; /** Índices de los lugares que quedan por fuera. */ fuera: number[] }
/** Las horas en punto de ese día (en la hora de quien lo hace) que dejan por fuera a menos gente; ojalá, a nadie. */
export function horasBuenas(fecha: string, origen: Lugar, destinos: Lugar[], desde: number, hasta: number): HoraBuena[] {
  const z = zonaDe(origen)!, l = [origen, ...destinos].map((x) => zonaDe(x)!), r: HoraBuena[] = [];
  for (let i = 0; i < 24; i++) {
    const hora = `${String(i).padStart(2, "0")}:00`, [t] = instantes(z, fecha, hora);
    if (t !== undefined) r.push({ hora, fuera: l.flatMap((q, k) => (despierto(alla(q, t).hora, desde, hasta) ? [] : [k])) });
  }
  const menos = Math.min(...r.map((x) => x.fuera.length));
  return r.filter((x) => x.fuera.length === menos);
}
