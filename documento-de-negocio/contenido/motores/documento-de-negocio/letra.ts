// contenido/motores/documento-de-negocio/letra.ts — Lo que la letra del PDF (Roboto, la que trae pdfmake) sabe dibujar, y los colores.
//
// Nunca sale un cuadrito vacío: lo que no está en esta lista se le dice a la persona, con su lugar, antes de guardar. La prueba compara
// la lista con el archivo de la letra.
const RANGOS = "20-7e,a0-17f,18f,192,1a0-1a1,1af-1b0,1f0,1fa-1ff,218-21b,237,259,2bc,2c6-2c7,2c9,2d8-2dd,2f3,300-301,303,309,30f,323,384-38a,38c,38e-3a1,3a3-3ce,3d1-3d2,3d6,400-486,488-513,1e00-1e01,1e3e-1e3f,1e80-1e85,1e9e,1ea0-1ef9,2010-2011,2013-2015,2017-201e,2020-2022,2025-2027,2030,2032-2033,2039-203a,203c,2044,2070,2074-208e,20a3-20a4,20a6-20ac,20b1,20b9-20ba,20bc-20bd,2105,2113,2116,2122,2126,212e,215b-215e,2202,2206,220f,2211-2212,221a,221e,222b,2248,2260,2264-2265,25a0,25ca-25cb,25cf"
  .split(",").map((r) => r.split("-").map((x) => parseInt(x, 16))).map(([a, b = a]) => [a, b]);
export const dibuja = (cp: number) => { let a = 0, z = RANGOS.length - 1; while (a <= z) { const m = (a + z) >> 1; if (cp < RANGOS[m][0]) z = m - 1; else if (cp > RANGOS[m][1]) a = m + 1; else return true; } return false; };

/** El texto como va al PDF: sin lo que no se ve ni espacios raros, y con sus tildes en una sola letra. */
export const limpio = (s: string) => s.normalize("NFC").replace(/\r\n?|[\u2028\u2029\v\f]/g, "\n").replace(/[\t\u2000-\u200a\u202f\u205f\u3000]/g, " ").replace(/[\u0000-\u0009\u000e-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff]/g, "")
  .replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
/** Lo que no se puede dibujar, sin repetir. Un emoji de varias piezas es uno solo. */
export function noDibuja(s: string): string[] {
  const t = s.normalize("NFC"), Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter, piezas = Seg ? [...new Seg(undefined, { granularity: "grapheme" }).segment(t)].map((x) => x.segment) : [...t];
  return [...new Set(piezas.filter((p) => [...limpio(p)].some((c) => c !== "\n" && !dibuja(c.codePointAt(0)!))))];
}
/** El mismo texto sin eso. */
export function sinEso(s: string): string { let t = s.normalize("NFC"); for (const x of noDibuja(t)) t = t.split(x).join(""); return t.replace(/ {2,}/g, " ").trim(); }

// ───────── Colores ─────────
const canal = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), hex = (l: number[]) => "#" + l.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
const luz = (c: string) => { const [r, g, b] = rgb(c).map(canal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const esColor = (c: string) => /^#[0-9a-f]{6}$/i.test(c);
/** El texto que se lee encima de ese color. */
export const encima = (c: string) => (contraste(c, "#ffffff") >= 4.5 ? "#ffffff" : "#1a1a1a");
/** El mismo color, oscurecido lo que haga falta para leerse sobre el papel. */
export function legible(c: string): string { let x = rgb(c); for (let i = 0; i < 40 && contraste(hex(x), "#ffffff") < 4.5; i++) x = x.map((v) => v * 0.93); return hex(x); }
/** Una versión muy clara, para fondos. */
export const claro = (c: string, cuanto = 0.9) => hex(rgb(c).map((v) => v + (255 - v) * cuanto));
/** Un enlace que se puede tocar: solo http, https, mailto o tel. Null si no lo es. */
export function enlace(s: string): { va: string; dice: string } | null {
  const t = limpio(s); if (!t || /\s/.test(t)) return null;
  const conEsquema = /^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^/?#]*\.[^/?#]*:\d/.test(t), e = conEsquema ? t : /^[^@/]+@[^@/]+\.[^@/]+$/.test(t) ? "mailto:" + t : "https://" + t;
  try {
    const u = new URL(e);
    if (!["http:", "https:", "mailto:", "tel:"].includes(u.protocol)) return null;
    if (/^http/.test(u.protocol) && (!/^[^.]+(\.[^.]+)+$/.test(u.hostname) || /^[\d.]+$/.test(u.hostname) || u.username)) return null;
    if (u.protocol === "mailto:" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(decodeURIComponent(u.pathname))) return null;
    if (u.protocol === "tel:" && !/^\+?[\d().-]{5,25}$/.test(u.pathname)) return null;
    return { va: u.href, dice: t.replace(/^(https?:\/\/|mailto:|tel:)/i, "").replace(/\/$/, "") };
  } catch { return null; }
}
