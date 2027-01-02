// contenido/motores/cuentas-de-redes/comun.ts — Lo que usan las cuatro cuentas: poner números en un texto, leer casillas y anotar qué falta.
import { formaPlural } from "../../../src/lib/kop/archivos";
import type { CodigoCampo, Hecho, Problema } from "./datos";
import { B0, cifras, escribir, estiloDe, leerComo, signoDe, type Como, type Estilo, type Fr, type Miles, type Num } from "./numeros";

/** Cambia cada {CLAVE} una sola vez: lo que escribió la persona puede traer llaves y no se toca. */
export const di = (t: string, v: Record<string, string | number> = {}) => t.replace(/\{([A-Z]+\d?)\}/g, (todo, k) => (k in v ? String(v[k]) : todo));
/** [uno, varios]: `n` decide cuál; lo que se escribe va en `v`. */
export const par = (n: number, p: readonly string[], v: Record<string, string | number> = {}) => di(n === 1 ? p[0] : formaPlural(n, p[1]), { N: n, ...v });
export const lista = (l: string[], lang: string) => { try { return new Intl.ListFormat(lang).format(l); } catch { return l.join(", "); } };
/** Cómo se escriben los números: el país del navegador, si habla el idioma de la página. */
export const localDe = (lang: string) => { const n = typeof navigator === "undefined" ? "" : navigator.language; return n && n.split("-")[0] === lang.split("-")[0] ? n : lang; };
export const estiloPara = (lang: string, miles: Miles, enteros: string[] = []): Estilo => estiloDe(localDe(lang), miles || signoDe(enteros.map((v) => ({ v, entero: true }))));
/** «=» o, si hubo que redondear, «≈». */
export const signo = (exacto: boolean) => (exacto ? "=" : "≈");
export const cifra = (a: Fr, dec: number, e: Estilo) => { const c = cifras(a, dec); return { s: escribir(c.v, e), exacto: c.exacto, igual: signo(c.exacto) }; };
/** Un número de JavaScript (segundos, Mbps), redondeado solo para mostrarlo. */
export const num = (x: number, dec: number, e: Estilo) => { const k = 10 ** dec; return escribir(cifras([BigInt(Math.round(x * k + 1e-7)), BigInt(k)], dec).v, e); };
export const copiable = (h: Omit<Hecho, "texto">, mas: string[] = []): Hecho => ({ ...h, texto: [h.grande, h.frase, ...h.cuenta, ...mas].filter(Boolean).join("\n") });

/** Lee casillas y anota lo que falte o no se entienda, con su lugar. */
export class Lector {
  problemas: Problema[] = [];
  constructor(private miles: Miles, private sinCentavos = false) {}
  mal(codigo: CodigoCampo, ruta: string, que?: string) { this.problemas.push({ codigo, ruta, que }); return null; }
  /** Null: vacía (o con un problema, ya anotado). Vacío no es cero. */
  lee(v: string, como: Como, ruta: string, que: string, o: { falta?: boolean; /** No puede ser cero. */ algo?: boolean } = {}): Num | null {
    const l = leerComo(v, como, this.miles, this.sinCentavos);
    if (l.que === "vacio") return o.falta ? this.mal("falta_dato", ruta, que) : null;
    if (l.que !== "bien") return this.mal(l.que === "largo" ? "numero_largo" : l.que === "dudoso" ? "numero_dudoso" : l.entero ? "numero_entero" : "numero_malo", ruta, que);
    return o.algo && l.v.n === B0 ? this.mal("divide_cero", ruta, que) : l.v;
  }
}
/** O el resultado, o lo que falta. */
export type Sale = { hecho: Hecho; problemas: [] } | { hecho: null; problemas: Problema[] };
export const falta = (p: Problema[]): Sale => ({ hecho: null, problemas: p });
