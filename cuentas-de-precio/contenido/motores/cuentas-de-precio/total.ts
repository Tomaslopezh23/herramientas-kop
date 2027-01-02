// contenido/motores/cuentas-de-precio/total.ts — Cuánto se paga de verdad (accion «total»). El orden es fijo:
//   precio (o inicial + cuota × número) − descuento + impuesto sobre lo ya rebajado (y el envío, si se dijo) + envío + cargos en dinero
//   + cargos en porcentaje del precio ya rebajado; los porcentajes «de todo lo demás», al final y todos sobre la misma suma.
// Lo que no se sabe no se toma como cero: el total pasa a ser «al menos» y queda en la lista de lo que falta preguntar.
import { CERO, centavos, cmp, cuadrar, de, deCentavos, entre, leer, mas, menos, parte, por, signo, type CodigoNumero, type Como, type Fr } from "./numeros";

export const TOPES_TOTAL = { cargos: 8, cuotas: 360 };
export interface Cargo { id: number; nombre: string; valor: string; en: "dinero" | "porcentaje"; base: "precio" | "todo"; veces: "una" | "cada" }
export interface Total {
  modo: "contado" | "cuotas"; precio: string; descuento: string; descuentoEn: "dinero" | "porcentaje";
  inicial: string; cuota: string; numero: string; contado: string;
  /** Vacío: todavía no contesta. */
  envio: "" | "gratis" | "cuesta" | "no_se"; envioValor: string;
  impuesto: "" | "incluido" | "suma" | "no_se"; impuestoPct: string; impuestoEnvio: boolean;
  cargos: "" | "no" | "si" | "no_se"; lista: Cargo[]; simbolo: string;
}
let ultimo = 0;
export const cargoNuevo = (x: Partial<Cargo> = {}): Cargo => ({ id: ++ultimo, nombre: "", valor: "", en: "dinero", base: "precio", veces: "una", ...x });
export const totalNuevo = (): Total => ({ modo: "contado", precio: "", descuento: "", descuentoEn: "porcentaje", inicial: "", cuota: "", numero: "", contado: "", envio: "", envioValor: "", impuesto: "", impuestoPct: "", impuestoEnvio: false, cargos: "", lista: [cargoNuevo()], simbolo: "" });

export type MalaTotal = CodigoNumero | "precio_cero" | "descuento_mayor" | "cuotas_malas";
export interface Renglon {
  que: "precio" | "inicial" | "cuotas" | "descuento" | "impuesto" | "envio" | "cargo";
  /** En centavos. Null: no suma nada (incluido, gratis, no hay). */
  c: bigint | null;
  n?: number; cuota?: Fr; pct?: Fr; /** Sobre qué va el porcentaje. */ sobre?: "precio" | "todo" | "con_envio"; cargo?: number; nombre?: string; cada?: boolean;
}
export interface Pendiente { que: "envio" | "envio_valor" | "impuesto" | "impuesto_pct" | "cargos" | "cargo_valor" | "inicial"; cargo?: number; nombre?: string }
export interface CuentaTotal {
  /** Por campo; los de un cargo, «cargo.<id>». */
  malas: Record<string, MalaTotal>; faltan: ("precio" | "cuota" | "numero")[];
  estado: "falta" | "revisa" | "bien"; total: bigint | null; alMenos: boolean; renglones: Renglon[]; pendientes: Pendiente[];
  /** Contra qué se compara, cuánto más (o menos) es y en qué porcentaje. */
  contra: { cual: "precio" | "contado" | "cuotas"; c: bigint; dif: bigint; pct: Fr } | null;
  /** Lo que suben solo las cuotas, si además hay otras cosas en el total. */
  porCuotas: bigint | null;
}

export function calcularTotal(s: Total): CuentaTotal {
  const malas: CuentaTotal["malas"] = {}, faltan: CuentaTotal["faltan"] = [], pendientes: Pendiente[] = [], filas: (Omit<Renglon, "c"> & { v: Fr | null })[] = [];
  const lee = (k: string, x: string, como: Como): Fr | null => { const l = leer(x, como); if (l.que === "mal") malas[k] = l.codigo; return l.que === "bien" ? l.v : null; };
  const conValor = (k: string, x: string): Fr | null => { const v = lee(k, x, "plata"); if (v && centavos(v) <= 0) { malas[k] = "precio_cero"; return null; } return v; };
  const nada = (estado: "falta" | "revisa"): CuentaTotal => ({ malas, faltan, estado, total: null, alMenos: false, renglones: [], pendientes: [], contra: null, porCuotas: null });
  const cuotas = s.modo === "cuotas";
  let base = CERO, neto = CERO, contado: Fr | null = null, sinInicial = false;

  if (!cuotas) {
    const p = conValor("precio", s.precio);
    if (!p && !malas.precio) faltan.push("precio");
    const d = lee("descuento", s.descuento, s.descuentoEn === "dinero" ? "plata" : "porcentaje");
    base = neto = p ?? CERO;
    filas.push({ que: "precio", v: p });
    if (d && p) {
      const pct = s.descuentoEn === "porcentaje", v = pct ? por(p, parte(d)) : d;
      if (cmp(v, p) > 0) malas.descuento = "descuento_mayor";
      else if (signo(v) > 0) { neto = menos(p, v); filas.push({ que: "descuento", v: menos(CERO, v), pct: pct ? d : undefined }); }
    } else if (d && s.descuentoEn === "porcentaje" && cmp(d, de(100)) > 0) malas.descuento = "descuento_mayor";
  } else {
    const i = lee("inicial", s.inicial, "plata"), c = conValor("cuota", s.cuota), n = lee("numero", s.numero, "entero");
    contado = conValor("contado", s.contado);
    if (n && (cmp(n, de(1)) < 0 || cmp(n, de(TOPES_TOTAL.cuotas)) > 0)) malas.numero = "cuotas_malas";
    if (!c && !malas.cuota) faltan.push("cuota");
    if (!n && !malas.numero) faltan.push("numero");
    sinInicial = !i;
    if (i) filas.push({ que: "inicial", v: i }); else if (!malas.inicial) pendientes.push({ que: "inicial" });
    if (c && n) { filas.push({ que: "cuotas", v: por(c, n), n: Number(n.a), cuota: c }); base = neto = mas(i ?? CERO, por(c, n)); }
  }
  const veces = cuotas ? lee("numero", s.numero, "entero") ?? CERO : de(1);

  const envio = s.envio === "cuesta" ? lee("envioValor", s.envioValor, "plata") : null;
  if (s.envio === "" || s.envio === "no_se") pendientes.push({ que: "envio" });
  else if (s.envio === "cuesta" && !envio && !malas.envioValor) pendientes.push({ que: "envio_valor" });

  if (s.impuesto === "suma") {
    const t = lee("impuestoPct", s.impuestoPct, "porcentaje"), con = s.impuestoEnvio && !!envio;
    if (t) filas.push({ que: "impuesto", v: por(con ? mas(neto, envio) : neto, parte(t)), pct: t, sobre: con ? "con_envio" : "precio" });
    else if (!malas.impuestoPct) pendientes.push({ que: "impuesto_pct" });
  } else if (s.impuesto === "incluido") filas.push({ que: "impuesto", v: null });
  else pendientes.push({ que: "impuesto" });

  if (envio) filas.push({ que: "envio", v: envio }); else if (s.envio === "gratis") filas.push({ que: "envio", v: null });

  if (s.cargos === "si") {
    const leidos = s.lista.map((x, i) => ({ x, i: i + 1, nombre: x.nombre.trim(), v: lee(`cargo.${x.id}`, x.valor, x.en === "dinero" ? "plata" : "porcentaje") }));
    for (const { x, i, nombre, v } of leidos) if (!v && !malas[`cargo.${x.id}`]) pendientes.push({ que: "cargo_valor", cargo: i, nombre });
    if (!leidos.length) pendientes.push({ que: "cargos" });
    const va = (f: (x: Cargo) => boolean) => leidos.filter((y) => y.v && f(y.x));
    for (const { x, i, nombre, v } of va((x) => x.en === "dinero")) { const cada = cuotas && x.veces === "cada"; filas.push({ que: "cargo", v: cada ? por(v!, veces) : v, cargo: i, nombre, cada, n: cada ? Number(veces.a) : undefined, cuota: cada ? v! : undefined }); }
    for (const { i, nombre, v } of va((x) => x.en === "porcentaje" && x.base === "precio")) filas.push({ que: "cargo", v: por(neto, parte(v!)), pct: v!, sobre: "precio", cargo: i, nombre });
    const suma = mas(...filas.map((f) => f.v ?? CERO));
    for (const { i, nombre, v } of va((x) => x.en === "porcentaje" && x.base === "todo")) filas.push({ que: "cargo", v: por(suma, parte(v!)), pct: v!, sobre: "todo", cargo: i, nombre });
  } else if (s.cargos === "no") filas.push({ que: "cargo", v: null });
  else pendientes.push({ que: "cargos" });

  if (Object.keys(malas).length) return nada("revisa");
  if (faltan.length) return nada("falta");
  const exacto = mas(...filas.map((f) => f.v ?? CERO)), total = centavos(exacto), suman = filas.filter((f) => f.v), l = cuadrar(suman.map((f) => f.v!), total);
  const renglones = filas.map(({ v, ...f }): Renglon => ({ ...f, c: v ? l[suman.findIndex((y) => y.v === v && y.que === f.que && y.cargo === f.cargo)] : null }));
  const cual = contado ? "contado" : cuotas ? "cuotas" : "precio", ref = contado ?? base;
  const contra = sinInicial || signo(ref) <= 0 ? null : { cual, c: centavos(ref), dif: total - centavos(ref), pct: por(entre(menos(exacto, ref), ref), de(100)) } as const;
  const porCuotas = contado && !sinInicial && cmp(exacto, base) !== 0 && cmp(base, contado) !== 0 ? centavos(base) - centavos(contado) : null;
  return { malas, faltan, estado: "bien", total, alMenos: pendientes.length > 0, renglones, pendientes, contra, porCuotas };
}
/** El total otra vez, sumando los renglones que se ven. */
export const sumaRenglones = (k: CuentaTotal) => k.renglones.reduce((x, r) => x + (r.c ?? BigInt(0)), BigInt(0));
