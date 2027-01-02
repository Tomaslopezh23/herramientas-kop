// contenido/motores/documento-de-negocio/informe.ts — El informe de redes: del mes o de una campaña.
//
// Lo de anuncios y lo que no van en casillas separadas. El alcance cuenta cuentas distintas, y la misma puede estar en dos lados: no se
// suma ni se resta nunca. Se suman visualizaciones, interacciones, clics e inversión, y solo si todas las redes lo tienen. Una casilla
// vacía no es cero, y «no está separado» se dice así.
import { rellenar } from "../../../src/lib/kop/archivos";
import { corta, delMes } from "./fechas";
import { limpio } from "./letra";
import { MEJOR, METRICAS, PUBLICACION, SUMABLES, type Informe, type Metrica } from "./modelo";
import { B0, B10, B100, B1000, escribir, estiloDe, monedaDe, plata, redondo, type Moneda, type Num } from "./numeros";
import { GRIS, junto, papel, type Columna, type Nodo, type Papel } from "./pdf";
import { hayAlgo, Revision, type Problema } from "./problemas";
import type { TextosPdf } from "./textos";

const mas = (a: Num, b: Num): Num => { const d = Math.max(a.d, b.d), p = (x: Num) => x.n * B10 ** BigInt(d - x.d); return { n: p(a) + p(b), d }; };
/** La suma, o null si falta alguno: una casilla vacía no es cero. */
export const suma = (l: (Num | null)[]): Num | null => (l.length && l.every(Boolean) ? (l as Num[]).reduce(mas) : null);

export interface Valor { v: Num; /** El del mes anterior. */ antes: Num | null }
export interface Medida { que: Metrica; junto: boolean; sin: Valor | null; con: Valor | null; /** Lo escrito junto, o la suma de las dos si se puede sumar. */ todo: Valor | null }
export interface InformeLeido {
  problemas: Problema[]; moneda: Moneda; redes: { red: string; medidas: Medida[]; invertido: Num | null }[];
  /** En todas las redes: solo lo que se puede sumar y está en todas. */ total: Medida[]; invertido: Num | null;
  publicaciones: { red: string; formato: string; fecha: string; enlace: { va: string; dice: string } | null; anuncios: "sin" | "con" | "no"; n: Record<"vis" | "alcance" | "inter" | "clics", Num | null> }[];
  mejores: { i: number; enlace: { va: string; dice: string } | null }[]; usos: Num | null; ventas: Num | null;
}
export const CAMPOS = ["vis", "alcance", "inter", "clics"] as const;

/** «antes 1.200», y debajo «+300 (+25 %)». Si antes fue 0 no hay porcentaje: se dice «antes 0». */
export function cambio(x: Valor, t: TextosPdf, e: ReturnType<typeof estiloDe>): string {
  if (!x.antes) return "";
  const antes = rellenar(t.antes, { N: escribir(x.antes, e) }), d = Math.max(x.v.d, x.antes.d), u = (y: Num) => y.n * B10 ** BigInt(d - y.d), dif = u(x.v) - u(x.antes), base = u(x.antes), abs = dif < B0 ? -dif : dif, signo = dif > B0 ? "+" : dif < B0 ? "-" : "";
  if (!dif) return `${antes}\n${t.igual}`;
  const cuanto = signo + escribir({ n: abs, d }, e);
  if (base <= B0) return `${antes}\n${cuanto}`;
  // Un decimal solo cuando es menos de 10 %.
  const decimas = redondo(abs * B1000, base), p = decimas === B0 ? t.casiNada : signo + rellenar(t.pct, { N: escribir(decimas < B100 ? { n: decimas, d: 1 } : { n: redondo(abs * B100, base), d: 0 }, e) });
  return `${antes}\n${cuanto} (${p})`;
}

export function leerInforme(d: Informe, t: TextosPdf, lang: string): InformeLeido {
  const R = new Revision(d.miles), moneda = monedaDe(d.moneda, lang, d.miles), vacios = { redes: [] as InformeLeido["redes"], total: [] as Medida[], publicaciones: [] as InformeLeido["publicaciones"] };
  const sale: InformeLeido = { problemas: R.lista, moneda, ...vacios, invertido: null, mejores: [], usos: null, ventas: null };
  if (!limpio(d.cliente)) R.pon("falta_nombre", "cliente");
  if (!d.campana) {
    d.redes.forEach((r, i) => {
      const medidas = METRICAS.flatMap((que): Medida[] => {
        const m = r[que], q = `redes.${i}.${que}.`, signo = que === "nuevos", lee = (k: "sin" | "con" | "todo", a: "antesSin" | "antesCon" | "antesTodo"): Valor | null => { const v = R.entero(m[k], q + k, signo), antes = d.comparar ? R.entero(m[a], q + a, signo) : null; return v && { v, antes }; };
        if (m.junto) { const todo = lee("todo", "antesTodo"); return todo ? [{ que, junto: true, sin: null, con: null, todo }] : []; }
        const sin = lee("sin", "antesSin"), con = lee("con", "antesCon"); if (!sin && !con) return [];
        const v = SUMABLES.includes(que) ? suma([sin?.v ?? null, con?.v ?? null]) : null;
        return [{ que, junto: false, sin, con, todo: v && { v, antes: suma([sin!.antes, con!.antes]) } }];
      });
      const invertido = R.num(r.invertido, `redes.${i}.invertido`), algo = medidas.length || invertido;
      if (!limpio(r.red) && algo) R.pon("falta_red", `redes.${i}.red`);
      if (limpio(r.red) && algo) sale.redes.push({ red: limpio(r.red), medidas, invertido });
    });
    if (!sale.redes.length && !R.lista.some((p) => p.ruta.startsWith("redes"))) R.pon("falta_numero", d.redes.length ? `redes.0.${limpio(d.redes[0].red) ? (d.redes[0].vis.junto ? "vis.todo" : "vis.sin") : "red"}` : "redes");
    if (sale.redes.length > 1) for (const que of SUMABLES) {
      const l = sale.redes.map((r) => r.medidas.find((m) => m.que === que)), junta = (k: "sin" | "con" | "todo"): Valor | null => { const v = suma(l.map((m) => m?.[k]?.v ?? null)); return v && { v, antes: suma(l.map((m) => m?.[k]?.antes ?? null)) }; }, todo = junta("todo");
      if (todo) { const separado = l.every((m) => m && !m.junto); sale.total.push({ que, junto: !separado, sin: separado ? junta("sin") : null, con: separado ? junta("con") : null, todo }); }
    }
    if (sale.redes.length > 1) sale.invertido = suma(sale.redes.map((r) => r.invertido));
    d.mejores.forEach((m, i) => { if (!hayAlgo({ ...m, img: null }, MEJOR) && !m.img) return; if (!limpio(m.que)) R.pon("falta_titulo", `mejores.${i}.que`); sale.mejores.push({ i, enlace: R.enlace(m.enlace, `mejores.${i}.enlace`) }); });
  } else {
    d.publicaciones.forEach((p, i) => {
      if (!hayAlgo({ ...p, anuncios: "" }, PUBLICACION)) return;
      const q = `publicaciones.${i}.`; if (!limpio(p.red)) R.pon("falta_red", q + "red");
      sale.publicaciones.push({ red: limpio(p.red), formato: limpio(p.formato), fecha: R.dia(p.fecha, q + "fecha"), enlace: R.enlace(p.enlace, q + "enlace"), anuncios: p.anuncios, n: Object.fromEntries(CAMPOS.map((k) => [k, R.entero(p[k], q + k)])) as InformeLeido["publicaciones"][number]["n"] });
    });
    if (!sale.publicaciones.length) R.pon("falta_red", d.publicaciones.length ? "publicaciones.0.red" : "publicaciones");
    sale.invertido = R.num(d.invertido, "invertido"); sale.ventas = R.num(d.ventas, "ventas"); sale.usos = R.entero(d.usos, "usos");
  }
  // Lo de la otra pestaña no sale, así que tampoco estorba.
  R.letras(d.campana ? { ...d, redes: [], mejores: [], hizo: "", aprendio: "", sigue: "", autor: d.autor } : { ...d, publicaciones: [], capturas: [], cupon: "", nombreCampana: "" });
  return sale;
}

const con = (l: (Nodo | false | "" | null | undefined)[]) => l.filter(Boolean) as Nodo[];
export async function hojaInforme(d: Informe, L: InformeLeido, lang: string, t: TextosPdf): Promise<{ pdf: Blob; papel: Papel }> {
  const P = await papel(d.hoja, d.color, t), e = L.moneda.estilo, N = (v: Num) => escribir(v, e), $ = (v: Num) => plata(v, L.moneda, v.d ? Math.max(2, L.moneda.dec) : L.moneda.dec), gris = { color: GRIS, fontSize: 8.5 };
  const titulo = d.campana ? t.tituloCampana : t.tituloInforme, sub = d.campana ? limpio(d.nombreCampana) : d.mes ? delMes(d.mes, lang) : "", mayus = sub && !d.campana ? sub[0].toLocaleUpperCase(lang) + sub.slice(1) : sub;
  const cabeza: Nodo = { columns: con([{ width: P.ancho - (d.logo ? 186 : 0), stack: con([
    P.x(titulo, { bold: true, fontSize: P.cabe(titulo, 22, P.ancho - (d.logo ? 190 : 0), 13), color: P.acento, lineHeight: 1.1 }), mayus && P.x(mayus, { fontSize: 13, bold: true, margin: [0, 2, 0, 0] }),
    { text: con([P.x(t.para, { color: GRIS }), { text: "  " }, P.x(d.cliente, { bold: true })]), margin: [0, 8, 0, 0] }, limpio(d.autor) && { text: [P.x(t.preparo, { color: GRIS }), { text: "  " }, P.x(d.autor)] },
  ]) }, d.logo && { width: 170, stack: [P.imagen(d.logo, 170, 70, { alignment: "right" })] }]), columnGap: 16 };
  const raya: Nodo = { canvas: [{ type: "line", x1: 0, y1: 0, x2: P.ancho, y2: 0, lineWidth: 1.5, lineColor: d.color }], margin: [0, 12, 0, 0] };
  const content: Nodo[] = [cabeza, raya];
  const apunta = (partes: (Num | null)[], total: Num) => P.sumas.push({ partes: partes.map((x) => N(x!)), total: N(total) });

  if (!d.campana) {
    content.push(...P.seccion(t.hizo, d.hizo));
    const celda = (x: Valor | null, fuerte = false): Nodo => (x ? { stack: con([P.x(N(x.v), { bold: fuerte, fontSize: P.cabe(N(x.v), 11, 100, 7), noWrap: true }), x.antes && P.x(cambio(x, t, e), { ...gris, fontSize: 7.5 })]) } : { text: "" });
    const tablaDe = (medidas: Medida[], rotulo: string, ayuda: boolean, pegado: Nodo | null): Nodo => {
      const separa = medidas.some((m) => !m.junto), n = separa ? 3 : 1, w = separa ? 112 : 170, cols: Columna[] = [{ ancho: P.ancho - w * n }, ...Array.from({ length: n }, () => ({ ancho: w, derecha: true }))];
      const filas = medidas.map((m): Nodo[] => {
        const nombre: Nodo = { stack: con([P.x(t.metricas[m.que], { bold: true }), ayuda && P.x(t.explica[m.que], gris), m.junto && P.x(t.noSeparado, gris)]) };
        if (!separa) return [nombre, celda(m.todo, true)];
        if (m.junto) return [nombre, { text: "" }, { text: "" }, celda(m.todo, true)];
        if (m.todo && m.sin && m.con) apunta([m.sin.v, m.con.v], m.todo.v);
        return [nombre, celda(m.sin), celda(m.con), m.todo ? celda(m.todo, true) : SUMABLES.includes(m.que) ? { text: "" } : P.x(t.noSeSuma, gris)];
      });
      return P.tabla(cols, [rotulo, ...(separa ? [t.sinAnuncios, t.conAnuncios, t.enTotal] : [t.valor])], filas, { tam: 10, pegado });
    };
    const vistas = new Set<Metrica>();
    L.redes.forEach((r, i) => {
      const inv: Nodo | null = r.invertido ? { text: [P.x(t.invertido, { color: GRIS }), { text: "  " }, P.x($(r.invertido), { bold: true })], margin: [6, 8, 0, 0] } : null, nueva = r.medidas.some((m) => !vistas.has(m.que)); r.medidas.forEach((m) => vistas.add(m.que));
      if (i === 0) content.push(P.titulo(t.losNumeros, { margin: [0, 18, 0, 2], headlineLevel: 1 }));
      content.push({ margin: [0, 8, 0, 6], ...(r.medidas.length ? tablaDe(r.medidas, r.red, nueva, inv) : { stack: con([P.x(r.red, { bold: true }), inv]) }) });
    });
    if (L.total.length || L.invertido) {
      for (const m of L.total) { const l = L.redes.map((r) => r.medidas.find((x) => x.que === m.que)!); apunta(l.map((x) => x.todo!.v), m.todo!.v); if (m.sin && m.con) { apunta(l.map((x) => x.sin!.v), m.sin.v); apunta(l.map((x) => x.con!.v), m.con.v); } }
      if (L.invertido) P.sumas.push({ partes: L.redes.map((r) => $(r.invertido!)), total: $(L.invertido) });
      const inv: Nodo | null = L.invertido ? { text: [P.x(t.invertidoTotal, { color: GRIS }), { text: "  " }, P.x($(L.invertido), { bold: true })], margin: [6, 8, 0, 0] } : null;
      content.push({ margin: [0, 8, 0, 6], ...(L.total.length ? tablaDe(L.total, t.todasLasRedes, false, inv) : { stack: con([inv]) }) });
    }
    if (L.redes.length > 1 && L.redes.some((r) => r.medidas.some((m) => m.que === "alcance")) || L.redes.some((r) => r.medidas.some((m) => m.que === "alcance" && !m.junto))) content.push(P.x(t.porQueAlcance, { ...gris, margin: [0, 2, 0, 0] }));
    L.mejores.forEach(({ i, enlace }, k) => {
      const m = d.mejores[i], texto = con([P.x([limpio(m.que), limpio(m.red)].filter(Boolean).join(" · "), { bold: true, fontSize: 11 }), limpio(m.porque) && P.x(m.porque, { margin: [0, 3, 0, 0] }), enlace && P.x(enlace.dice, { ...gris, link: enlace.va, decoration: "underline", margin: [0, 3, 0, 0] })]);
      content.push({ unbreakable: junto(m.porque), stack: con([k === 0 && P.titulo(t.mejores), { columns: con([m.img && { width: 110, stack: [P.imagen(m.img, 110, 140)] }, { width: P.ancho - (m.img ? 124 : 0), stack: texto }]), columnGap: 14, margin: [0, 0, 0, 12] }]) });
    });
    content.push(...P.seccion(t.aprendio, d.aprendio), ...P.seccion(t.sigue, d.sigue), ...P.seccion(t.notas, d.notas));
  } else {
    const hay = CAMPOS.filter((k) => L.publicaciones.some((p) => p.n[k])), w = 78, cols: Columna[] = [{ ancho: P.ancho - w * hay.length }, ...hay.map(() => ({ ancho: w, derecha: true }))], cuenta = (v: Num | null): Nodo => (v ? P.x(N(v), { fontSize: P.cabe(N(v), 10, w - 12, 6, false), noWrap: true }) : { text: "" });
    const filas = L.publicaciones.map((p): Nodo[] => [{ stack: con([P.x([p.red, p.formato].filter(Boolean).join(" · "), { bold: true }), P.x([p.fecha && corta(p.fecha, lang), p.anuncios === "sin" ? t.sinAnuncios : p.anuncios === "con" ? t.conAnuncios : t.noSeparado].filter(Boolean).join(" · "), gris), p.enlace && P.x(p.enlace.dice, { ...gris, link: p.enlace.va, decoration: "underline" })]) }, ...hay.map((k) => cuenta(p.n[k]))]);
    const todas = L.publicaciones, varias = todas.length > 1, sinA = todas.filter((p) => p.anuncios === "sin"), conA = todas.filter((p) => p.anuncios === "con"), suman = hay.filter((k) => k !== "alcance" && suma(todas.map((p) => p.n[k])));
    const filaTotal = (dice: string, l: typeof todas, fuerte: boolean): Nodo[] => [P.x(dice, { bold: fuerte }), ...hay.map((k): Nodo => {
      if (k === "alcance") return fuerte ? P.x(t.noSeSuma, gris) : { text: "" };
      const v = suma(l.map((p) => p.n[k])); if (!v || (!fuerte && !suman.includes(k))) return { text: "" };
      apunta(l.map((p) => p.n[k]), v); return { ...cuenta(v), bold: fuerte };
    })];
    const totales = varias && suman.length ? [...(sinA.length && conA.length && sinA.length + conA.length === todas.length ? [filaTotal(t.sinAnuncios, sinA, false), filaTotal(t.conAnuncios, conA, false)] : []), filaTotal(t.total, todas, true)] : [];
    const pegado: Nodo | null = totales.length ? { table: { widths: cols.map((c) => c.ancho - 12), body: totales.map((f) => f.map((c, i) => ({ alignment: cols[i].derecha ? "right" : "left", ...c }))) }, layout: { hLineWidth: (i: number) => (i === 0 ? 1.2 : 0), vLineWidth: () => 0, hLineColor: () => d.color, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 5, paddingBottom: () => 3, fillColor: () => P.claro } } : null;
    if (todas.length) content.push(P.titulo(rellenar(todas.length === 1 ? t.unaPublicacion : t.publicaciones, { N: todas.length }), { headlineLevel: 1 }), P.tabla(cols, [t.publicacion, ...hay.map((k) => t.metricas[k])], filas, { tam: 10, pegado }));
    if (hay.length) content.push({ stack: hay.map((k) => ({ text: con([P.x(t.metricas[k] + ":", { bold: true }), { text: " " }, P.x(t.explica[k])]) })), ...gris, margin: [0, 10, 0, 0] });
    if (hay.includes("alcance") && varias) content.push(P.x(t.porQueAlcance, { ...gris, margin: [0, 4, 0, 0] }));
    const datos = ([[t.invertido, L.invertido && $(L.invertido)], [t.cupon, limpio(d.cupon)], [t.usos, L.usos && N(L.usos)], [t.ventas, L.ventas && $(L.ventas)]] as const).filter(([, v]) => v).map(([k, v]): Nodo => ({ stack: [P.x(k, gris), P.x(v as string, { bold: true, fontSize: P.cabe(v as string, 14, P.ancho / 4 - 12, 7) })] }));
    if (datos.length) content.push({ unbreakable: true, stack: [P.titulo(t.ademas), P.rejilla(datos, 4)] });
    content.push(...P.seccion(t.comentario, d.notas));
    const capturas = d.capturas.filter((c) => c.img).map((c): Nodo => ({ stack: con([P.imagen(c.img!, (P.ancho - 24) / 3, 300), limpio(c.pie) && P.x(c.pie, { ...gris, margin: [0, 3, 0, 0] })]) }));
    for (let i = 0; i < capturas.length; i += 3) content.push({ unbreakable: true, stack: con([i === 0 && P.titulo(t.capturas), P.rejilla(capturas.slice(i, i + 3), 3)]) });
  }
  const pdf = await P.listo(content, { titulo: [titulo, mayus].filter(Boolean).join(" · "), lang });
  return { pdf, papel: P };
}
