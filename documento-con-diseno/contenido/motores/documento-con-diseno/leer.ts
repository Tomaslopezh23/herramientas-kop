// contenido/motores/documento-con-diseno/leer.ts — Una lista o una receta pegada, repartida en campos. Con reglas, sin IA: lo que salga
// siempre se ve y se corrige antes de hacer la hoja. Nada de lo pegado se pierde y ningún precio se cambia.
import { limpio, sinPaso, sinVineta } from "./datos";

const MONEDA = "(?:(?:US|MX|RD|AR|CO|CL|R|C|B/?|S/?)?\\.?\\$|[€£¥₡₲₱₹]|S/\\.?|B/\\.?|Bs\\.?|Gs\\.?|USD|COP|MXN|EUR|PEN|CLP|ARS|Q(?=\\d))";
const CIFRA = "(?:\\d{1,3}(?:[ \\u00a0\\u202f]000)+|\\d+(?:[.,'’]\\d+)*)", DETRAS = "(?:\\s?(?:€|\\$|£|USD|COP|MXN|EUR|PEN|CLP|ARS|pesos|soles|euros|d[oó]lares|dollars|Bs|k|mil))?(?:,-|\\.-|/-)?(?:\\s?(?:c/u|ea\\.?))?";
// «₡4 500»: con la moneda adelante se sabe que es un solo número. «Combo 4 500», sin ella, no.
const UNO = `(?:${MONEDA}\\s?\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+(?![\\d.,])|(?:${MONEDA}\\s?)?${CIFRA})${DETRAS}`;
const AL_FINAL = new RegExp(`(^|[\\s.…·_:|)\\]*-])(${UNO}(?:\\s?/\\s?${UNO})*)$`, "i"), SOLO = new RegExp(`^${UNO}(?:\\s?/\\s?${UNO})*$`, "i"), CON_MONEDA = new RegExp(`${MONEDA}\\s?\\d|\\d\\s?(?:€|\\$|£|USD|COP|MXN|EUR|pesos|soles|euros)`, "i");

const sinRelleno = (s: string) => s.replace(/(?:\s*(?:\.{2,}|…|_{2,}|[-–—=:|·→➜➡])\s*|[.…·_ ]{3,}|\s)+$/u, "").trim();
/** ¿Esto es solo un precio? */
export function esPrecio(s: string): boolean {
  const t = s.trim();
  return SOLO.test(t) && !fraccion(t) && !telefono(t);
}
const fraccion = (s: string) => /^\d\s?\/\s?\d{1,2}$/.test(s);
/** Siete cifras o más separadas de a pocas, sin moneda: es un teléfono, no un precio. */
const telefono = (s: string): boolean => s.includes("/") ? s.split("/").some(telefono) : !CON_MONEDA.test(s) && !/^\d{1,3}(?:[.,' \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?$/.test(s) && s.replace(/\D/g, "").length >= 7;

/** Escrito como se escribe un precio: con moneda, con miles o con centavos. «2» y «15000» no lo dicen. */
const conForma = (s: string) => CON_MONEDA.test(s) || /\d[.,'’ \u00a0\u202f]\d{3}(?!\d)|\d[.,]\d{2}$/.test(s);
const RANGO = new RegExp(`(^|[\\s.…·_:|)\\]*-])(${UNO})\\s?[-–]\\s?$`, "i");
/** El precio es el número que cierra el renglón, con o sin moneda. «Pizza 4 quesos» y «Gaseosa 350 ml» no tienen. */
export function partirPrecio(renglon: string): { nombre: string; precio: string } {
  const s = renglon.trim(), no = { nombre: s, precio: "" }, m = AL_FINAL.exec(s);
  if (!m) return no;
  const precio = m[2], antes = s.slice(0, m.index + m[1].length), cola = /[\d\s().+-]*$/.exec(antes)?.[0] ?? "";
  if (fraccion(precio) || /\d[:/]$/.test(antes)) return no;
  // «$5.000 - $7.000» es un solo precio; «Combo 3 - 18.900» es el combo 3; «de 8 - 10», ninguno de los dos.
  const r = /\d\s?[-–]\s?$/.test(antes) ? RANGO.exec(antes) : null;
  if (r && conForma(r[2]) && conForma(precio)) return { nombre: sinRelleno(s.slice(0, r.index + r[1].length)), precio: s.slice(r.index + r[1].length) };
  if (/\d\s?[-–]\s?$/.test(antes) && !conForma(precio) && precio.replace(/\D/g, "").length < 4) return no;
  // «Tel. 300 123 4567», «601-555-0199»
  if (!CON_MONEDA.test(precio) && /\d/.test(cola) && telefono(cola + precio) && !/\d{1,3}[.,']\d{3}/.test(precio)) return no;
  if (telefono(precio)) return no;
  // El relleno entre el plato y el precio no es de nadie: puntos, rayas, dos puntos.
  return { nombre: sinRelleno(antes), precio };
}

export interface PlatoLeido { nombre: string; precio: string; detalle: string }
export interface MenuLeido { nombre: string; secciones: { nombre: string; platos: PlatoLeido[] }[]; platos: number; conPrecio: number }

/** Parece la descripción del plato de arriba, y no el título de lo que sigue. */
const describe = (s: string) => /^[(\p{Ll}]/u.test(s) || /^(?:con|acompañad|incluye|served|with|includes|comes|de|en|servid[oa]s?|rellen[oa]s?)\b/iu.test(s) || s.length > 45 || (s.match(/,/g)?.length ?? 0) > 1;
/** El título de las columnas de una tabla no es un plato. */
const COLUMNA = /^(?:platos?|productos?|nombre|[ií]tems?|descripci[oó]n|detalles?|precios?|valor|secci[oó]n|categor[ií]a|dish|name|products?|description|price|category|section)$/i;
export function leerMenu(texto: string): MenuLeido {
  // Se lee antes de limpiar los tabuladores: lo copiado de Excel trae columnas.
  const crudos = texto.replace(/\r\n?/g, "\n").split("\n").map((l) => l.split("\t").map((c) => limpio(c)).filter(Boolean).join("\t"));
  const suelto = (x?: L): x is L => !!x && !x.precio && !x.titulo && !x.detalle && !CON_MONEDA.test(x.nombre);
  interface L { nombre: string; precio: string; detalle: string; titulo: boolean; grupo: number }
  const l: L[] = [];
  // Si los demás precios van con moneda, miles o centavos, el 2 de «Combo 2» no es el suyo.
  const vistos = crudos.map((c) => partirPrecio(c.replace(/\t/g, " ")).precio).filter(Boolean), escritos = vistos.filter(conForma).length, cortos = vistos.filter((p) => /^\d{1,2}$/.test(p)).length, miles = vistos.filter((p) => /\d[.,'’ \u00a0\u202f]\d{3}(?!\d)|\d{4}/.test(p)).length, raros = escritos > cortos || (miles > 0 && miles >= cortos);
  const parte = (s: string) => { const p = partirPrecio(s); return raros && /^\d{1,2}$/.test(p.precio) ? { nombre: s.trim(), precio: "" } : p; };
  let grupo = 0, hueco = true;
  for (const c of crudos) {
    if (!c.trim()) { hueco = true; continue; }
    if (/^[-–—=_*|:\s.]+$/.test(c)) { hueco = true; continue; } // una raya de separar
    if (hueco) { grupo++; hueco = false; }
    const marca = /^\s*#{1,6}\s+(.+)$/.exec(c), negrita = /^\s*\*\*(.+?)\*\*:?\s*$/.exec(c);
    if (marca) { l.push({ nombre: marca[1].trim(), precio: "", detalle: "", titulo: true, grupo }); continue; }
    const s = sinVineta((negrita?.[1] ?? c).replace(/\*\*/g, "")), col = s.split(/\t|\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
    if (!col.length || (!l.length && col.length > 1 && col.every((x) => COLUMNA.test(x)))) continue;
    const q = col.length > 1 ? col.findIndex((x, i) => i > 0 && esPrecio(x)) : -1;
    if (q > 0) { l.push({ nombre: col[0], precio: col[q], detalle: col.filter((_, i) => i && i !== q).join(" · "), titulo: false, grupo }); continue; }
    if (col.length > 1) { const u = parte(col[col.length - 1]); l.push({ nombre: col[0], precio: u.precio, detalle: [...col.slice(1, -1), u.nombre].filter(Boolean).join(" · "), titulo: false, grupo }); continue; }
    const previo = l[l.length - 1], dueno = l[l.length - 2];
    // «LIMONADA», «De coco, con hielo», «$8.000»: el precio es del primero.
    if (esPrecio(s) && suelto(previo) && suelto(dueno) && dueno.grupo === grupo && previo.grupo === grupo && /^(?:con|de|en|incluye|acompañad[oa]s?|servid[oa]s?|rellen[oa]s?|with|served)\b|,.*,/iu.test(previo.nombre)) { dueno.precio = s; dueno.detalle = previo.nombre; l.pop(); continue; }
    if (esPrecio(s) && previo && !previo.precio && !previo.titulo) { previo.precio = s; continue; } // el precio venía en el renglón de abajo
    const p = parte(s), dosPuntos = !p.precio && /[^:]:$/.test(s);
    l.push({ nombre: p.nombre, precio: p.precio, detalle: "", titulo: !!negrita && !p.precio || dosPuntos, grupo });
    if (dosPuntos) l[l.length - 1].nombre = s.replace(/\s*:$/, "");
  }
  const r: MenuLeido = { nombre: "", secciones: [], platos: 0, conPrecio: 0 }, hayPrecios = l.some((x) => x.precio), grupos = new Set(l.map((x) => x.grupo)).size;
  let desde = 0;
  // Arriba, un nombre que no es título de nada: el del negocio.
  if (l.length > 2 && suelto(l[0]) && (l[1].grupo !== l[0].grupo || (hayPrecios && (l[1].titulo || (suelto(l[1]) && !!l[2].precio))))) { r.nombre = l[0].nombre; desde = 1; }
  let antesTitulo = false;
  const seccion = (nombre: string) => { r.secciones.push({ nombre, platos: [] }); antesTitulo = true; };
  for (let i = desde; i < l.length; i++) {
    const x = l[i], sig = l[i + 1], ant = i > desde ? l[i - 1] : undefined, platos = r.secciones[r.secciones.length - 1]?.platos;
    if (x.titulo) { seccion(x.nombre); continue; }
    if (suelto(x)) {
      const arriba = platos?.[platos.length - 1];
      if (arriba && ant?.grupo === x.grupo && (ant.precio || arriba.detalle) && describe(x.nombre)) { arriba.detalle = arriba.detalle ? arriba.detalle + " " + x.nombre : x.nombre; continue; }
      const abre = ant?.grupo !== x.grupo;
      if (!antesTitulo && sig && !sig.titulo && (hayPrecios ? !!sig.precio || (abre && sig.grupo === x.grupo) : grupos > 1 && abre && sig.grupo === x.grupo)) { seccion(x.nombre); continue; }
    }
    if (!r.secciones.length) r.secciones.push({ nombre: "", platos: [] });
    r.secciones[r.secciones.length - 1].platos.push({ nombre: x.nombre, precio: x.precio, detalle: x.detalle });
    antesTitulo = false;
    r.platos++;
    if (x.precio) r.conPrecio++;
  }
  return r;
}

export interface RecetaLeida { titulo: string; porciones: string; tiempo: string; ingredientes: string; pasos: string; nota: string; /** Sin títulos: todo quedó en los pasos. */ sinTitulos: boolean }
const TITULOS: [("ingredientes" | "pasos" | "nota"), RegExp][] = [
  ["ingredientes", /^(?:ingredientes|ingredients|what you(?:'|’)ll need)\b/i],
  ["pasos", /^(?:preparaci[oó]n|instrucciones|pasos|procedimiento|elaboraci[oó]n|modo de (?:preparaci[oó]n|hacerlo|preparo)|c[oó]mo (?:se hace|hacerl[oa]|prepararl[oa])|directions|method|instructions|steps|preparation|how to make(?: it)?)\b/i],
  ["nota", /^(?:notas?|consejos?|tips?|notes?)\b/i],
];
export function leerReceta(texto: string): RecetaLeida {
  const r: RecetaLeida = { titulo: "", porciones: "", tiempo: "", ingredientes: "", pasos: "", nota: "", sinTitulos: false };
  const l = limpio(texto).split("\n").map((x) => x.replace(/^\s*#{1,6}\s+/, "").replace(/\*\*/g, "").trim()).filter(Boolean);
  const partes: Record<"antes" | "ingredientes" | "pasos" | "nota", string[]> = { antes: [], ingredientes: [], pasos: [], nota: [] };
  let va: keyof typeof partes = "antes";
  for (const x of l) {
    // Un título va solo en su renglón («Ingredientes», «Ingredientes (4 personas):») o seguido de dos puntos.
    const t = TITULOS.find(([, re]) => { const m = re.exec(x); return m && /^\s*(?:\([^)]*\)|(?:para|de|del|for) [^:]{1,40}|paso a paso)?\s*(?::|$)/i.test(x.slice(m[0].length)); });
    // «Paso 1» sin el título «Preparación»: ahí terminan los ingredientes.
    if (!t && va === "ingredientes" && /^(?:paso|step)\s*1\b/i.test(x)) va = "pasos";
    if (!t) { partes[va].push(x); continue; }
    va = t[0];
    const resto = x.slice(t[1].exec(x)![0].length), m = /^\s*(\([^)]*\)|(?:para|de|del|for) [^:]{1,40})?(?:\s*paso a paso)?\s*:?\s*(.*)$/i.exec(resto)!;
    if (m[1]) { const p = m[1].replace(/^\(|\)$/g, "").trim(); if (/\d/.test(p) && !r.porciones && va === "ingredientes") r.porciones = p.replace(/^(?:para|for)\s+/i, ""); else partes[va].push(p[0].toUpperCase() + p.slice(1) + ":"); }
    if (m[2]) partes[va].push(m[2]);
  }
  if (!partes.ingredientes.length && !partes.pasos.length) return { ...r, pasos: l.map(sinPaso).filter(Boolean).join("\n"), sinTitulos: true };
  const suelto: string[] = [];
  partes.antes.forEach((x, i) => {
    const p = /^(?:porciones|raciones|comensales|rinde(?: para)?|para|servings|serves|yield|makes)\s*:?\s*(.*\d.*)$/i.exec(x), t = /^(?:tiempo(?: total| de (?:preparaci[oó]n|cocci[oó]n))?|duraci[oó]n|(?:total |prep |cook )?time)\s*:?\s*(.*\d.*)$/i.exec(x);
    if (p && !r.porciones) r.porciones = p[1]; else if (t && !r.tiempo) r.tiempo = t[1]; else if (!i) r.titulo = x; else suelto.push(x);
  });
  return { ...r, ingredientes: partes.ingredientes.map(sinVineta).join("\n"), pasos: partes.pasos.map(sinPaso).filter(Boolean).join("\n"), nota: [...suelto, ...partes.nota].join("\n") };
}
