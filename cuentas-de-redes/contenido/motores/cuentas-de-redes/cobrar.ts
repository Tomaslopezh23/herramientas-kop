// contenido/motores/cuentas-de-redes/cobrar.ts — Qué precio dar (quien crea) y hasta cuánto pagar (la marca). Dinero con enteros (BigInt), en la
// unidad más pequeña; se redondea una sola vez por cuenta. Ninguna red publica tarifas: aquí no hay ningún precio nuestro.
import { cifra, copiable, di, falta, Lector, lista, par, signo, type Sale } from "./comun";
import { CASOS, PIEZAS, type DeCobrar } from "./datos";
import { B0, B1, B100, corto, diez, entre, enUnidades, escribir, fr, leerComo, monedaDe, plata, por, redondo, signoDe, type Fr, type Moneda, type Num } from "./numeros";
import type { Dice } from "./textos";

const MIL = BigInt(1000);
/** La moneda, y cómo se escriben sus números. En una sin centavos, «1.500» no tiene dudas. */
export function monedaPara(d: DeCobrar, lang: string): Moneda {
  const sin = monedaDe(d.moneda, lang, "").dec === 0, dinero = [d.hora, d.gastos, d.alMes, d.porMil, d.antesCobro, d.deja, d.propio, d.ofrecen, d.precio, d.otros, d.ganancia], cuentas = [d.vistas, d.antesVistas, ...Object.values(d.ventas)];
  return monedaDe(d.moneda, lang, d.miles || signoDe([...dinero.map((v) => ({ v, entero: sin })), ...cuentas.map((v) => ({ v, entero: true }))]));
}
export const plataDe = (v: Num, m: Moneda) => plata(v, m, v.d ? Math.max(2, m.dec) : 0);

/** Un atajo: algo ÷ algo, ya escrito para la casilla. Null si falta uno de los dos. */
function atajo(a: string, b: string, comoB: "numero" | "cuenta", veces: bigint, d: DeCobrar, lang: string): { valor: string; dice: string } | null {
  const m = monedaPara(d, lang), x = leerComo(a, "plata", d.miles, m.dec === 0), y = leerComo(b, comoB, d.miles);
  if (x.que !== "bien" || y.que !== "bien" || y.v.n === B0) return null;
  const D = m.dec ? 2 : 0, f = por(entre(fr(x.v), fr(y.v)), [veces, B1]), v = corto(redondo(f[0] * diez(D), f[1]), D);
  return v.n === B0 ? null : { valor: escribir(v, { miles: "", coma: m.estilo.coma }), dice: plataDe(v, m) };
}
export const valorHora = (d: DeCobrar, lang: string) => atajo(d.alMes, d.horasMes, "numero", B1, d, lang);
export const valorMil = (d: DeCobrar, lang: string) => atajo(d.antesCobro, d.antesVistas, "cuenta", MIL, d, lang);

export function cobrar(d: DeCobrar, t: Dice, lang: string): Sale { return d.modo === "crea" ? crea(d, t, lang) : marca(d, t, lang); }

function herramientas(d: DeCobrar, t: Dice, lang: string) {
  const m = monedaPara(d, lang), D = Math.max(2, m.dec), L = new Lector(d.miles, m.dec === 0);
  const u = (v: Num) => enUnidades(v, D), /** En una moneda sin centavos, el resultado tampoco los tiene. */ paso = m.dec ? B1 : diez(D), r = (f: Fr) => redondo(f[0] * diez(D), f[1] * paso) * paso, S = (f: Fr) => signo(r(f) * f[1] === f[0] * diez(D)), $ = (x: bigint) => plataDe(corto(x, D), m), n = (v: Num) => escribir(v, m.estilo);
  return { m, L, u, r, S, $, n, D, T: t.cobrar };
}

function crea(d: DeCobrar, t: Dice, lang: string): Sale {
  const { L, u, r, S, $, n, D, T, m } = herramientas(d, t, lang), E = T.campos;
  if (![d.horas, d.hora, d.gastos, d.vistas, d.porMil, d.propio, d.ofrecen].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "horas" }]);
  const van = PIEZAS.filter((k) => d.piezas[k] > 0), total = van.reduce((a, k) => a + d.piezas[k], 0), publica = total - d.piezas.inedito;
  if (!total) L.mal("sin_piezas", "piezas.reel");
  const horas = L.lee(d.horas, "numero", "horas", E.horas, { falta: true, algo: true }), hora = L.lee(d.hora, "plata", "hora", E.hora, { falta: true, algo: true }), gastos = L.lee(d.gastos, "plata", "gastos", E.gastos);
  const conVistas = !!(d.vistas.trim() || d.porMil.trim()), vistas = L.lee(d.vistas, "cuenta", "vistas", E.vistas, { falta: conVistas }), porMil = L.lee(d.porMil, "plata", "porMil", E.porMil, { falta: conVistas });
  const meses = d.anuncios ? L.lee(d.meses, "numero", "meses", E.meses, { falta: true, algo: true }) : null, pct = d.anuncios ? L.lee(d.porcentaje, "numero", "porcentaje", E.porcentaje, { falta: true, algo: true }) : null;
  const deja = d.exclusiva ? L.lee(d.deja, "plata", "deja", E.deja, { falta: true }) : null, propio = L.lee(d.propio, "plata", "propio", E.propio, { algo: true }), ofrecen = L.lee(d.ofrecen, "plata", "ofrecen", E.ofrecen);
  if (L.problemas.length) return falta(L.problemas);

  const gasto = gastos ? u(gastos) : B0, trabajo = por(fr(horas!), fr(hora!)), minimo = r(trabajo) + gasto, cuenta = [di(T.cuentaMinimo, { CUENTA: `${n(horas!)} × ${$(u(hora!))}${gasto ? ` + ${$(gasto)}` : ""}`, S: S(trabajo), TOTAL: $(minimo) })], notas: string[] = [];
  let base = minimo;
  if (vistas && porMil) {
    if (publica) { const f = por(por(fr(vistas), fr(porMil)), [BigInt(publica), MIL]), v = r(f); cuenta.push(di(T.cuentaVistas, { CUENTA: `${n(vistas)} ÷ ${n({ n: MIL, d: 0 })} × ${$(u(porMil))}${publica > 1 ? ` × ${publica}` : ""}`, S: S(f), TOTAL: $(v) })); if (v > base) base = v; }
    if (d.piezas.inedito) notas.push(T.ineditoNota);
  }
  if (propio) { base = u(propio); cuenta.push(di(T.cuentaPropio, { TOTAL: $(base) })); }
  const deAnuncios = meses && pct ? por(por([base, diez(D)], fr(pct)), [fr(meses)[0], fr(meses)[1] * B100]) : null, anuncios = deAnuncios ? r(deAnuncios) : B0, extra = deja ? u(deja) : B0, suma = base + anuncios + extra;
  const nMeses = meses ? par(meses.d || meses.n !== B1 ? 2 : 1, T.meses, { N: n(meses) }) : "";
  if (deAnuncios) cuenta.push(di(T.cuentaAnuncios, { CUENTA: `${$(base)} × ${di(t.pct, { N: n(pct!) })} × ${nMeses}`, S: S(deAnuncios), TOTAL: $(anuncios) }));
  if (extra) cuenta.push(di(T.cuentaDeja, { TOTAL: $(extra) }));
  if (anuncios || extra) cuenta.push(`${[base, anuncios, extra].filter(Boolean).map($).join(" + ")} = ${$(suma)}`);

  const bajo = base < minimo, piezas = lista(van.map((k) => (k === "otro" && d.otro.trim() ? `${d.piezas.otro} × ${d.otro.trim()}` : par(d.piezas[k], T.piezas[k]))), lang);
  if (total > 1) { const c = r([base, BigInt(total) * diez(D)]), x = { P: $(c), IGUAL: c * BigInt(total) === base ? "=" : "≈", BASE: $(base), N: total }; cuenta.push(di(T.porPieza, x)); if (van.length > 1) notas.push(T.porPiezaNota); }
  if (anuncios) notas.push(T.anunciosNota);
  const mensaje = [T.mensaje.hola, "", di(T.mensaje.incluye, { QUE: piezas }), di(T.mensaje.precio, { P: $(base) }), ...(anuncios ? [di(T.mensaje.anuncios, { MESES: nMeses, P: $(anuncios) })] : []), ...(extra ? [di(T.mensaje.exclusiva, { P: $(extra) })] : []), ...(suma !== base ? [di(T.mensaje.total, { P: $(suma) })] : []), "",
    di(T.mensaje.moneda, { M: m.codigo }), ...(anuncios ? [] : [T.mensaje.sinAnuncios]), T.mensaje.cierre].join("\n");
  let ofrece: string | undefined;
  if (ofrecen) { const o = u(ofrecen), dif = o - minimo; ofrece = (dif < B0 ? di(T.ofreceFalta, { P: $(-dif), MIN: $(minimo) }) : dif ? di(T.ofreceSobra, { P: $(dif), MIN: $(minimo) }) : di(T.ofreceJusto, { MIN: $(minimo) })) + (o < suma ? " " + di(T.ofrecePrecio, { P: $(suma - o) }) : ""); }
  const h = copiable({ grande: $(suma), frase: di(bajo ? T.fraseBajo : T.frase, { MIN: $(minimo), P: $(minimo - base) }), cuenta, notas, mensaje, ofrecen: ofrece, aviso: bajo ? di(T.bajo, { P: $(minimo - base) }) : undefined });
  return { hecho: h, problemas: [] };
}

function marca(d: DeCobrar, t: Dice, lang: string): Sale {
  const { L, u, r, S, $, n, D, T, m } = herramientas(d, t, lang), E = T.campos;
  if (![d.precio, d.otros, d.ganancia, ...Object.values(d.ventas), d.recibes, d.sirven].some((x) => x.trim())) return falta([{ codigo: "vacio", ruta: "precio" }]);
  const precio = L.lee(d.precio, "plata", "precio", E.precio), otros = L.lee(d.otros, "plata", "otros", E.otros), gana = L.lee(d.ganancia, "plata", "ganancia", E.ganancia, { falta: true, algo: true });
  const ventas = CASOS.map((k) => ({ k, v: L.lee(d.ventas[k], "cuenta", `ventas.${k}`, `${E.ventas}: ${T.casos[k]}`) })), hay = ventas.filter((x): x is { k: typeof x.k; v: Num } => !!x.v);
  const pares = !!(d.recibes.trim() || d.sirven.trim()), recibes = L.lee(d.recibes, "cuenta", "recibes", E.recibes, { falta: pares, algo: true }), sirven = L.lee(d.sirven, "cuenta", "sirven", E.sirven, { falta: pares });
  if (recibes && sirven && (sirven.n === B0 || sirven.n > recibes.n)) L.mal("piezas_malas", "sirven", E.sirven);
  if (!precio && !L.problemas.length && (!hay.length || pares)) L.mal("falta_dato", "precio", E.precio);
  if (L.problemas.length) return falta(L.problemas);
  const gasto = otros ? u(otros) : B0, menos = gasto ? ` − ${$(gasto)}` : "", cuenta: string[] = [], notas: string[] = [], topes = new Map<string, bigint>();
  for (const { k, v } of hay) {
    const f = por(fr(v), fr(gana!)), x = r(f) - gasto, tope = x < B0 ? B0 : x; topes.set(k, tope);
    cuenta.push(`${di(T.siCaso[k])}: ${n(v)} × ${$(u(gana!))}${menos} ${x < B0 ? "<" : S(f)} ${$(tope)}`);
    if (!tope) notas.push(di(T.noAlcanza, { CASO: T.siCaso[k] }));
  }
  let necesita = "";
  if (precio) {
    const todo = u(precio) + gasto, g = u(gana!), v = (todo + g - B1) / g, dos = cifra([todo, g], 2, m.estilo), exacto = v * g === todo; necesita = par(v === B1 ? 1 : 2, T.ventas, { N: n({ n: v, d: 0 }) });
    cuenta.push(di(T.cuentaVentas, { CUENTA: `${gasto ? `(${$(u(precio))} + ${$(gasto)})` : $(u(precio))} ÷ ${$(g)}`, N: exacto ? `= ${necesita}` : `${dos.igual} ${dos.s}. ${di(T.haciaArriba, { N: necesita })}` }));
  }
  if (precio && recibes && sirven) { const c = r([u(precio), sirven.n * diez(D)]); cuenta.push(di(T.cuentaPieza, { CUENTA: `${$(u(precio))} ÷ ${n(sirven)}`, S: c * sirven.n === u(precio) ? "=" : "≈", P: $(c), R: n(recibes) })); }
  const cual = (["normal", "mal", "bien"] as const).find((k) => topes.has(k));
  let grande = necesita, frase = di(T.fraseVentas, { P: precio ? $(u(precio)) : "" });
  if (cual) {
    grande = $(topes.get(cual)!); frase = di(T.fraseMarca, { CASO: T.siCaso[cual].toLowerCase() });
    if (precio) frase += " " + di(u(precio) <= topes.get(cual)! ? T.conviene : T.noConviene, { P: $(u(precio)), N: necesita });
  }
  return { hecho: copiable({ grande, frase, cuenta, notas: [...notas, T.marcaNota] }), problemas: [] };
}
