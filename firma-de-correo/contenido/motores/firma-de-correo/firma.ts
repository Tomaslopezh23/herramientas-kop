// contenido/motores/firma-de-correo/firma.ts — De lo que la persona escribe a su firma: el HTML que se copia y el mismo contenido en texto solo.
//
// Los correos quitan las hojas de estilo y las clases: una tabla de una celda, con el estilo en cada elemento. Sin imágenes, fondos ni letras de internet.
// Todo es inmediato (sin esperas): Safari solo deja copiar si se hace en el mismo toque.

export type TipoEnlace = "instagram" | "linkedin" | "whatsapp" | "otro";
export interface Enlace { tipo: TipoEnlace; valor: string; /** Solo «otro»: la palabra que se ve. */ nombre: string }
export type Diseno = "linea" | "sencilla";
export interface Datos {
  nombre: string; cargo: string; empresa: string; telefono: string; correo: string; web: string; direccion: string; frase: string;
  enlaces: Enlace[]; diseno: Diseno; color: string;
}
export const TEXTOS_DE = ["nombre", "cargo", "empresa", "telefono", "correo", "web", "direccion", "frase"] as const;
export const VACIA: Datos = {
  nombre: "", cargo: "", empresa: "", telefono: "", correo: "", web: "", direccion: "", frase: "",
  enlaces: [{ tipo: "instagram", valor: "", nombre: "" }, { tipo: "linkedin", valor: "", nombre: "" }, { tipo: "whatsapp", valor: "", nombre: "" }], diseno: "linea", color: "#1e3a8a",
};
export type QueAvisa = "correo_malo" | "web_mala" | "telefono_sin_enlace" | "sin_pais" | "enlace_malo" | "otro_sitio" | "color_claro";
/** `campo`: el de Datos, o enlace0, enlace1… */
export interface Aviso { campo: string; que: QueAvisa }
export interface Firma { html: string; texto: string; avisos: Aviso[]; /** A dónde va la página web, si se completó. */ web: string | null; /** Las direcciones, en orden. */ van: string[] }

/** Gmail admite 10.000 caracteres contando la imagen: la firma se queda en la mitad. */
export const TOPE = 5000;
/** Menos contraste que esto sobre blanco cuesta leerlo. */
export const CONTRASTE = 3;

const CORREO = /^[^\s@/:,;<>()"]+@(?:[^\s@/:.,;<>()"]+\.)+[^\s@/:.,;<>()"]{2,}$/;
/** Sin medios emojis, controles ni marcas que voltean el texto; los espacios seguidos, en uno, como los pinta un correo. */
export const limpio = (s: string) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (x) => (x.length > 1 ? x : "")).replace(/[\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "").replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, " ").trim();
export const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const esRtl = (s: string) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(s);

/** Los números arábigos y los de ancho completo, como los entiende un teléfono. */
const cifras = (s: string) => s.normalize("NFKC").replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) & 15));
/** El número para llamar: solo cifras y el + inicial. Lo que viene después (una extensión, otro número, «24/7») no entra. Null si no se entiende. */
export function numeroDe(escrito: string): { mas: boolean; n: string } | null {
  const s = cifras(limpio(escrito)).replace(/\b24\s*(?:[/x]\s*7|h(?:oras|ours|rs?)?)\b.*$/i, "").trim();
  if (/^[*#]|^(?:e?xt|interno|anexo)/i.test(s)) return null;
  const desde = s.replace(/^[^\d+(]*/, ""), parte = /^\(?\s*\+?[\d\s().\-\u2010-\u2015\u2212]*/.exec(desde)![0], resto = desde.slice(parte.length);
  // «1-800-FLORES»: las letras son parte del número.
  if (/^\p{L}/u.test(resto) && /[\d.\-\u2010-\u2015]$/.test(parte) && !/^(x|e?xt|int|an)/i.test(resto)) return null;
  const mas = /^\(?\s*\+/.test(parte), cuenta = (x: string) => (mas ? x.replace(/\(0\)/g, "") : x).replace(/\D/g, "");
  // «555 1234 - 555 9876» son dos números: vale el primero.
  const trozos = parte.split(/\s+[-\u2010-\u2015]\s+/).map(cuenta), n = trozos.length > 1 && trozos.every((x) => x.length >= 7) ? trozos[0] : cuenta(parte);
  if (n.length < 7 && /^[^\p{L}\d]*\d/u.test(resto)) return null; // «300,123,4567»: no es el 300
  return n.length < 3 || n.length > 15 ? null : { mas, n };
}

/** Una página, completa y solo https o http. Null si no lo es. */
export function paginaDe(escrito: string): string | null {
  const s = limpio(escrito), con = /^https?:\/\//i.test(s), todo = con ? s : "https://" + s.replace(/^\/+/, "");
  if (!s || /\s\S*:\/\//.test(s)) return null;
  let u: URL;
  try { u = new URL(todo); } catch { return null; } // no es una dirección: se le avisa a la persona, no es un fallo
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !/^(?:[a-z\d_](?:[a-z\d_-]*[a-z\d_])?\.)+[a-z][a-z\d-]*[a-z\d]\.?$/i.test(u.hostname)) return null;
  return /^[\x21-\x7e]+$/.test(todo) ? todo : u.href;
}

const SITIOS: [RegExp, string][] = [[/instagram\.com|instagr\.am/, "Instagram"], [/linkedin\.com|lnkd\.in/, "LinkedIn"], [/wa\.me|whatsapp\.com|wa\.link/, "WhatsApp"], [/facebook\.com|fb\.com/, "Facebook"], [/tiktok\.com/, "TikTok"], [/youtube\.com|youtu\.be/, "YouTube"], [/x\.com|twitter\.com/, "X"], [/github\.com/, "GitHub"], [/behance\.net/, "Behance"], [/t\.me/, "Telegram"]];
const deSitio = (u: string) => { const h = new URL(u).hostname.replace(/^www\./, ""); return SITIOS.find(([r]) => new RegExp(`^(?:[a-z-]+\\.)*(?:${r.source})$`).test(h))?.[1] ?? h; };
const NOMBRE = { instagram: "Instagram", linkedin: "LinkedIn", whatsapp: "WhatsApp" } as const;

/** Direcciones de la red que no son de nadie: la portada, un perfil sin decir cuál o lo que cada quien ve en su propia cuenta. */
const DE_NADIE = { instagram: /^\/(?:p|reels?|stories|explore)?$|^\/(?:accounts|direct)(?:\/|$)/i, linkedin: /^\/(?:in|company|school|feed|mynetwork|messaging|notifications)?$|^\/in\/me$/i, whatsapp: /^\/$/ } as const;

/** Un enlace listo: su palabra y a dónde va. */
export function enlaceDe({ tipo, valor, nombre }: Enlace): { ve: string; va: string; que?: QueAvisa } | null {
  const s = limpio(valor);
  if (tipo === "instagram") {
    const u = /^@?([\w.]{1,30})$/.exec(s)?.[1];
    // «www.tiktok.com» es un sitio, no un usuario.
    if (u && (s[0] === "@" || !(/^www\./i.test(u) || SITIOS.some(([r]) => new RegExp(`^(?:[a-z-]+\\.)*(?:${r.source})$`, "i").test(u))))) return { ve: NOMBRE.instagram, va: "https://www.instagram.com/" + u };
  }
  if (tipo === "linkedin") {
    const u = /^(?:@|\/?(in|company|school)\/)?([\p{L}\p{N}_-]+)\/?$/u.exec(s);
    if (u) return { ve: NOMBRE.linkedin, va: `https://www.linkedin.com/${u[1] ?? "in"}/${encodeURIComponent(u[2])}` };
  }
  if (tipo === "whatsapp") {
    // También dentro de un enlace: «wa.me/+57 300 123 4567» no abre si no queda en solo cifras.
    const [, suyo, sigue = ""] = /^(?:https?:\/\/)?(?:www\.)?wa\.me\/(\+?[\d\s().-]+|(?:\+|%2b|%20|[\d().-])+)\/?(\?.*)?$/i.exec(s) ?? [];
    if (suyo || !/\.(me|com|link)\b/i.test(s)) {
      const t = numeroDe(suyo ? decodeURIComponent(suyo) : s), n = t?.n.replace(/^00/, "") ?? "", va = n.length < 7 ? null : paginaDe("https://wa.me/" + n + sigue);
      if (!t || !va) return null;
      return { ve: NOMBRE.whatsapp, va, ...((t.mas || t.n.startsWith("00") || n.length > 11) && n[0] !== "0" ? {} : { que: "sin_pais" as const }) };
    }
  }
  let va = paginaDe(s);
  if (!va) return null;
  const sitio = deSitio(va);
  if (tipo === "otro") return { ve: limpio(nombre) || sitio, va };
  const u = new URL(va);
  if (sitio !== NOMBRE[tipo]) return { ve: sitio, va, que: "otro_sitio" };
  if (!u.search || tipo !== "whatsapp") { if (DE_NADIE[tipo].test(u.pathname.replace(/(.)\/+$/, "$1"))) return null; }
  // Lo que Instagram y LinkedIn suman al compartir un perfil no hace falta para abrirlo.
  if (tipo !== "whatsapp") va = u.origin + u.pathname;
  return { ve: NOMBRE[tipo], va };
}

/** Contraste de un color contra el blanco del correo, de 1 a 21. */
export function contrasteBlanco(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(color.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}
export const estaVacia = (d: Datos) => TEXTOS_DE.every((k) => !limpio(d[k])) && d.enlaces.every((e) => !limpio(e.valor));

interface Trozo { ve: string; va?: string; /** En el texto solo, si no es lo mismo que se ve. */ solo?: string; /** Se lee de izquierda a derecha siempre. */ ltr?: boolean }

export function hacer(d: Datos): Firma {
  const c = Object.fromEntries(TEXTOS_DE.map((k) => [k, limpio(d[k])])) as Record<(typeof TEXTOS_DE)[number], string>, avisos: Aviso[] = [];
  const color = /^#[\da-f]{6}$/i.test(d.color) ? d.color : VACIA.color, rtl = esRtl(c.nombre || c.cargo || c.empresa || c.frase);
  if (contrasteBlanco(color) < CONTRASTE) avisos.push({ campo: "color", que: "color_claro" });

  const tel = numeroDe(c.telefono), correoBien = CORREO.test(c.correo), web = paginaDe(c.web);
  if (c.telefono && !tel) avisos.push({ campo: "telefono", que: "telefono_sin_enlace" });
  if (c.correo && !correoBien) avisos.push({ campo: "correo", que: "correo_malo" });
  if (c.web && !web) avisos.push({ campo: "web", que: "web_mala" });
  const contacto: Trozo[] = [
    { ve: c.telefono, va: tel ? `tel:${tel.mas ? "+" : ""}${tel.n}` : undefined, ltr: true },
    { ve: c.correo, va: correoBien ? "mailto:" + encodeURI(c.correo).replace(/[?&#]/g, encodeURIComponent) : undefined, ltr: true },
    { ve: c.web, va: web ?? undefined, ltr: true },
  ].filter((x) => x.ve);
  const enlaces: Trozo[] = [];
  d.enlaces.forEach((e, i) => {
    if (!limpio(e.valor)) return;
    const r = enlaceDe(e), que = r ? r.que : "enlace_malo";
    if (que) avisos.push({ campo: "enlace" + i, que });
    if (r) enlaces.push({ ve: r.ve, va: r.va, solo: `${r.ve}: ${r.va}` });
  });

  const van: string[] = [], lineas: string[] = [], divs: string[] = [];
  const linea = (trozos: Trozo[], estilo: { px?: number; tinta?: string; negrita?: boolean; aire?: number } = {}) => {
    const hay = trozos.filter((x) => x.ve);
    if (!hay.length) return;
    const { px = 13, tinta = "#333333", negrita, aire = 0 } = estilo;
    const pinta = (x: Trozo) => {
      const dir = rtl && x.ltr ? ' dir="ltr"' : "";
      if (!x.va) return dir ? `<span${dir}>${escapar(x.ve)}</span>` : escapar(x.ve);
      van.push(x.va);
      return `<a href="${escapar(x.va)}"${dir} style="color:${color};text-decoration:none">${escapar(x.ve)}</a>`;
    };
    divs.push(`<div style="margin:0;padding:${aire}px 0 0;font-family:Arial,sans-serif;font-size:${px}px;line-height:${Math.round(px * 1.45)}px;color:${tinta}${negrita ? ";font-weight:bold" : ""}">${hay.map(pinta).join(" · ")}</div>`);
    // En texto solo, cada enlace en su renglón: la dirección es larga.
    if (hay.some((x) => x.solo)) lineas.push(...hay.map((x) => x.solo ?? x.ve)); else lineas.push(hay.map((x) => x.ve).join(" · "));
  };
  linea([{ ve: c.nombre }], { px: 16, tinta: color, negrita: true });
  linea([{ ve: c.cargo }, { ve: c.empresa }]);
  if (d.diseno === "linea") contacto.forEach((x, i) => linea([x], { aire: i ? 0 : 6 })); else linea(contacto, { aire: 4 });
  linea([{ ve: c.direccion }], { tinta: "#555555" });
  linea(enlaces, { aire: 6 });
  linea([{ ve: c.frase }], { px: 12, tinta: "#555555", aire: 6 });

  const lado = rtl ? "right" : "left", celda = d.diseno === "linea" ? `border-${lado}:3px solid ${color};padding:2px ${rtl ? "12px 2px 0" : "0 2px 12px"}` : "padding:0";
  const html = `<table${rtl ? ' dir="rtl"' : ""} cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;max-width:520px"><tbody><tr><td style="${celda};text-align:${lado};vertical-align:top;word-break:break-word">${divs.join("")}</td></tr></tbody></table>`;
  return { html, texto: lineas.join("\n"), avisos, web: web && web !== c.web ? web : null, van };
}

const DEJA: Record<string, string[]> = { TABLE: ["dir", "cellpadding", "cellspacing", "border", "style"], TBODY: [], TR: [], TD: ["style"], DIV: ["style"], SPAN: ["dir"], A: ["href", "dir", "style"] };
/** Vuelve a leer el HTML que se copia: todo lo escrito está, cada enlace va a donde debe y no hay nada que un correo quite. */
export function estaBien(html: string, texto: string, d: Datos): boolean {
  const b = new DOMParser().parseFromString(html, "text/html").body, todos = [...b.querySelectorAll("*")], dice = [...b.querySelectorAll("div")].map((x) => x.textContent ?? "");
  if (html.length > TOPE || !todos.length || todos.some((e) => !DEJA[e.tagName] || [...e.attributes].some((a) => !DEJA[e.tagName].includes(a.name) || /url\(|expression/i.test(a.name === "style" ? a.value : "")))) return false;
  const a = [...b.querySelectorAll("a")], tras = (ve: string) => a.filter((x) => x.textContent === ve).map((x) => x.getAttribute("href") ?? "");
  if (a.some((x) => !/^(https?:\/\/|mailto:|tel:\+?\d+$)/i.test(x.getAttribute("href") ?? ""))) return false;
  if (TEXTOS_DE.some((k) => { const v = limpio(d[k]); return v && !(dice.some((x) => x.includes(v)) && texto.includes(v)); })) return false;
  const tel = numeroDe(d.telefono), web = paginaDe(d.web);
  if (limpio(d.telefono) && tel && !tras(limpio(d.telefono)).includes(`tel:${tel.mas ? "+" : ""}${tel.n}`)) return false;
  if (web && !tras(limpio(d.web)).includes(web)) return false;
  if (d.enlaces.some((e) => { const r = limpio(e.valor) ? enlaceDe(e) : null; return r && !(tras(r.ve).includes(r.va) && texto.includes(r.va)); })) return false;
  return dice.every((x) => x.trim());
}
