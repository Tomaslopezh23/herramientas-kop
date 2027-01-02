// contenido/motores/documento-de-negocio/hoja-negocio.ts — Cómo se ve una cotización o una orden de compra en el papel.
import { larga } from "./fechas";
import { enlace, limpio } from "./letra";
import type { Accion, Imagen, Negocio } from "./modelo";
import type { Leida } from "./negocio";
import { GRIS, papel, SIN, type Columna, type Nodo, type Papel } from "./pdf";

/** Dónde quedó cada columna de números, en puntos desde la izquierda: para volver a leerlas. */
export interface Rejas { cantidad: [number, number]; precio: [number, number] | null; tasa: [number, number] | null; importe: [number, number] | null; totales: [number, number] | null }
export interface Hoja { pdf: Blob; papel: Papel; rejas: Rejas }

const con = (l: (Nodo | false | "" | null | undefined)[]) => l.filter(Boolean) as Nodo[];
export function logoDe(P: Papel, i: Imagen | null, w = 170, h = 64): Nodo[] { return i ? [P.imagen(i, w, h, { margin: [0, 0, 0, 8] })] : []; }

export async function hojaNegocio(a: Accion, d: Negocio, L: Leida, lang: string, t: Parameters<typeof papel>[2]): Promise<Hoja> {
  const P = await papel(d.hoja, d.color, t), orden = a === "orden", titulo = orden ? t.tituloOrden : d.presupuesto ? t.tituloPresupuesto : t.tituloCotizacion, e = d.emisor, numero = limpio(d.numero);
  const gris = { color: GRIS, fontSize: 9 }, dato = (rotulo: string, valor: string, mas: Nodo = {}): Nodo | false => !!limpio(valor) && { text: [P.x(rotulo, { color: GRIS }), { text: "  " }, P.x(valor, { bold: true })], margin: [0, 0, 0, 2], ...mas };
  const correo = enlace(e.correo);
  const mios = con([
    limpio(e.idValor) && P.x([limpio(e.idNombre), limpio(e.idValor)].filter(Boolean).join(" "), gris), limpio(e.telefono) && P.x(e.telefono, gris),
    limpio(e.correo) && P.x(e.correo, { ...gris, ...(correo?.va.startsWith("mailto:") ? { link: correo.va } : {}) }), limpio(e.direccion) && P.x(e.direccion, gris),
  ]);
  const izquierda = [...logoDe(P, d.logo), ...(orden && d.logo ? [] : [P.x(e.nombre, { bold: true, fontSize: 13 })]), ...(orden ? [] : mios)];
  const mitad = P.ancho * 0.52, tamTitulo = P.cabe(titulo, 22, P.ancho - mitad - 10, 12);
  const derecha = con([
    P.x(titulo, { bold: true, fontSize: tamTitulo, color: P.acento, margin: [0, 0, 0, 6] }), dato(t.numero, numero), d.fecha && dato(t.fecha, larga(d.fecha, lang)),
    L.vence && dato(t.vence, larga(L.vence, lang)), orden && dato(t.segun, d.cotizacion),
  ]);
  // Las columnas llevan su ancho en puntos: con «*», una palabra larga (un correo, un enlace) las ensancha y se sale del papel.
  const cabeza: Nodo = { columns: [{ width: mitad, stack: izquierda }, { width: P.ancho - mitad - 10, stack: derecha, alignment: "right" }], columnGap: 10 };
  const raya: Nodo = { canvas: [{ type: "line", x1: 0, y1: 0, x2: P.ancho, y2: 0, lineWidth: 1.5, lineColor: d.color }], margin: [0, 12, 0, 14] };
  const bloque = (rotulo: string, l: Nodo[]): Nodo => ({ stack: [P.x(rotulo, { fontSize: 9, bold: true, color: P.acento, margin: [0, 0, 0, 2] }), ...l] });
  const cliente = con([limpio(d.cliente.nombre) && P.x(d.cliente.nombre, { bold: true, fontSize: 11 }), limpio(d.cliente.datos) && P.x(d.cliente.datos, gris)]);
  const entrega = orden ? con([d.entregaFecha && P.x(larga(d.entregaFecha, lang), { bold: true }), limpio(d.entregaLugar) && P.x(d.entregaLugar)]) : [];
  const partes: Nodo[] = orden ? con([bloque(t.compra, [P.x(e.nombre, { bold: true, fontSize: 11 }), ...mios]), cliente.length > 0 && bloque(t.vende, cliente), entrega.length > 0 && bloque(t.entregar, entrega)]) : cliente.length ? [bloque(t.para, cliente)] : [];

  // Las columnas de números miden lo que pide el número más largo; la descripción, lo que queda. Si no alcanza, la letra baja.
  const unidades = L.filas.some((f) => f.unidad); let tam = 10, cols: { k: keyof typeof L.filas[number]; rotulo: string; ancho: number }[] = [];
  for (; ; tam -= 0.5) {
    const fila = (k: "cantidad" | "unidad" | "precio" | "tasa" | "importe", rotulo: string, max = 400) => ({ k, rotulo, ancho: 12 + Math.min(max, Math.max(...rotulo.split(" ").map((x) => P.mide(x, Math.min(9, tam), true)), ...L.filas.map((f) => P.mide(f[k], tam)))) });
    cols = [fila("cantidad", t.cantidad), ...(unidades ? [fila("unidad", t.unidad, 70)] : []), ...(L.precios ? [fila("precio", t.precio), ...(L.varias ? [fila("tasa", limpio(d.impuestoNombre) || t.impuesto, 70)] : []), fila("importe", t.importe)] : [])];
    const queda = P.ancho - cols.reduce((x, c) => x + c.ancho, 0);
    if (queda >= 170 || tam <= 6.5) { cols.unshift({ k: "descripcion", rotulo: t.descripcion, ancho: Math.max(queda, 60) }); break; }
  }
  const anchos: Columna[] = cols.map((c) => ({ ancho: c.ancho, derecha: c.k !== "descripcion" && c.k !== "unidad" }));
  const encabezado = cols.map((c) => c.rotulo);
  const cuerpo: Nodo[][] = [];
  for (const f of L.filas) cuerpo.push(cols.map((c) => P.x(String(f[c.k]), c.k === "descripcion" || c.k === "unidad" ? {} : { noWrap: true })));
  let pegado: Nodo | null = null, valores = 0;
  if (L.totales.length) {
    const tamano = (x: (typeof L.totales)[number]) => (x.fuerte ? 12.5 : 10), todo = Math.min(P.ancho, 300);
    valores = Math.max(...L.totales.map((x) => P.mide(x.valor, tamano(x), x.fuerte))) + 14;
    const fuerte = L.totales.findIndex((x) => x.fuerte);
    pegado = { margin: [P.ancho - Math.max(todo, valores + 120), 10, 0, 0], table: { widths: [Math.max(todo, valores + 120) - valores - 14, valores - 14], dontBreakRows: true, body: L.totales.map((x) => {
      const s: Nodo = { fontSize: tamano(x), bold: !!x.fuerte, ...(x.fuerte ? { color: P.encima } : {}) };
      return [{ stack: con([P.x(x.dice, s), x.nota && P.x(x.nota, { fontSize: 8.5, color: GRIS })]) }, P.x(x.valor, { ...s, alignment: "right", noWrap: true })];
    }) }, layout: { ...SIN, vLineWidth: (i: number) => (i === 1 ? 0.6 : 0), vLineColor: (_: number, __: unknown, i: number) => (i === fuerte ? d.color : "#ffffff"), paddingLeft: () => 7, paddingRight: () => 7, paddingTop: (i: number) => (i === fuerte ? 6 : 3), paddingBottom: (i: number) => (i === fuerte ? 6 : 3), fillColor: (i: number) => (i === fuerte ? d.color : null) } };
  }
  const tabla = P.tabla(anchos, encabezado, cuerpo, { tam, pegado });
  const firma = limpio(d.autoriza), firmar: Nodo[] = orden ? [{ unbreakable: true, margin: [0, 30, 0, 0], stack: con([d.firma ? P.imagen(d.firma, 190, 70) : { text: " ", margin: [0, 26, 0, 0] }, { canvas: [{ type: "line", x1: 0, y1: 0, x2: 220, y2: 0, lineWidth: 0.8, lineColor: "#8a8d91" }], margin: [0, 2, 0, 4] }, firma && P.x(firma, { bold: true }), P.x(t.autoriza, gris)]) }] : [];
  // Si son cortas, las condiciones van de a dos por fila: así casi todo cabe en una hoja.
  const textos = ([[t.incluyeTitulo, orden ? "" : d.incluye], [t.entregaTitulo, orden ? "" : d.entrega], [t.pagoTitulo, d.pago], [t.notas, d.notas]] as const).filter(([, x]) => limpio(x)), cortas = textos.length > 1 && textos.every(([, x]) => x.length <= 220 && x.split("\n").length < 7);
  const secciones = textos.flatMap(([k, x]) => P.seccion(k, x)), condiciones = cortas ? [P.rejilla(secciones, 2, 20)] : secciones;
  const content: Nodo[] = [
    cabeza, raya, ...(partes.length ? [{ columns: partes.map((x) => ({ width: (P.ancho - 16 * (partes.length - 1)) / partes.length, ...x })), columnGap: 16, margin: [0, 0, 0, 16] }] : []), tabla,
    ...condiciones, ...firmar,
  ];
  const pdf = await P.listo(content, { titulo: `${titulo} ${numero}`.trim(), lang });
  // Los bordes de cada columna, para volver a leerlas del papel.
  let x = 46; const borde: Record<string, [number, number]> = {}; for (const c of cols) { borde[c.k] = [x, x + c.ancho]; x += c.ancho; }
  return { pdf, papel: P, rejas: { cantidad: borde.cantidad, precio: borde.precio ?? null, tasa: borde.tasa ?? null, importe: borde.importe ?? null, totales: L.totales.length ? [46 + P.ancho - valores, 46 + P.ancho] : null } };
}

