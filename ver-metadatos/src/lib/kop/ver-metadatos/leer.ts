// src/lib/kop/ver-metadatos/leer.ts — hk6 · El lector de «Ver metadatos». Lee y no cambia nada.
//
// Devuelve códigos y valores: el texto lo pone la página. No es el motor de limpiar (src/lib/limpiador/nucleo.js): aquel
// dice qué clase de datos hay («EXIF»); este, cuáles (el autor, el lugar, la fecha).
// De la IA dice solo lo que el archivo declara, y C2PA no es lo mismo que IA: un título como «Curso de ChatGPT» no es
// una marca, y unas credenciales de cámara tampoco.
// Sin dependencias propias: exifr, pdf-lib y jszip llegan en `libs`, cada una solo si su formato la necesita.

import { apuntar } from "../rastro";
import { asc, be16, be32, buscar, cajas, detectar, hija, latin, le32, limpio, sinVideo, utf8, type Tipo } from "./bytes";
import { exifDeHeif } from "../heic/exif";
import { leerC2PA, unirApp11, type Manifiesto } from "./c2pa";

export type Grupo = "quien" | "donde" | "cuando" | "con_que" | "otros";
export const GRUPOS: Grupo[] = ["quien", "donde", "cuando", "con_que", "otros"];
/** «imagen»: el documento no dice nada de sí mismo, pero trae adentro una imagen con marcas de IA. */
export type EstadoIa = "generada" | "editada" | "mencion" | "imagen" | "credenciales" | "ninguna";
export interface Dato { grupo: Grupo; codigo: string; valor: string }
export interface Leido { tipo: Tipo; ia: { estado: EstadoIa; pruebas: { codigo: string; valor?: string }[] }; datos: Dato[] }
export type CodigoLeer = "danado" | "zip" | "no_compatible" | "office_viejo" | "pdf_contrasena" | "pdf_ilegible" | "carga";
export interface Libs { exifr?: any; PDFLib?: any; JSZip?: any }

export const fallo = (codigo: CodigoLeer): Error & { codigo: CodigoLeer } => Object.assign(new Error(codigo), { codigo });

/** Todas las fechas salen como 2026-12-20T09:30, sin hora si no la trae o si viene en UTC (para la persona sería otra). */
const fecha = (d: unknown): string => {
  const s = String(d ?? "").trim(), m = /^(\d{4})[:-](\d\d)[:-](\d\d)(?:[T ](\d\d:\d\d))?/.exec(s);
  return m && m[1] !== "0000" && m[2] !== "00" && m[3] !== "00" ? `${m[1]}-${m[2]}-${m[3]}${m[4] && !/Z$/.test(s) ? "T" + m[4] : ""}` : "";
};
/** Lo que el archivo DECLARA (IPTC DigitalSourceType). Sin mirar atrás en la expresión: Safari viejo no la entiende. */
const FUENTE = /[A-Za-z]*(?:[Tt]rainedAlgorithmicMedia|compositeSynthetic)/g;
const NOMBRAN_IA: [string, RegExp][] = [
  ["chatgpt", /ChatGPT|OpenAI|DALL.?E|\bSora\b/i], ["gemini", /\bGemini\b|Made with Google AI|Edited with Google AI|Magic Editor/i], ["firefly", /Firefly|Generative (Fill|Expand)/i],
  ["midjourney", /Midjourney/i], ["stable_diffusion", /Stable Diffusion|ComfyUI|Automatic1111|Negative prompt:/i], ["galaxy_ai", /Galaxy AI|Generative Edit/i],
  ["meta_ai", /Imagined with AI|Meta AI/i], ["copilot", /Copilot|Microsoft Designer|Bing Image Creator/i],
];

/** La que pone Copilot en docMetadata/docMark.xml desde nov-2026: dice que participó, no cuánto. */
const MARCA_COPILOT = "c2f089d2-d641-48cb-ae63-2130e4736fe2";

/** Un autor que es una IA y no una persona: Copilot firma así los Word que descarga desde el chat («M365 Copilot»). */
const AUTOR_IA = /^(?:(?:Microsoft|M365|Microsoft 365)\s+Copilot|Copilot|ChatGPT|OpenAI|(?:Google\s+)?Gemini)$/i;

/** Lo que se va juntando de un archivo. */
class Hallazgos {
  datos: Dato[] = [];
  fuentes: string[] = [];
  texto = "";
  credenciales: Manifiesto[] | null = null;
  imagenesIa = 0;
  private vistos = new Set<string>();
  private sueltas = 0;

  poner(grupo: Grupo, codigo: string, valor: unknown): void {
    const v = grupo === "cuando" && codigo !== "minutos_editando" ? fecha(valor) : limpio(valor);
    if (!v || this.vistos.has(codigo + v)) return;
    this.vistos.add(codigo + v);
    this.datos.push({ grupo, codigo, valor: v });
  }
  /** Un campo que no conocemos: sale en «Además» con su propio nombre, para que no se pierda. */
  suelto(nombre: string, valor: unknown): void {
    if (Array.isArray(valor)) valor = valor.every((x) => typeof x !== "object") ? valor.join(", ") : "";
    if (typeof valor === "object" && valor !== null) return;
    const v = limpio(valor);
    if (v && this.sueltas++ < 40) this.poner("otros", "propiedad", `${limpio(nombre)}: ${v}`);
  }
  tiene(codigo: string): boolean { return this.datos.some((d) => d.codigo === codigo); }
  mirar(t: unknown): void { for (const m of String(t ?? "").matchAll(FUENTE)) this.fuentes.push(m[0]); }
  /** Nombres de IA, solo en los campos que dicen CON QUÉ se hizo el archivo. */
  programa(...t: unknown[]): void { for (const x of t) if (x) this.texto += "\n" + x; }

  cerrar(tipo: Tipo): Leido {
    const cred = this.credenciales;
    if (cred?.length) {
      const m = cred[cred.length - 1];
      for (const x of cred) { this.fuentes.push(...x.fuentes); this.programa(x.generador, x.programa); }
      this.poner("con_que", "c2pa_programa", m.programa || m.generador);
      this.poner("cuando", "c2pa_fecha", m.fecha);
      if (cred.some((x) => x.acciones.some((a) => a.startsWith("c2pa.watermarked")))) this.poner("otros", "c2pa_marca_agua", "si");
    }
    const pruebas: Leido["ia"]["pruebas"] = [];
    let estado: EstadoIa = this.imagenesIa ? "imagen" : cred ? "credenciales" : "ninguna";
    if (this.imagenesIa) this.poner("otros", "imagenes_con_ia", this.imagenesIa);
    for (const [c, re] of NOMBRAN_IA) { const m = re.exec(this.texto); if (m) { pruebas.push({ codigo: `nombra_${c}`, valor: m[0] }); estado = "mencion"; } }
    if (this.fuentes.some((f) => f === "compositeWithTrainedAlgorithmicMedia" || f === "compositeSynthetic")) { pruebas.unshift({ codigo: "declara_editada" }); estado = "editada"; }
    if (this.fuentes.includes("trainedAlgorithmicMedia")) { pruebas.unshift({ codigo: "declara_generada" }); estado = "generada"; }
    if (cred) pruebas.push({ codigo: "c2pa" });
    return { tipo, ia: { estado, pruebas }, datos: this.datos };
  }
}

const c2paDe = (b: Uint8Array | null): Manifiesto[] | null => { if (!b) return null; try { return leerC2PA(b) ?? []; } catch (e_) { apuntar(e_); return []; } };

// ── XMP: va en texto dentro del archivo ─────────────────────────────────────
const ESCAPES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const sinEscapes = (t: string): string => t.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, n) => (n ? ESCAPES[n] ?? m : (() => { try { return String.fromCodePoint(d ? +d : parseInt(h, 16)); } catch (e_) { apuntar(e_); return ""; } })()));
/** Los prefijos que son la maquinaria del XMP, medidas técnicas o ajustes de revelado: no dicen nada de la persona. */
const XMP_TECNICO = /^(xmlns|rdf|x|xml|stRef|stEvt|stVer|stDim|stFnt|xmpMM|xmpG|xmpTPg|xmpDM|crs|tiff|exif|exifEX|aux|crd|HDRGainMap|hdrgm|hdr_metadata|apdi|GContainer|Container|Item|GCamera|GImage|GDepth|GPano|pdfaid|pdfaExtension|pdfaSchema|pdfaProperty|pdfuaid|dcterms|xmpNote|illustrator|xmpidq|plus|Iptc4xmpExt|c2pa|pdf)$/;
const XMP_VISTOS = new Set(["dc:creator", "dc:title", "dc:format", "dc:description", "dc:rights", "dc:subject", "dc:date", "dc:language", "xmp:CreatorTool", "xmp:CreateDate", "xmp:ModifyDate", "xmp:MetadataDate", "xmp:Rating", "xmp:Label", "photoshop:Credit", "photoshop:DateCreated", "photoshop:City", "photoshop:Country", "photoshop:State", "photoshop:ColorMode", "photoshop:ICCProfile", "photoshop:LegacyIPTCDigest", "photoshop:SidecarForExtension", "photoshop:AuthorsPosition"]);
function deXmp(x: string, h: Hallazgos): void {
  h.mirar(x);
  const v = (k: string): string => {
    const m = new RegExp(`\\s${k}\\s*=\\s*(?:"([^"]+)"|'([^']+)')`).exec(x) ?? new RegExp(`<${k}\\b[^>]*>\\s*(?:<rdf:(?:Seq|Bag|Alt)>\\s*<rdf:li[^>]*>)?([^<]+)<`).exec(x);
    return m ? sinEscapes(m[1] ?? m[2] ?? "") : "";
  };
  const lista = (k: string): string => { const m = new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`).exec(x); return m ? [...m[1].matchAll(/<rdf:li[^>]*>([^<]+)</g)].map((q) => sinEscapes(q[1])).join(", ") : ""; };
  h.poner("quien", "autor", lista("dc:creator") || v("dc:creator"));
  h.poner("quien", "derechos", v("dc:rights"));
  h.poner("donde", "lugar", [v("photoshop:City"), v("photoshop:State"), v("photoshop:Country")].filter(Boolean).join(", "));
  h.poner("con_que", "programa", v("xmp:CreatorTool"));
  h.poner("con_que", "convertido_con", v("pdf:Producer"));
  h.programa(v("xmp:CreatorTool"), v("photoshop:Credit"), v("pdf:Producer"), ...[...x.matchAll(/softwareAgent="([^"]+)"/g)].map((m) => m[1]), ...[...x.matchAll(/<stEvt:softwareAgent>([^<]+)</g)].map((m) => m[1]));
  if (!h.tiene("creado")) h.poner("cuando", "creado", v("xmp:CreateDate"));
  if (!h.tiene("modificado") && !h.tiene("modificada")) h.poner("cuando", "modificado", v("xmp:ModifyDate"));
  h.poner("otros", "titulo", v("dc:title"));
  h.poner("otros", "descripcion", v("dc:description"));
  h.poner("otros", "palabras", lista("dc:subject") || v("pdf:Keywords"));
  const pasos = (x.match(/stEvt:action/g) ?? []).length;
  if (pasos) h.poner("otros", "historial", x.includes("<stEvt:action>") ? (x.match(/<stEvt:action>/g) ?? []).length : pasos);
  const otros = (nombre: string, valor: string) => { const p = nombre.split(":")[0]; if (!XMP_TECNICO.test(p) && !XMP_VISTOS.has(nombre)) h.suelto(nombre, sinEscapes(valor)); };
  for (const m of x.matchAll(/\s([A-Za-z][\w-]*:[\w-]+)\s*=\s*"([^"]*)"/g)) otros(m[1], m[2]);
  for (const m of x.matchAll(/<([A-Za-z][\w-]*:[\w-]+)>([^<]+)<\/\1>/g)) otros(m[1], m[2]);
}
function xmps(b: Uint8Array, h: Hallazgos): void {
  for (let i = buscar(b, "<x:xmpmeta"), n = 0; i >= 0 && n < 20; i = buscar(b, "<x:xmpmeta", i + 10), n++) {
    const f = buscar(b, "</x:xmpmeta>", i);
    if (f < 0) break;
    deXmp(utf8(b.subarray(i, f + 12)), h);
  }
}

// ── EXIF e IPTC ─────────────────────────────────────────────────────────────
const TECNICO = /^(Orientation|\w*IFD(Pointer)?|[XY]?Resolution(Unit)?|[XY]Resolution|FocalPlane\w*|YCbCr\w*|ColorSpace|\w*Version|ComponentsConfiguration|CompressedBitsPerPixel|(Exif)?Image(Width|Height|Length)|Interop\w*|SubSec\w*|Compression|Strip\w*|Tile\w*|Photometric\w*|SamplesPerPixel|SampleFormat|PlanarConfiguration|BitsPerSample|Thumbnail\w*|JPEG\w*|PrintIM\w*|Padding|OffsetSchema|OffsetTime|OffsetTimeDigitized|DateTimeDigitized|CreateDate|RowsPerStrip|Predictor|ExtraSamples|WhitePoint|PrimaryChromaticities|ReferenceBlackWhite|TransferFunction|DocumentName2|Rating\w*|ApplicationNotes|IPTC|ICC\w*|Photoshop\w*|ExifIFD|GPS\w*|InteropIFD|makerNote|MakerNote|userComment)$/;
const AJUSTES = /^(ExposureTime|FNumber|ISO\w*|SensitivityType|RecommendedExposureIndex|StandardOutputSensitivity|FocalLength\w*|Exposure\w*|ShutterSpeedValue|ApertureValue|BrightnessValue|MaxApertureValue|MeteringMode|LightSource|Flash\w*|Subject(Area|Distance|DistanceRange|Location)|SensingMethod|SceneType|SceneCaptureType|CustomRendered|WhiteBalance|DigitalZoomRatio|GainControl|Contrast|Saturation|Sharpness|LensInfo|LensMake|CompositeImage\w*|FileSource|CFAPattern|SpatialFrequencyResponse|DeviceSettingDescription)$/;
/** Los textos de Windows (XPAuthor…) van en UTF-16. */
const xp = (v: unknown): string => (v instanceof Uint8Array ? new TextDecoder("utf-16le").decode(v) : Array.isArray(v) ? new TextDecoder("utf-16le").decode(new Uint8Array(v as number[])) : String(v ?? ""));
/** El comentario de EXIF empieza con ocho bytes que dicen su alfabeto. */
const comentario = (v: unknown): string => {
  if (!(v instanceof Uint8Array)) return typeof v === "string" ? v.replace(/^(ASCII|UNICODE)\0*/, "") : "";
  const cuerpo = v.subarray(8);
  return asc(v, 0, 7) === "UNICODE" ? new TextDecoder(cuerpo[0] === 0 ? "utf-16be" : "utf-16le").decode(cuerpo) : latin(asc(v, 0, 5) === "ASCII" || !v[0] ? cuerpo : v);
};
const OPCIONES_EXIF = { tiff: true, ifd0: true, exif: true, gps: true, xmp: false, iptc: true, icc: false, jfif: false, ihdr: false, makerNote: true, userComment: true, mergeOutput: false, translateValues: false, reviveValues: false, sanitize: false };
const num = (v: unknown): number => (Array.isArray(v) ? Number(v[0]) : Number(v));

async function deExif(b: Uint8Array, h: Hallazgos, exifr: any): Promise<void> {
  let x: any = null;
  try { x = await exifr.parse(b, OPCIONES_EXIF); } catch (e_) { apuntar(e_); /* sin EXIF que se pueda leer */ }
  const i0 = x?.ifd0 ?? {}, ex = x?.exif ?? {}, ip = x?.iptc ?? {};
  const marca = limpio(i0.Make), modelo = limpio(i0.Model);
  h.poner("quien", "autor", limpio(i0.Artist) || xp(i0.XPAuthor) || ip.Byline);
  h.poner("quien", "dueno", ex.CameraOwnerName ?? ex.OwnerName);
  h.poner("quien", "derechos", i0.Copyright || ip.CopyrightNotice);
  h.poner("quien", "serie", ex.SerialNumber ?? ex.BodySerialNumber);
  h.poner("quien", "serie_lente", ex.LensSerialNumber);
  let g: any = null;
  try { g = await exifr.gps(b); } catch (e_) { apuntar(e_); /* sin ubicación */ }
  if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude) && (g.latitude || g.longitude)) h.poner("donde", "gps", `${g.latitude.toFixed(5)}, ${g.longitude.toFixed(5)}`);
  h.poner("donde", "lugar", [ip.City, ip.State, ip.Country].filter(Boolean).join(", "));
  h.poner("cuando", "tomada", ex.DateTimeOriginal);
  h.poner("cuando", "modificada", i0.ModifyDate);
  h.poner("con_que", "camara", modelo.startsWith(marca) ? modelo : [marca, modelo].filter(Boolean).join(" "));
  h.poner("con_que", "lente", ex.LensModel);
  h.poner("con_que", "programa", i0.Software);
  if (limpio(i0.HostComputer) !== modelo) h.poner("con_que", "equipo", i0.HostComputer);
  h.poner("otros", "titulo", xp(i0.XPTitle) || ip.ObjectName || ip.Headline);
  h.poner("otros", "asunto", xp(i0.XPSubject));
  h.poner("otros", "descripcion", i0.ImageDescription || ip.Caption);
  h.poner("otros", "palabras", xp(i0.XPKeywords) || [].concat(ip.Keywords ?? []).join(", "));
  const nota = comentario(ex.UserComment ?? x?.userComment);
  h.poner("otros", "comentario", nota || xp(i0.XPComment));
  const t = num(ex.ExposureTime);
  h.poner("otros", "ajustes", [
    num(ex.FNumber) > 0 && `f/${+num(ex.FNumber).toFixed(1)}`, t > 0 && (t < 0.3 ? `1/${Math.round(1 / t)} s` : `${+t.toFixed(1)} s`),
    num(ex.ISO ?? ex.ISOSpeedRatings) > 0 && `ISO ${num(ex.ISO ?? ex.ISOSpeedRatings)}`, num(ex.FocalLength) > 0 && `${+num(ex.FocalLength).toFixed(1)} mm`,
  ].filter(Boolean).join(" · "));
  if (ex.MakerNote ?? ex.makerNote ?? x?.makerNote) h.poner("otros", "bloque_marca", "si");
  for (const [k, v] of Object.entries({ ...i0, ...ex })) if (!TECNICO.test(k) && !AJUSTES.test(k) && !EXIF_VISTOS.has(k) && !/^\d+$/.test(k)) h.suelto(k, v);
  for (const [k, v] of Object.entries(ip)) if (!IPTC_VISTOS.has(k) && !/^\d+$/.test(k)) h.suelto(k, v);
  h.mirar(JSON.stringify([i0.ImageDescription, ip.Credit, ip.Source]));
  h.programa(i0.Software, ip.Credit, ip.Source, nota);
}
const EXIF_VISTOS = new Set(["Make", "Model", "Artist", "XPAuthor", "CameraOwnerName", "OwnerName", "Copyright", "SerialNumber", "BodySerialNumber", "LensSerialNumber", "DateTimeOriginal", "ModifyDate", "LensModel", "Software", "HostComputer", "XPTitle", "XPSubject", "XPKeywords", "XPComment", "ImageDescription", "UserComment"]);
const IPTC_VISTOS = new Set(["Byline", "CopyrightNotice", "City", "State", "Country", "ObjectName", "Headline", "Caption", "Keywords", "ApplicationRecordVersion", "EnvelopeRecordVersion", "CodedCharacterSet"]);

// ── Las cabeceras de cada formato de imagen ─────────────────────────────────
const CON_QUE = /^(software|parameters|prompt|workflow|source|comment|usercomment)$/i;
function incrustado(clave: string, valor: string, h: Hallazgos): void {
  h.mirar(valor);
  if (CON_QUE.test(clave)) h.programa((/^(prompt|workflow)$/i.test(clave) ? "ComfyUI " : "") + valor);
  h.poner("otros", "texto_incrustado", `${clave}: ${valor}`);
}
async function inflar(d: Uint8Array): Promise<string> {
  try { return utf8(new Uint8Array(await new Response(new Blob([d as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer())); } catch (e_) { apuntar(e_); return ""; }
}
async function cabeceras(b: Uint8Array, tipo: Tipo, h: Hallazgos): Promise<Uint8Array | null> {
  let exif: Uint8Array | null = null, c2pa: Uint8Array | null = null;
  if (tipo === "jpg") {
    const app11: Uint8Array[] = [];
    let imagen = false; // llegó a la imagen: la cabecera está entera
    for (let o = 2; o + 4 < b.length && b[o] === 0xff;) {
      const m = b[o + 1];
      if (m === 0xff) { o++; continue; }
      if (m === 0xda) { imagen = true; break; }
      const n = be16(b, o + 2), d = b.subarray(o + 4, o + 2 + n);
      if (n < 2) throw fallo("danado");
      if (m === 0xeb) app11.push(d);
      if (m === 0xfe) incrustado("Comment", utf8(d), h);
      o += 2 + n;
    }
    if (!imagen) throw fallo("danado");
    c2pa = unirApp11(app11);
  } else if (tipo === "png") {
    if (asc(b, 12, 4) !== "IHDR" || buscar(b, "IDAT") < 0) throw fallo("danado");
    for (let o = 8; o + 12 <= b.length;) {
      const n = be32(b, o), t = asc(b, o + 4, 4), d = b.subarray(o + 8, o + 8 + n), i = d.indexOf(0);
      if (t === "caBX") c2pa = d;
      if (/^(tEXt|iTXt|zTXt)$/.test(t) && i > 0) {
        const k = latin(d.subarray(0, i));
        if (t === "tEXt") incrustado(k, latin(d.subarray(i + 1)), h);
        else if (t === "zTXt") incrustado(k, await inflar(d.subarray(i + 2)), h);
        else {
          let q = i + 3;
          for (let z = 0; z < 2; z++) q = d.indexOf(0, q) + 1;
          const v = d[i + 1] ? await inflar(d.subarray(q)) : utf8(d.subarray(q));
          if (k !== "XML:com.adobe.xmp") incrustado(k, v, h);
          else if (d[i + 1]) deXmp(v, h); // comprimido: buscarlo en los bytes no lo encuentra
        }
      }
      if (t === "IEND") break;
      o += 12 + n;
    }
  } else if (tipo === "webp") {
    for (let o = 12; o + 8 <= b.length;) {
      const n = le32(b, o + 4), t = asc(b, o, 4), d = b.subarray(o + 8, o + 8 + n);
      if (t === "C2PA") c2pa = d;
      if (t === "EXIF") exif = asc(d, 0, 4) === "Exif" ? d.subarray(6) : d;
      o += 8 + n + (n & 1);
    }
  } else if (tipo === "gif") {
    let o = 13 + (b[10] & 128 ? 3 * 2 ** ((b[10] & 7) + 1) : 0);
    const bloques = () => { const p: number[] = []; while (b[o]) { const n = b[o]; for (let i = 1; i <= n; i++) p.push(b[o + i]); o += n + 1; } o++; return new Uint8Array(p); };
    while (o < b.length && b[o] !== 0x3b) {
      if (b[o] === 0x21) { const t = b[o + 1]; o += 2; const d = bloques(); if (t === 0xfe) incrustado("Comment", utf8(d), h); }
      else if (b[o] === 0x2c) { o += 10 + (b[o + 9] & 128 ? 3 * 2 ** ((b[o + 9] & 7) + 1) : 0) + 1; bloques(); }
      else break;
    }
  } else {
    // El EXIF de una HEIC o AVIF, con el lector que ya usa HEIC a JPG: exifr supone dónde empieza y a veces falla.
    if (tipo !== "video") exif = await exifDeHeif(new Blob([b as BlobPart])).catch(() => null);
    for (const c of cajas(b)) if (c.t === "uuid" && be32(c.d, 0) === 0xd8fec3d6) { const i = buscar(c.d.subarray(0, 400), "jumb"); if (i > 4) c2pa = c.d.subarray(i - 4); }
  }
  h.credenciales = c2paDe(c2pa);
  return exif;
}

// ── Video ───────────────────────────────────────────────────────────────────
/** Lo que sale de las llaves de Apple (com.apple.quicktime.…), de las de iTunes (©too) y de las de Android. */
const DE_VIDEO: Record<string, [Grupo, string]> = {
  artist: ["quien", "autor"], author: ["quien", "autor"], "©ART": ["quien", "autor"], "©aut": ["quien", "autor"], copyright: ["quien", "derechos"], "©cpy": ["quien", "derechos"], cprt: ["quien", "derechos"],
  creationdate: ["cuando", "creado"], "©day": ["cuando", "creado"], software: ["con_que", "programa"], "©swr": ["con_que", "programa"], "©too": ["con_que", "programa"], encoder: ["con_que", "programa"],
  title: ["otros", "titulo"], "©nam": ["otros", "titulo"], comment: ["otros", "comentario"], "©cmt": ["otros", "comentario"], description: ["otros", "descripcion"], desc: ["otros", "descripcion"], keywords: ["otros", "palabras"],
};
function deVideo(b: Uint8Array, h: Hallazgos): void {
  const moov = hija(b, "moov");
  if (!moov) throw fallo("danado");
  let marca = "", modelo = "";
  const uno = (llave: string, valor: string) => {
    const v = limpio(valor);
    if (!v) return;
    h.mirar(v);
    if (/^(make|©mak)$/.test(llave)) { marca ||= v; return; }
    if (/^(model|©mod)$/.test(llave)) { modelo ||= v; return; }
    if (/location\.ISO6709$|^©xyz$/.test(llave)) { const m = /([+-]\d{1,3}(?:\.\d+)?)([+-]\d{1,3}(?:\.\d+)?)/.exec(v); if (m && (+m[1] || +m[2])) h.poner("donde", "gps", `${Number(m[1]).toFixed(5)}, ${Number(m[2]).toFixed(5)}`); return; }
    const k = DE_VIDEO[llave];
    if (k?.[1] === "programa") h.programa(v);
    if (k) h.poner(k[0], k[1], v); else h.suelto(llave, v);
  };
  const metas = (d: Uint8Array | null) => {
    if (!d) return;
    const cs = cajas(d, asc(d, 4, 4) === "hdlr" ? 0 : 4), llaves: string[] = [];
    const keys = cs.find((c) => c.t === "keys")?.d, ilst = cs.find((c) => c.t === "ilst")?.d;
    if (keys) for (const c of cajas(keys, 8)) llaves.push(utf8(c.d).replace(/^com\.(apple\.quicktime|android)\./, ""));
    if (ilst) for (let o = 0; o + 8 <= ilst.length;) {
      const n = be32(ilst, o);
      if (n < 8 || o + n > ilst.length) break;
      const dato = hija(ilst.subarray(o + 8, o + n), "data"), nombre = llaves.length ? llaves[be32(ilst, o + 4) - 1] : asc(ilst, o + 4, 4);
      // El tipo 1 es texto; los demás (números, portadas) no dicen nada que se pueda leer.
      if (dato && nombre && (be32(dato, 0) & 0xffffff) === 1) uno(nombre, utf8(dato.subarray(8)));
      o += n;
    }
  };
  metas(hija(moov, "meta"));
  const udta = hija(moov, "udta");
  if (udta) {
    metas(hija(udta, "meta"));
    for (const c of cajas(udta)) if (c.t[0] === "©" && c.d.length > 4) uno(c.t, utf8(c.d.subarray(4, 4 + be16(c.d, 0))));
  }
  h.poner("con_que", "camara", modelo.startsWith(marca) ? modelo : `${marca} ${modelo}`);
  const mvhd = hija(moov, "mvhd");
  if (mvhd && !h.tiene("creado")) { const s = mvhd[0] === 1 ? be32(mvhd, 4) * 4294967296 + be32(mvhd, 8) : be32(mvhd, 4); if (s > 2082844800 && s < 6e9) h.poner("cuando", "creado", new Date((s - 2082844800) * 1000).toISOString()); }
}

/** ¿Esta imagen, metida en un documento, trae marcas de IA? Una rota no frena al documento. */
async function imagenConIa(b: Uint8Array): Promise<boolean> {
  try {
    const tipo = detectar(b.subarray(0, 1024));
    if (!/^(jpg|png|webp|gif)$/.test(tipo)) return false;
    const h = new Hallazgos();
    await cabeceras(b, tipo, h); xmps(b, h);
    return /^(generada|editada|mencion)$/.test(h.cerrar(tipo).ia.estado);
  } catch (e_) { apuntar(e_); return false; }
}

// ── PDF ─────────────────────────────────────────────────────────────────────
const EN_PDF: Record<string, [Grupo, string]> = { Author: ["quien", "autor"], Company: ["quien", "empresa"], CreationDate: ["cuando", "creado"], ModDate: ["cuando", "modificado"], Creator: ["con_que", "creado_con"], Producer: ["con_que", "convertido_con"], Title: ["otros", "titulo"], Subject: ["otros", "asunto"], Keywords: ["otros", "palabras"] };
async function fotoConDatos(b: Uint8Array, exifr: any): Promise<boolean> {
  try {
    const e = await exifr.parse(b, ["Make", "Model", "Software", "Artist", "DateTimeOriginal"]);
    if (e && Object.keys(e).length) return true;
    return !!(await exifr.gps(b).catch(() => null))?.latitude;
  } catch (e_) { apuntar(e_); return false; }
}
async function dePdf(b: Uint8Array, h: Hallazgos, libs: Libs): Promise<void> {
  const { PDFDocument, PDFDict, PDFName, PDFString, PDFHexString, PDFRawStream, decodePDFRawStream } = libs.PDFLib;
  let doc: any;
  try { doc = await PDFDocument.load(b, { updateMetadata: false }); doc.getPageCount(); } catch (e) { apuntar(e); throw fallo(/encrypt/i.test(String(e)) ? "pdf_contrasena" : "pdf_ilegible"); }
  const ctx = doc.context, info = ctx.trailerInfo.Info && ctx.lookup(ctx.trailerInfo.Info);
  if (info instanceof PDFDict) for (const [k, v0] of info.entries()) {
    const v = ctx.lookup(v0);
    if (!(v instanceof PDFString || v instanceof PDFHexString)) continue;
    const c = limpio(k.decodeText?.() ?? k.asString().slice(1)), t: string = v.decodeText();
    if (/^\((anonymous|unspecified)\)$/.test(t)) continue; // relleno de ReportLab (así salen los PDF de ChatGPT): no es un dato
    h.mirar(t);
    if (/^(Creator|Producer)$/.test(c)) h.programa(t);
    const m = EN_PDF[c];
    if (!m) { h.suelto(c, t); continue; }
    const f = /^D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?/.exec(t);
    h.poner(m[0], m[1], f ? `${f[1]}-${f[2] ?? "01"}-${f[3] ?? "01"}${f[4] && !/Z(00'?00'?)?$/.test(t) ? `T${f[4]}:${f[5] ?? "00"}` : ""}` : t);
  }
  let fotos = 0;
  for (const [, o] of ctx.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream)) { if (o instanceof PDFDict && /C2PA/i.test(String(o.get(PDFName.of("AFRelationship"))))) {
        // Los PDF de ChatGPT llevan aquí su manifiesto. Si no se puede leer, al menos se dice que tiene credenciales.
        const ef = ctx.lookup(o.get(PDFName.of("EF"))), s = ef instanceof PDFDict ? ctx.lookup(ef.get(PDFName.of("F")) ?? ef.get(PDFName.of("UF"))) : null;
        let m = null; try { if (s instanceof PDFRawStream) m = leerC2PA(decodePDFRawStream(s).decode()); } catch (e_) { apuntar(e_); /* cifrado o roto */ }
        h.credenciales = [...(h.credenciales ?? []), ...(m ?? [])];
      } continue; }
    if (String(o.dict.get(PDFName.of("Type"))) === "/Metadata") { let t = ""; try { t = utf8(decodePDFRawStream(o).decode()); } catch (e_) { apuntar(e_); /* cifrado o roto */ } deXmp(t, h); }
    if (String(o.dict.get(PDFName.of("Filter"))).includes("DCTDecode")) { if (await fotoConDatos(o.contents, libs.exifr)) fotos++; if (await imagenConIa(o.contents)) h.imagenesIa++; }
  }
  if (fotos) h.poner("otros", "fotos_con_datos", fotos);
}

// ── Word, Excel, PowerPoint y los de LibreOffice ────────────────────────────
async function deOffice(b: Uint8Array, h: Hallazgos, libs: Libs): Promise<void> {
  let zip: any;
  try { zip = await libs.JSZip.loadAsync(b); } catch (e_) { apuntar(e_); throw fallo("danado"); }
  const t = async (n: string): Promise<string> => (zip.file(n) ? zip.file(n).async("string") : "");
  const et = (x: string, k: string): string => sinEscapes(new RegExp(`<(?:[\\w-]+:)?${k}\\b[^>]*>([^<]*)<`).exec(x)?.[1] ?? "");
  const [core, app, propias, odf] = await Promise.all([t("docProps/core.xml"), t("docProps/app.xml"), t("docProps/custom.xml"), t("meta.xml")]);
  if (!zip.file("[Content_Types].xml") && !odf) throw fallo("zip");
  h.poner("quien", "autor", et(core, "creator") || et(odf, "initial-creator") || et(odf, "creator"));
  h.poner("quien", "modificado_por", et(core, "lastModifiedBy") || et(odf, "creator"));
  h.poner("quien", "empresa", et(app, "Company"));
  h.poner("quien", "jefe", et(app, "Manager"));
  h.poner("quien", "impreso_por", et(odf, "printed-by"));
  h.poner("cuando", "creado", et(core, "created") || et(odf, "creation-date"));
  h.poner("cuando", "modificado", et(core, "modified") || et(odf, "date"));
  h.poner("cuando", "impreso", et(core, "lastPrinted") || et(odf, "print-date"));
  const d = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?/.exec(et(odf, "editing-duration"));
  const min = Number(et(app, "TotalTime")) || (d ? Number(d[1] ?? 0) * 1440 + Number(d[2] ?? 0) * 60 + Number(d[3] ?? 0) : 0);
  if (min) h.poner("cuando", "minutos_editando", min);
  h.poner("con_que", "programa", et(app, "Application") || et(odf, "generator"));
  h.poner("con_que", "plantilla", et(app, "Template"));
  h.poner("otros", "titulo", et(core, "title") || et(odf, "title"));
  h.poner("otros", "asunto", et(core, "subject") || et(odf, "subject"));
  h.poner("otros", "descripcion", et(core, "description") || et(odf, "description"));
  h.poner("otros", "palabras", et(core, "keywords") || [...odf.matchAll(/<meta:keyword>([^<]+)</g)].map((m) => sinEscapes(m[1])).join(", "));
  h.poner("otros", "categoria", et(core, "category"));
  h.poner("otros", "revisiones", et(core, "revision") || et(odf, "editing-cycles"));
  for (const m of propias.matchAll(/<property\b[^>]*\bname="([^"]+)"[^>]*>\s*<vt:\w+>([^<]*)</g)) h.suelto(sinEscapes(m[1]), sinEscapes(m[2]));
  for (const m of odf.matchAll(/<meta:user-defined\b[^>]*meta:name="([^"]+)"[^>]*>([^<]*)</g)) h.suelto(sinEscapes(m[1]), sinEscapes(m[2]));
  const autores = new Set<string>();
  let fotos = 0;
  for (const n of Object.keys(zip.files)) {
    if (/comments?[^/]*\.xml$|people\.xml$|persons?\/[^/]+\.xml$|commentAuthors\.xml$|authors\.xml$/i.test(n)) {
      const x = await t(n);
      for (const m of x.matchAll(/(?:w:author|w15:author|displayName|<p\w*:(?:cmAuthor|author)\b[^>]*\bname)="([^"]+)"/g)) autores.add(sinEscapes(m[1]));
      for (const m of x.matchAll(/<author>([^<]+)<\/author>/g)) if (!/^tc=\{/.test(m[1])) autores.add(sinEscapes(m[1]));
    }
    if (/(\/media|^Pictures)\/.*\.(jpe?g|png|webp|gif|heic|tiff?)$/i.test(n)) { const i: Uint8Array = await zip.file(n).async("uint8array"); if (await fotoConDatos(i, libs.exifr)) fotos++; if (await imagenConIa(i)) h.imagenesIa++; }
  }
  if (autores.size) h.poner("quien", "comentarios_de", [...autores].join(", "));
  if (fotos) h.poner("otros", "fotos_con_datos", fotos);
  // Las marcas de IA de los documentos: credenciales C2PA dentro del zip, y la que deja Copilot en Word, Excel y PowerPoint.
  const c2pa = zip.file("META-INF/content_credential.c2pa");
  if (c2pa) { h.credenciales = []; try { h.credenciales = leerC2PA(await c2pa.async("uint8array")) ?? []; } catch (e_) { apuntar(e_); /* roto: queda dicho que las tiene */ } }
  if ((await t("docMetadata/docMark.xml")).includes(MARCA_COPILOT)) { h.programa("Microsoft Copilot"); h.poner("con_que", "creado_con", "Microsoft Copilot"); }
  for (const x of [et(core, "creator"), et(core, "lastModifiedBy"), et(odf, "initial-creator"), et(odf, "creator")]) if (AUTOR_IA.test(x.trim())) h.programa(x);
  h.mirar(core + app + propias + odf);
  h.programa(et(app, "Application"), et(odf, "generator"), /python-docx|python-pptx|openpyxl/.exec(et(core, "creator") + et(core, "description"))?.[0]);
}

/** Lee un archivo. Todo fallo sale como un Error con `codigo`: uno roto nunca tumba la página. */
export async function leer(archivo: Blob, cargar: (que: keyof Libs) => Promise<any>): Promise<Leido> {
  const tipo = detectar(new Uint8Array(await archivo.slice(0, 1024).arrayBuffer()));
  if (tipo === "otro") throw fallo("no_compatible");
  if (tipo === "office_viejo") throw fallo("office_viejo");
  const libs: Libs = {};
  const pedir = async (...que: (keyof Libs)[]) => { for (const q of que) libs[q] = await cargar(q).catch((e_) => { apuntar(e_); throw fallo("carga"); }); };
  if (tipo !== "video") await pedir("exifr");
  if (tipo === "pdf") await pedir("PDFLib");
  if (tipo === "zip") await pedir("JSZip");
  try {
    const b = tipo === "video" ? await sinVideo(archivo) : new Uint8Array(await archivo.arrayBuffer());
    const h = new Hallazgos();
    if (tipo === "pdf") await dePdf(b, h, libs);
    else if (tipo === "zip") await deOffice(b, h, libs);
    else {
      const exif = await cabeceras(b, tipo, h);
      if (tipo === "video") deVideo(b, h);
      else if (tipo !== "gif" && (tipo !== "webp" || exif)) await deExif(exif ? exif.slice() : b, h, libs.exifr);
      xmps(b, h);
    }
    return h.cerrar(tipo);
  } catch (e) {
    throw (e as { codigo?: string })?.codigo ? e : fallo("danado");
  }
}
