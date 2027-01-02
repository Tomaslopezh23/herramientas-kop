// contenido/motores/codigos-en-hoja/motor.ts — Una lista de enlaces, el enlace de un álbum o unos números → una hoja para imprimir con sus códigos.
//
// Aquí no entra ningún archivo: lo que la persona escribe llega en `opciones`. Todo pasa en el navegador. Qué dice cada código, ./datos.ts; las
// barras, ./barras.ts; cada recuadro, ./pieza.ts; el papel y el PDF, ./hoja.ts; la lectura de vuelta, ./comprobar.ts. Nunca lanza: un fallo es un
// código, y sus palabras están en ./textos.ts.
import { apuntar } from "../../../src/lib/kop/rastro";
import { rellenar } from "../../../src/lib/kop/archivos";
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { codigoDe, fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { limpiaNombre } from "../../../src/lib/kop/fotos";
import { cargarPdfLib } from "../../../src/lib/kop/pdf/pdf-lib";
import { precargarPdfjs } from "../../../src/lib/kop/pdf/pdfjs";
import { cargarLector, diceImagen, revisarPdf } from "./comprobar";
import { enlace, leerLista, revisarCodigo, TOPE, type Clase, type Fila, type Orden, type Problema, type Respuestas } from "./datos";
import { enPdf, espacio, MARGEN, PAPELES, planear, type Papel, type Plan } from "./hoja";
import { bytesDe, cargarQr, enRecuadro, medidaQr, nombreQr, piezaBarras, piezaFotos, piezaQr, tamanoPara, TOPE_BYTES, type DeFotos, type Pieza, type TamanoBarras, type TamanoQr } from "./pieza";
import { enPng, enSvg } from "./pintar";

export { abrirTexto, cambiarRenglon, TOPE } from "./datos";
export { revisarPdf } from "./comprobar"; // para ./prueba.mjs
export { pintarHoja } from "./hoja";
export { pintarPieza } from "./pintar";
export type { Aviso, Clase, Fila, Orden, Respuestas } from "./datos";
export type { Papel, Plan } from "./hoja";
export type { Pieza, TamanoBarras, TamanoQr } from "./pieza";
export type Codigo = Problema | "hay_malos" | "muchos_codigos" | "no_cabe" | "no_se_lee" | "carga" | "no_se_pudo" | "es_excel" | "no_es_csv" | "muy_grande";

interface Comunes { hoja: Papel; /** Lo que dice la línea de 5 cm. */ regla: string; /** El nombre del archivo, sin la extensión. Nunca lo que se escribió. */ archivo: string }
export interface DeLista extends Comunes { accion: "lista"; pegado: string; tamano: TamanoQr; copias: number; /** «Código {N}»: el nombre de los que no traen. */ numerado: string }
export interface DeAlbum extends Comunes, DeFotos { accion: "fotos"; enlace: string; forma: "cartel" | "mesas" }
export interface DeBarras extends Comunes {
  accion: "barras"; clase: Clase; tamano: TamanoBarras; /** null: las que llenen la hoja (solo con un código). */ copias: number | null; respuestas: Respuestas;
  varios: boolean; /** Uno solo. */ codigo: string; nombre: string; /** Varios. */ pegado: string; orden: Orden;
}
export type Opciones = DeLista | DeAlbum | DeBarras;

export interface Leido {
  filas: Fila[]; encabezado: string | null;
  /** Cuántos códigos salen, con sus copias. */
  total: number;
  /** Lo que no deja hacer el PDF. */
  problema: Codigo | null; vars: Fila["vars"];
  /** Con los renglones buenos, aunque haya malos: para la vista. */
  plan: Plan | null; pieza: (i: number) => Pieza;
}
export interface Hecho extends Omit<Leido, "plan"> {
  plan: Plan; pdf: Blob; archivo: string;
  /** La caja lo pone para saber cuánto va la lectura. */
  avance?: (parte: number) => void;
  /** Los que no se leyeron bien: los nombres de sus recuadros. */
  malos: string[];
}

const unaFila = (x: Partial<Fila>): Fila => ({ desde: 0, hasta: 1, nombre: "", escrito: "", dice: "", simbologia: "qr", avisos: [], vars: {}, ...x });
const conProblema = (f: Fila, problema: Problema, vars: Fila["vars"] = {}) => { f.problema = problema; f.vars = vars; f.avisos = []; };
/** Cada pieza se hace una vez: la hoja la pide varias. */
const recuerda = (f: (i: number) => Pieza) => { let va = -1, p: Pieza; return (i: number) => { if (i !== va) { p = f(i); va = i; } return p; }; };

/** Entiende lo escrito y lo acomoda en el papel. No hace el PDF: es lo que se ve mientras se escribe. Hay que haber llamado a preparar(). */
export function leer(o: Opciones): Leido {
  let filas: Fila[], encabezado: string | null = null, plan: Plan | null = null, pieza: (i: number) => Pieza = () => fallar("no_se_pudo"), problema: Codigo | null = null, vars: Fila["vars"] = {};
  const E = espacio(o.hoja);
  if (o.accion === "fotos") {
    const f = unaFila({ escrito: o.enlace });
    try { const e = enlace(o.enlace); f.dice = e.dice; if (e.completo) f.avisos.push("se_completo"); if (!/^https?:/i.test(e.dice) || /\s/.test(o.enlace.trim())) fallar("enlace_malo"); if (bytesDe(e.dice).length > TOPE_BYTES) fallar("texto_largo"); } catch (e) { conProblema(f, codigoDe(e, "enlace_malo" as Problema)); }
    filas = [f];
    const cartel = o.forma === "cartel", w = cartel ? E.w : E.w / 2, h = cartel ? PAPELES[o.hoja][1] - 2 * MARGEN : E.h / 2;
    if (!f.problema) try { const p = piezaFotos(f.dice, o, w, h); pieza = () => p; plan = planear(o.hoja, w, h, 1, cartel ? 1 : null, cartel); } catch (e) { conProblema(f, codigoDe(e, "nombre_largo" as Problema)); }
  } else {
    if (o.accion === "lista") {
      ({ filas, encabezado } = leerLista(o.pegado, { que: "enlaces" }));
      const nombres = new Map<string, boolean>();
      filas.forEach((f, i) => {
        f.nombre ||= rellenar(o.numerado, { N: i + 1 });
        if (f.problema) return;
        const bytes = bytesDe(f.dice).length, cm = tamanoPara(bytes);
        if (bytes > TOPE_BYTES || !cm) return conProblema(f, "texto_largo");
        if (cm > o.tamano) return conProblema(f, "codigo_denso", { CM: cm });
        if (!nombres.has(f.nombre)) nombres.set(f.nombre, !!nombreQr(f.nombre, o.tamano));
        if (!nombres.get(f.nombre)) conProblema(f, "nombre_largo");
      });
      const buenas = filas.filter((f) => !f.problema), { w, h } = medidaQr(o.tamano), t = o.tamano;
      if (buenas.length) plan = planear(o.hoja, w, h, Math.min(buenas.length, TOPE), Math.min(o.copias, TOPE));
      pieza = recuerda((i) => piezaQr(buenas[i].dice, buenas[i].nombre, t));
    } else {
      if (o.varios) ({ filas, encabezado } = leerLista(o.pegado, { que: "barras", clase: o.clase, orden: o.orden, respuestas: o.respuestas }));
      else filas = [unaFila({ nombre: o.nombre.replace(/\s+/g, " ").trim(), escrito: o.codigo, ...revisarCodigo(o.clase, o.codigo, o.respuestas) })];
      const piezas: Pieza[] = [];
      for (const f of filas) {
        if (f.problema) continue;
        try { const p = piezaBarras(f.simbologia as "ean13", f.dice, f.nombre, o.tamano); if (p.w > E.w) fallar("codigo_largo"); if (piezas.length < TOPE) piezas.push(p); } catch (e) { conProblema(f, codigoDe(e, "codigo_largo" as Problema)); }
      }
      const w = Math.max(0, ...piezas.map((p) => p.w)), h = Math.max(0, ...piezas.map((p) => p.h));
      if (piezas.length) plan = planear(o.hoja, w, h, piezas.length, o.copias === null && piezas.length > 1 ? 1 : o.copias === null ? null : Math.min(o.copias, TOPE));
      pieza = (i) => enRecuadro(piezas[i], w, h);
    }
  }
  const malas = filas.filter((f) => f.problema), uno = o.accion === "fotos" || (o.accion === "barras" && !o.varios), total = o.accion === "fotos" || (uno && plan) ? plan?.puestos.length ?? 0 : filas.length * ((o as DeLista).copias ?? 1);
  if (!filas.length) problema = "vacio";
  else if (malas.length) { problema = uno ? malas[0].problema! : "hay_malos"; vars = uno ? malas[0].vars : { N: malas.length }; }
  else if (total > TOPE) { problema = "muchos_codigos"; vars = { N: total }; }
  return { filas, encabezado, total, problema, vars, plan, pieza };
}

/** De dónde parece ser el álbum: solo para un aviso amable. */
export function albumDe(dice: string): "google" | "drive" | "icloud" | "otro" {
  let h = "";
  try { h = new URL(dice).hostname; } catch (e) { apuntar(e); }
  return /(^|\.)photos\.(google\.com|app\.goo\.gl)$/.test(h) ? "google" : /(^|\.)drive\.google\.com$/.test(h) ? "drive" : /(^|\.)icloud\.com$/.test(h) ? "icloud" : "otro";
}
const CON_CARTA = ["US", "CA", "MX", "CO", "CL", "VE", "PH", "GT", "SV", "HN", "NI", "CR", "PA", "DO", "PR"];
/** La hoja que se usa donde está la persona. */
export function papelDe(lang: string, idiomas: readonly string[]): Papel {
  for (const l of idiomas) { const r = /^([a-z]{2,3})(?:-[A-Z][a-z]{3})?-([A-Z]{2})\b/.exec(l); if (r && r[1] === lang.split("-")[0]) return CON_CARTA.includes(r[2]) ? "carta" : "a4"; }
  return /^(es|en)\b/.test(lang) ? "carta" : "a4";
}

/** Baja lo que hace falta para la vista. */
export const preparar = cargarQr;

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  precargar: async () => { await Promise.all([cargarQr(), cargarLector(), cargarPdfLib(), precargarPdfjs(), import("jszip")]); },
  convertir: (_, extra) => sinLanzar(async () => {
    await cargarQr();
    const o = extra!.opciones, l = leer(o);
    if (l.problema) fallar(l.problema);
    const plan = l.plan ?? fallar("no_se_pudo");
    return { ...l, plan, pdf: await enPdf(plan, l.pieza, o.regla, extra!.avance), archivo: o.archivo, malos: [] };
  }, "no_se_pudo"),
  armar: (h) => new File([h.pdf], h.archivo + ".pdf", { type: "application/pdf" }),
  /** Lee cada código del PDF en su sitio. Si uno solo falla, no hay sello, y en `malos` queda cuál. */
  comprobar: async (salida, h) => {
    try {
      const r = await revisarPdf(salida, h.plan, h.pieza, h.avance);
      h.malos = r.malos.map((i) => { const b = h.filas.filter((f) => !f.problema)[i]; return b?.nombre || b?.dice || ""; });
      return { completa: r.bien, miniatura: null };
    } catch (e) { apuntar(e); return { completa: false, miniatura: null }; }
  },
};

const leida = async (b: Blob, p: Pieza) => { if (!(await diceImagen(b, p))) fallar("no_se_lee"); return b; };
/** Un código solo, como imagen, ya leída. En «fotos» es la tarjeta, aunque se haya pedido el cartel: al doble, para que quepa
 * todo lo que cabe en el cartel. */
export const imagen = (h: Hecho, o: Opciones, tipo: "png" | "svg") => sinLanzar<File, Codigo>(async () => {
  const E = espacio(o.hoja), p = o.accion === "fotos" ? piezaFotos(h.filas[0].dice, o, E.w, E.h) : h.pieza(0);
  const b = await leida(tipo === "svg" ? enSvg(p) : await enPng(p, o.accion === "fotos" ? 1080 : 900), p);
  return new File([b], `${h.archivo}.${tipo}`, { type: b.type });
}, "no_se_pudo");
/** Un ZIP con un PNG por código, cada uno con su nombre y ya leído. Las copias no se repiten. */
export const sueltos = (h: Hecho, avance?: (parte: number) => void) => sinLanzar<File, Codigo>(async () => {
  const Zip = (await import("jszip")).default, z = new Zip(), usados = new Set<string>(), F = h.filas;
  for (let i = 0; i < F.length; i++) {
    const p = h.pieza(i), base = Array.from(limpiaNombre(F[i].nombre || F[i].dice).replace(/[\u0000-\u001f]/g, "").replace(/^\.+|[. ]+$/g, "")).slice(0, 80).join("").trim().replace(/^(con|prn|aux|nul|com\d|lpt\d)$/i, "$1_") || String(i + 1), clave = (s: string) => s.normalize("NFC").toLowerCase(); // Windows no deja un «con.png»
    let n = base;
    for (let k = 2; usados.has(clave(n)); k++) n = `${base} (${k})`;
    usados.add(clave(n));
    z.file(n + ".png", await leida(await enPng(p, 900), p));
    avance?.((i + 1) / F.length);
  }
  return new File([await z.generateAsync({ type: "blob", compression: "STORE" })], h.archivo + ".zip", { type: "application/zip" });
}, "no_se_pudo");
