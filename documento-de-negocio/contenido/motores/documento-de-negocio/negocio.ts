// contenido/motores/documento-de-negocio/negocio.ts — De lo que se escribió en una cotización o una orden a sus cuentas, ya en palabras.
// La pantalla y el PDF salen de aquí: por eso dicen lo mismo.
import { codigoDe } from "../../../src/lib/kop/fallo";
import { rellenar } from "../../../src/lib/kop/archivos";
import { cuentas, type Cuenta } from "./cuentas";
import { mas } from "./fechas";
import { limpio } from "./letra";
import type { Accion, Negocio } from "./modelo";
import { B0, CERO, escribir, monedaDe, plata, type Moneda, type Num } from "./numeros";
import { LINEAS, Revision, type Problema } from "./problemas";
import type { TextosPdf } from "./textos";

export interface Fila { /** Su lugar en el documento. */ i: number; descripcion: string; cantidad: string; unidad: string; precio: string; tasa: string; importe: string }
/** Lo que se escribe en los totales, en orden. `fuerte`: el total. */
export interface Total { que: "suma" | "descuento" | "rebajado" | "impuesto" | "total" | "incluye" | "anticipo" | "saldo"; dice: string; valor: string; fuerte?: boolean; /** Lo que va en letra chica al lado. */ nota?: string }
export interface Leida { problemas: Problema[]; filas: Fila[]; totales: Total[]; cuenta: Cuenta | null; moneda: Moneda; D: number; /** Con más de un porcentaje, cada renglón dice el suyo. */ varias: boolean; vence: string; precios: boolean; impuesto: Negocio["impuesto"]; descuento: { porcentaje: Num } | { valor: Num } | null; anticipo: Num | null }

const usada = (r: Negocio["renglones"][number]) => !!(limpio(r.descripcion) || limpio(r.precio) || limpio(r.unidad) || limpio(r.tasa) || (limpio(r.cantidad) && limpio(r.cantidad) !== "1"));
export const diaVence = (d: Negocio) => (d.vence === "otra" ? d.venceFecha : d.fecha ? mas(d.fecha, Number(d.vence)) : "");

/** Nunca lanza: lo que no se entiende queda en `problemas`, y las cuentas se hacen con los renglones que sí. */
export function leerNegocio(a: Accion, d: Negocio, t: TextosPdf, lang: string): Leida {
  const R = new Revision(d.miles), m = monedaDe(d.moneda, lang, d.miles), precios = !(a === "orden" && d.sinPrecios), impuesto = precios ? d.impuesto : "no", pct = (v: Num) => rellenar(t.pct, { N: escribir(v, m.estilo) });
  if (!limpio(d.emisor.nombre)) R.pon("falta_nombre", "emisor.nombre");
  const tasaDe = impuesto === "no" ? CERO : R.porcentaje(d.tasa, "tasa"), leidos: { i: number; cantidad: Num; precio: Num; tasa: Num }[] = [];
  if (impuesto !== "no" && !limpio(d.tasa)) R.pon("falta_porcentaje", "tasa");
  d.renglones.forEach((r, i) => {
    if (!usada(r)) return;
    const q = `renglones.${i}.`, cantidad = R.num(r.cantidad, q + "cantidad"), precio = precios ? R.num(r.precio, q + "precio") : CERO, suya = impuesto === "no" || !limpio(r.tasa) ? tasaDe : R.porcentaje(r.tasa, q + "tasa");
    if (!limpio(r.descripcion)) R.pon("falta_descripcion", q + "descripcion");
    if (limpio(r.descripcion).split("\n").length > LINEAS) R.pon("texto_alto", q + "descripcion");
    if (!limpio(r.cantidad) || cantidad?.n === B0) R.pon("falta_cantidad", q + "cantidad");
    if (precios && !limpio(r.precio)) R.pon("falta_precio", q + "precio");
    if (cantidad && precio) leidos.push({ i, cantidad, precio, tasa: suya ?? CERO });
  });
  if (!d.renglones.some(usada)) R.pon("falta_renglon", d.renglones.length ? "renglones.0.descripcion" : "renglones");
  const q = precios && limpio(d.descuento) ? (d.descuentoClase === "porcentaje" ? R.porcentaje(d.descuento, "descuento") : R.num(d.descuento, "descuento")) : null, descuento: { porcentaje: Num } | { valor: Num } | null = q && q.n ? (d.descuentoClase === "porcentaje" ? { porcentaje: q } : { valor: q }) : null;
  const ant = precios && limpio(d.anticipo) ? R.porcentaje(d.anticipo, "anticipo") : null, anticipo = ant && ant.n ? ant : null;
  const fecha = R.dia(d.fecha, "fecha"), vence = a === "orden" ? "" : d.vence === "otra" ? R.dia(d.venceFecha, "venceFecha", fecha) : fecha && diaVence({ ...d, fecha });
  // La pantalla promete hasta cuándo vale: sin la fecha, el PDF saldría sin decirlo.
  if (a !== "orden" && !vence) R.pon("fecha_mala", d.vence === "otra" ? "venceFecha" : "fecha");
  if (a === "orden") R.dia(d.entregaFecha, "entregaFecha", fecha);
  // Centavos en una moneda que no los usa: si alguien los escribió, salen en todo el documento.
  const escritos = Math.max(0, ...leidos.map((r) => r.precio.d), descuento && "valor" in descuento ? descuento.valor.d : 0), D = m.dec < 2 && escritos ? 2 : m.dec;
  let cuenta: Cuenta | null = null;
  if (precios && leidos.length) try { cuenta = cuentas({ renglones: leidos, impuesto, descuento, anticipo, D }); } catch (e) { const c = codigoDe<string>(e, "numero_largo"); R.pon(c as "descuento_mayor", c === "descuento_mayor" ? "descuento" : `renglones.${leidos[0].i}.precio`); }
  R.letras(impuesto === "no" ? { ...d, impuestoNombre: "" } : d); // lo escondido no sale, así que no estorba
  const $ = (n: bigint) => plata({ n, d: D }, m, D), varias = impuesto !== "no" && new Set(leidos.map((r) => escribir(r.tasa, m.estilo))).size > 1;
  const filas = leidos.map((r, k): Fila => ({ i: r.i, descripcion: limpio(d.renglones[r.i].descripcion), cantidad: escribir(r.cantidad, m.estilo), unidad: limpio(d.renglones[r.i].unidad), precio: precios ? plata(r.precio, m, D) : "", tasa: varias ? pct(r.tasa) : "", importe: cuenta ? $(cuenta.importes[k]) : "" }));
  const nombre = limpio(d.impuestoNombre) || t.impuesto, totales: Total[] = [];
  if (cuenta) {
    const c = cuenta, desc = c.descuento > B0;
    if (desc || impuesto === "suma") totales.push({ que: "suma", dice: t.subtotal, valor: $(c.suma) });
    if (desc) totales.push({ que: "descuento", dice: t.descuento + (descuento && "porcentaje" in descuento ? " " + pct(descuento.porcentaje) : ""), valor: "-" + $(c.descuento) });
    if (desc && impuesto === "suma") totales.push({ que: "rebajado", dice: t.conDescuento, valor: $(c.rebajado) });
    const grupos = (que: "impuesto" | "incluye", dice: string) => c.grupos.forEach((g) => totales.push({ que, dice: rellenar(dice, { NOMBRE: nombre, P: pct(g.tasa) }), nota: varias ? rellenar(t.sobre, { V: $(g.base) }) : undefined, valor: $(g.impuesto) }));
    if (impuesto === "suma") grupos("impuesto", "{NOMBRE} {P}");
    totales.push({ que: "total", dice: `${t.total} (${m.codigo})`, valor: $(c.total), fuerte: true });
    if (impuesto === "incluido") grupos("incluye", t.incluye);
    if (c.anticipo !== null) totales.push({ que: "anticipo", dice: `${t.anticipo} ${pct(anticipo!)}`, valor: $(c.anticipo) }, { que: "saldo", dice: t.saldo, valor: $(c.saldo!) });
  }
  return { problemas: R.lista, filas, totales, cuenta, moneda: m, D, varias, vence: vence || "", precios, impuesto, descuento, anticipo };
}
