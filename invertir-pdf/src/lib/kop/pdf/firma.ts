// src/lib/kop/pdf/firma.ts — hk9, y desde el hk10 aquí · Si un PDF trae firma digital. La usan todas las que lo cambian.

/** ¿Lleva firma digital? Cambiarle un byte la invalida: se avisa antes de tocarlo. Se lee por partes: un PDF puede pesar cientos de megas. */
export async function traeFirma(f: Blob): Promise<boolean> {
  const T = 4_000_000;
  for (let i = 0; i < f.size; i += T) if (/\/ByteRange|\/Sig\b/.test(new TextDecoder("latin1").decode(await f.slice(i, i + T + 16).arrayBuffer()))) return true;
  return false;
}
