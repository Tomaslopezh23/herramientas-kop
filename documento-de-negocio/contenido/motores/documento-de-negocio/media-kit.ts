// contenido/motores/documento-de-negocio/media-kit.ts — El media kit: qué falta, qué conviene avisar y cómo se ve. Los números los escribe la
// persona: cada uno lleva al lado de dónde salió, de qué días es y cuándo se miró. Lo que no dijo, no se inventa.
import { rellenar } from "../../../src/lib/kop/archivos";
import { corta } from "./fechas";
import { enlace, limpio } from "./letra";
import type { Media } from "./modelo";
import { escribir, estiloDe } from "./numeros";
import { recortar } from "./imagenes";
import { GRIS, junto, MARGEN, papel, SIN, type Nodo, type Papel } from "./pdf";
import { hayAlgo, Revision, type Problema } from "./problemas";
import { ENLACE, NUMERO, OFERTA, TRABAJO } from "./modelo";
import type { TextosPdf } from "./textos";

export interface Cifra { que: string; valor: string; origen: string; dias: string; visto: string }
export interface MediaLeida {
  problemas: Problema[]; /** Los números sin decir de dónde salieron o cuándo se miraron. */ sinOrigen: string[];
  redes: { red: string; usuario: string; cifras: Cifra[] }[];
  temas: { tema: string; trabajos: { nombre: string; propio: boolean; hiciste: string; resultado: string; enlace: { va: string; dice: string } | null }[] }[];
  enlaces: { va: string; dice: string }[];
}
export function leerMedia(d: Media, t: TextosPdf, lang: string): MediaLeida {
  const R = new Revision(d.miles), e = estiloDe(lang, d.miles), sinOrigen: string[] = [], temas: MediaLeida["temas"] = [];
  if (!limpio(d.nombre)) R.pon("falta_nombre", "nombre");
  const redes = d.redes.flatMap((r, i) => {
    const q = `redes.${i}.`, cifras = r.numeros.flatMap((n, k): Cifra[] => {
      const p = `${q}numeros.${k}.`; if (!hayAlgo({ ...n, que: "" }, NUMERO)) return [];
      if (!limpio(n.valor)) { R.pon("falta_numero", p + "valor"); return []; }
      if (n.que === "otro" && !limpio(n.otro)) R.pon("falta_titulo", p + "otro");
      const v = R.cantidad(n.valor, p + "valor"), visto = R.dia(n.visto, p + "visto"); if (!v) return [];
      if (!limpio(n.origen) || !visto) sinOrigen.push(p + (limpio(n.origen) ? "visto" : "origen"));
      const s = escribir(v.v, e);
      return [{ que: n.que === "otro" ? limpio(n.otro) : t.numeros[n.que], valor: v.porcentaje ? rellenar(t.pct, { N: s }) : s, origen: limpio(n.origen), dias: limpio(n.dias), visto: visto && corta(visto, lang) }];
    });
    if (!limpio(r.red) && (cifras.length || limpio(r.usuario))) R.pon("falta_red", q + "red");
    return limpio(r.red) ? [{ red: limpio(r.red), usuario: limpio(r.usuario), cifras }] : [];
  });
  d.trabajos.forEach((w, i) => {
    if (!hayAlgo({ ...w, propio: false }, TRABAJO)) return;
    const q = `trabajos.${i}.`; if (!limpio(w.nombre)) R.pon("falta_titulo", q + "nombre");
    const tema = limpio(w.tema), g = temas.find((x) => x.tema.toLowerCase() === tema.toLowerCase()) ?? (temas.push({ tema, trabajos: [] }), temas.at(-1)!);
    g.trabajos.push({ nombre: limpio(w.nombre), propio: w.propio, hiciste: limpio(w.hiciste), resultado: limpio(w.resultado), enlace: R.enlace(w.enlace, q + "enlace") });
  });
  temas.sort((a, b) => Number(!a.tema) - Number(!b.tema));
  d.ofrece.forEach((o, i) => { if (hayAlgo(o, OFERTA) && !limpio(o.que)) R.pon("falta_titulo", `ofrece.${i}.que`); });
  const enlaces = d.enlaces.flatMap((x, i) => (hayAlgo(x, ENLACE) ? R.enlace(x.enlace, `enlaces.${i}.enlace`) ?? [] : []));
  if (limpio(d.correo) && !enlace(d.correo)?.va.startsWith("mailto:")) R.pon("enlace_malo", "correo");
  R.letras({ ...d, redes: d.redes.map((r) => ({ ...r, numeros: r.numeros.map((n) => (n.que === "otro" ? n : { ...n, otro: "" })) })) });
  return { problemas: R.lista, sinOrigen, redes, temas, enlaces };
}

const con = (l: (Nodo | false | "" | null | undefined)[]) => l.filter(Boolean) as Nodo[];
export async function hojaMedia(d: Media, L: MediaLeida, lang: string, t: TextosPdf): Promise<{ pdf: Blob; papel: Papel }> {
  const P = await papel(d.hoja, d.color, t), color = d.conColor, sobre = color ? P.encima : undefined, foto = d.logo ? await recortar(d.logo, 1, 420, true) : null;
  const anchoTexto = P.ancho - (foto ? 130 : 0), nombre = limpio(d.nombre), gris = { color: GRIS, fontSize: 9 };
  const cabezaTexto = con([
    P.x(nombre, { bold: true, fontSize: P.cabe(nombre, 28, anchoTexto, 15), color: sobre ?? P.acento, lineHeight: 1.05 }),
    limpio(d.usuario) && P.x(d.usuario, { fontSize: 12, color: sobre ?? GRIS, margin: [0, 3, 0, 0] }), limpio(d.tema) && P.x(d.tema, { fontSize: 12, bold: true, color: sobre, margin: [0, 5, 0, 0] }),
  ]);
  const cabeza: Nodo = { columns: con([foto && { width: 112, stack: [P.imagen(foto, 112, 112)] }, { width: anchoTexto, stack: cabezaTexto, margin: [0, foto ? 16 : 0, 0, 0] }]), columnGap: 18 };
  // «Con color»: la franja va de borde a borde, del alto de lo que lleva.
  const arriba: Nodo = color ? { margin: [-MARGEN, -MARGEN, -MARGEN, 0], table: { widths: [P.ancho + MARGEN * 2], body: [[{ ...cabeza, margin: [MARGEN, 30, MARGEN, 26], fillColor: d.color }]] }, layout: SIN } : cabeza;
  const cifra = (c: Cifra): Nodo => {
    const w = (P.ancho - 24) / 3 - (color ? 20 : 0), origen = [c.origen, c.dias, c.visto && rellenar(t.visto, { F: c.visto })].filter(Boolean).join(" · ");
    const s = con([P.x(c.valor, { fontSize: P.cabe(c.valor, 22, w, 9), bold: true, color: P.acento, lineHeight: 1.05 }), P.x(c.que, { bold: true }), origen && P.x(origen, { fontSize: 7.5, color: GRIS, lineHeight: 1.15, margin: [0, 2, 0, 0] })]);
    return color ? { table: { widths: ["*"], body: [[{ stack: s, fillColor: P.claro, margin: [10, 9, 10, 9] }]] }, layout: SIN } : { stack: s };
  };
  const redes = L.redes.flatMap((r): Nodo[] => {
    const rotulo: Nodo = { text: con([P.x(r.red, { bold: true, fontSize: 11.5 }), r.usuario && { text: "  " }, r.usuario && P.x(r.usuario, gris)]), margin: [0, 6, 0, 6] };
    // El nombre de la red nunca queda solo al final de una hoja: va con su primera fila.
    const filas: Nodo[] = []; for (let i = 0; i < r.cifras.length; i += 3) filas.push(P.rejilla(r.cifras.slice(i, i + 3).map(cifra), 3));
    return [{ stack: [rotulo, ...filas.slice(0, 1)], unbreakable: true }, ...filas.slice(1)];
  });
  const pega = (titulo: string, l: Nodo[]): Nodo[] => (l.length ? [{ stack: [P.titulo(titulo), l[0]], unbreakable: l[0].unbreakable !== false }, ...l.slice(1)] : []);
  // El orden de lo anotado no importa al comprobar: se busca cada texto en el papel.
  const publico = ([[t.edades, d.edades], [t.paises, d.paises], [t.ciudades, d.ciudades]] as const).filter(([, v]) => limpio(v)).map(([k, v]): Nodo => ({ stack: [P.x(k, { ...gris, bold: true }), P.x(v)] }));
  const trabajos = L.temas.flatMap((g) => g.trabajos.map((w, i): Nodo => ({ unbreakable: junto(w.hiciste), margin: [0, 0, 0, 10], stack: con([
    i === 0 && g.tema && P.x(g.tema, { bold: true, fontSize: 11.5, margin: [0, 4, 0, 4] }),
    { text: con([P.x(w.nombre, { bold: true }), w.propio && { text: "  " }, w.propio && P.x(t.propio, { ...gris })]) }, w.hiciste && P.x(w.hiciste), w.resultado && P.x(w.resultado, { color: P.acento }), w.enlace && P.x(w.enlace.dice, { fontSize: 9, link: w.enlace.va, decoration: "underline", color: GRIS }),
  ]) })));
  const formas = d.fotos.filter((f) => f.img).map((f) => f.img!.w / f.img!.h).sort((a, b) => a - b), forma = Math.min(1.5, Math.max(0.7, formas[formas.length >> 1] ?? 1)), n = formas.length === 4 || formas.length === 2 ? 2 : 3, fotos: Nodo[] = [];
  for (const f of d.fotos) if (f.img) { const i = await recortar(f.img, forma, 900), w = (P.ancho - 12 * (n - 1)) / n; fotos.push(P.imagen(i, w, Math.min(w / forma, 300))); }
  const filasFotos: Nodo[] = []; for (let i = 0; i < fotos.length; i += n) filasFotos.push(P.rejilla(fotos.slice(i, i + n), n));
  const ofrece = d.ofrece.filter((o) => limpio(o.que)).map((o): Nodo => ({ columns: con([{ width: limpio(o.precio) ? P.ancho * 0.65 - 12 : P.ancho, ...P.x(o.que) }, limpio(o.precio) && { width: P.ancho * 0.35, ...P.x(o.precio, { bold: true, alignment: "right" }) }]), columnGap: 12, margin: [0, 0, 0, 6] }));
  const correo = enlace(d.correo), tel = limpio(d.telefono), cifras = tel.replace(/[^\d+]/g, ""), /** Dos números o una extensión no se pueden marcar de un toque: salen sin enlace. */ telefono = /^\+?[\d\s().-]+$/.test(tel) && cifras.length <= 16 ? enlace("tel:" + cifras) : null;
  const contacto = con([correo && P.x(limpio(d.correo), { link: correo.va, color: P.acento, decoration: "underline" }), tel && P.x(tel, telefono ? { link: telefono.va, color: P.acento } : {}), ...L.enlaces.map((e) => P.x(e.dice, { link: e.va, color: P.acento, decoration: "underline" }))]).map((x) => ({ ...x, margin: [0, 0, 0, 3] }));
  const content: Nodo[] = [
    arriba, ...(limpio(d.presentacion) ? [P.x(d.presentacion, { margin: [0, 16, 0, 0], fontSize: 11, lineHeight: 1.35 })] : []),
    ...pega(t.misNumeros, redes), ...pega(t.publico, !publico.length ? [] : [d.edades, d.paises, d.ciudades].every(junto) ? [P.rejilla(publico, 3)] : [{ stack: publico, unbreakable: false }]), ...pega(t.trabajos, trabajos), ...pega(t.fotos, filasFotos), ...pega(t.ofrezco, ofrece),
    ...(contacto.length ? [{ stack: [P.titulo(t.contacto), ...contacto], unbreakable: true }] : []), ...P.seccion(t.notas, d.notas),
  ];
  return { pdf: await P.listo(content, { titulo: `${t.tituloMedia} · ${nombre}`, lang }), papel: P };
}
