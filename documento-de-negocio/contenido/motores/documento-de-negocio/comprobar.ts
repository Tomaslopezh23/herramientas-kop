// contenido/motores/documento-de-negocio/comprobar.ts — Abre el PDF que se va a entregar, saca lo que dice y vuelve a hacer la cuenta desde ahí.
import { abrirPdf, soltarPdf } from "../../../src/lib/kop/pdf/pdfjs";
import { cuentas } from "./cuentas";
import type { Rejas } from "./hoja-negocio";
import type { Leida } from "./negocio";
import { B0, B1, CERO, diez, releer, type Estilo, type Num } from "./numeros";
import { ABAJO, type Suma } from "./pdf";

interface Trozo { s: string; x: number; y: number; w: number; pagina: number }
/** El texto del PDF, sin el pie de cada hoja. `dentro`: nada se sale del papel; lo que se sale está en el archivo, pero nadie lo ve. */
async function trozos(f: File): Promise<{ paginas: number; lista: Trozo[]; dentro: boolean }> {
  const { doc } = await abrirPdf(f), lista: Trozo[] = []; let dentro = true;
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n), c = await p.getTextContent(), ancho = p.view[2];
    for (const i of c.items) if ("str" in i && i.str && i.transform[5] > ABAJO - 4) { lista.push({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, pagina: n }); if (i.str.trim() && (i.transform[4] < 0 || i.transform[4] + i.width > ancho || i.transform[5] > p.view[3])) dentro = false; }
    p.cleanup();
  }
  return { paginas: doc.numPages, lista, dentro };
}
const junto = (s: string) => s.normalize("NFKC").replace(/[\s\u00a0]+/g, "");
const igual = (a: Num | null, b: Num | null) => !!a && !!b && a.n * diez(b.d) === b.n * diez(a.d);

/** ¿Está todo lo que se escribió? Sin espacios: el PDF parte los renglones donde quiere. */
export function dicenLoMismo(lista: Trozo[], escrito: string[]): boolean { const todo = junto(lista.map((x) => x.s).join("")); return escrito.every((s) => todo.includes(junto(s))); }
/** Las sumas de un informe, otra vez, con los números como quedaron escritos. */
export const sumanBien = (sumas: Suma[], e: Estilo) => sumas.every((s) => { const l = s.partes.map((p) => releer(p, e)); if (l.some((x) => !x)) return false; const d = Math.max(0, ...l.map((x) => x!.d)); return igual({ n: l.reduce((a, x) => a + x!.n * diez(d - x!.d), B0), d }, releer(s.total, e)); });

/** Lee del papel cada renglón y cada total por su lugar, y rehace la cuenta. */
export function cuadra(lista: Trozo[], L: Leida, r: Rejas): boolean {
  const lineas: Trozo[][] = [];
  for (const t of lista) { const l = lineas.find((x) => x[0].pagina === t.pagina && Math.abs(x[0].y - t.y) < 1.5); if (l) l.push(t); else lineas.push([t]); }
  lineas.sort((a, b) => a[0].pagina - b[0].pagina || b[0].y - a[0].y);
  const e = L.moneda.estilo, en = (l: Trozo[], c: [number, number] | null) => (c ? l.filter((t) => t.x >= c[0] - 1 && t.x + t.w <= c[1] + 1).sort((a, b) => a.x - b.x).map((t) => t.s).join("") : ""), cifra = (s: string) => (/\d/.test(s) ? releer(s, e) : null);
  // Un renglón trae todas sus columnas de números; los totales van después del último.
  const filas: { cantidad: Num; precio: Num; tasa: Num; importe: string }[] = []; let ultima = -1;
  lineas.forEach((l, i) => {
    if (filas.length === L.filas.length) return;
    const cantidad = cifra(en(l, r.cantidad)), precio = r.precio ? cifra(en(l, r.precio)) : CERO, tasa = r.tasa ? cifra(en(l, r.tasa)) : L.cuenta?.grupos[0]?.tasa ?? CERO, importe = en(l, r.importe);
    if (!cantidad || !precio || !tasa || (r.importe && !cifra(importe))) return;
    filas.push({ cantidad, precio, tasa, importe }); ultima = i;
  });
  if (filas.length !== L.filas.length) return false;
  if (!L.precios || !L.cuenta) return !L.precios;
  const leidos = lineas.slice(ultima + 1).map((l) => en(l, r.totales)).filter((s) => cifra(s)).slice(0, L.totales.length); if (leidos.length !== L.totales.length) return false;
  const c = cuentas({ renglones: filas, impuesto: L.impuesto, descuento: L.descuento, anticipo: L.anticipo, D: L.D }), D = L.D, es = (s: string, n: bigint) => igual(cifra(s.replace(/^-/, "")), { n, d: D });
  let g = 0;
  const debe = L.totales.map((t) => (t.que === "suma" ? c.suma : t.que === "descuento" ? c.descuento : t.que === "rebajado" ? c.rebajado : t.que === "total" ? c.total : t.que === "anticipo" ? c.anticipo! : t.que === "saldo" ? c.saldo! : c.grupos[g++]?.impuesto ?? -B1));
  const a = (q: string) => { const i = L.totales.findIndex((t) => t.que === q); return i < 0 ? null : cifra(leidos[i])!; }, menos = a("anticipo"), saldo = a("saldo"), total = a("total");
  return filas.every((f, i) => es(f.importe, c.importes[i])) && debe.every((n, i) => es(leidos[i].replace(/^.*?-/, ""), n) && junto(leidos[i]) === junto(L.totales[i].valor))
    && (!menos || !saldo || igual({ n: menos.n * diez(D - menos.d) + saldo.n * diez(D - saldo.d), d: D }, total));
}
export async function abrirYLeer<T>(f: File, usar: (x: { paginas: number; lista: Trozo[]; dentro: boolean }) => T): Promise<T> { try { return usar(await trozos(f)); } catch (e) { soltarPdf(f); throw e; } }
