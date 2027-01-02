// contenido/motores/cuentas-de-precio/copias.ts — Lo que se copia, en cada una de las tres. Nunca lleva lo que le cuesta a la persona, su
// comisión ni su ganancia: se manda a un cliente o se publica.
import { ofrecidos, type Combos, type CuentaCombos } from "./combos";
import type { CuentaDescuento, Descuento } from "./descuento";
import { cantidad, centavos, conSimbolo, dinero, leer, numero, pon, type Estilo, type Fr } from "./numeros";
import type { Caja } from "./textos";
import type { CuentaTotal, Pendiente, Renglon } from "./total";

/** Cómo se escribe: los textos, el idioma, los signos de los números y el de la moneda. */
export interface ComoSale { t: Caja; lang: string; e: Estilo; simbolo: string }
export const plata = (c: bigint, x: ComoSale) => conSimbolo(dinero(c, x.e), x.simbolo, x.lang);
/** Un valor tal cual lo escribió, con todos sus decimales. */
export const valor = (v: Fr, x: ComoSale) => conSimbolo(/^\d+$/.test(numero(v, { miles: "", coma: "." })) ? dinero(centavos(v), x.e) : numero(v, x.e).replace(/([.,]\d)$/, "$10"), x.simbolo, x.lang);
export const pct = (v: Fr, x: ComoSale, d?: number) => pon(x.t.porCiento, { N: numero(v, x.e, d) });

/** «Antes 80.000, ahora 64.000 (20 % menos)». Vacío si no ha probado un descuento, o si con él no cambia el precio. */
export function textoDescuento(d: Descuento, k: CuentaDescuento, x: ComoSale): string {
  const p = leer(d.precio, "plata");
  return p.que === "bien" && k.prueba && !k.prueba.igual ? pon(x.t.descuento.historia, { A: plata(centavos(p.v), x), B: plata(k.prueba.rebajado, x), N: pct(k.prueba.pct, x) }) : "";
}

export const nombreCosa = (s: Combos, id: number, x: ComoSale) => { const i = s.cosas.findIndex((y) => y.id === id); return s.cosas[i]?.nombre.trim() || pon(x.t.combos.cosaN, { N: cantidad(i + 1, x.e) }); };
export const nombreCombo = (s: Combos, i: number, x: ComoSale) => s.combos[i].nombre.trim() || pon(x.t.combos.comboN, { N: cantidad(i + 1, x.e) });
export const lista = (l: string[], lang: string) => { try { return new Intl.ListFormat(lang).format(l); } catch { return l.join(", "); } };
const veces = (n: number, nombre: string, x: ComoSale) => pon(x.t.combos.veces, { N: cantidad(n, x.e), NOMBRE: nombre });
export const queLleva = (s: Combos, i: number, x: ComoSale) => s.cosas.filter((y) => (s.combos[i].lleva[y.id] ?? 0) > 0).map((y) => veces(s.combos[i].lleva[y.id], nombreCosa(s, y.id, x), x)).join(", ");
export const nVeces = veces;
/** Vacío si todavía no se sabe cuántos se ofrecen, o si no alcanza. */
export function textoCombos(s: Combos, k: CuentaCombos, x: ComoSale): string {
  if (!k.completo || !k.alcanza) return "";
  const t = x.t.combos, n = ofrecidos(k), suelto = k.cosas.filter((c) => !c.blanca && c.sobra !== null && c.sobra > 0);
  return [
    t.copiaTitulo, ...s.combos.flatMap((_, i) => (n[i] === null ? [] : [pon(t.copiaCombo, { NOMBRE: nombreCombo(s, i, x), N: cantidad(n[i]!, x.e), LLEVA: queLleva(s, i, x) })])),
    suelto.length ? pon(t.copiaSuelto, { LISTA: suelto.map((c) => veces(c.sobra!, nombreCosa(s, c.id, x), x)).join(", ") }) : t.copiaNada,
  ].join("\n");
}

export const nombreCargo = (r: { nombre?: string; cargo?: number }, x: ComoSale) => r.nombre || pon(x.t.total.cargoN, { N: cantidad(r.cargo ?? 1, x.e) });
/** Lo que dice un renglón a la izquierda, y de dónde sale. */
export function rotulo(r: Renglon, x: ComoSale): { que: string; nota: string } {
  const t = x.t.total, p = r.pct ? pct(r.pct, x) : "", n = r.n === undefined ? "" : cantidad(r.n, x.e), v = r.cuota ? valor(r.cuota, x) : "";
  if (r.que === "cargo") return r.c === null ? { que: t.r.cargos, nota: "" } : { que: nombreCargo(r, x), nota: r.cada ? pon(t.nota.cada, { N: n, V: v }) : r.pct ? pon(r.sobre === "todo" ? t.nota.todo : t.nota.precio, { N: p }) : "" };
  if (r.que === "cuotas") return { que: t.r.cuotas, nota: pon(t.nota.cuotas, { N: n, V: v }) };
  return { que: t.r[r.que], nota: !r.pct ? "" : r.que === "impuesto" ? pon(r.sobre === "con_envio" ? t.nota.conEnvio : t.nota.precio, { N: p }) : p };
}
/** Lo que dice a la derecha. */
export const importe = (r: Renglon, x: ComoSale) => (r.c !== null ? plata(r.c, x) : r.que === "envio" ? x.t.total.gratis : r.que === "impuesto" ? x.t.total.incluido : x.t.total.noHay);
export const pregunta = (p: Pendiente, x: ComoSale) => pon(x.t.total.preguntas[p.que], { NOMBRE: p.que === "cargo_valor" ? nombreCargo(p, x) : "" });
export function textoTotal(k: CuentaTotal, x: ComoSale): string {
  if (k.total === null) return "";
  const t = x.t.total;
  return [
    t.copiaTitulo, ...k.renglones.map((r) => { const { que, nota } = rotulo(r, x); return pon(nota ? t.copiaNota : t.copiaLinea, { QUE: que, NOTA: nota, V: importe(r, x) }); }),
    pon(k.alMenos ? t.alMenos : t.totalEs, { V: plata(k.total, x) }),
    ...(k.pendientes.length ? ["", t.copiaFalta, ...k.pendientes.map((p) => `- ${pregunta(p, x)}`)] : []), "", t.copiaFin,
  ].join("\n");
}
