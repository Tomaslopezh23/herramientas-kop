// contenido/motores/documento-con-diseno/datos.ts — Lo que la persona escribe, con su forma, y lo que se hace con eso antes de dibujarlo:
// limpiar lo que no se ve, quitar viñetas, ordenar horas, decir una fecha. Sin lienzos ni pantalla. Cuánto cabe en cada cosa: TOPES.

export type Accion = "menu" | "receta" | "boletin" | "reencuentro";
export interface Plato { id: number; nombre: string; precio: string; detalle: string }
export interface Seccion { id: number; nombre: string; platos: Plato[] }
/** `sin`: los platos que esa sede no tiene. `precios`: solo los que cambian; los demás siguen la lista común. */
export interface Sede { id: number; nombre: string; direccion: string; horario: string; telefono: string; sin: number[]; precios: Record<number, string> }
export interface Menu { nombre: string; secciones: Seccion[]; pie: string; sedes: Sede[] }
export interface Receta { titulo: string; porciones: string; tiempo: string; ingredientes: string; pasos: string; nota: string; foto: File | null }
export interface Noticia { id: number; titulo: string; texto: string; quien: string; foto: File | null }
export interface Fecha { id: number; dia: string; que: string }
export interface Boletin { nombre: string; fecha: string; noticias: Noticia[]; fechas: Fecha[]; saludo: string }
export interface Hora { id: number; hora: string; que: string; lugar: string; llegar: string }
export interface Dia { id: number; dia: string; horas: Hora[] }
export interface Persona { id: number; nombre: string; telefono: string }
export interface Invitado { id: number; nombre: string; recoge: string; hora: string; donde: string; telefono: string }
export interface Reencuentro { nombre: string; dias: Dia[]; llevar: string; personas: Persona[]; invitados: Invitado[] }
export interface PorAccion { menu: Menu; receta: Receta; boletin: Boletin; reencuentro: Reencuentro }
export type Datos = PorAccion[Accion];

export const TOPES = { platos: 300, sedes: 6, noticias: 4, fechas: 6, dias: 3, horas: 20, personas: 4, invitados: 12, hojas: 60 } as const;

let ultimo = 0;
/** Un número que no se repite mientras la página esté abierta, ni con los de un borrador (revivir() lo adelanta). */
export const nuevoId = () => ++ultimo;
export const PLATO = (): Plato => ({ id: nuevoId(), nombre: "", precio: "", detalle: "" });
export const SECCION = (): Seccion => ({ id: nuevoId(), nombre: "", platos: [PLATO()] });
export const SEDE = (): Sede => ({ id: nuevoId(), nombre: "", direccion: "", horario: "", telefono: "", sin: [], precios: {} });
export const NOTICIA = (): Noticia => ({ id: nuevoId(), titulo: "", texto: "", quien: "", foto: null });
export const FECHA = (): Fecha => ({ id: nuevoId(), dia: "", que: "" });
export const HORA = (): Hora => ({ id: nuevoId(), hora: "", que: "", lugar: "", llegar: "" });
export const DIA = (): Dia => ({ id: nuevoId(), dia: "", horas: [HORA(), HORA()] });
export const PERSONA = (): Persona => ({ id: nuevoId(), nombre: "", telefono: "" });
export const INVITADO = (): Invitado => ({ id: nuevoId(), nombre: "", recoge: "", hora: "", donde: "", telefono: "" });
export const vacio: { [A in Accion]: () => PorAccion[A] } = {
  menu: () => ({ nombre: "", secciones: [SECCION()], pie: "", sedes: [] }),
  receta: () => ({ titulo: "", porciones: "", tiempo: "", ingredientes: "", pasos: "", nota: "", foto: null }),
  boletin: () => ({ nombre: "", fecha: "", noticias: [NOTICIA()], fechas: [FECHA()], saludo: "" }),
  reencuentro: () => ({ nombre: "", dias: [DIA()], llevar: "", personas: [PERSONA()], invitados: [] }),
};

/** ¿Hay algo escrito? Los ids no cuentan. */
export const hayAlgo = (d: unknown): boolean =>
  typeof d === "string" ? !!d.trim() : d instanceof Blob ? true : Array.isArray(d) ? d.some(hayAlgo) : !!d && typeof d === "object" && Object.entries(d).some(([k, v]) => k !== "id" && hayAlgo(v));

// ── El borrador ─────────────────────────────────────────────────────────────
type J = Record<string, unknown>;
const txt = (x: unknown) => (typeof x === "string" ? x.slice(0, 20000) : ""), obj = (x: unknown): J => (x && typeof x === "object" && !Array.isArray(x) ? (x as J) : {});
const lista = <T>(x: unknown, n: number, f: (j: J) => T): T[] => (Array.isArray(x) ? x.slice(0, n).map((y) => f(obj(y))) : []);
const id = (x: unknown) => { const n = typeof x === "number" && Number.isSafeInteger(x) && x > 0 && x < 1e9 ? x : nuevoId(); ultimo = Math.max(ultimo, n); return n; };
/** Lo guardado, con la forma de siempre: lo que no se entienda queda vacío. Las fotos no se guardan. */
export function revivir<A extends Accion>(accion: A, guardado: unknown): PorAccion[A] {
  const g = obj(guardado), o = <T>(l: T[], si: () => T) => (l.length ? l : [si()]);
  const hace: { [K in Accion]: () => PorAccion[K] } = {
    menu: () => {
      let quedan = 1000; // más que el tope: lo que sobre se dice, no se pierde
      const secciones = lista(g.secciones, 100, (s) => { const platos = lista(s.platos, quedan, (p) => ({ id: id(p.id), nombre: txt(p.nombre), precio: txt(p.precio), detalle: txt(p.detalle) })); quedan -= platos.length; return { id: id(s.id), nombre: txt(s.nombre), platos }; });
      return { nombre: txt(g.nombre), secciones: o(secciones, SECCION), pie: txt(g.pie), sedes: lista(g.sedes, TOPES.sedes, (s) => ({ id: id(s.id), nombre: txt(s.nombre), direccion: txt(s.direccion), horario: txt(s.horario), telefono: txt(s.telefono), sin: Array.isArray(s.sin) ? s.sin.filter((x): x is number => typeof x === "number") : [], precios: Object.fromEntries(Object.entries(obj(s.precios)).filter(([k, v]) => /^\d+$/.test(k) && typeof v === "string")) as Record<number, string> })) };
    },
    receta: () => ({ titulo: txt(g.titulo), porciones: txt(g.porciones), tiempo: txt(g.tiempo), ingredientes: txt(g.ingredientes), pasos: txt(g.pasos), nota: txt(g.nota), foto: null }),
    boletin: () => ({ nombre: txt(g.nombre), fecha: txt(g.fecha), noticias: o(lista(g.noticias, TOPES.noticias, (n) => ({ id: id(n.id), titulo: txt(n.titulo), texto: txt(n.texto), quien: txt(n.quien), foto: null })), NOTICIA), fechas: lista(g.fechas, TOPES.fechas, (f) => ({ id: id(f.id), dia: txt(f.dia), que: txt(f.que) })), saludo: txt(g.saludo) }),
    reencuentro: () => ({
      nombre: txt(g.nombre), llevar: txt(g.llevar),
      dias: o(lista(g.dias, TOPES.dias, (d) => ({ id: id(d.id), dia: txt(d.dia), horas: lista(d.horas, TOPES.horas, (h) => ({ id: id(h.id), hora: txt(h.hora), que: txt(h.que), lugar: txt(h.lugar), llegar: txt(h.llegar) })) })), DIA),
      personas: lista(g.personas, TOPES.personas, (p) => ({ id: id(p.id), nombre: txt(p.nombre), telefono: txt(p.telefono) })),
      invitados: lista(g.invitados, TOPES.invitados, (i) => ({ id: id(i.id), nombre: txt(i.nombre), recoge: txt(i.recoge), hora: txt(i.hora), donde: txt(i.donde), telefono: txt(i.telefono) })),
    }),
  };
  return hace[accion]();
}

// ── Limpiar ─────────────────────────────────────────────────────────────────
/** Quita lo que no se ve (marcas de dirección, medios emojis, controles). Ninguna letra, número ni signo. */
export const limpio = (s: string) => Array.from(String(s ?? "").replace(/\r\n?|[\u2028\u2029\v\f]/g, "\n").replace(/\t/g, " "))
  .filter((c) => c === "\n" || !/[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u2060\ufeff\u202a-\u202e\u2066-\u2069]/.test(c) && !/^[\ud800-\udfff]$/.test(c)).join("").trim();
/** En un solo renglón. */
export const corrido = (s: string) => limpio(s).replace(/\s*\n\s*/g, " ");

const VINETA = /^\s*(?:[•●○◦▪▫■□☐☑✓✔▢·‣⁃∙➢➤*–—-]\ufe0f?)\s*(?=\S)/u;
/** La viñeta o el «1.» que ya venían escritos. «2 huevos», «1.5 tazas», «½ taza» y «-5 °C» se quedan. */
export const sinVineta = (s: string) => {
  let r = s.replace(/^\s+/, "");
  if (!/^[-–—]\d/.test(r)) r = r.replace(VINETA, "");
  // «20 °C» y «2º día» no son un número de lista. «1.Mezcla», pegado, sí.
  return r.replace(/^(?:\d\ufe0f?\u20e3|[①-⑳])\s*(?=\S)/u, "").replace(/^(?:\d{1,2}\s?[.)][-–]?\s*(?=\p{L})|\d{1,2}\s?[.)][-–]?\s+(?=\S)|\d{1,2}[°º]\.?\s+(?![CFcf]\b|d[ií]a)(?=\S))/u, "").trim();
};
/** Además, «Paso 1:», «Step 2.», «1- Mezcla» y un número solo en su renglón. */
export const sinPaso = (s: string) => sinVineta(s.replace(/^\s*\d{1,2}\s?[-–]\s*(?=\p{Lu})/u, "").replace(/^\s*(?:[Pp]aso|PASO|[Ss]tep|STEP)\s*\d{1,2}\s+(?=\p{Lu})/u, "").replace(/^\s*(?:paso|step)\s*(?:n[.°º]\s*)?\d{1,2}\s*(?:[:.)–—-]+\s*|$)/i, "")).replace(/^\d{1,2}\s?[.):°º-]*$/, "");
export interface Renglon { s: string; /** «Para la salsa:» agrupa: no lleva viñeta ni número. */ sub: boolean }
export const renglones = (t: string, pasos = false): Renglon[] =>
  limpio(t).split("\n").map(pasos ? sinPaso : sinVineta).filter(Boolean).map((s) => ({ s, sub: /:$/.test(s) && s.length <= 60 }));

// ── Fechas, horas y teléfonos ───────────────────────────────────────────────
/** «2027-07-12» → «lunes, 12 de julio», con la fecha de aquí: en UTC se correría un día. */
export function fechaDicha(iso: string, lang: string): string {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso);
  return m ? new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date(+m[1], +m[2] - 1, +m[3], 12)) : "";
}
/** Los minutos de una hora clara, y si dice mañana o tarde. Lo demás («después de misa», «8 a 10»), null. */
export function minutos(s: string): { m: number; dice: boolean } | null {
  const t = limpio(s).toLowerCase().replace(/[\u00a0\u202f]/g, " ").replace(/\s*(?:h|hs|hrs|horas)\.?$/, ""), r = /^(\d{1,2})(?:[:.](\d\d))?\s*(a\.?\s?m\.?|p\.?\s?m\.?|m\.?)?$/.exec(t);
  if (!r) return null;
  const h = +r[1], min = +(r[2] ?? 0), x = r[3]?.[0];
  if (min > 59 || h > 23 || (x && (h < 1 || h > 12)) || (x === "m" && h !== 12)) return null;
  return { m: (x === "a" ? h % 12 : x === "p" ? (h % 12) + 12 : x === "m" ? 12 : h) * 60 + min, dice: !!x };
}
/** Solo si todas son claras. «9:00, 3:00» sin decir si es de la tarde no lo es: se deja como está. */
export function enOrden<T extends { hora: string }>(l: T[]): T[] {
  const m = l.map((x) => minutos(x.hora));
  if (!m.length || m.some((x) => !x)) return l;
  const todos = m as { m: number; dice: boolean }[];
  if (!todos.every((x) => x.dice) && !(todos.every((x) => !x.dice) && todos.some((x) => x.m >= 13 * 60))) return l;
  // Una fiesta que pasa de la medianoche ya va en orden: la 1:00 am es la última, no la primera.
  const baja = todos.flatMap((x, i) => (i && x.m < todos[i - 1].m ? [i] : []));
  if (baja.length === 1 && todos[baja[0] - 1].m >= 18 * 60 && todos[todos.length - 1].m < 5 * 60) return l;
  return l.map((x, i) => [x, todos[i].m, i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
}
export const cifras = (s: string) => s.replace(/\D/g, "").length;
