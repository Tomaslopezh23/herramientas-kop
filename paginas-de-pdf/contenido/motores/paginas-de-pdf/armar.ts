// contenido/motores/paginas-de-pdf/armar.ts — El trabajo: el mismo PDF con las páginas que quedan, en el orden que se pide, y volver a mirarlo.
//
// Las páginas no se vuelven a dibujar ni a comprimir. Se cambia la lista de páginas DENTRO del documento, y no se copian a uno nuevo: así siguen
// los enlaces internos, los marcadores, las casillas de formulario y el título. Después se bota todo lo que ya nadie usa (barrer): una página
// quitada no queda escondida en el archivo. Lanza Fallo con su código.
import type { PDFArray, PDFDict, PDFDocument, PDFObject, PDFPage, PDFRawStream, PDFRef } from "pdf-lib";
import { fallar } from "../../../src/lib/kop/fallo";
import { abrir, cargarPdfLib, guardarPdf } from "../../../src/lib/kop/pdf/pdf-lib";

type L = typeof import("pdf-lib");
/** Una página del original (desde 1) y cuánto se gira además del giro que ya trae. */
export interface Pagina { n: number; giro?: number }

const DE_ARRIBA = ["Resources", "MediaBox", "CropBox", "Rotate"], DIBUJOS = ["XObject", "Pattern"];
const derecho = (g: number) => ((g % 360) + 360) % 360;

/** Lo que dibuja una página con nombre (sus imágenes): [clase, nombre, dónde está]. */
function dibujos(l: L, res: PDFObject | undefined): [string, string, PDFRef][] {
  if (!(res instanceof l.PDFDict)) return [];
  return DIBUJOS.flatMap((c) => { const d = res.lookup(l.PDFName.of(c)); return d instanceof l.PDFDict ? d.entries().flatMap(([k, v]): [string, string, PDFRef][] => (v instanceof l.PDFRef ? [[c, k.decodeText(), v]] : [])) : []; });
}
/** Lo que dice un contenido, ya abierto. Hay programas que lo guardan con «predictor» (PNG), que pdf-lib no deshace. Null si no se sabe leer. */
function abierto(l: L, o: PDFRawStream): Uint8Array | null {
  const N = l.PDFName.of, x = o.dict.lookup(N("DecodeParms")), ps = (x instanceof l.PDFArray ? x.asArray().map((v) => o.dict.context.lookup(v)) : [x]).filter((v): v is PDFDict => v instanceof l.PDFDict);
  const num = (p: PDFDict, k: string, si: number) => { const v = p.lookup(N(k)); return v instanceof l.PDFNumber ? v.asNumber() : si; };
  const b = l.decodePDFRawStream(o).decode(), con = ps.filter((p) => num(p, "Predictor", 1) > 1);
  if (!con.length) return b;
  const p = con[0], ancho = num(p, "Columns", 1), W = ancho + 1;
  if (con.length > 1 || num(p, "Predictor", 1) < 10 || num(p, "Colors", 1) !== 1 || num(p, "BitsPerComponent", 8) !== 8) return null;
  const r = new Uint8Array(Math.ceil(b.length / W) * ancho);
  for (let y = 0, i = 0; i < b.length; y++, i += W) for (let k = 0; k < ancho && i + 1 + k < b.length; k++) {
    const q = y * ancho + k, izq = k ? r[q - 1] : 0, arr = y ? r[q - ancho] : 0, esq = k && y ? r[q - ancho - 1] : 0, t = b[i], e = izq + arr - esq, di = Math.abs(e - izq), da = Math.abs(e - arr), de = Math.abs(e - esq);
    r[q] = b[i + 1 + k] + (t === 1 ? izq : t === 2 ? arr : t === 3 ? (izq + arr) >> 1 : t === 4 ? (di <= da && di <= de ? izq : da <= de ? arr : esq) : 0);
  }
  return r;
}
/** Abre el PDF. A algunos programas se les olvida decir cuál objeto es una página: los demás lectores lo entienden y pdf-lib no; aquí se le dice. */
async function abrirTodo(f: Blob): Promise<PDFDocument> {
  try { return await abrir(f); } catch (e) { if (!f.size || (e as Error).message !== "pdf_ilegible") throw e; }
  const l = await cargarPdfLib(), N = l.PDFName.of;
  try {
    const d = await l.PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false }), c = d.context, vistos = new Set<PDFObject>();
    const pon = (r: PDFObject | undefined) => {
      const o = c.lookup(r);
      if (!(r instanceof l.PDFRef) || !(o instanceof l.PDFDict) || vistos.has(r)) return;
      vistos.add(r);
      const ks = o.lookup(N("Kids")), rama = ks instanceof l.PDFArray, mapa = new Map(o.entries());
      mapa.set(N("Type"), N(rama ? "Pages" : "Page"));
      c.assign(r, rama ? l.PDFPageTree.fromMapWithContext(mapa, c) : l.PDFPageLeaf.fromMapWithContext(mapa, c));
      if (ks instanceof l.PDFArray) ks.asArray().forEach(pon);
    };
    pon(d.catalog.get(N("Pages")));
    return d.getPageCount() ? d : fallar("pdf_ilegible");
  } catch (e) { return fallar("pdf_ilegible", e); }
}

/** Los nombres que menciona lo que se dibuja en la página. Null si no se puede leer: ahí no se quita nada. */
function menciona(l: L, d: PDFDocument, p: PDFDict): Set<string> | null {
  const van = new Set<string>(), leidos = new Set<unknown>(), N = l.PDFName.of;
  const lee = (o: PDFObject | undefined): boolean => {
    if (o instanceof l.PDFArray) return o.asArray().every((x) => lee(d.context.lookup(x)));
    if (!o || leidos.has(o)) return true;
    leidos.add(o);
    if (!(o instanceof l.PDFRawStream) ) return false;
    const dice = abierto(l, o);
    if (!dice) return false;
    for (const m of new TextDecoder("latin1").decode(dice).matchAll(/\/([^\s/[\]()<>{}%]+)/g)) van.add(m[1].replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
    return true;
  };
  try {
    if (!lee(p.lookup(N("Contents")))) return null;
    // Un dibujo sin recursos propios usa los de la página: lo que él menciona también cuenta.
    const todos = dibujos(l, p.lookup(N("Resources")));
    for (let antes = -1; antes !== van.size;) {
      antes = van.size;
      for (const [, k, r] of todos) { const o = van.has(k) ? d.context.lookup(r) : null; if (o instanceof l.PDFRawStream && String(o.dict.lookup(N("Subtype"))) === "/Form" && !o.dict.has(N("Resources")) && !lee(o)) return null; }
    }
    return van;
  } catch { return null; }
}

/** Una seña corta de cada página: sus medidas, su giro, lo que tiene escrito y sus imágenes, tal como están en el archivo. */
function senas(l: L, d: PDFDocument) {
  const ya = new Map<unknown, string>(), N = l.PDFName.of;
  const bytes = (o: PDFObject | undefined): string => {
    if (o instanceof l.PDFArray) return o.asArray().map((x) => bytes(d.context.lookup(x))).join("+");
    if (!(o instanceof l.PDFRawStream)) return "";
    if (!ya.has(o)) {
      // Hasta 64 KB se miran todos; de ahí en adelante, salteados por todo el largo.
      const b = o.contents, paso = Math.max(1, Math.floor(b.length / 65536));
      let h = 2166136261;
      for (let i = 0; i < b.length; i += paso) h = Math.imul(h ^ b[i], 16777619);
      ya.set(o, `${b.length}.${(h >>> 0).toString(36)}`);
    }
    return ya.get(o)!;
  };
  return (p: PDFDict) => {
    const caja = (k: string) => { const c = p.lookup(N(k)); return c instanceof l.PDFArray ? c.asArray().map((x) => String(d.context.lookup(x))).join(" ") : ""; };
    const g = p.lookup(N("Rotate"));
    return [caja("MediaBox"), caja("CropBox"), derecho(g instanceof l.PDFNumber ? g.asNumber() : 0), bytes(p.lookup(N("Contents"))), dibujos(l, p.lookup(N("Resources"))).map(([c, k, r]) => `${c}/${k}:${bytes(d.context.lookup(r))}`).sort().join()].join("|");
  };
}

/** A qué página lleva un destino: escrito ahí mismo, con nombre, o dentro de una acción «ir a». */
function destinos(l: L, d: PDFDocument, todas: PDFPage[]) {
  const N = l.PDFName.of, nombres = new Map<string, PDFObject>(), clave = (k: PDFObject | undefined) => (k instanceof l.PDFString || k instanceof l.PDFHexString || k instanceof l.PDFName ? k.decodeText() : null);
  const pares: [PDFObject, PDFObject][] = [], arbol = d.catalog.lookup(N("Names")), viejos = d.catalog.lookup(N("Dests")), vistos = new Set<unknown>();
  const baja = (o: PDFObject | undefined) => {
    if (!(o instanceof l.PDFDict) || vistos.has(o)) return;
    vistos.add(o);
    const ns = o.lookup(N("Names")), ks = o.lookup(N("Kids"));
    if (ns instanceof l.PDFArray) for (let i = 0; i + 1 < ns.size(); i += 2) { const k = ns.lookup(i), v = ns.get(i + 1); if (k) { pares.push([k, v]); nombres.set(clave(k) ?? "", v); } }
    if (ks instanceof l.PDFArray) for (let i = 0; i < ks.size(); i++) baja(ks.lookup(i));
  };
  if (arbol instanceof l.PDFDict) baja(arbol.lookup(N("Dests")));
  if (viejos instanceof l.PDFDict) for (const [k, v] of viejos.entries()) nombres.set(k.decodeText(), v);
  const lleva = (x: PDFObject | undefined, hondo = 0): PDFRef | undefined => {
    let v = x && d.context.lookup(x);
    if (v instanceof l.PDFDict) v = v.lookup(N("D"));
    if (v instanceof l.PDFArray) {
      const a = v.size() ? v.get(0) : undefined;
      // Escrito como número de página: al cambiar el orden llevaría a otra. Se deja apuntando a la página.
      if (a instanceof l.PDFNumber && todas[a.asNumber()]) v.set(0, todas[a.asNumber()].ref);
      const r = v.size() ? v.get(0) : undefined;
      return r instanceof l.PDFRef ? r : undefined;
    }
    const k = clave(v);
    return k !== null && hondo < 3 ? lleva(nombres.get(k), hondo + 1) : undefined;
  };
  /** El destino de un enlace o de un marcador. */
  const de = (o: PDFDict) => { const a = o.lookup(N("A")); return lleva(o.get(N("Dest")) ?? (a instanceof l.PDFDict && String(a.lookup(N("S"))) === "/GoTo" ? a.get(N("D")) : undefined)); };
  return { de, lleva, pares, arbol, viejos };
}

/** Bota todo lo que ya no se alcanza desde el documento, sin pasar por lo que se quitó. Lo que apuntaba a algo quitado queda apuntando a nada. */
function barrer(l: L, d: PDFDocument, muertos: Set<PDFRef>) {
  const c = d.context, vivos = new Set<PDFRef>(), cola: PDFObject[] = [];
  const ve = (v: PDFObject | undefined) => {
    // Un objeto suelto puede ser solo un número (el largo de una imagen): se queda, y no tiene nada adentro.
    if (v instanceof l.PDFRef) { if (!vivos.has(v)) { vivos.add(v); ve(c.lookup(v)); } } else if (v instanceof l.PDFDict || v instanceof l.PDFArray || v instanceof l.PDFStream) cola.push(v);
  };
  const { Root, Info, ID } = c.trailerInfo;
  [Root, Info, ID].forEach(ve);
  for (let x = cola.pop(); x; x = cola.pop()) {
    if (x instanceof l.PDFArray) { for (let i = 0; i < x.size(); i++) { const v = x.get(i); if (v instanceof l.PDFRef && muertos.has(v)) x.set(i, l.PDFNull); else ve(v); } continue; }
    const o = x instanceof l.PDFStream ? x.dict : (x as PDFDict);
    for (const [k, v] of o.entries()) if (v instanceof l.PDFRef && muertos.has(v)) o.delete(k); else ve(v);
  }
  for (const [r] of c.enumerateIndirectObjects()) if (!vivos.has(r)) c.delete(r);
}

/** Los campos del formulario que quedaron sin ninguna casilla se van con lo que tenían escrito; la firma digital deja de estar (ya no valdría). */
function formulario(l: L, d: PDFDocument, muertos: Set<PDFRef>) {
  const N = l.PDFName.of, f = d.catalog.lookup(N("AcroForm")), vistos = new Set<unknown>();
  for (const k of ["Perms", "DSS"]) d.catalog.delete(N(k));
  if (!(f instanceof l.PDFDict)) return;
  for (const k of ["XFA", "SigFlags"]) f.delete(N(k));
  const filtra = (a: PDFArray, tipo: string) => { for (let i = a.size() - 1; i >= 0; i--) if (!queda(a.get(i), tipo)) a.remove(i); };
  const queda = (r: PDFObject, tipo: string): boolean => {
    if (r instanceof l.PDFRef && muertos.has(r)) return false;
    const o = d.context.lookup(r);
    if (!(o instanceof l.PDFDict) || vistos.has(o)) return true;
    vistos.add(o);
    const ft = o.has(N("FT")) ? String(o.lookup(N("FT"))) : tipo, ks = o.lookup(N("Kids"));
    if (ft === "/Sig") o.delete(N("V"));
    if (!(ks instanceof l.PDFArray) || !ks.size()) return true;
    filtra(ks, ft);
    if (ks.size()) return true;
    if (r instanceof l.PDFRef) muertos.add(r);
    return false;
  };
  const campos = f.lookup(N("Fields")), orden = f.lookup(N("CO"));
  if (campos instanceof l.PDFArray) filtra(campos, "");
  if (orden instanceof l.PDFArray) for (let i = orden.size() - 1; i >= 0; i--) { const r = orden.get(i); if (r instanceof l.PDFRef && muertos.has(r)) orden.remove(i); }
  if (campos instanceof l.PDFArray && !campos.size()) d.catalog.delete(N("AcroForm"));
}

/** Quita los marcadores que llevaban a una página que ya no está. El que tiene otros adentro se queda, sin destino. */
function marcadores(l: L, d: PDFDocument, sePerdio: (o: PDFDict) => boolean, tieneDestino: (o: PDFDict) => boolean) {
  const N = l.PDFName.of, raiz = d.catalog.lookup(N("Outlines")), vistos = new Set<unknown>();
  const poda = (padre: PDFDict): number => {
    const van: [PDFRef, PDFDict][] = [];
    for (let r = padre.get(N("First")); r instanceof l.PDFRef && !vistos.has(r);) {
      vistos.add(r);
      const o = d.context.lookup(r);
      if (!(o instanceof l.PDFDict)) break;
      const sigue = o.get(N("Next")), tenia = o.has(N("First")), mal = sePerdio(o), hijos = tenia ? poda(o) : 0;
      o.delete(N("SE"));
      if (mal) { o.delete(N("Dest")); o.delete(N("A")); }
      if (hijos || (!mal && (!tenia || tieneDestino(o)))) van.push([r, o]);
      r = sigue;
    }
    const pon = (o: PDFDict, k: string, v?: PDFRef) => (v ? o.set(N(k), v) : o.delete(N(k)));
    van.forEach(([, o], i) => { pon(o, "Prev", van[i - 1]?.[0]); pon(o, "Next", van[i + 1]?.[0]); });
    pon(padre, "First", van[0]?.[0]); pon(padre, "Last", van[van.length - 1]?.[0]);
    const c = padre.lookup(N("Count")), cerrado = c instanceof l.PDFNumber && c.asNumber() < 0;
    if (!van.length) padre.delete(N("Count"));
    else padre.set(N("Count"), l.PDFNumber.of(cerrado ? -van.length : van.reduce((s, [, o]) => { const k = o.lookup(N("Count")); return s + 1 + (k instanceof l.PDFNumber ? Math.max(0, k.asNumber()) : 0); }, 0)));
    return van.length;
  };
  if (raiz instanceof l.PDFDict && !poda(raiz)) d.catalog.delete(N("Outlines"));
}

export interface Armado { blob: Blob; /** La seña de cada página que tiene que salir, en orden. */ senas: string[]; antes: number }

/** El mismo PDF solo con esas páginas, en ese orden. `total`: cuántas se le mostraron a la persona. */
export async function armarPdf(f: File, paginas: Pagina[], total: number): Promise<Armado> {
  const l = await cargarPdfLib(), d = await abrirTodo(f), c = d.context, N = l.PDFName.of, todas = d.getPages(), antes = todas.length;
  if (!paginas.length) fallar("sin_paginas");
  if (antes !== total) fallar("pdf_ilegible");
  if (paginas.some((p) => !Number.isInteger(p.n) || p.n < 1 || p.n > antes || (p.giro ?? 0) % 90) || new Set(paginas.map((p) => p.n)).size !== paginas.length) fallar("rango_malo");
  // Lo que una página hereda de la carpeta donde está se le escribe a ella: las carpetas se van.
  for (const { node } of todas) for (const k of DE_ARRIBA) { const v = node.getInheritableAttribute(N(k)); if (v && !node.has(N(k))) node.set(N(k), v); }

  const dest = destinos(l, d, todas), quedan = new Set(paginas.map((p) => todas[p.n - 1].ref)), idas = todas.filter((p) => !quedan.has(p.ref)), fuera = new Set(idas.map((p) => p.ref)), muertos = new Set<PDFRef>(fuera);
  const perdido = (r?: PDFRef) => !!r && fuera.has(r), anotaciones = (p: PDFDict) => { const a = p.lookup(N("Annots")); return a instanceof l.PDFArray ? a : null; };
  // Los destinos escritos con un número de página se arreglan antes de mover nada.
  for (const [, o] of c.enumerateIndirectObjects()) if (o instanceof l.PDFDict && (o.has(N("Dest")) || o.has(N("A")))) dest.de(o);
  dest.pares.forEach(([, v]) => dest.lleva(v));
  const abre = d.catalog.get(N("OpenAction"));
  if (abre) { const o = c.lookup(abre), r = o instanceof l.PDFDict ? (String(o.lookup(N("S"))) === "/GoTo" ? dest.lleva(o) : undefined) : dest.lleva(abre); if (perdido(r)) d.catalog.delete(N("OpenAction")); }

  if (fuera.size) {
    for (const p of idas) for (const r of anotaciones(p.node)?.asArray() ?? []) if (r instanceof l.PDFRef) muertos.add(r);
    const suyas = new Set(idas.flatMap((p) => dibujos(l, p.node.lookup(N("Resources"))).map(([, , r]) => r)));
    for (const { n } of paginas) {
      const p = todas[n - 1].node, a = anotaciones(p);
      if (a) for (let i = a.size() - 1; i >= 0; i--) { const r = a.get(i), o = c.lookup(r); if (o instanceof l.PDFDict && perdido(dest.de(o))) a.remove(i); else if (r instanceof l.PDFRef) muertos.delete(r); }
      for (const k of ["B", "StructParents"]) p.delete(N(k));
      // Muchos programas le anotan a cada página las imágenes de todas: las de una página quitada se irían con las demás.
      const res = p.lookup(N("Resources")), comunes = dibujos(l, res).filter(([, , r]) => suyas.has(r));
      const usa = comunes.length ? menciona(l, d, p) : null, sobran = usa ? comunes.filter(([, k]) => !usa.has(k)) : [];
      if (sobran.length) {
        const nuevo = (res as PDFDict).clone(c);
        for (const k of DIBUJOS) { const de = nuevo.lookup(N(k)); if (de instanceof l.PDFDict) { const x = de.clone(c); sobran.forEach(([cl, nom]) => { if (cl === k) for (const [q] of x.entries()) if (q.decodeText() === nom) x.delete(q); }); nuevo.set(N(k), x); } }
        p.set(N("Resources"), nuevo);
      }
    }
    // Lo que describe el texto de las páginas (para lectores de pantalla) también traería el de las quitadas.
    for (const k of ["StructTreeRoot", "MarkInfo", "Threads"]) d.catalog.delete(N(k));
    marcadores(l, d, (o) => perdido(dest.de(o)), (o) => !!dest.de(o) || o.has(N("A")));
    if (dest.pares.some(([, v]) => perdido(dest.lleva(v)))) { const ns = c.obj([]) as PDFArray; for (const [k, v] of dest.pares) if (!perdido(dest.lleva(v))) { ns.push(k); ns.push(v); } const x = c.obj({}) as PDFDict; x.set(N("Names"), ns); (dest.arbol as PDFDict).set(N("Dests"), x); }
    if (dest.viejos instanceof l.PDFDict) for (const [k, v] of dest.viejos.entries()) if (perdido(dest.lleva(v))) dest.viejos.delete(k);
  }
  formulario(l, d, muertos);
  // «i, ii, 1, 2…»: van por puesto, y los puestos cambiaron.
  d.catalog.delete(N("PageLabels"));

  const raiz = d.catalog.Pages(), raizRef = d.catalog.get(N("Pages"))!, seña = senas(l, d), hojas = c.obj([]) as PDFArray, puestas = new Set<PDFRef>(), esperadas: string[] = [];
  for (const { n, giro = 0 } of paginas) {
    let { ref, node } = todas[n - 1];
    // Un PDF puede nombrar la misma hoja dos veces: la segunda se vuelve otra, para poder girarla sola.
    if (puestas.has(ref)) { node = node.clone(c) as typeof node; ref = c.register(node); }
    puestas.add(ref);
    if (giro) { const g = node.lookup(N("Rotate")); node.set(N("Rotate"), l.PDFNumber.of(derecho((g instanceof l.PDFNumber ? g.asNumber() : 0) + giro))); }
    node.set(N("Parent"), raizRef);
    hojas.push(ref);
    esperadas.push(seña(node));
  }
  for (const k of DE_ARRIBA) raiz.delete(N(k));
  raiz.set(N("Kids"), hojas); raiz.set(N("Count"), l.PDFNumber.of(paginas.length));
  barrer(l, d, muertos);
  return { blob: await guardarPdf(d), senas: esperadas, antes };
}

/** Vuelve a abrir el que salió: las mismas páginas, en su orden y con su giro, y ninguna otra escondida adentro. */
export async function estanTodas(salida: Blob, esperadas: string[]): Promise<boolean> {
  try {
    const l = await cargarPdfLib(), d = await abrir(salida), ps = d.getPages(), seña = senas(l, d);
    if (ps.length !== esperadas.length || ps.some((p, i) => seña(p.node) !== esperadas[i])) return false;
    return d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof l.PDFDict && String(o.get(l.PDFName.of("Type"))) === "/Page").length === ps.length;
  } catch { return false; }
}
