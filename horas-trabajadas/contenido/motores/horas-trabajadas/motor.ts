// contenido/motores/horas-trabajadas/motor.ts — El motor de «horas-trabajadas», con el contrato de la caja común (src/lib/kop/contrato.ts).
//
// No hay archivo: la persona escribe. La caja usa contar() y resumen() mientras se escribe; `convertir` hace lo mismo de una vez. Sin `armar`
// ni `comprobar`: no sale ningún archivo, y por eso tampoco hay sello. La prueba: ./prueba.mjs.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { contar, queImpide, type Codigo, type Cuenta, type Semana } from "./cuentas";
import { resumen, type Como } from "./resumen";

export * from "./cuentas";
export * from "./guardado";
export * from "./resumen";

export interface Opciones extends Como { accion: "semana"; semana: Semana }
export interface Hecho { cuenta: Cuenta; texto: string }

export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  convertir: (_, extra) => sinLanzar(async () => {
    const o = extra!.opciones, cuenta = contar(o.semana), no = queImpide(cuenta);
    if (no) fallar(no);
    return { cuenta, texto: resumen(cuenta, o) };
  }, "no_se_pudo"),
};
