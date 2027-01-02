// contenido/motores/cuentas-de-estudio/motor.ts — El motor de «cuentas-de-estudio»: cuatro cuentas sobre lo que la persona pega, escribe o marca.
//
// Todo pasa en el navegador y no hay archivos: `convertir` recibe lo escrito en las opciones y entrega la cuenta. Nunca lanza: un «no» es un
// código de motor.yaml, con sus números en `datos`, y sus palabras están en ./textos.ts. La prueba: ./prueba.mjs.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { sinLanzar } from "../../../src/lib/kop/fallo";
import { comparar, type HechoComparar, type PedidoComparar } from "./comparar";
import { diario, type HechoDiario, type PedidoDiario } from "./diario";
import { Mala } from "./listas";
import { publico, type HechoPublico, type PedidoPublico } from "./publico";
import { repartir, type HechoRepartir, type PedidoRepartir } from "./repartir";

export * from "./comparar";
export * from "./diario";
export * from "./listas";
export * from "./publico";
export * from "./repartir";

export type Codigo = string;
export type Pedido = PedidoComparar | PedidoPublico | PedidoRepartir | PedidoDiario;
export type Hecho = HechoComparar | HechoPublico | HechoRepartir | HechoDiario;
export type Respuesta = { ok: true; interno: Hecho } | { ok: false; codigo: Codigo; datos?: Record<string, number> };

const cuenta = (p: Pedido): Hecho => (p.accion === "comparar" ? comparar(p) : p.accion === "publico" ? publico(p) : p.accion === "repartir" ? repartir(p) : diario(p));
/** Lo mismo que `convertir`, con los números del «no». */
export async function hacer(p: Pedido): Promise<Respuesta> {
  const r = await sinLanzar(async (): Promise<Respuesta> => {
    try { return { ok: true, interno: cuenta(p) }; } catch (e) { if (e instanceof Mala) return { ok: false, codigo: e.codigo, datos: e.datos }; throw e; }
  }, "no_se_pudo");
  return r.ok ? r.interno : r;
}
export const motor: MotorArchivo<Pedido, Hecho, Codigo> = {
  convertir: async (_, extra) => (extra ? hacer(extra.opciones) : { ok: false, codigo: "vacio" }),
};
