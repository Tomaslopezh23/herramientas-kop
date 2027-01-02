// src/lib/kop/ver-metadatos/c2pa.ts — hk6 · Lo que dicen las credenciales C2PA de un archivo. No se comprueba su firma.
import { apuntar } from "../rastro";
import { asc, be16, be32, cajas, limpio, unir, utf8 } from "./bytes";

export interface Manifiesto { generador: string; programa?: string; acciones: string[]; fuentes: string[]; fecha: string }

/** CBOR mínimo: lo que usa C2PA. */
function cbor(b: Uint8Array, p = { o: 0 }, hondo = 0): any {
  if (hondo > 40 || p.o >= b.length) throw new Error("cbor");
  const c = b[p.o++], t = c >> 5, a = c & 31;
  const num = () => {
    if (a < 24) return a;
    if (a === 24) return b[p.o++];
    if (a === 25) { p.o += 2; return be16(b, p.o - 2); }
    if (a === 26) { p.o += 4; return be32(b, p.o - 4); }
    if (a === 27) { p.o += 8; return be32(b, p.o - 8) * 4294967296 + be32(b, p.o - 4); }
    return -1;
  };
  const fin = () => { if (b[p.o] === 0xff) { p.o++; return true; } return false; };
  if (t === 7) {
    if (a === 20) return false;
    if (a === 21) return true;
    if (a >= 25 && a <= 27) { p.o += 2 ** (a - 24); return 0; }
    return null;
  }
  const n = num();
  if (t === 0) return n;
  if (t === 1) return -1 - n;
  if (t === 2 || t === 3) {
    if (n < 0) { const ps: any[] = []; while (!fin()) ps.push(cbor(b, p, hondo + 1)); return t === 3 ? ps.join("") : unir(ps); }
    if (p.o + n > b.length) throw new Error("cbor");
    const x = b.subarray(p.o, p.o + n);
    p.o += n;
    return t === 3 ? utf8(x) : x;
  }
  if (t === 4) { const r: any[] = []; for (let i = 0; n < 0 ? !fin() : i < n; i++) r.push(cbor(b, p, hondo + 1)); return r; }
  if (t === 5) {
    const r: Record<string, any> = Object.create(null);
    for (let i = 0; n < 0 ? !fin() : i < n; i++) { const k = cbor(b, p, hondo + 1); r[String(k)] = cbor(b, p, hondo + 1); }
    return r;
  }
  return cbor(b, p, hondo + 1); // una etiqueta: vale lo de adentro
}

interface Nodo { etiqueta: string; hijos: { t: string; d: Uint8Array }[] }
function jumb(d: Uint8Array): Nodo {
  const cs = cajas(d), desc = cs[0]?.t === "jumd" ? cs[0].d : null;
  let etiqueta = "";
  if (desc && desc[16] & 2) for (let i = 17; i < desc.length && desc[i]; i++) etiqueta += String.fromCharCode(desc[i]);
  return { etiqueta, hijos: cs.slice(1) };
}

/** Los manifiestos, en orden: el último es el vigente. Null: no hay. */
export function leerC2PA(b: Uint8Array): Manifiesto[] | null {
  const tienda = cajas(b).find((c) => c.t === "jumb");
  if (!tienda) return null;
  return jumb(tienda.d).hijos.filter((c) => c.t === "jumb").map((c) => {
    const x: Manifiesto = { generador: "", acciones: [], fuentes: [], fecha: "" };
    const ver = (n: Nodo, hondo = 0) => {
      if (hondo > 20) return;
      for (const h of n.hijos) {
        if (h.t === "jumb") { ver(jumb(h.d), hondo + 1); continue; }
        if (h.t !== "cbor") continue;
        let v: any;
        try { v = cbor(h.d); } catch (e_) { apuntar(e_); continue; }
        if (/^c2pa\.claim/.test(n.etiqueta)) { const g = [].concat(v?.claim_generator_info ?? [])[0] as any; x.generador = limpio(g?.name || v?.claim_generator || ""); }
        if (/^c2pa\.actions/.test(n.etiqueta) && Array.isArray(v?.actions)) for (const a of v.actions) {
          x.acciones.push(limpio(a?.action));
          if (a?.when && !x.fecha) x.fecha = limpio(a.when);
          const f = a?.digitalSourceType ?? a?.parameters?.digitalSourceType;
          if (f) x.fuentes.push(String(f).split("/").pop()!);
          const g = a?.softwareAgent;
          if (g && !x.programa) x.programa = limpio(g.name || g);
        }
      }
    };
    ver(jumb(c.d));
    return x;
  });
}

/** Un JPG parte las credenciales en trozos APP11: se unen por número. */
export function unirApp11(trozos: Uint8Array[]): Uint8Array | null {
  const por = new Map<number, [number, Uint8Array][]>();
  for (const d of trozos) {
    if (asc(d, 0, 2) !== "JP") continue;
    const en = be16(d, 2), z = be32(d, 4), cab = be32(d, 8) === 1 ? 16 : 8;
    if (!por.has(en)) por.set(en, []);
    por.get(en)!.push([z, z === 1 ? d.subarray(8) : d.subarray(8 + cab)]);
  }
  for (const v of por.values()) {
    const j = unir(v.sort((x, y) => x[0] - y[0]).map((x) => x[1]));
    if (asc(j, 0, 200).includes("c2pa")) return j;
  }
  return null;
}
