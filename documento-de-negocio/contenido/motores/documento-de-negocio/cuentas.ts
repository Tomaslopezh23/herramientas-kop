// contenido/motores/documento-de-negocio/cuentas.ts — Las cuentas de una cotización o una orden, con enteros en la unidad más pequeña.
//
// Un solo orden: renglones, menos descuento, más impuesto sobre lo ya rebajado, total; anticipo y saldo salen del total. El impuesto se
// calcula una vez por porcentaje, no por renglón, y el descuento se reparte entre los porcentajes sin perder ni un centavo.
import { fallar } from "../../../src/lib/kop/fallo";
import { B0, B10, B15, B100, diez, enUnidades, redondo, type Num } from "./numeros";

export interface Pedido {
  renglones: { cantidad: Num; precio: Num; tasa: Num }[];
  impuesto: "no" | "suma" | "incluido";
  descuento: { porcentaje: Num } | { valor: Num } | null;
  /** En porcentaje del total. */
  anticipo: Num | null;
  /** Cuántos decimales lleva todo el documento. */
  D: number;
}
export interface Grupo { tasa: Num; /** Lo que suman sus renglones, ya rebajado. */ base: bigint; impuesto: bigint }
export interface Cuenta { importes: bigint[]; suma: bigint; descuento: bigint; rebajado: bigint; grupos: Grupo[]; total: bigint; anticipo: bigint | null; saldo: bigint | null }
/** Nadie cotiza más que esto: casi siempre es un número pegado dos veces. */
export const TOPE = B10 ** B15;

const parte = (x: bigint, p: Num) => redondo(x * p.n, B100 * diez(p.d));
export function cuentas(p: Pedido): Cuenta {
  const importes = p.renglones.map((r) => { const d = r.cantidad.d + r.precio.d, x = r.cantidad.n * r.precio.n; return d <= p.D ? x * diez(p.D - d) : redondo(x, diez(d - p.D)); });
  const suma = importes.reduce((a, b) => a + b, B0), q = p.descuento, descuento = !q ? B0 : "valor" in q ? enUnidades(q.valor, p.D) : parte(suma, q.porcentaje);
  if (suma > TOPE * diez(p.D)) fallar("numero_largo");
  if (descuento > suma) fallar("descuento_mayor");
  const grupos: (Grupo & { resto: bigint })[] = [];
  importes.forEach((x, i) => { const t = p.renglones[i].tasa, g = grupos.find((y) => y.tasa.n * diez(t.d) === t.n * diez(y.tasa.d)); if (g) g.base += x; else grupos.push({ tasa: t, base: x, impuesto: B0, resto: B0 }); });
  // El descuento, entre los porcentajes, en proporción: lo que sobra va a los restos más grandes.
  if (descuento) {
    let falta = descuento;
    for (const g of grupos) { const x = descuento * g.base, d = x / suma; g.resto = x % suma; g.base -= d; falta -= d; }
    for (const g of [...grupos].sort((a, b) => (a.resto === b.resto ? 0 : a.resto > b.resto ? -1 : 1))) { if (!falta) break; g.base--; falta--; }
  }
  for (const g of grupos) g.impuesto = p.impuesto === "no" ? B0 : p.impuesto === "suma" ? parte(g.base, g.tasa) : redondo(g.base * g.tasa.n, B100 * diez(g.tasa.d) + g.tasa.n);
  const rebajado = suma - descuento, total = p.impuesto === "suma" ? grupos.reduce((a, g) => a + g.impuesto, rebajado) : rebajado, anticipo = p.anticipo ? parte(total, p.anticipo) : null;
  return { importes, suma, descuento, rebajado, grupos: grupos.map(({ tasa, base, impuesto }) => ({ tasa, base, impuesto })), total, anticipo, saldo: anticipo === null ? null : total - anticipo };
}
