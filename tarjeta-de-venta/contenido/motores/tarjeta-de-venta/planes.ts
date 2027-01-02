// contenido/motores/tarjeta-de-venta/planes.ts — De lo que la persona escribió a las imágenes ya acomodadas y su texto para copiar. Cada
// acción revisa lo suyo (`revisar`), y lo mismo que se ve en la vista previa es lo que se guarda.
import { fallar } from "../../../src/lib/kop/fallo";
import { altoUtil, cabeEn, lamina, repartir, type Bloque, type Lamina, type Letra, type Marco, type Tamano, type Tema } from "./dibujo";
import { deEnlace, FILAS, GANADORES, INSTAGRAM, juntar, leerFotos, leerGanador, leerQuien, letras, limpio, lineasDe, seVe, unaLinea, usuariosDe, type Fila, type Ganador, type Par } from "./leer";
import { comoSeLeyo, comparar, conMoneda, enMedida, leerPrecios, numero, otraMoneda, PRODUCTOS, redondo, type Por, type Producto } from "./numeros";
import type { Palabras } from "./textos";

export type Codigo =
  | "vacio" | "precio_malo" | "cantidad_mala" | "cantidad_dudosa" | "promo_mala" | "medidas_distintas" | "monedas_distintas" | "fechas_mal" | "falta_condicion" | "contacto" | "enlace_malo" | "usuario_visible" | "falta_premio"
  | "falta_funcion" | "fotos_malas" | "falta_respuesta" | "falta_pregunta" | "cantidad" | "texto_largo" | "opcion_mala" | "no_se_pudo" | "danado" | "imagen_grande" | "avif_no_compatible" | "no_compatible";
export const CONDICIONES = ["minima", "quien", "hacer", "maximo", "cuantas", "donde", "pago", "nosuma", "otra"] as const;
export type Condicion = (typeof CONDICIONES)[number];
export type Tipo = "descuento" | "lleva" | "regalo" | "gratis";
export interface DePromocion { accion: "promocion"; tipo: Tipo; ofreces: string; precio: string; antes: string; desde: string; hasta: string; /** Las activadas, con lo que dicen. */ condiciones: Partial<Record<Condicion, string>>; como: string; foto: File | null; /** Qué parte de la foto se ve, de 0 a 1. */ encuadre: number }
export interface DeGanador { accion: "ganador"; ganadores: string; premio: string; fecha: string; participaron: string; reclama: string; cuenta: string; frase: boolean }
export interface DeCreditos { accion: "creditos"; filas: Fila[]; enLinea: boolean }
export interface DePreguntas { accion: "preguntas"; items: Par[]; portada: boolean; titulo: string; final: string }
export interface DeComparar { accion: "comparar"; moneda: string; productos: Producto[] }
export type Datos = DeComparar | DePromocion | DeGanador | DeCreditos | DePreguntas;
export interface Opciones { datos: Datos; tamano: Tamano; tema: Tema; negocio: string; lang: string; /** AAAA-MM-DD, para saber si una fecha ya pasó. */ hoy: string; t: Palabras }
export interface Mal { codigo: Codigo; /** Cuál: el producto, el renglón, la fila o la pregunta. */ i?: number; campo?: string; opciones?: [number, number] }
export interface Aviso { id: keyof Palabras["avisos"]; v: Record<string, string | number> }
export interface Plan { laminas: Lamina[]; texto: string; privados: { para: string; texto: string }[]; avisos: Aviso[]; /** Ningún renglón se perdió al repartir. */ entero: boolean }

/** El tope de letras de cada campo: la pantalla no deja pasar de ahí y el motor lo vuelve a mirar. */
export const TOPES = { nombre: 60, negocio: 50, ofreces: 120, precio: 24, condicion: 140, como: 120, premio: 120, cuenta: 60, participaron: 12, quien: 60, otra: 30, titulo: 80, final: 200, pregunta: 300, respuesta: 3000, moneda: 5 } as const;

/** Una línea en blanco en el texto para copiar. */
const SALTO = " ", MIN = 32;
const pon = (s: string, v: Record<string, string | number>) => s.replace(/\{([A-Z]+)\}/g, (x, k) => (k in v ? String(v[k]) : x));
const FECHA = /^(\d{4})-(\d\d)-(\d\d)$/;
const dia = (s: string) => new Date(s + "T12:00:00Z"), buena = (s: string) => { const m = s.match(FECHA); return !!m && Number(m[1]) >= 2000 && Number(m[1]) < 2100 && !Number.isNaN(dia(s).getTime()) && dia(s).toISOString().startsWith(s); };
/** Con el mes en letras: 05/06 no es el mismo día en todos los países. */
const conMes = (lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fecha = (s: string, lang: string) => conMes(lang).format(dia(s));
const lista = (l: string[], lang: string) => new Intl.ListFormat(lang).format(l);
const arroba = (s: string) => leerQuien(s)?.quien ?? unaLinea(s);

/** Lo que falta o no se entiende, campo por campo. Vacío: se puede hacer. */
export function revisar({ datos: d, negocio }: Pick<Opciones, "datos" | "negocio">): Mal[] {
  const m: Mal[] = [], largo = (s: string, n: number, campo: string, i?: number) => { if (letras(s).length > n) m.push({ codigo: "texto_largo", campo, i }); };
  largo(negocio, TOPES.negocio, "negocio");
  switch (d.accion) {
    case "comparar": {
      if (d.productos.length > PRODUCTOS[1]) m.push({ codigo: "cantidad" });
      largo(d.moneda, TOPES.moneda, "moneda");
      const r = comparar(d.productos);
      if ("malos" in r) m.push(...r.malos);
      break;
    }
    case "promocion": {
      if (!unaLinea(d.ofreces)) m.push({ codigo: "vacio", campo: "ofreces" });
      largo(d.ofreces, TOPES.ofreces, "ofreces"); largo(d.precio, TOPES.precio, "precio"); largo(d.antes, TOPES.precio, "antes"); largo(d.como, TOPES.como, "como");
      for (const c of ["desde", "hasta"] as const) if (d[c] && !buena(d[c])) m.push({ codigo: "fechas_mal", campo: c });
      if (d.desde && d.hasta && d.hasta < d.desde) m.push({ codigo: "fechas_mal", campo: "hasta" });
      for (const c of CONDICIONES) { const v = d.condiciones[c]; if (v === undefined || c === "nosuma") continue; if (!unaLinea(v)) m.push({ codigo: "falta_condicion", campo: c }); largo(v, TOPES.condicion, c); }
      break;
    }
    case "ganador": {
      const l = lineasDe(d.ganadores), g = l.map(leerGanador);
      if (!l.length) m.push({ codigo: "vacio", campo: "ganadores" });
      if (l.length > GANADORES) m.push({ codigo: "cantidad", campo: "ganadores" });
      g.forEach((x, i) => { if ("codigo" in x) m.push({ codigo: x.codigo, campo: "ganadores", i }); });
      if (!unaLinea(d.premio)) m.push({ codigo: "falta_premio", campo: "premio" });
      largo(d.premio, TOPES.premio, "premio"); largo(d.cuenta, TOPES.cuenta, "cuenta"); largo(d.participaron, TOPES.participaron, "participaron");
      if (d.cuenta.trim() && deEnlace(unaLinea(d.cuenta)) === null) m.push({ codigo: "enlace_malo", campo: "cuenta" });
      for (const c of ["fecha", "reclama"] as const) if (d[c] && !buena(d[c])) m.push({ codigo: "fechas_mal", campo: c });
      if (d.fecha && d.reclama && d.reclama < d.fecha) m.push({ codigo: "fechas_mal", campo: "reclama" });
      // El usuario completo no puede salir por otro lado.
      for (const c of ["premio", "cuenta", "participaron"] as const) if (g.some((x) => !("codigo" in x) && seVe(x, d[c]))) m.push({ codigo: "usuario_visible", campo: c });
      if (g.some((x) => !("codigo" in x) && seVe(x, negocio))) m.push({ codigo: "usuario_visible", campo: "negocio" });
      break;
    }
    case "creditos": {
      const van = d.filas.map((f, i) => ({ f, i })).filter(({ f }) => f.quien.trim());
      if (!van.length) m.push({ codigo: "vacio", campo: "quien", i: 0 });
      if (van.length > FILAS) m.push({ codigo: "cantidad" });
      for (const { f, i } of van) {
        if (f.funcion === "otra" && !unaLinea(f.otra)) m.push({ codigo: "falta_funcion", campo: "otra", i });
        if (!leerQuien(f.quien)) m.push({ codigo: "enlace_malo", campo: "quien", i });
        if (leerFotos(f.fotos) === null) m.push({ codigo: "fotos_malas", campo: "fotos", i });
        largo(f.quien, TOPES.quien * 2, "quien", i); largo(f.otra, TOPES.otra, "otra", i);
      }
      break;
    }
    case "preguntas": {
      if (!d.items.some((x) => x.pregunta.trim() || x.respuesta.trim())) m.push({ codigo: "vacio", campo: "pegado" });
      d.items.forEach((x, i) => {
        if (!limpio(x.pregunta) && !limpio(x.respuesta)) return;
        if (!limpio(x.pregunta)) m.push({ codigo: "falta_pregunta", campo: "pregunta", i }); else if (!limpio(x.respuesta)) m.push({ codigo: "falta_respuesta", campo: "respuesta", i });
        largo(x.pregunta, TOPES.pregunta, "pregunta", i); largo(x.respuesta, TOPES.respuesta, "respuesta", i);
      });
      largo(d.titulo, TOPES.titulo, "titulo"); largo(d.final, TOPES.final, "final");
      break;
    }
    default: m.push({ codigo: "opcion_mala" });
  }
  return m;
}

const pastilla = (t: string): Bloque => ({ antes: 40, izq: [{ t, tam: 44, min: 36, peso: 700, color: "sobre" }], placa: "pastilla" });
const de = (t: string, tam: number, min: number, mas: Partial<Letra> = {}, antes = 28): Bloque => ({ izq: [{ t, tam, min, ...mas }], antes });
const textoDe = (b: Bloque[]) => b.flatMap((x) => [...x.izq, ...(x.der ?? [])].map((l) => l.t)).join("").replace(/\s+/g, "");

/** Arma todo. Lanza el primer problema que encuentre `revisar`. */
export function planear(x: CanvasRenderingContext2D, o: Opciones): Plan {
  const mal = revisar(o)[0];
  if (mal) fallar(mal.codigo);
  const { datos: d, t, lang } = o, negocio = unaLinea(o.negocio), marco: Marco = { tamano: o.tamano, tema: o.tema, pie: negocio || undefined }, avisos: Aviso[] = [];
  const avisa = (id: Aviso["id"], v: Aviso["v"] = {}) => { avisos.push({ id, v }); };
  let entero = true;
  const paginar = (b: Bloque[], m = marco) => { const p = repartir(x, b, altoUtil(x, m)); if (textoDe(p.flat()) !== textoDe(b)) entero = false; return p; };
  const fin = (laminas: Lamina[], texto: (string | false | undefined)[], privados: Plan["privados"] = []): Plan => ({ laminas, texto: [...texto, negocio].filter(Boolean).join("\n").replace(/^ $/gm, ""), privados, avisos, entero });
  const todas = (b: Bloque[]) => paginar(b).map((p) => lamina(x, p, marco));

  switch (d.accion) {
    case "comparar": {
      const r = comparar(d.productos);
      if ("malos" in r) return fallar(r.malos[0].codigo);
      const nombre = (i: number) => unaLinea(d.productos[i].nombre) || pon(t.opcion, { N: i + 1 }), plata = (s: string) => conMoneda(s, unaLinea(d.moneda), lang);
      const medida = (p: Por) => t.medidas[p], por = (v: number, p: Por, dec = r.dec) => pon(t.por, { PRECIO: plata(numero(v, lang, dec, Math.min(2, dec))), MEDIDA: medida(p) });
      const pct = (v: number) => pon(t.mas, { N: numero(v * 100, lang, v * 100 < 10 ? 1 : 0, 0) });
      const cuenta = (l: (typeof r.lineas)[number]) => {
        const p = d.productos[l.i], precio = plata(comoSeLeyo({ ...l.precio, dec: l.precio.dec === 1 ? 2 : l.precio.dec }, lang)), cuanto = comoSeLeyo(l.cantidad, lang), c = p.unidad === "u" ? pon(t.unidad, { N: cuanto }).replace(" ", "\u00a0") : `${cuanto}\u00a0${t.corta[p.unidad]}`, abajo = [l.llevo > 1 ? numero(l.llevo, lang) : "", l.trae > 1 ? numero(l.trae, lang) : "", c].filter(Boolean);
        return `${l.pago !== 1 ? `${numero(l.pago, lang, 3, 0)} × ${precio}` : precio} ÷ ${abajo.length > 1 ? `(${abajo.join(" × ")})` : abajo[0]}`;
      };
      const [a] = r.lineas, hay = r.primeros === 1, iguales = r.lineas.slice(0, r.primeros).map((l) => nombre(l.i)), b = r.lineas[1];
      const cabeza = hay ? pon(t.gana, { NOMBRE: nombre(a.i) }) : pon(t.iguales, { NOMBRES: lista(iguales, lang) });
      // Lo que se ahorra, con las mismas cifras que se ven.
      const ahorro = hay ? pon(t.ahorras, { PRECIO: plata(numero(redondo(enMedida(b, r.por), r.dec) - redondo(enMedida(a, r.por), r.dec), lang, r.dec, Math.min(2, r.dec))), MEDIDA: medida(r.por), NOMBRE: nombre(b.i) }) : "";
      const promos = r.lineas.filter((l) => l.llevo > 1).map((l) => pon(t.soloSi, { NOMBRE: nombre(l.i), N: numero(l.llevo, lang) }));
      const filas: Bloque[] = r.lineas.map((l, k) => ({
        antes: k ? 16 : 36, placa: "panel" as const,
        izq: [{ t: nombre(l.i), tam: 42, min: 34, peso: 700, color: "panelTinta" }, { t: cuenta(l), tam: 34, min: MIN, peso: 500, color: "panelSec" }, ...(l.llevo > 1 ? [{ t: pon(t.soloSiFila, { N: numero(l.llevo, lang) }), tam: 34, min: MIN, peso: 600, color: "panelSec" as const }] : [])],
        der: [{ t: por(enMedida(l, r.por), r.por), tam: 42, min: 34, peso: 700, color: "panelTinta" }, { t: l.mas < 1e-9 && hay ? t.menor : k < r.primeros ? t.casi : pct(l.mas), tam: 34, min: MIN, peso: 600, color: "panelSec" }],
      }));
      const arriba: Bloque[] = hay ? [pastilla(t.barato), de(nombre(a.i), 92, 52, { peso: 800 }), de(por(enMedida(a, r.por), r.por), 64, 44, { peso: 700 }, 10), de(ahorro, 38, 34, { color: "sec", peso: 500 }, 12)] : [pastilla(t.casiIgual), de(cabeza, 72, 48, { peso: 800 })];
      for (const s of promos) avisa("solo_si", { TEXTO: s });
      if (r.tambien) avisa("tambien", { TEXTO: r.lineas.map((l) => `${nombre(l.i)}: ${por(enMedida(l, r.tambien!), r.tambien!, Math.max(0, r.dec - 1))}`).join(" · ") });
      return fin(todas([...arriba, ...filas]), [
        cabeza, ahorro, SALTO, ...r.lineas.map((l, k) => `${k + 1}. ${nombre(l.i)}: ${por(enMedida(l, r.por), r.por)}${r.tambien ? ` (${por(enMedida(l, r.tambien), r.tambien, Math.max(0, r.dec - 1))})` : ""}, ${cuenta(l)}${l.mas < 1e-9 ? "" : k < r.primeros ? `, ${t.casi}` : `, ${pct(l.mas)}`}`), ...promos,
      ]);
    }

    case "promocion": {
      const ofreces = unaLinea(d.ofreces), c = Object.fromEntries(CONDICIONES.filter((k) => d.condiciones[k] !== undefined).map((k) => [k, k === "nosuma" ? t.condiciones.nosuma : pon(t.condiciones[k], { X: unaLinea(d.condiciones[k]!) })])) as Partial<Record<Condicion, string>>;
      const precio = unaLinea(d.precio), antes = unaLinea(d.antes), [p, q] = otraMoneda([precio, antes]) < 0 ? leerPrecios([precio, antes]) : [null, null], baja = p && q ? Math.floor((1 - p.v / q.v) * 100 + 1e-9) : 0;
      if (p && q && q.v <= p.v) avisa("antes_menor");
      if (precio && antes && (!p || !q)) avisa("sin_porcentaje");
      if (antes && !precio) avisa("falta_precio");
      const vale = d.desde && d.hasta ? (d.desde === d.hasta ? pon(t.soloEl, { FECHA: fecha(d.desde, lang) }) : pon(t.valido, { FECHAS: entre(d.desde, d.hasta, lang) })) : d.hasta ? pon(t.hasta, { FECHA: fecha(d.hasta, lang) }) : d.desde ? pon(t.desde, { FECHA: fecha(d.desde, lang) }) : "";
      if (d.hasta && d.hasta < o.hoy) avisa("ya_paso", { FECHA: fecha(d.hasta, lang) });
      // «Gratis» con algo que comprar o hacer: la condición va junto a la palabra, en grande, y nunca en la segunda imagen.
      const gratis = d.tipo === "gratis" || d.tipo === "regalo" || new RegExp(`(^|[^\\p{L}])(${t.palabraGratis})($|[^\\p{L}])`, "iu").test(ofreces), junto = gratis ? (["hacer", "minima"] as const).flatMap((k) => c[k] ?? []) : [];
      if (!d.hasta) avisa("falta_hasta");
      if (!c.cuantas) avisa("falta_cuantas");
      if (!c.donde) avisa("falta_donde");
      if (gratis && !junto.length) avisa("falta_hacer");
      const quedan = CONDICIONES.filter((k) => c[k] && !(gratis && (k === "hacer" || k === "minima"))), panel = (ks: readonly Condicion[], siguen = false): Bloque[] => (ks.length || siguen ? [{ antes: 32, placa: "panel", izq: [...ks.map((k): Letra => ({ t: c[k]!, tam: 42, min: MIN + 2, peso: 600, antes: 14 })), ...(siguen ? [{ t: t.siguen, tam: 38, min: MIN + 2, peso: 700, antes: 18 }] : [])] }] : []);
      const arriba: Bloque[] = [
        pastilla(d.tipo === "descuento" ? (baja > 0 ? pon(t.porciento, { N: numero(baja, lang) }) : t.tipos.descuento) : t.tipos[d.tipo]),
        de(ofreces, 116, 60, { peso: 800 }), ...junto.map((s, i) => de(s, 54, 44, { peso: 700 }, i ? 8 : 18)),
        ...(precio ? [{ antes: 24, izq: [...(antes ? [{ t: antes, tam: 50, min: 38, peso: 500, color: "sec" as const, tachado: true }] : []), { t: precio, tam: 104, min: 60, peso: 800, antes: 0 }] }] : []),
        ...(vale ? [de(vale, 46, 38, { peso: 700 })] : []),
      ], como = unaLinea(d.como), abajo = como ? [de(como, 46, 38, { peso: 700 }, 32)] : [], util = altoUtil(x, marco);
      const fotos = d.foto ? [0.46, 0.38, 0.3, 0.22].map((v) => Math.round(util * v)) : [0], con = (f: number, ks: readonly Condicion[], siguen: boolean) => [...(f ? [{ izq: [], foto: f }] : []), ...arriba, ...panel(ks, siguen), ...abajo];
      let laminas: Lamina[] | null = null;
      for (const f of fotos) { const b = con(f, quedan, false); if (cabeEn(x, b, marco)) { laminas = [lamina(x, b, marco)]; break; } }
      if (!laminas) {
        const primero: Condicion[] = quedan.filter((k) => k === "quien" || k === "cuantas"), resto = quedan.filter((k) => !primero.includes(k));
        for (const f of fotos) { const b = con(f, primero, resto.length > 0); if (cabeEn(x, b, marco)) { laminas = [lamina(x, b, marco)]; break; } }
        // Ni así: se reparte en orden, con la condición de lo gratis siempre de primera.
        laminas ??= todas(con(fotos[fotos.length - 1], primero, resto.length > 0));
        if (resto.length) laminas.push(...todas([de(t.masCondiciones, 72, 48, { peso: 800 }), de(ofreces, 44, 38, { color: "sec", peso: 600 }, 12), ...resto.map((k, i): Bloque => ({ antes: i ? 16 : 36, placa: "panel", izq: [{ t: c[k]!, tam: 48, min: 38, peso: 600 }] }))]));
      }
      return fin(laminas, [ofreces, ...junto, precio && (antes ? pon(t.antesAhora, { ANTES: antes, AHORA: precio }) : precio), vale, quedan.length > 0 && SALTO, ...quedan.map((k) => `• ${c[k]}`), como && SALTO, como]);
    }

    case "ganador": {
      const g = lineasDe(d.ganadores).map(leerGanador) as Ganador[], uno = g.length === 1, premio = unaLinea(d.premio), cuenta = d.cuenta.trim() ? arroba(d.cuenta) : "", n = unaLinea(d.participaron);
      if (new Set(g.map((x) => x.tapado.toLowerCase())).size < g.length) avisa("ganadores_iguales");
      if (d.reclama && d.reclama < o.hoy) avisa("ya_paso", { FECHA: fecha(d.reclama, lang) });
      const titulo = uno ? t.ganador[0] : t.ganador[1], frase = cuenta ? pon(t.soloDesde, { CUENTA: cuenta }) : t.noPedimos;
      const datos = [d.fecha && pon(t.sorteo, { FECHA: fecha(d.fecha, lang) }), n && pon(t.participaron, { N: n }), d.reclama && pon(t.reclama, { FECHA: fecha(d.reclama, lang) }), cuenta && !d.frase && pon(t.escribimos, { CUENTA: cuenta })].filter(Boolean) as string[];
      const grande = uno ? 124 : g.length < 4 ? 88 : g.length < 7 ? 72 : 60;
      const plan = todas([
        pastilla(titulo), ...g.map((w, i) => de(w.tapado, grande, 46, { peso: 800 }, i ? 8 : 30)), { antes: 36, izq: [{ t: t.premio, tam: 38, min: 34, peso: 600, color: "sec" }, { t: premio, tam: 64, min: 42, peso: 700, antes: 2 }] },
        ...(datos.length ? [{ antes: 32, izq: datos.map((s): Letra => ({ t: s, tam: 40, min: 34, peso: 500, antes: 10 })) }] : []), ...(d.frase ? [{ antes: 36, placa: "panel" as const, izq: [{ t: frase, tam: 42, min: 34, peso: 600 }] }] : []),
      ]);
      const privados = g.map((w) => ({ para: w.completo, texto: [pon(t.privado, { USUARIO: w.completo, PREMIO: premio }), d.reclama && pon(t.privadoReclama, { FECHA: fecha(d.reclama, lang) }), cuenta && pon(t.escribimos, { CUENTA: cuenta }), t.privadoCuidado, negocio].filter(Boolean).join("\n") }));
      const r = fin(plan, [uno ? pon(t.anuncio[0], { GANADOR: g[0].tapado }) : t.anuncio[1], ...(uno ? [] : g.map((w) => `• ${w.tapado}`)), `${t.premio}: ${premio}`, ...datos, d.frase && frase], privados);
      // La última puerta: nada de lo que se publica lleva un usuario completo.
      // Si el usuario es una palabra que la tarjeta trae siempre («@premio»), verla no dice quién ganó.
      const fijas = [titulo, t.premio, frase, ...datos, ...t.anuncio].join("\n");
      if (g.some((w) => !seVe(w, fijas) && seVe(w, [r.texto, ...r.laminas.map((l) => l.alt)].join("\n")))) fallar("usuario_visible");
      return r;
    }

    case "creditos": {
      const van = d.filas.filter((f) => f.quien.trim()).flatMap((f) => (usuariosDe(f.quien) ?? [f.quien]).map((quien) => ({ ...f, quien }))).map((f) => ({ funcion: f.funcion, otra: unaLinea(f.otra), quien: leerQuien(f.quien)!, fotos: leerFotos(f.fotos)! }));
      if (van.some((f) => f.quien.raro)) avisa("usuario_raro", { NOMBRE: van.find((f) => f.quien.raro)!.quien.quien });
      if (van.some((f) => f.quien.puesta)) avisa("puso_arroba", { NOMBRES: lista([...new Set(van.filter((f) => f.quien.puesta).map((f) => f.quien.quien))], lang) });
      const cs = juntar(van.map((f) => ({ ...f, quien: f.quien.quien })));
      const funcion = (c: (typeof cs)[number]) => { const s = lista(c.funciones.map((f, i) => { const n = f.id === "otra" ? f.otra : t.funciones[f.id as keyof typeof t.funciones] ?? fallar("opcion_mala"); return i && f.id !== "otra" && !/^de/.test(lang) ? n.toLocaleLowerCase(lang) : n; }), lang); return c.fotos ? `${s} (${pon(/^\d+$/.test(c.fotos) ? t.enFotos[0] : t.enFotos[1], { N: c.fotos })})` : s; };
      const pares = cs.map((c) => [funcion(c), c.quienes.join(", ")]), renglones = pares.map(([a, b]) => `${a}: ${b}`), texto = [d.enLinea ? renglones.join(" · ") : renglones.join("\n"), negocio].filter(Boolean).join("\n");
      const largo = Array.from(texto).length, arrobas = (texto.match(/(^|[^\w.])@[\w.]+/g) ?? []).length;
      if (largo > INSTAGRAM.letras) avisa("muy_largo", { N: numero(largo, lang), MAX: numero(INSTAGRAM.letras, lang) });
      if (arrobas > INSTAGRAM.arrobas) avisa("muchas_arrobas", { N: arrobas, MAX: INSTAGRAM.arrobas });
      const muchas = pares.length > 5;
      return fin(todas([de(t.creditos, 84, 56, { peso: 800 }), ...pares.map(([a, b], i): Bloque => ({ antes: i ? 26 : 44, izq: [{ t: a, tam: 38, min: MIN, peso: 500, color: "sec" }, { t: b, tam: muchas ? 50 : 62, min: 38, peso: 700, antes: 0 }] }))]), [d.enLinea ? renglones.join(" · ") : renglones.join("\n")]);
    }

    case "preguntas": {
      const items = d.items.map((q) => ({ p: limpio(q.pregunta), r: limpio(q.respuesta).replace(/\n{2,}/g, "\n") })).filter((q) => q.p), titulo = unaLinea(d.titulo) || t.preguntas, final = limpio(d.final);
      // El número va arriba; para repartir basta con que ocupe su lugar.
      const con = { ...marco, arriba: "0" }, partes = items.map((q) => paginar([de(q.p, 88, 52, { peso: 800 }), de(q.r, 58, 42, { peso: 500 }, 36)], con)), libres = INSTAGRAM.imagenes - (d.portada ? 1 : 0) - (final ? 1 : 0);
      let van = 0, k = 0;
      while (k < partes.length && van + partes[k].length <= libres) van += partes[k++].length;
      if (!k) fallar("texto_largo");
      if (k < items.length) avisa("por_fuera", { MAX: INSTAGRAM.imagenes, PREGUNTAS: items.slice(k).map((q) => `«${q.p}»`).join(" ") });
      const total = van + (d.portada ? 1 : 0) + (final ? 1 : 0), laminas: Lamina[] = [], num = (n: number, sigue = false) => (total > 1 ? { ...marco, arriba: pon(sigue ? t.continua : t.numero, { N: n, T: total }) } : marco);
      if (d.portada) laminas.push(lamina(x, [de(titulo, 140, 72, { peso: 800 })], marco));
      for (const p of partes.slice(0, k)) p.forEach((b, i) => laminas.push(lamina(x, b, num(laminas.length + 1, i > 0))));
      if (final) laminas.push(lamina(x, [de(final, 92, 46, { peso: 800 })], num(total)));
      const sigue = partes.slice(0, k).filter((p) => p.length > 1).length;
      if (sigue) avisa("continuan", { N: sigue });
      return fin(laminas, [d.portada && titulo, d.portada && SALTO, ...items.flatMap((q, i) => [i > 0 && SALTO, q.p, q.r]), final && SALTO, final]);
    }
  }
  return fallar("opcion_mala");
}
function entre(a: string, b: string, lang: string) {
  const f = conMes(lang) as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };
  return f.formatRange ? f.formatRange(dia(a), dia(b)) : `${f.format(dia(a))} – ${f.format(dia(b))}`;
}
