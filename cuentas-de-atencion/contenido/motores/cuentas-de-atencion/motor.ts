// contenido/motores/cuentas-de-atencion/motor.ts — El motor de «cuentas-de-atencion», con el contrato de la caja común (src/lib/kop/contrato.ts).
//
// No hay archivo: la persona escribe unos números. La caja usa calcular() y enTexto() mientras se escribe; `convertir` hace lo mismo de una vez.
// Sin `armar` ni `comprobar`: no sale ningún archivo, y por eso tampoco hay sello. La prueba: ./prueba.mjs.
import type { MotorArchivo } from "../../../src/lib/kop/contrato";
import { fallar, sinLanzar } from "../../../src/lib/kop/fallo";
import { enTexto, type Codigo, type Como, type Respuesta, type Sale } from "./numeros";
import { campanas, dudas, pico, respuestaGuardada, ventas, type DudasEscritas, type GuardadaEscrita, type PicoEscrito, type VentaEscrita } from "./otras";
import { franjas, personas, ponerseAlDia, publicar, reparto, turno, type AlDiaEscrito, type Base, type FranjaEscrita, type PublicarEscrito, type RepartoEscrito, type TurnoEscrito } from "./personas";

export * from "./cuentas";
export * from "./numeros";
export * from "./otras";
export * from "./personas";

/** Lo escrito, tal cual, según la cuenta que se pide. */
export type Pedido =
  | { que: "personas"; d: Base } | { que: "franjas"; d: FranjaEscrita[]; base: Base } | { que: "al_dia"; d: AlDiaEscrito; base: Base } | { que: "turno"; d: TurnoEscrito; base: Base } | { que: "reparto"; d: RepartoEscrito; base: Base } | { que: "publicar"; d: PublicarEscrito; base: Base }
  | { que: "ventas"; d: VentaEscrita } | { que: "campanas"; d: VentaEscrita[] } | { que: "pico"; d: PicoEscrito } | { que: "guardada"; d: GuardadaEscrita } | { que: "dudas"; d: DudasEscritas };

export function calcular(p: Pedido, c: Como): Sale {
  switch (p.que) {
    case "personas": return personas(p.d, c);
    case "franjas": return franjas(p.d, p.base, c);
    case "al_dia": return ponerseAlDia(p.d, p.base, c);
    case "turno": return turno(p.d, p.base, c);
    case "reparto": return reparto(p.d, p.base, c);
    case "publicar": return publicar(p.d, p.base, c);
    case "ventas": return ventas(p.d, c);
    case "campanas": return campanas(p.d, c);
    case "pico": return pico(p.d, c);
    case "guardada": return respuestaGuardada(p.d, c);
    case "dudas": return dudas(p.d, c);
  }
}

export interface Opciones extends Como { pedido: Pedido }
export interface Hecho { respuesta: Respuesta; texto: string }
export const motor: MotorArchivo<Opciones, Hecho, Codigo> = {
  convertir: (_, extra) => sinLanzar(async () => {
    const { pedido, ...c } = extra!.opciones, s = calcular(pedido, c);
    if (!s.bien) return fallar(s.no.codigo);
    return { respuesta: s.r, texto: enTexto(s.r, c) };
  }, "no_se_pudo"),
};
