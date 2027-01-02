// contenido/motores/cuentas-de-estudio/comparar.ts — En qué coinciden dos personas que clasificaron lo mismo: los casos, lo que más se confunde y el kappa de Cohen.
import { Mala, conTope, igualar, leerTabla, limpiar, renglones } from "./listas";

/** Hasta cuántas respuestas distintas cabe la tabla de cuentas. */
export const TABLA = 12;
export interface PedidoComparar { accion: "comparar"; forma: "tabla" | "listas"; tabla: string; a: string; b: string; nombres: [string, string]; /** ¿La primera fila son títulos? Null: no lo ha dicho. */ titulos: boolean | null }
/** `caso`: su nombre; null si solo se sabe qué número es. */
interface Caso { n: number; caso: string | null; a: string; b: string }
export interface HechoComparar {
  accion: "comparar"; total: number; coinciden: number; sinRespuesta: number;
  distintos: Caso[]; confusiones: { a: string; b: string; n: number }[];
  respuestas: string[]; /** Filas: la primera persona. Columnas: la segunda. Null si hay más de TABLA respuestas. */ tabla: number[][] | null;
  /** En centésimas, para no perder decimales. Null: no se puede calcular. */ kappa: number | null;
  /** La respuesta que casi siempre usaron, si por eso el kappa sale bajo. */ casiSiempre: string | null;
  /** Los nombres que se escribieron o que traía la tabla; vacío si no hay. */ nombres: [string, string];
}

function leer(p: PedidoComparar): Caso[] {
  let casos: Caso[];
  if (p.forma === "listas") {
    const a = renglones(p.a), b = renglones(p.b);
    if (!a.length && !b.length) throw new Mala("vacio");
    if (a.length !== b.length) throw new Mala("largos_distintos", { A: a.length, B: b.length });
    casos = a.map((x, i) => ({ n: i + 1, caso: null, a: x, b: b[i] }));
  } else {
    const t = leerTabla(p.tabla);
    casos = t.filas.map(({ n, c }) => (t.ancho === 3 ? { n, caso: c[0] || null, a: c[1], b: c[2] } : { n, caso: null, a: c[0], b: c[1] }));
  }
  return casos;
}
const TITULO = /^(caso|casos|id|item|ítem|n|no|nº|n°|#|numero|nombre|comentarios?|mensajes?|textos?|cases?|number|comments?|text|name|(persona|evaluador|evaluadora|revisor|revisora|codificador|codificadora|juez|jueza|respuesta|etiqueta|codigo|categoria|rater|coder|reviewer|judge|annotator|person|answer|label|code|category|rating)( ?\w{1,2})?)$/;
const NUMERO = /^-?\d+([.,]\d+)?$/;
/** La misma respuesta. Entre números, «4,5» es «4.5» y «4,0» es «4»; «1.10» no es «1.1», que puede ser un código. */
const clave = (s: string) => { const k = igualar(s); return /^-?\d+[.,]\d{1,2}$/.test(k) ? k.replace(",", ".").replace(/\.0+$/, "") : k; };
function parecen(casos: Caso[]): boolean {
  if (casos.length < 3) return false;
  const [x, ...resto] = casos, hay = new Set<string>(), a = igualar(x.a), b = igualar(x.b);
  for (const c of resto) { hay.add(igualar(c.a)); hay.add(igualar(c.b)); }
  if (x.caso && TITULO.test(igualar(x.caso))) return true;
  if (!a || !b || hay.has(a) || hay.has(b)) return false;
  // Una pregunta de más molesta; una fila de títulos contada como un caso cambia el resultado sin que se note.
  const numeros = [...hay].every((s) => !s || NUMERO.test(s)) && !NUMERO.test(a) && !NUMERO.test(b), sinEsquina = !x.caso && resto.every((c) => c.caso);
  return TITULO.test(a) || TITULO.test(b) || numeros || sinEsquina || (a !== b && hay.size < resto.length);
}
/** Lo que se ve mientras se pega: cuántos casos hay y si la primera fila parece de títulos. Null si todavía no se entiende. */
export function mirarCasos(p: PedidoComparar): { casos: number; titulos: string[] | null } | null {
  try {
    const l = leer(p), si = parecen(l);
    return { casos: l.length - (si && p.titulos ? 1 : 0), titulos: si ? [l[0].caso, l[0].a, l[0].b].filter((x): x is string => !!x) : null };
  } catch (e) { if (e instanceof Mala) return null; throw e; }
}

export function comparar(p: PedidoComparar): HechoComparar {
  let casos = leer(p), nombres = p.nombres.map(limpiar) as [string, string];
  if (parecen(casos)) {
    if (p.titulos === null) throw new Mala("falta_titulos");
    if (p.titulos) {
      const [x, ...resto] = casos;
      if (igualar(x.a) !== igualar(x.b)) nombres = [nombres[0] || x.a, nombres[1] || x.b];
      casos = resto.map((c) => ({ ...c, n: c.n - x.n }));
    }
  }
  conTope(casos.length);
  const van = casos.filter((c) => igualar(c.a) && igualar(c.b)), total = van.length;
  if (!total) throw new Mala("sin_casos");
  const num = new Map<string, number>(), respuestas: string[] = [], de = (s: string) => { const k = clave(s); let i = num.get(k); if (i === undefined) { num.set(k, (i = respuestas.length)); respuestas.push(s); } return i; };
  const cruces = new Map<number, number>(), filas: number[] = [], columnas: number[] = [], distintos: Caso[] = [], pares = new Map<string, { a: string; b: string; n: number }>();
  let coinciden = 0;
  for (const c of van) {
    const i = de(c.a), j = de(c.b);
    filas[i] = (filas[i] ?? 0) + 1;
    columnas[j] = (columnas[j] ?? 0) + 1;
    cruces.set(i * 20_000 + j, (cruces.get(i * 20_000 + j) ?? 0) + 1);
    if (i === j) { coinciden++; continue; }
    distintos.push(c);
    const [x, y] = i < j ? [i, j] : [j, i], k = `${x}-${y}`, ya = pares.get(k);
    if (ya) ya.n++; else pares.set(k, { a: respuestas[x], b: respuestas[y], n: 1 });
  }
  // (po − pe) / (1 − pe), todo por total²: con enteros no hay decimales que se pierdan.
  let azar = 0, mayor = 0, cual = 0;
  respuestas.forEach((_, i) => { const a = filas[i] ?? 0, b = columnas[i] ?? 0; azar += a * b; if (a + b > mayor) { mayor = a + b; cual = i; } });
  const abajo = total * total - azar, arriba = total * coinciden - azar;
  const kappa = abajo === 0 ? null : (Math.sign(arriba) * Math.round((Math.abs(arriba) * 100) / abajo)) || 0;
  return {
    accion: "comparar", total, coinciden, sinRespuesta: casos.length - total, distintos, confusiones: [...pares.values()].sort((a, b) => b.n - a.n), respuestas,
    tabla: respuestas.length <= TABLA ? respuestas.map((_, i) => respuestas.map((__, j) => cruces.get(i * 20_000 + j) ?? 0)) : null,
    kappa, casiSiempre: kappa !== null && coinciden < total && coinciden / total >= 0.7 && mayor / (2 * total) >= 0.8 ? respuestas[cual] : null, nombres,
  };
}
