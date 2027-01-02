// src/lib/kop/convertir-audio/convertir.ts — hk8 · El audio de un archivo, en MP3 a 192 kbps, en el navegador.
//
// Dos caminos:
//   1. el navegador trae AudioDecoder (Chrome, Edge, Firefox, Safari 26): mediabunny lee por partes y el archivo nunca está entero
//      en memoria. Un video de medio giga solo se recorre;
//   2. no lo trae (iPhone con iOS anterior al 26): Opus y Vorbis se abren por partes con un decodificador propio; lo demás, con el
//      del navegador, que necesita el audio entero en memoria. De un video se saca antes solo la pista de audio. Hay un tope.
// El MP3 lo escribe LAME (@mediabunny/mp3-encoder), en su propio trabajador. Lanza Fallo con su código; el contrato, en ./motor.ts.

import { apuntar } from "../rastro";
import type { InputAudioTrack, Input as Entrada } from "mediabunny";
import { Fallo, fallar } from "../fallo";

export const KBPS = 192;
/** Lo que puede ocupar un audio abierto entero (camino 2): unos 50 minutos en mono, 25 en estéreo. Más cierra la pestaña de un iPhone. */
const TOPE_MEMORIA = 540_000_000;

export interface OpcionesMp3 { /** hk10 · Solo este tramo, en segundos contados desde donde empieza a sonar. */ desde?: number; hasta?: number; avance?: (parte: number) => void; kbps?: number; /** Solo para la prueba: imita un iPhone con iOS anterior al 26. */ sinCodecs?: boolean; /** Solo para la prueba del tope. */ tope?: number }
export interface Mp3 { blob: Blob; segundos: number; via: "por partes" | "en memoria" }

let listo: Promise<typeof import("mediabunny")> | null = null;
export const cargarMediabunny = () => (listo ||= (async () => {
  const [M, { registerMp3Encoder }] = await Promise.all([import("mediabunny"), import("@mediabunny/mp3-encoder")]);
  registerMp3Encoder();
  return M;
})().catch((e) => { listo = null; throw e; }));
const cargarOpus = () => import("ogg-opus-decoder"), cargarVorbis = () => import("@wasm-audio-decoders/ogg-vorbis");

/** Baja lo que este navegador va a necesitar sin internet. */
export async function precargarAudio() {
  await cargarMediabunny();
  if (typeof AudioDecoder === "undefined") await Promise.all([cargarOpus(), cargarVorbis()]);
}

const abrirEntrada = (M: typeof import("mediabunny"), b: Blob) => new M.Input({ source: new M.BlobSource(b), formats: M.ALL_FORMATS });
/** Lo que dura, contando desde donde empieza a sonar. */
async function dura(p: InputAudioTrack): Promise<number> {
  const [fin, ini] = [await p.computeDuration(), await p.getFirstTimestamp()];
  return fin - Math.max(0, ini);
}
/** Lo que dura un audio que ya salió (se vuelve a abrir), o null. */
export async function duracionDe(b: Blob): Promise<number | null> {
  const M = await cargarMediabunny(), e = abrirEntrada(M, b);
  try { const p = await e.getPrimaryAudioTrack(); return p ? await dura(p) : null; } catch (e_) { apuntar(e_); return null; } finally { e.dispose(); }
}

export async function aMp3(file: File, { desde, hasta, avance, kbps = KBPS, sinCodecs = false, tope = TOPE_MEMORIA }: OpcionesMp3 = {}): Promise<Mp3> {
  if (!file.size) fallar("vacio");
  const M = await cargarMediabunny(), input = abrirEntrada(M, file);
  try {
    let p: InputAudioTrack | null = null;
    try { p = await input.getPrimaryAudioTrack(); } catch (e_) { apuntar(e_); fallar(/\.(m4p|amr|wma|wmv|avi|3gp|aiff?|mid)$/i.test(file.name) ? "audio_no_compatible" : "danado"); }
    if (!p) fallar((await input.getPrimaryVideoTrack().catch(() => null)) ? "sin_audio" : "danado");
    const pista = p!, et = await input.getMetadataTags().catch(() => ({} as { title?: string; artist?: string; album?: string }));
    const tags = { title: et.title, artist: et.artist, album: et.album };
    const todo = await dura(pista).catch((e_) => fallar("danado", e_)), tramo = desde !== undefined || hasta !== undefined ? { a: Math.max(0, desde ?? 0), z: Math.min(todo, hasta ?? todo) } : null;
    const segundos = tramo ? tramo.z - tramo.a : todo;
    if (tramo && !(segundos >= 0.2)) fallar("muy_corto");
    const target = new M.BufferTarget(), output = new M.Output({ format: new M.Mp3OutputFormat(), target }), audio = { codec: "mp3" as const, bitrate: kbps * 1000 };
    const directo = !sinCodecs && typeof AudioDecoder !== "undefined" && (await pista.canDecode().catch(() => false));
    if (directo) {
      const ini = tramo ? Math.max(0, await pista.getFirstTimestamp()) : 0;
      const c = await M.Conversion.init({ input, output, ...(tramo ? { trim: { start: ini + tramo.a, end: ini + tramo.z } } : {}), video: { discard: true }, audio: (t) => (t.id === pista.id ? { ...audio, numberOfChannels: Math.min(2, pista.numberOfChannels), sampleRate: 44100 } : { discard: true }), tags, showWarnings: false });
      if (!c.isValid) fallar("audio_no_compatible");
      if (avance) c.onProgress = avance;
      try { await c.execute(); } catch (e_) { apuntar(e_); fallar("danado"); }
    } else {
      const src = new M.AudioSampleSource(audio);
      output.addAudioTrack(src);
      output.setMetadataTags(tags);
      await output.start();
      try {
        let t = 0, va = 0;
        for await (const p of pedazos(M, file, input, pista, todo, tope)) {
          const { hz, parte } = p, i0 = va;
          let { canales, n } = p;
          va += n;
          // De un tramo: lo de afuera se salta, y al pasar su final se deja de leer.
          if (tramo) {
            const a = Math.max(0, Math.round(tramo.a * hz) - i0), z = Math.min(n, Math.round(tramo.z * hz) - i0);
            if (z <= 0) break;
            if (a >= z) continue;
            canales = canales.map((c) => c.subarray(a, z));
            n = z - a;
          }
          const data = new Float32Array(n * canales.length);
          canales.forEach((c, i) => data.set(c.subarray(0, n), i * n));
          const muestra = new M.AudioSample({ data, format: "f32-planar", numberOfChannels: canales.length, sampleRate: hz, timestamp: t });
          t += n / hz;
          await src.add(muestra);
          muestra.close();
          avance?.(parte);
        }
        await output.finalize();
      } catch (e) { await output.cancel().catch(() => undefined); throw e; }
    }
    return { blob: new Blob([target.buffer!], { type: "audio/mpeg" }), segundos, via: directo ? "por partes" : "en memoria" };
  } finally { input.dispose(); }
}

/** Solo la pista de audio, copiada sin volver a comprimir: de un video de 500 MB quedan unos pocos. */
async function soloAudio(M: typeof import("mediabunny"), input: Entrada, ogg: boolean): Promise<Blob | null> {
  try {
    const target = new M.BufferTarget(), output = new M.Output({ format: ogg ? new M.OggOutputFormat() : new M.Mp4OutputFormat(), target });
    const c = await M.Conversion.init({ input, output, video: { discard: true }, tags: {}, showWarnings: false });
    if (!c.isValid) return null;
    await c.execute();
    return new Blob([target.buffer!]);
  } catch (e_) { apuntar(e_); return null; }
}

/** Un pedazo de audio ya abierto: sus canales, cuántas muestras trae y por dónde va (0 a 1). */
interface Pedazo { canales: Float32Array[]; n: number; hz: number; parte: number }
type Deco = import("ogg-opus-decoder").OggOpusDecoder | import("@wasm-audio-decoders/ogg-vorbis").OggVorbisDecoder;
/** hk10 · Los decodificadores se vuelven a usar: crear y soltar uno por audio hacía fallar a WebKit tras varios. */
const libres: Record<"opus" | "vorbis", Deco[]> = { opus: [], vorbis: [] };
async function tomar(codec: "opus" | "vorbis"): Promise<Deco> {
  const d = libres[codec].pop();
  if (d) { await d.reset(); return d; }
  const n: Deco = codec === "opus" ? new (await cargarOpus()).OggOpusDecoder() : new (await cargarVorbis()).OggVorbisDecoder();
  await n.ready;
  return n;
}
/** Camino 2: de a pedazos. */
async function* pedazos(M: typeof import("mediabunny"), file: File, input: Entrada, pista: InputAudioTrack, segundos: number, tope: number): AsyncGenerator<Pedazo> {
  const canales = Math.min(2, pista.numberOfChannels), codec = pista.codec;
  if (codec === "opus" || codec === "vorbis") {
    const ini = new Uint8Array(await file.slice(0, 4).arrayBuffer()), esOgg = String.fromCharCode(...ini) === "OggS";
    const b = esOgg ? file : await soloAudio(M, input, true);
    if (!b) return fallar("audio_no_compatible");
    const d = await tomar(codec);
    try {
      const PASO = 1 << 18;
      let hubo = false;
      for (let o = 0; o < b.size + PASO; o += PASO) {
        const r = o < b.size ? await d.decode(new Uint8Array(await b.slice(o, o + PASO).arrayBuffer())) : await d.flush();
        if (!r.samplesDecoded) continue;
        hubo = true;
        yield { canales: r.channelData.slice(0, 2), n: r.samplesDecoded, hz: r.sampleRate, parte: Math.min(1, (o + PASO) / b.size) };
      }
      if (!hubo) fallar("danado");
    } finally { libres[codec].push(d); }
    return;
  }
  if (segundos * 44100 * 4 * canales > tope) fallar("muy_largo");
  const conVideo = !!(await input.getPrimaryVideoTrack().catch(() => null));
  const datos = await ((conVideo && (await soloAudio(M, input, false))) || file).arrayBuffer();
  let b: AudioBuffer;
  try { b = await new OfflineAudioContext(canales, 1, 44100).decodeAudioData(datos); } catch (e_) { apuntar(e_); throw new Fallo("audio_no_compatible"); }
  const paso = b.sampleRate * 10, ch = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, k) => b.getChannelData(k));
  for (let o = 0; o < b.length; o += paso) {
    const n = Math.min(paso, b.length - o);
    yield { canales: ch.map((c) => c.subarray(o, o + n)), n, hz: b.sampleRate, parte: (o + n) / b.length };
  }
}

/** hk10 · La onda para dibujar: `n` picos de 0 a 1, leyendo por partes, y cuánto dura. Por los mismos dos caminos de arriba. */
export async function picosDe(file: File, n: number, { avance, sinCodecs = false, tope = TOPE_MEMORIA, vigente }: { avance?: (parte: number) => void; sinCodecs?: boolean; tope?: number; vigente?: () => boolean } = {}): Promise<{ duracion: number; picos: number[] }> {
  if (!file.size) fallar("vacio");
  const M = await cargarMediabunny(), input = abrirEntrada(M, file);
  try {
    let p: InputAudioTrack | null = null;
    try { p = await input.getPrimaryAudioTrack(); } catch (e_) { apuntar(e_); fallar(/\.(m4p|amr|wma|wmv|avi|3gp|aiff?|mid)$/i.test(file.name) ? "audio_no_compatible" : "danado"); }
    if (!p) fallar((await input.getPrimaryVideoTrack().catch(() => null)) ? "sin_audio" : "danado");
    const pista = p!, duracion = await dura(pista).catch((e_) => fallar("danado", e_)), R = new Float32Array(n);
    const mira = (c: Float32Array, hz: number, t: number) => { for (let i = 0; i < c.length; i += 16) { const k = Math.floor(((t + i / hz) / duracion) * n), v = Math.abs(c[i]); if (k >= 0 && k < n && v > R[k]) R[k] = v; } };
    if (!sinCodecs && typeof AudioDecoder !== "undefined" && (await pista.canDecode().catch(() => false))) {
      const ini = Math.max(0, await pista.getFirstTimestamp());
      try {
        for await (const s of new M.AudioSampleSink(pista).samples()) {
          const c = new Float32Array(s.allocationSize({ planeIndex: 0, format: "f32-planar" }) / 4), t = s.timestamp - ini, hz = s.sampleRate;
          s.copyTo(c, { planeIndex: 0, format: "f32-planar" });
          s.close();
          mira(c, hz, t);
          avance?.(Math.min(1, t / duracion));
          if (vigente && !vigente()) break;
        }
      } catch (e_) { apuntar(e_); fallar("danado"); }
    } else {
      let va = 0;
      for await (const { canales, n: cuantas, hz, parte } of pedazos(M, file, input, pista, duracion, tope)) {
        mira(canales[0].subarray(0, cuantas), hz, va / hz);
        va += cuantas;
        avance?.(parte);
        if (vigente && !vigente()) break;
      }
    }
    const mayor = R.reduce((m, v) => Math.max(m, v), 0) || 1;
    return { duracion, picos: Array.from(R, (v) => v / mayor) };
  } finally { input.dispose(); }
}
