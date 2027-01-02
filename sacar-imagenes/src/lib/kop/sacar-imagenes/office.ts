// src/lib/kop/sacar-imagenes/office.ts — hk10 · Las imágenes de un PowerPoint, Word o Excel, tal como están guardadas adentro.

import { apuntar } from "../rastro";
import { fallar } from "../fallo";
import { nom } from "../fotos";

export const TIPO: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", bmp: "image/bmp", svg: "image/svg+xml", tif: "image/tiff", tiff: "image/tiff", emf: "image/emf", wmf: "image/wmf" };
export interface ImagenOffice { blob: Blob; nombre: string; ext: string; /** Las diapositivas donde sale. */ en: number[]; /** Solo está en la plantilla. */ deFondo: boolean; /** El navegador la puede mostrar. */ seVe: boolean; original: string }
/** Un documento con más de esto descomprimido cierra la pestaña de un celular. */
const TOPE_PESO = 1.5e9;
const dos = (n: number, t: number) => String(n).padStart(Math.max(2, String(t).length), "0");

export async function imagenesDeOffice(f: File): Promise<{ tipo: "ppt" | "word" | "xl" | "odf"; imagenes: ImagenOffice[] }> {
  if (!f.size) fallar("vacio");
  const ini = new Uint8Array(await f.slice(0, 8).arrayBuffer());
  // El contenedor viejo de Microsoft: un .ppt de antes, o uno nuevo con contraseña.
  if (ini[0] === 0xd0 && ini[1] === 0xcf) fallar(/\.(ppt|pps|doc|xls)$/i.test(f.name) ? "formato_viejo" : "con_contrasena");
  if (ini[0] !== 0x50 || ini[1] !== 0x4b) fallar("no_es_office");
  const { default: Zip } = await import("jszip");
  const z = await Zip.loadAsync(f).catch((e_) => fallar("danado", e_)), T = Object.keys(z.files);
  const tipo = T.some((n) => n.startsWith("ppt/")) ? "ppt" : T.some((n) => n.startsWith("word/")) ? "word" : T.some((n) => n.startsWith("xl/")) ? "xl" : T.includes("content.xml") ? "odf" : fallar("no_es_office");
  const extDe = (n: string) => n.split(".").pop()!.toLowerCase();
  const media = T.filter((n) => !z.files[n].dir && (tipo === "odf" ? n.startsWith("Pictures/") : n.startsWith(tipo + "/media/")) && TIPO[extDe(n)]), uso = new Map(media.map((n) => [n, new Set<number>()])), fondo = new Set<string>();

  if (tipo === "ppt") {
    // El orden de las diapositivas no es el de sus archivos: está en presentation.xml.
    const orden = new Map<string, number>();
    try {
      const X = (s: string) => new DOMParser().parseFromString(s, "application/xml"), rel = X(await z.file("ppt/_rels/presentation.xml.rels")!.async("string"));
      const R = new Map([...rel.getElementsByTagName("Relationship")].map((r) => [r.getAttribute("Id"), r.getAttribute("Target")]));
      [...X(await z.file("ppt/presentation.xml")!.async("string")).getElementsByTagName("p:sldId")].forEach((s, i) => { const n = R.get(s.getAttribute("r:id"))?.split("/").pop(); if (n) orden.set(n, i + 1); });
    } catch (e_) { apuntar(e_); /* sin orden: salen sin número de diapositiva */ }
    for (const n of T.filter((x) => /^ppt\/(slides|slideLayouts|slideMasters)\/_rels\/.+\.rels$/.test(x))) {
      const s = await z.file(n)!.async("string"), enDia = n.includes("/slides/"), dia = orden.get(n.split("/").pop()!.replace(".rels", ""));
      for (const m of s.matchAll(/Target="(?:\.\.|\/ppt)\/media\/([^"]+)"/g)) { const k = "ppt/media/" + decodeURIComponent(m[1]); if (!enDia) fondo.add(k); else if (dia) uso.get(k)?.add(dia); }
    }
  }
  const r: ImagenOffice[] = [];
  let peso = 0;
  for (const n of media) {
    const u = await z.file(n)!.async("uint8array").catch((e_) => fallar("danado", e_)), ext = extDe(n), en = [...(uso.get(n) ?? [])].sort((a, b) => a - b);
    if ((peso += u.length) > TOPE_PESO) fallar("muy_grande");
    r.push({ blob: new Blob([u as BlobPart], { type: TIPO[ext] }), nombre: "", ext, en, deFondo: !en.length && fondo.has(n), seVe: !/^(emf|wmf|tiff?)$/.test(ext), original: n.split("/").pop()! });
  }
  if (!r.length) fallar("sin_imagenes");
  const num = (s: string) => +(s.match(/\d+/)?.[0] ?? 0);
  r.sort((a, b) => +a.deFondo - +b.deFondo || (a.en[0] ?? 1e6) - (b.en[0] ?? 1e6) || num(a.original) - num(b.original));
  r.forEach((x, i) => { x.nombre = nom(f, `${x.en.length ? `-diapositiva-${dos(x.en[0], 10)}` : ""}-${dos(i + 1, r.length)}.${x.ext === "jpeg" ? "jpg" : x.ext}`); });
  return { tipo, imagenes: r };
}
