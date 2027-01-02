// contenido/motores/tarjeta-de-cupos/modelo.ts — De lo que la persona escribió a lo que la imagen dice, ya en palabras: con lo mismo se
// dibuja (./reparto.ts) y se copia en texto. Lo ocupado, lo lleno y lo agotado se marcan aquí, una sola vez.
import { formaPlural } from "../../../src/lib/kop/archivos";
import { fallar } from "../../../src/lib/kop/fallo";
import { columnasDe, cuentasDe, diceFecha, diceHora, estadoDe, horaDe, hoyDe, mayuscula, porciento, raya, relojDe, tallasDe, TOPES, type Accion, type Citas, type Colecta, type Cupos, type Datos, type Diseno, type Estado, type Medida, type Por, type Tallas } from "./datos";
import type { Caja } from "./textos";

export type Textos = Caja["tarjeta"];
export interface Foto { img: CanvasImageSource; w: number; h: number }
export type Cuerpo =
  | { que: "citas"; dias: { nombre: string; horas: { dice: string; ocupada: boolean }[] }[] }
  | { que: "cupos"; filas: { nombre: string; cuando: string; dice: string; lleno: boolean }[] }
  | { que: "tallas"; columnas: string[] | null; filas: { talla: string; estados: Estado[] }[]; palabras: [no: string, hay: string, una: string]; foto: Foto | null }
  | { que: "colecta"; forma: "termometro" | "barra"; /** De 0 a 1: lo lleno. */ parte: number; pct: string; cifras: string; falta: string; equipos: { nombre: string; dice: string; parte: number }[]; /** Las cuatro marcas, o las diez de la hoja vacía con su valor. */ rayas: { en: number; dice: string }[]; vacio: boolean };
export interface Modelo { accion: Accion; lang: string; rtl: boolean; medida: Medida; papel: "carta" | "a4"; diseno: Diseno; titulo: string; negocio: string; sub: string[]; hacer: string; hasta: string; actualizado: string; cuerpo: Cuerpo; /** Lo mismo, para el chat. */ texto: string }

const limpio = (s: string) => s.normalize("NFC").replace(/[\p{Cc}\u2028\u2029]+/gu, " ").replace(/\s+/g, " ").trim();
/** Cambia {X}. Sin la llave no toca nada: lo que la persona escribió puede traer cualquier letra. */
export const pon = (t: string, v: Record<string, string | number>) => t.replace(/\{([A-Z]+)\}/g, (x, k) => (k in v ? String(v[k]) : x));
type Par = readonly string[];
/** Dos frases seguidas, sin repetir el punto de «3 p. m.». */
const seguidas = (l: (string | 0)[]) => l.filter((x): x is string => !!x).reduce((a, b) => a + (a.endsWith(".") ? " " : ". ") + b);
/**
 * «Queda 1 cupo» o «Quedan {N} cupos», con el número como se escribe en ese idioma. En ruso, serbio o letón el 21 pide la forma del 1:
 * se usa, pero con su número, porque la imagen no puede decir «1» cuando quedan 21.
 */
const par = (n: number, [uno, varios]: Par, lang: string, v: Record<string, string> = {}) => {
  const comoUno = n !== 1 && typeof varios !== "string" && /1/.test(uno) && new Intl.PluralRules(lang).select(n) === "one";
  return pon(n === 1 ? uno : comoUno ? uno.replace("1", "{N}") : formaPlural(n, varios), { ...v, N: new Intl.NumberFormat(lang).format(n) });
};

/** Un monto en centavos, como se escribe en ese idioma. */
export function dineroDe(d: Pick<Colecta, "que" | "simbolo" | "palabra">, lang: string) {
  const s = limpio(d.que === "dinero" ? d.simbolo : d.palabra);
  // El euro va antes o después según el idioma; los demás símbolos, antes.
  const detras = d.que === "otra" || (s === "€" && new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).formatToParts(1).at(-1)?.type === "currency");
  return (c: number) => {
    const n = new Intl.NumberFormat(lang, { useGrouping: "always" as unknown as boolean, minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100);
    const m = d.que === "otra" && c % 100 ? new Intl.NumberFormat(lang, { useGrouping: "always" as unknown as boolean, maximumFractionDigits: 2 }).format(c / 100) : n;
    return !s ? m : detras ? `${m}\u00a0${s}` : Array.from(s).length > 1 ? `${s}\u00a0${n}` : s + n;
  };
}
const pctDe = (n: number, lang: string) => new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 }).format(n / 100);

/** Lo que falta para poder guardar, o null. En el orden en que se llena. */
export function faltaAlgo<A extends Accion>(accion: A, datos: Por[A], lang: string): string | null {
  if (accion === "citas") {
    const d = datos as Citas, hs = d.dias.flatMap((x) => x.horas);
    return !hs.length ? "vacio" : d.ocupadas === "ocultas" && hs.every((h) => h.o) ? "todo_ocupado" : null;
  }
  if (accion === "cupos") {
    const d = datos as Cupos, l = d.filas.filter((f) => f.nombre.trim() || f.cuando.trim() || f.quedan !== null || f.total !== null);
    return !l.length ? "vacio" : l.some((f) => !f.nombre.trim()) ? "falta_nombre" : l.some((f) => f.quedan === null) ? "falta_cupos" : l.some((f) => f.total !== null && f.quedan! > f.total) ? "quedan_mas" : null;
  }
  if (accion === "tallas") {
    const d = datos as Tallas, l = tallasDe(d, lang), cs = columnasDe(d);
    if (!l.length) return "sin_tallas";
    if (l.length > TOPES.tallas) return "muchas_tallas";
    if (!cs.some((c) => l.some((x) => estadoDe(c, x)))) return "vacio";
    return d.separar !== "nada" && cs.some((c) => !c.nombre.trim()) ? "falta_nombre" : null;
  }
  const d = datos as Colecta, c = cuentasDe(d);
  if (!d.meta.trim() && !d.va.trim() && !c.equipos.length) return "vacio";
  if (c.meta === null) return "meta_mala";
  if (d.medida === "hoja" && d.vacio) return null;
  if (c.va === null) return "monto_malo";
  return d.porEquipos && !c.equipos.length ? "falta_equipo" : c.equipos.some((e) => !e.nombre) ? "falta_nombre" : null;
}

/** Arma lo que dice la imagen. Con datos a medias también sirve: la vista en vivo lo necesita. */
export function modeloDe<A extends Accion>(accion: A, datos: Por[A], t: Textos, lang: string, ahora: Date, foto: Foto | null = null): Modelo {
  const d = datos as Datos, sub: string[] = [], renglones: string[] = [];
  let propuesto = "", cuerpo: Cuerpo, hasta = "", reloj = relojDe(lang);
  if (accion === "citas") {
    const c = d as Citas, tachadas = c.ocupadas === "tachadas", todas = c.dias.flatMap((x) => x.horas);
    reloj = c.reloj;
    const dias = c.dias.map((x) => ({ nombre: mayuscula(diceFecha(x.fecha, lang), lang), horas: x.horas.filter((h) => tachadas || !h.o).map((h) => ({ dice: diceHora(h.h, lang, c.reloj), ocupada: h.o })) })).filter((x) => x.horas.length);
    propuesto = todas.length && todas.every((h) => h.o) ? t.agendaLlena : t.agenda;
    if (limpio(c.servicio)) sub.push(limpio(c.servicio));
    for (const x of dias) {
      const libres = x.horas.filter((h) => !h.ocupada).map((h) => h.dice), no = x.horas.filter((h) => h.ocupada).map((h) => h.dice);
      renglones.push(`${x.nombre}: ${seguidas([libres.join(" · "), no.length && pon(t.ocupadas, { HORAS: no.join(" · ") })])}`);
    }
    cuerpo = { que: "citas", dias };
  } else if (accion === "cupos") {
    const c = d as Cupos, n = (x: number) => new Intl.NumberFormat(lang).format(x);
    const filas = c.filas.filter((f) => f.nombre.trim() || f.cuando.trim()).map((f) => {
      const q = f.quedan, dice = q === null ? "" : q === 0 ? t.lleno : c.numero === "pocos" && q > c.pocos ? t.hay[c.palabra] : f.total ? par(q, t.quedanDe[c.palabra], lang, { T: n(f.total) }) : par(q, t.quedan[c.palabra], lang);
      return { nombre: limpio(f.nombre), cuando: limpio(f.cuando), dice, lleno: q === 0 };
    });
    propuesto = filas.length && filas.every((f) => f.lleno) ? t.todoLleno : t.ultimos[c.palabra];
    for (const f of filas) renglones.push(`${[f.nombre, f.cuando].filter(Boolean).join(", ")}: ${f.dice}`);
    cuerpo = { que: "cupos", filas };
  } else if (accion === "tallas") {
    const c = d as Tallas, cs = columnasDe(c), ls = tallasDe(c, lang).slice(0, TOPES.tallas), nombres = cs.map((x, i) => limpio(x.nombre) || `${c.separar === "color" ? t.color : t.sede} ${i + 1}`);
    const filas = ls.map((talla) => ({ talla, estados: cs.map((x) => estadoDe(x, talla)) })).filter((f) => c.agotadas === "tachadas" || f.estados.some(Boolean));
    propuesto = t.tallas;
    if (limpio(c.producto)) sub.push(limpio(c.producto));
    cs.forEach((_, i) => {
      const hay = filas.filter((f) => f.estados[i]).map((f) => (f.estados[i] === 2 ? `${f.talla} (${t.una})` : f.talla)), no = filas.filter((f) => !f.estados[i]).map((f) => f.talla);
      const dice = hay.length || no.length ? seguidas([hay.join(" · "), no.length && pon(t.agotadas, { TALLAS: no.join(" · ") })]) : "";
      renglones.push(c.separar === "nada" ? dice : `${nombres[i]}: ${dice}`);
    });
    cuerpo = { que: "tallas", columnas: c.separar === "nada" ? null : nombres, filas, palabras: [t.no, t.si, t.una], foto };
  } else {
    const c = d as Colecta, k = cuentasDe(c), $ = dineroDe(c, lang), meta = k.meta, va = k.va ?? 0, vacio = c.medida === "hoja" && c.vacio, todo = c.mostrar === "todo";
    const p = meta ? porciento(va, meta) : 0, mayor = Math.max(1, ...k.equipos.map((e) => e.lleva ?? 0));
    const pct = !meta || vacio ? "" : va > 0 && p < 1 ? pon(t.menosDe, { P: pctDe(1, lang) }) : pctDe(p, lang);
    const cifras = !meta ? "" : vacio ? pon(t.meta, { B: $(meta) }) : todo ? pon(t.van, { A: $(va), B: $(meta) }) : "", resta = meta ? meta - va : 0;
    const falta = !meta || vacio ? "" : resta <= 0 ? t.cumplida : todo ? pon(resta === 100 ? t.falta[0] : formaPlural(resta / 100, t.falta[1]), { A: $(resta) }) : "";
    propuesto = t.meta1;
    if (c.hasta) hasta = pon(t.hasta, { FECHA: diceFecha(c.hasta, lang, false) });
    const equipos = vacio ? [] : k.equipos.map((e) => ({ nombre: limpio(e.nombre), dice: todo ? $(e.lleva ?? 0) : meta ? ((x) => (x < 1 && e.lleva ? pon(t.menosDe, { P: pctDe(1, lang) }) : pctDe(x, lang)))(porciento(e.lleva ?? 0, meta)) : "", parte: (e.lleva ?? 0) / mayor }));
    const rayas = vacio && meta ? Array.from({ length: 10 }, (_, i) => ({ en: (i + 1) / 10, dice: $(raya(meta, i + 1)) })) : c.forma === "barra" ? [] : [1, 2, 3, 4].map((i) => ({ en: i / 4, dice: pctDe(i * 25, lang) }));
    renglones.push(...[pct, cifras, falta, ...equipos.map((e) => `${e.nombre}: ${e.dice}`)].filter(Boolean));
    cuerpo = { que: "colecta", forma: c.forma, parte: meta ? Math.min(1, va / meta) : 0, pct, cifras, falta, equipos, rayas, vacio };
  }
  const titulo = d.titulo === null ? propuesto : limpio(d.titulo), negocio = limpio(d.negocio), hacer = limpio(d.hacer);
  // En la hoja que se colorea a mano, la hora en que se hizo no dice nada.
  const conHora = d.actualizado && !(cuerpo.que === "colecta" && cuerpo.vacio), actualizado = conHora ? pon(t.actualizado, { FECHA: diceFecha(hoyDe(ahora), lang, false), HORA: new Intl.DateTimeFormat(lang, reloj === "24" ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" } : { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(new Date(`2027-01-15T${horaDe(ahora)}:00Z`)) }) : "";
  const texto = [[titulo, negocio, ...sub].filter(Boolean).join("\n"), renglones.join("\n"), [hacer, hasta, actualizado].filter(Boolean).join("\n")].filter(Boolean).join("\n\n");
  return { accion, lang, rtl: /^(ar|he|fa|ur|ps|sd|ug|yi|dv|ckb)\b/.test(lang), medida: d.medida, papel: accion === "colecta" ? (d as Colecta).hoja : "carta", diseno: d.medida === "hoja" ? "claro" : d.diseno, titulo, negocio, sub, hacer, hasta, actualizado, cuerpo, texto };
}

/** Todo lo escrito que la imagen tiene que llevar. */
export function dichos(m: Modelo): string[] {
  const c = m.cuerpo, l = [m.titulo, m.negocio, ...m.sub, m.hacer, m.hasta, m.actualizado];
  if (c.que === "citas") l.push(...c.dias.flatMap((d) => [d.nombre, ...d.horas.map((h) => h.dice)]));
  if (c.que === "cupos") l.push(...c.filas.flatMap((f) => [f.nombre, f.cuando, f.dice]));
  if (c.que === "tallas") l.push(...(c.columnas ?? []), ...c.filas.map((f) => f.talla));
  if (c.que === "colecta") l.push(c.pct, c.cifras, c.falta, ...c.rayas.map((r) => r.dice), ...c.equipos.flatMap((e) => [e.nombre, e.dice]));
  return l.filter(Boolean);
}
/** El mismo modelo sin `n` cosas de su lista, para saber cuántas sobran: se quita de donde más hay. */
export function sin(m: Modelo, n: number): Modelo | null {
  const c = structuredCloneDe(m.cuerpo);
  for (let i = 0; i < n; i++) {
    if (c.que === "citas") { const d = c.dias.reduce((a, b) => (b.horas.length > a.horas.length ? b : a)); d.horas.pop(); c.dias = c.dias.filter((x) => x.horas.length); if (!c.dias.length) return null; }
    else if (c.que === "cupos") { c.filas.splice(c.filas.reduce((a, f, j, l) => (f.nombre.length + f.cuando.length > l[a].nombre.length + l[a].cuando.length ? j : a), 0), 1); if (!c.filas.length) return null; }
    else if (c.que === "tallas") { c.filas.pop(); if (!c.filas.length) return null; }
    else { c.equipos.pop(); if (!c.equipos.length) return null; }
  }
  return { ...m, cuerpo: c };
}
function structuredCloneDe(c: Cuerpo): Cuerpo {
  return c.que === "citas" ? { ...c, dias: c.dias.map((d) => ({ ...d, horas: [...d.horas] })) } : c.que === "cupos" ? { ...c, filas: [...c.filas] } : c.que === "tallas" ? { ...c, filas: [...c.filas] } : { ...c, equipos: [...c.equipos] };
}
export const exige = <A extends Accion>(accion: A, d: Por[A], lang: string) => { const k = faltaAlgo(accion, d, lang); if (k) fallar(k); };
