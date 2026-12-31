// src/lib/kop/leer-qr/leer.ts — hk10 · Los QR de una imagen, y qué trae cada uno. Leer es de jsQR (Apache-2.0).
// Nada se abre solo: aquí solo se dice qué es. Un enlace es http o https; javascript:, data: y lo demás son texto.

import { fallar } from "../fallo";
import { cx, lz, suelta, type Foto } from "../fotos";

export type Contenido =
  | { tipo: "enlace"; dominio: string; seguro: boolean }
  | { tipo: "wifi"; red: string; clave: string }
  | { tipo: "pago"; comercio?: string; ciudad?: string; valor?: string }
  | { tipo: "contacto"; quien?: string }
  | { tipo: "telefono" | "mensaje" | "correo" | "lugar"; valor: string }
  | { tipo: "texto" };
export type Lectura = Contenido & { texto: string; /** De 0 a 1, en la imagen: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */ esquinas: [number, number][] };

/** Qué trae, para mostrarlo claro ANTES de abrir nada. */
export function entender(t: string): Contenido {
  if (/^https?:\/\//i.test(t)) {
    try { const u = new URL(t); return { tipo: "enlace", dominio: u.hostname, seguro: u.protocol === "https:" }; } catch { return { tipo: "texto" }; }
  }
  if (/^WIFI:/i.test(t)) {
    const c = (k: string) => t.match(new RegExp(`[;:]${k}:((?:\\\\.|[^;\\\\])*)`, "i"))?.[1].replace(/\\(.)/g, "$1") ?? "";
    return { tipo: "wifi", red: c("S"), clave: c("P") };
  }
  if (/^000201/.test(t)) { // EMVCo: el de los pagos (Bre-B, Pix, CoDi…)
    const o: Record<string, string> = {};
    for (let i = 0; i + 4 <= t.length;) { const n = +t.slice(i + 2, i + 4); if (Number.isNaN(n)) break; o[t.slice(i, i + 2)] = t.slice(i + 4, i + 4 + n); i += 4 + n; }
    return { tipo: "pago", comercio: o["59"], ciudad: o["60"], valor: o["54"] };
  }
  if (/^BEGIN:VCARD/i.test(t)) return { tipo: "contacto", quien: t.match(/^FN[^:]*:(.+)$/im)?.[1].trim() };
  const m = t.match(/^(tel|smsto|sms|mailto|geo):([^?;]*)/i);
  if (m) return { tipo: ({ tel: "telefono", sms: "mensaje", smsto: "mensaje", mailto: "correo", geo: "lugar" } as const)[m[1].toLowerCase() as "tel"], valor: m[2] };
  return { tipo: "texto" };
}

/** Todos los QR de una imagen. Prueba varios tamaños y, si no hay, pedazos: un QR pequeño en una captura larga se pierde al achicarla. */
export async function leerQr(a: Foto): Promise<Lectura[]> {
  const { default: Q } = await import("jsqr"), R: Lectura[] = [], ya = new Set<string>();
  const mira = (sx: number, sy: number, sw: number, sh: number, lado: number) => {
    const e = Math.min(3, lado / Math.max(sw, sh)), c = lz(Math.max(1, sw * e), Math.max(1, sh * e)), x = cx(c, { willReadFrequently: true });
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingEnabled = e < 1;
    x.drawImage(a.img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    // Se tapa el que ya se leyó, en cualquier pedazo: así aparece el siguiente.
    const tapar = (P: [number, number][]) => {
      const [mx, my] = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], m = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) * 0.04;
      x.fillStyle = "#808080";
      x.beginPath();
      P.forEach(([u, v], i) => x[i ? "lineTo" : "moveTo"](u + Math.sign(u - mx) * m, v + Math.sign(v - my) * m));
      x.fill();
    };
    for (const r of R) tapar(r.esquinas.map(([u, v]) => [(u * a.w - sx) * e, (v * a.h - sy) * e]));
    let hubo = false;
    for (let k = 0; k < 12; k++) {
      const I = x.getImageData(0, 0, c.width, c.height), r = Q(I.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
      if (!r) break;
      const l = r.location, P = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner];
      hubo = true;
      tapar(P.map((q) => [q.x, q.y]));
      if (r.data && !ya.has(r.data)) { ya.add(r.data); R.push({ ...entender(r.data), texto: r.data, esquinas: P.map((q): [number, number] => [(sx + q.x / e) / a.w, (sy + q.y / e) / a.h]) }); }
    }
    suelta(c);
    return hubo;
  };
  const sitios = (largo: number, s: number) => { const r: number[] = []; for (let q = 0; q < Math.max(1, largo - s / 2); q += s / 2) r.push(Math.max(0, Math.min(q, largo - s))); return [...new Set(r)]; };
  for (const l of [900, 1600, 500]) if (mira(0, 0, a.w, a.h, l) && l !== 900) break;
  if (!R.length) {
    const s = Math.min(a.w, a.h, 900);
    for (const y of sitios(a.h, s)) { for (const q of sitios(a.w, s)) mira(q, y, s, s, 1000); if (R.length) break; }
  } else for (const s of [Math.min(a.w, a.h), Math.min(a.w, a.h) / 2]) {
    // Con varios al lado, jsQR confunde las esquinas de uno con las de otro: por pedazos, cada uno queda solo.
    const v = sitios(a.h, s).flatMap((y) => sitios(a.w, s).map((q) => [q, y]));
    if (v.length > 1 && v.length <= 24) for (const [q, y] of v) mira(q, y, s, s, 640);
    mira(0, 0, a.w, a.h, 900);
  }
  if (!R.length) fallar("sin_qr");
  // Como se leen: por filas de arriba abajo, y cada fila de izquierda a derecha. Si uno empieza antes de la mitad del primero de su fila, es de la misma.
  const x0 = (l: Lectura) => Math.min(...l.esquinas.map((q) => q[0])), ys = (l: Lectura) => l.esquinas.map((q) => q[1]), filas: Lectura[][] = [];
  for (const l of R.sort((p, q) => Math.min(...ys(p)) - Math.min(...ys(q)))) {
    const f = filas.at(-1);
    if (f && Math.min(...ys(l)) < (Math.min(...ys(f[0])) + Math.max(...ys(f[0]))) / 2) f.push(l);
    else filas.push([l]);
  }
  return filas.flatMap((f) => f.sort((p, q) => x0(p) - x0(q)));
}
