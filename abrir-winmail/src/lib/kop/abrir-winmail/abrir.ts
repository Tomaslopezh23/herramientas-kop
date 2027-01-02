// src/lib/kop/abrir-winmail/abrir.ts — hk10 · Un winmail.dat (TNEF, de Outlook) → el mensaje y sus archivos.
// El formato: [MS-OXTNEF] para el sobre, [MS-OXRTFCP] para el RTF comprimido. Lanza Fallo con su código.

import { apuntar } from "../rastro";
import { fallar } from "../fallo";

export interface Adjunto { nombre: string; blob: Blob; /** Un logo de la firma del correo. */ oculto: boolean; /** Un programa: se confirma antes de guardarlo. */ peligroso: boolean }
export interface Mensaje { asunto?: string; de?: string; texto?: string; html?: string; rtf?: Uint8Array | null; /** El archivo llegó incompleto. */ cortado?: boolean }
interface Crudo { nombre?: string; datos?: Uint8Array; mime?: string; oculto?: boolean }

const decir = (q: Uint8Array, e: string) => { let t: string; try { t = new TextDecoder(e).decode(q); } catch (e_) { apuntar(e_); t = new TextDecoder("windows-1252").decode(q); } return t.replace(/\0+$/, ""); };
const PELIGROSOS = /\.(exe|js|jse|vbs|vbe|wsf|scr|bat|cmd|com|pif|lnk|msi|jar|hta|ps1|reg|cpl)$/i;

export async function abrirWinmail(f: Blob): Promise<{ archivos: Adjunto[]; mensaje: Mensaje }> {
  if (!f.size) fallar("vacio");
  const u = new Uint8Array(await f.arrayBuffer()), v = new DataView(u.buffer);
  if (u.length < 6 || v.getUint32(0, true) !== 0x223e9f78) fallar("no_es_winmail");
  const A: Crudo[] = [], M: Mensaje = {};
  let p = 6, cp = "windows-1252", act: Crudo | null = null;
  while (p + 9 <= u.length) {
    const id = v.getUint32(p + 1, true), n = v.getUint32(p + 5, true), d = u.subarray(p + 9, p + 9 + n);
    if (p + 9 + n > u.length + 2) { if (!A.length && !M.asunto) fallar("danado"); M.cortado = true; break; }
    p += 9 + n + 2;
    if (id === 0x00069007 && d.length >= 4) { const c = new DataView(d.buffer, d.byteOffset).getUint32(0, true); cp = c === 65001 ? "utf-8" : ({ 932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5" } as Record<number, string>)[c] ?? `windows-${c}`; }
    else if (id === 0x00018004) M.asunto = decir(d, cp);
    else if (id === 0x0002800c) M.texto = decir(d, cp);
    else if (id === 0x00069003) {
      const q = mapi(d, cp), t = (k: number) => (typeof q[k] === "string" ? (q[k] as string) : undefined), h = q[0x1013];
      M.asunto ??= t(0x37);
      M.de = t(0x0c1a);
      if (t(0x1000)) M.texto = t(0x1000);
      if (h) M.html = typeof h === "string" ? h : h instanceof Uint8Array ? decir(h, cp) : undefined;
      if (q[0x1009] instanceof Uint8Array) M.rtf = rtf(q[0x1009] as Uint8Array);
    } else if (id === 0x00069002) A.push((act = {}));
    else if (act && id === 0x00018010) act.nombre = decir(d, cp);
    else if (act && id === 0x0006800f) act.datos = d;
    else if (act && id === 0x00069005) {
      const q = mapi(d, cp), t = (k: number) => (typeof q[k] === "string" && q[k] ? (q[k] as string) : undefined);
      act.nombre = t(0x3707) ?? t(0x3001) ?? t(0x3704) ?? act.nombre;
      act.mime = t(0x370e);
      act.oculto = !!q[0x3712] && !!M.html;
      if (q[0x3701] instanceof Uint8Array && !act.datos?.length) act.datos = q[0x3701] as Uint8Array;
    }
  }
  const visto: Record<string, number> = {};
  const archivos = A.filter((x) => x.datos?.length).map((x, i): Adjunto => {
    // Solo el nombre, sin carpetas ni lo que un sistema no deja escribir.
    // eslint-disable-next-line no-control-regex
    let n = (x.nombre || `archivo-${i + 1}`).split(/[\\/]/).pop()!.replace(/[\x00-\x1f:*?"<>|\u202a-\u202e\u2066-\u2069]/g, "_").replace(/[. ]+$/, "") || `archivo-${i + 1}`;
    const k = n.toLowerCase();
    if (visto[k]) n = n.replace(/(\.[^.]+)?$/, `-${++visto[k]}$1`); else visto[k] = 1;
    return { nombre: n, blob: new Blob([x.datos!.slice() as BlobPart], { type: "application/octet-stream" }), oculto: !!x.oculto, peligroso: PELIGROSOS.test(n) };
  });
  if (!archivos.length && !M.texto?.trim() && !M.html?.trim() && !M.rtf?.length) fallar("sin_contenido");
  return { archivos, mensaje: M };
}

/** Las propiedades MAPI de un bloque: número → valor. Lo que no se entiende corta la lectura, con lo que ya se leyó. */
function mapi(d: Uint8Array, cp: string): Record<number, unknown> {
  const v = new DataView(d.buffer, d.byteOffset, d.length), r: Record<number, unknown> = {}, FIJOS: Record<number, number> = { 2: 4, 3: 4, 4: 4, 0x0a: 4, 0x0b: 4, 5: 8, 6: 8, 7: 8, 0x14: 8, 0x40: 8, 0x48: 16 };
  let p = 0;
  const u32 = () => { const n = v.getUint32(p, true); p += 4; return n; };
  try {
    const n = u32();
    for (let i = 0; i < n; i++) {
      const w = u32(), t = w & 0xffff, id = w >>> 16;
      if (id >= 0x8000) { p += 16; if (u32() === 0) p += 4; else { const l = u32(); p += (l + 3) & ~3; } } // con nombre propio
      const b = t & 0xfff, varia = [0x1e, 0x1f, 0x102, 0x0d].includes(b), k = t & 0x1000 || varia ? u32() : 1;
      let val: unknown;
      for (let j = 0; j < k; j++) {
        if (varia) {
          const l = u32(), q = d.subarray(p, p + l);
          p += (l + 3) & ~3;
          val ??= b === 0x1f ? decir(q, "utf-16le") : b === 0x1e ? decir(q, cp) : b === 0x0d ? q.subarray(16) : q;
        } else {
          const s = FIJOS[b];
          if (!s) return r;
          val ??= s === 4 ? v.getUint32(p, true) : null;
          p += s;
        }
      }
      r[id] = val;
    }
  } catch (e_) { apuntar(e_); /* hasta donde se pudo */ }
  return r;
}

/** El RTF comprimido de Outlook (LZFu). */
function rtf(d: Uint8Array): Uint8Array | null {
  if (d.length < 16) return null;
  const v = new DataView(d.buffer, d.byteOffset, d.length), crudo = v.getUint32(4, true), marca = v.getUint32(8, true);
  if (marca === 0x414c454d) return d.slice(16, 16 + crudo);
  if (marca !== 0x75465a4c || crudo > 5e7) return null;
  const pre = "{\\rtf1\\ansi\\mac\\deff0\\deftab720{\\fonttbl;}{\\f0\\fnil \\froman \\fswiss \\fmodern \\fscript \\fdecor MS Sans SerifSymbolArialTimes New RomanCourier{\\colortbl\\red0\\green0\\blue0\r\n\\par \\pard\\plain\\f0\\fs20\\b\\i\\u\\tab\\tx";
  const D = new Uint8Array(4096), R = new Uint8Array(crudo);
  for (let i = 0; i < pre.length; i++) D[i] = pre.charCodeAt(i);
  let w = pre.length, o = 0, p = 16;
  while (p < d.length && o < crudo) {
    const c = d[p++];
    for (let i = 0; i < 8 && o < crudo && p < d.length; i++) {
      if (!(c & (1 << i))) { R[o++] = D[w] = d[p++]; w = (w + 1) & 4095; continue; }
      const q = (d[p] << 8) | d[p + 1], a = q >> 4, l = (q & 15) + 2;
      p += 2;
      if (a === w) return R.slice(0, o);
      for (let k = 0; k < l && o < crudo; k++) { const x = D[(a + k) & 4095]; R[o++] = x; D[w] = x; w = (w + 1) & 4095; }
    }
  }
  return R.slice(0, o);
}

/** El mensaje como texto, para mostrarlo sin ejecutar nada: del HTML solo se toman las letras. */
export function mensajeEnTexto(m: Mensaje): string {
  if (m.texto?.trim()) return m.texto.replace(/\r\n?/g, "\n").trim();
  if (!m.html) return "";
  // DOMParser no corre los programas ni baja las imágenes de lo que lee.
  const d = new DOMParser().parseFromString(m.html.replace(/<(br|\/p|\/div|\/tr|\/li|\/h\d)\b[^>]*>/gi, "$&\n"), "text/html");
  d.querySelectorAll("script,style,title,head").forEach((x) => x.remove());
  return (d.body?.textContent ?? "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
