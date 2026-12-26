// src/lib/kop/convertir-audio/convertir.ts — hk8 · El audio de un archivo, en MP3 a 192 kbps, en el navegador.
//
// Dos caminos:
//   1. el navegador trae AudioDecoder (Chrome, Edge, Firefox, Safari 26): mediabunny lee por partes y el archivo nunca está entero
//      en memoria. Un video de medio giga solo se recorre;
//   2. no lo trae (iPhone con iOS anterior al 26): Opus y Vorbis se abren por partes con un decodificador propio; lo demás, con el
//      del navegador, que necesita el audio entero en memoria. De un video se saca antes solo la pista de audio. Hay un tope.
// El MP3 lo escribe LAME (@mediabunny/mp3-encoder), en su propio trabajador. Lanza Fallo con su código; el contrato, en ./motor.ts.

import type { InputAudioTrack, Input as Entrada } from "mediabunny";
import { Fallo, fallar } from "../fallo";

export const KBPS = 192;
/** Lo que puede ocupar un audio abierto entero (camino 2): unos 50 minutos en mono, 25 en estéreo. Más cierra la pestaña de un iPhone. */
const TOPE_MEMORIA = 540_000_000;

export interface OpcionesMp3 { avance?: (parte: number) => void; kbps?: number; /** Solo para la prueba: imita un iPhone con iOS anterior al 26. */ sinCodecs?: boolean; /** Solo para la prueba del tope. */ tope?: number }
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
  try { const p = await e.getPrimaryAudioTrack(); return p ? await dura(p) : null; } catch { return null; } finally { e.dispose(); }
}

export async function aMp3(file: File, { avance, kbps = KBPS, sinCodecs = false, tope = TOPE_MEMORIA }: OpcionesMp3 = {}): Promise<Mp3> {
  if (!file.size) fallar("vacio");
  const M = await cargarMediabunny(), input = abrirEntrada(M, file);
  try {
    let p: InputAudioTrack | null = null;
    try { p = await input.getPrimaryAudioTrack(); } catch { fallar(/\.(m4p|amr|wma|wmv|avi|3gp|aiff?|mid)$/i.test(file.name) ? "audio_no_compatible" : "danado"); }
    if (!p) fallar((await input.getPrimaryVideoTrack().catch(() => null)) ? "sin_audio" : "danado");
    const pista = p!, et = await input.getMetadataTags().catch(() => ({} as { title?: string; artist?: string; album?: string }));
    const tags = { title: et.title, artist: et.artist, album: et.album };
    const segundos = await dura(pista).catch(() => fallar("danado"));
    const target = new M.BufferTarget(), output = new M.Output({ format: new M.Mp3OutputFormat(), target }), audio = { codec: "mp3" as const, bitrate: kbps * 1000 };
    const directo = !sinCodecs && typeof AudioDecoder !== "undefined" && (await pista.canDecode().catch(() => false));
    if (directo) {
      const c = await M.Conversion.init({ input, output, video: { discard: true }, audio: (t) => (t.id === pista.id ? { ...audio, numberOfChannels: Math.min(2, pista.numberOfChannels), sampleRate: 44100 } : { discard: true }), tags, showWarnings: false });
      if (!c.isValid) fallar("audio_no_compatible");
      if (avance) c.onProgress = avance;
      try { await c.execute(); } catch { fallar("danado"); }
    } else {
      const src = new M.AudioSampleSource(audio);
      output.addAudioTrack(src);
      output.setMetadataTags(tags);
      await output.start();
      try {
        let t = 0;
        for await (const { canales, n, hz, parte } of pedazos(M, file, input, pista, segundos, tope)) {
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
  } catch { return null; }
}

/** Un pedazo de audio ya abierto: sus canales, cuántas muestras trae y por dónde va (0 a 1). */
interface Pedazo { canales: Float32Array[]; n: number; hz: number; parte: number }
/** Camino 2: de a pedazos. */
async function* pedazos(M: typeof import("mediabunny"), file: File, input: Entrada, pista: InputAudioTrack, segundos: number, tope: number): AsyncGenerator<Pedazo> {
  const canales = Math.min(2, pista.numberOfChannels), codec = pista.codec;
  if (codec === "opus" || codec === "vorbis") {
    const ini = new Uint8Array(await file.slice(0, 4).arrayBuffer()), esOgg = String.fromCharCode(...ini) === "OggS";
    const b = esOgg ? file : await soloAudio(M, input, true);
    if (!b) return fallar("audio_no_compatible");
    const d = codec === "opus" ? new (await cargarOpus()).OggOpusDecoder() : new (await cargarVorbis()).OggVorbisDecoder();
    await d.ready;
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
    } finally { d.free(); }
    return;
  }
  if (segundos * 44100 * 4 * canales > tope) fallar("muy_largo");
  const conVideo = !!(await input.getPrimaryVideoTrack().catch(() => null));
  const datos = await ((conVideo && (await soloAudio(M, input, false))) || file).arrayBuffer();
  let b: AudioBuffer;
  try { b = await new OfflineAudioContext(canales, 1, 44100).decodeAudioData(datos); } catch { throw new Fallo("audio_no_compatible"); }
  const paso = b.sampleRate * 10, ch = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, k) => b.getChannelData(k));
  for (let o = 0; o < b.length; o += paso) {
    const n = Math.min(paso, b.length - o);
    yield { canales: ch.map((c) => c.subarray(o, o + n)), n, hz: b.sampleRate, parte: (o + n) / b.length };
  }
}
