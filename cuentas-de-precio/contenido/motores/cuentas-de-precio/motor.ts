// contenido/motores/cuentas-de-precio/motor.ts — El motor de «cuentas-de-precio», con el contrato de la caja común (src/lib/kop/contrato.ts).
//
// Tres calculadoras, sin archivos: la persona escribe. La caja usa calcularDescuento(), contarCombos() y calcularTotal() mientras se escribe;
// `convertir` hace lo mismo de una vez y dice con un código qué impide el resultado. Sin `armar` ni `comprobar`: no sale ningún archivo, y por
// eso tampoco hay sello. La prueba: ./prueba.mjs.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { contarCombos, hayCombos, type Combos, type CuentaCombos } from "./combos";
import { textoCombos, textoDescuento, textoTotal, type ComoSale } from "./copias";
import { calcularDescuento, type CuentaDescuento, type Descuento, type Mala } from "./descuento";
import { calcularTotal, type CuentaTotal, type MalaTotal, type Total } from "./total";

export * from "./combos";
export * from "./copias";
export * from "./descuento";
export * from "./guardado";
export * from "./numeros";
export * from "./total";

export type Codigo = Mala | MalaTotal | "vacio" | "falta_dato" | "falta_ofrecer" | "no_alcanza" | "no_se_pudo";
export type Opciones = ComoSale & ({ accion: "descuento"; datos: Descuento } | { accion: "combos"; datos: Combos } | { accion: "total"; datos: Total });
export type Hecho = { texto: string; cuenta: CuentaDescuento | CuentaCombos | CuentaTotal };

/** Qué impide el resultado, o null. Lo mal escrito va primero: es lo que se puede corregir ya. */
export function impideDescuento(d: Descuento, k: CuentaDescuento): Codigo | null {
  const mala = Object.values(k.malas)[0];
  return mala ?? (k.faltan.length === 2 && !d.prueba.trim() ? "vacio" : k.faltan.length ? "falta_dato" : null);
}
export function impideCombos(s: Combos, k: CuentaCombos): Codigo | null {
  const mala = [...k.cosas.flatMap((x) => [x.noHay, x.noApartados]), ...(k.comparten ? k.combos.map((c) => c.noOfrece) : [])].find((x) => x && x !== "vacio") as Codigo | undefined;
  if (mala) return mala;
  if (!hayCombos(s)) return "vacio";
  if (k.combos.every((c) => c.vacio) || k.combos.some((c) => c.faltaDe.length)) return "falta_dato";
  return !k.completo ? "falta_ofrecer" : !k.alcanza ? "no_alcanza" : null;
}
export function impideTotal(s: Total, k: CuentaTotal): Codigo | null {
  const mala = Object.values(k.malas)[0];
  return mala ?? (k.estado !== "falta" ? null : [s.precio, s.cuota, s.numero, s.inicial].every((x) => !x.trim()) ? "vacio" : "falta_dato");
}

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones;
    if (o.accion === "descuento") { const k = calcularDescuento(o.datos), no = impideDescuento(o.datos, k); if (no) fallar(no); return { cuenta: k, texto: textoDescuento(o.datos, k, o) }; }
    if (o.accion === "combos") { const k = contarCombos(o.datos), no = impideCombos(o.datos, k); if (no) fallar(no); return { cuenta: k, texto: textoCombos(o.datos, k, o) }; }
    const k = calcularTotal(o.datos), no = impideTotal(o.datos, k); if (no) fallar(no); return { cuenta: k, texto: textoTotal(k, o) };
  }, "no_se_pudo"),
};
