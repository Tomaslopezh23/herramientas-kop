// contenido/motores/cuentas-de-precio/descuento.ts — Hasta dónde se puede bajar un precio sin perder (accion «descuento»).
//
//   precio más bajo = (costo + comisión fija + ganancia pedida) ÷ (1 − comisión − impuesto ÷ (1 + impuesto))
//
// La comisión se cobra sobre lo que paga el cliente; el impuesto se saca de adentro del precio. El precio más bajo se redondea hacia arriba
// y el porcentaje hacia abajo: lo que se muestra nunca deja por debajo de lo pedido.
import { CERO, centavos, cmp, cuadrar, de, deCentavos, entre, leer, mas, menos, parte, por, signo, unidades, UNO, type CodigoNumero, type Como, type Fr } from "./numeros";

export const CAMPOS_DESCUENTO = { precio: "plata", costo: "plata", comision: "porcentaje", fija: "plata", impuesto: "porcentaje", ganancia: "plata", prueba: "porcentaje" } as const satisfies Record<string, Como>;
export type CampoDescuento = keyof typeof CAMPOS_DESCUENTO;
/** Lo escrito, tal cual. */
export type Descuento = Record<CampoDescuento, string> & { simbolo: string };
export const descuentoNuevo = (): Descuento => ({ precio: "", costo: "", comision: "", fija: "", impuesto: "", ganancia: "", prueba: "", simbolo: "" });

export type Mala = CodigoNumero | "precio_cero" | "prueba_mala";
/** En centavos, y suman `gana`. Los que no aplican no están. */
export interface Renglones { precio: bigint; impuesto?: bigint; comision?: bigint; fija?: bigint; costo: bigint; gana: bigint }
export interface Prueba {
  rebajado: bigint; pct: Fr; /** El descuento es tan chico que el precio no cambia. */ igual: boolean;
  /** Sin el costo no se sabe. */
  gana: bigint | null; signo: number; /** Gana, pero menos de lo que pidió. */ corto: boolean;
  ventas: bigint | null; /** Con lo que gana hoy o con lo que ganaría, vender más no lo arregla. */ noArregla: boolean;
}
export interface CuentaDescuento {
  malas: Partial<Record<CampoDescuento, Mala>>; faltan: ("precio" | "costo")[];
  estado: "falta" | "revisa" | "bien" | "sin_espacio" | "ya_pierdes" | "no_llegas" | "sin_precio";
  /** El descuento máximo, entero. Solo con `bien`. */
  maximo: number | null; minimo: bigint | null; hoy: Renglones | null; enMinimo: Renglones | null;
  /** Lo que quiere ganar por venta (null si no pidió nada). */
  pide: bigint | null; prueba: Prueba | null; costoCero: boolean;
}

export function calcularDescuento(d: Descuento): CuentaDescuento {
  const malas: CuentaDescuento["malas"] = {}, v: Partial<Record<CampoDescuento, Fr>> = {};
  for (const k of Object.keys(CAMPOS_DESCUENTO) as CampoDescuento[]) { const l = leer(d[k], CAMPOS_DESCUENTO[k]); if (l.que === "mal") malas[k] = l.codigo; else if (l.que === "bien") v[k] = l.v; }
  if (v.precio && centavos(v.precio) <= 0) { malas.precio = "precio_cero"; delete v.precio; }
  if (v.prueba && (signo(v.prueba) <= 0 || cmp(v.prueba, de(100)) >= 0)) { malas.prueba = "prueba_mala"; delete v.prueba; }
  const P = v.precio, C = v.costo, c = parte(v.comision ?? CERO), t = parte(v.impuesto ?? CERO), dentro = entre(t, mas(UNO, t)), fija = v.fija ?? CERO, g = v.ganancia ?? CERO, queda = menos(menos(UNO, c), dentro);
  const faltan = (["precio", "costo"] as const).filter((k) => !v[k] && !malas[k]);
  const r: CuentaDescuento = { malas, faltan, estado: "falta", maximo: null, minimo: null, hoy: null, enMinimo: null, pide: signo(g) > 0 ? centavos(g) : null, prueba: null, costoCero: !!C && signo(C) === 0 };
  /** Las opciones con algo mal escrito no se ignoran: sin ellas la cuenta sería otra. */
  const opcionMala = !!(malas.comision || malas.fija || malas.impuesto || malas.ganancia);
  const gana = (p: Fr) => menos(por(p, queda), mas(C!, fija));
  const renglones = (p: Fr): Renglones => {
    const x: [keyof Renglones, Fr][] = [["precio", p]], resta = (k: keyof Renglones, y: Fr) => { x.push([k, menos(CERO, y)]); };
    if (v.impuesto && signo(t) > 0) resta("impuesto", por(p, dentro));
    if (v.comision && signo(c) > 0) resta("comision", por(p, c));
    if (signo(fija) > 0) resta("fija", fija);
    resta("costo", C!);
    const total = centavos(gana(p)), l = cuadrar(x.map(([, y]) => y), total);
    return { ...Object.fromEntries(x.map(([k], i) => [k, l[i]])), gana: total } as unknown as Renglones;
  };

  if (Object.keys(malas).some((k) => k !== "prueba")) r.estado = "revisa";
  if (C && !opcionMala) {
    if (signo(queda) <= 0) r.estado = malas.precio ? "revisa" : "sin_precio";
    else {
      const min = entre(mas(C, fija, g), queda);
      r.minimo = centavos(min, "arriba");
      r.enMinimo = renglones(deCentavos(r.minimo));
      if (P) {
        r.hoy = renglones(P);
        const libre = por(entre(menos(P, min), P), de(100));
        if (signo(libre) < 0) r.estado = signo(gana(P)) < 0 ? "ya_pierdes" : "no_llegas";
        else {
          // Hacia abajo; y si al redondear el precio a centavos se pierde una fracción, uno menos.
          let m = Number(unidades(libre, 0, "abajo"));
          while (m > 0 && cmp(deCentavos(centavos(conMenos(P, de(m)))), min) < 0) m--;
          r.estado = m < 1 ? "sin_espacio" : "bien";
          r.maximo = m < 1 ? null : m;
        }
      }
    }
    if (P && signo(queda) <= 0) r.hoy = renglones(P);
  }
  if (P && v.prueba) {
    // Se cobra el precio que se ve: la ganancia sale de ese, ya en centavos.
    const rebajado = centavos(conMenos(P, v.prueba)), p: Prueba = { rebajado, pct: v.prueba, igual: rebajado === centavos(P), gana: null, signo: 0, corto: false, ventas: null, noArregla: false };
    if (C && !opcionMala) {
      const y = gana(deCentavos(rebajado)), hoy = gana(P);
      p.gana = centavos(y); p.signo = signo(y); p.corto = signo(y) >= 0 && cmp(y, g) < 0;
      if (signo(y) > 0 && signo(hoy) > 0) p.ventas = unidades(entre(por(de(10), hoy), y), 0, "arriba"); else p.noArregla = true;
    }
    r.prueba = p;
  }
  return r;
}
const conMenos = (p: Fr, pct: Fr) => por(p, menos(UNO, parte(pct)));
