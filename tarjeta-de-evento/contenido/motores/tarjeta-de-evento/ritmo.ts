// contenido/motores/tarjeta-de-evento/ritmo.ts — La cuenta de las salidas por ritmo y las formaciones de fútbol.

/** «5:30» son minutos y segundos; «5,5», cinco y medio. «5.30» y «5,30» pueden ser lo uno o lo otro: no se adivina. Devuelve segundos. */
export type Leido = { s: number } | { /** Las dos formas de entenderlo, ya en minutos y segundos. */ duda: [minutos: string, decimal: string] } | null;
export function leerRitmo(t: string): Leido {
  const x = t.trim().replace(/[’′']/g, ":").replace(/[”″"]|:+$/g, "").replace(/\s+/g, "");
  let m = /^(\d{1,2}):(\d{1,2})$/.exec(x), s: number;
  if (m) { if (m[2].length < 2 || +m[2] > 59) return null; s = +m[1] * 60 + +m[2]; }
  else if ((m = /^(\d{1,2})[.,](\d\d)$/.exec(x)) && +m[2] <= 59) return { duda: [`${m[1]}:${m[2]}`, `${m[1]}:${String(Math.round(+m[2] * 0.6)).padStart(2, "0")}`] };
  else if ((m = /^(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(x))) s = Number(`${m[1]}.${m[2] ?? 0}`) * 60;
  else return null;
  return s >= 90 && s <= 3600 ? { s } : null;
}
/** Un número con coma o con punto. */
export function leerDecimal(t: string, min: number, max: number): number | null {
  const x = t.trim().replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,4})?$/.test(x)) return null;
  const n = Number(x);
  return n >= min && n <= max ? n : null;
}
/** Lo que se demora cada grupo, en segundos. En bici `v` es la velocidad por hora; en lo demás, segundos por kilómetro o milla. */
export const tiempo = (distancia: number, v: number, bici: boolean) => (bici ? (distancia / v) * 3600 : distancia * v);

export interface Plan { manera: "juntos" | "cada"; /** Con «juntos»: la hora dada es la de llegada o la del primero que sale. */ ancla: "llegada" | "primero"; /** Minutos desde las 0:00. */ hora: number; cada: number; empieza: "lento" | "rapido" }
/** Minuto de salida y de llegada de cada grupo (puede ser negativo: el día anterior). La llegada se cuenta desde la salida ya redondeada. */
export function salidas(tiempos: number[], p: Plan): { sale: number; llega: number }[] {
  let sale: number[];
  if (p.manera === "juntos") {
    const meta = p.ancla === "llegada" ? p.hora : p.hora + Math.max(...tiempos) / 60;
    sale = tiempos.map((t) => Math.ceil(meta - t / 60 - 0.5)); // el medio minuto, hacia antes: nadie llega tarde
  } else {
    // Los que van al mismo ritmo salen a la misma hora.
    const turnos = [...new Set(tiempos)].sort((a, b) => (p.empieza === "lento" ? b - a : a - b));
    sale = tiempos.map((t) => p.hora + turnos.indexOf(t) * p.cada);
  }
  return sale.map((s, i) => ({ sale: s, llega: Math.round(s + tiempos[i] / 60) }));
}

// ── Partido ─────────────────────────────────────────────────────────────────
export interface Jugador { n: string; nombre: string }
/** Uno por renglón, con el número adelante si lo tiene: «10 Ana Ruiz», «#10 Ana», «10. Ana». */
export const leerJugadores = (t: string): Jugador[] => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
  const m = /^#?(\d{1,3})(?:\s*[.)\-–:]\s*|\s+|$)(.*)$/u.exec(l);
  return m ? { n: m[1], nombre: m[2].trim() } : { n: "", nombre: l };
});
/** Por cuántos juegan, con el portero. Cada una suma uno menos: el portero no se cuenta. */
export const FORMACIONES: Record<number, string[]> = {
  5: ["1-2-1", "2-2", "2-1-1", "1-1-2"], 6: ["2-2-1", "2-1-2", "1-3-1", "3-1-1"], 7: ["2-3-1", "3-2-1", "3-1-2", "2-2-2"], 8: ["3-3-1", "2-3-2", "3-2-2", "2-4-1"], 9: ["3-3-2", "3-4-1", "2-4-2", "3-2-3"],
  10: ["4-3-2", "4-4-1", "3-4-2", "3-3-3"], 11: ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "3-4-3", "5-3-2", "4-5-1", "4-1-4-1"],
};
/** Cuántos jugadores pide una formación, con el portero. */
export const pide = (f: string) => f.split("-").reduce((a, b) => a + Number(b), 1);
/** El portero primero y después línea por línea, en el orden en que se escribieron. */
export function enLineas(j: Jugador[], f: string): Jugador[][] {
  let i = 1;
  return [j.slice(0, 1), ...f.split("-").map((x) => j.slice(i, (i += Number(x))))];
}
