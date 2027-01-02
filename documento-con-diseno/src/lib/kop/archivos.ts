// Poner un número o un nombre dentro de un texto, y elegir el plural.
export function rellenar(texto: string, vars: Record<string, string | number>): string {
  let t = texto;
  for (const [k, v] of Object.entries(vars)) {
    const llave = `{${k}}`;
    t = t.includes(llave) ? t.split(llave).join(String(v)) : t.replace(k, () => String(v));
  }
  return t;
}

const langPagina = () => (typeof document !== "undefined" && document.documentElement.lang) || "es";
export function plural(n: number, uno: string, varios: string | Record<string, string>): string {
  if (typeof varios === "string") return n === 1 ? uno : rellenar(varios, { N: n });
  const cat = new Intl.PluralRules(langPagina()).select(n);
  return cat === "one" ? rellenar(uno, { N: n }) : rellenar(varios[cat] ?? varios.other ?? Object.values(varios)[0] ?? "", { N: n });
}

export function formaPlural(n: number, varios: string | Record<string, string>): string {
  if (typeof varios === "string") return varios;
  return varios[new Intl.PluralRules(langPagina()).select(n)] ?? varios.other ?? Object.values(varios)[0] ?? "";
}
