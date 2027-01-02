// src/lib/kop/rastro.ts
var CLAVE = /* @__PURE__ */ Symbol.for("koptiva.rastro");
var g = globalThis;
var rastro = () => g[CLAVE] ?? (g[CLAVE] = { pasos: [], causas: [], senal: 0 });
var ahora = () => Math.round(performance.now());
function apuntar(e) {
  const { causas } = rastro();
  if (causas.some((c) => "e" in c && c.e === e)) return;
  causas.push({ en: ahora(), e });
  if (causas.length > 12) causas.shift();
}

// src/lib/kop/fallo.ts
var Fallo = class extends Error {
  /** `porque`: el error que lo causó. */
  constructor(codigo, porque) {
    super(codigo);
    this.name = "Fallo";
    if (porque !== void 0) this.cause = porque;
  }
};
var fallar = (codigo, porque) => {
  throw new Fallo(codigo, porque);
};
var codigoDe = (e, otro) => {
  apuntar(e);
  return e instanceof Fallo ? e.message : otro;
};
async function sinLanzar(f, otro) {
  try {
    return { ok: true, interno: await f() };
  } catch (e) {
    return { ok: false, codigo: codigoDe(e, otro) };
  }
}

// src/lib/kop/heic/exif.ts
var LATIN = new TextDecoder("latin1");

// src/lib/kop/heic/convertir.ts
var CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});

// src/lib/kop/fotos.ts
var nom = (f, fin) => ((f?.name || "foto").replace(/\.[^.\\/]+$/, "") || "foto") + fin;

// src/lib/kop/convertir-audio/convertir.ts
var KBPS = 192;
var TOPE_MEMORIA = 54e7;
var listo = null;
var cargarMediabunny = () => listo || (listo = (async () => {
  const [M, { registerMp3Encoder }] = await Promise.all([import("mediabunny"), import("@mediabunny/mp3-encoder")]);
  registerMp3Encoder();
  return M;
})().catch((e) => {
  listo = null;
  throw e;
}));
var cargarOpus = () => import("ogg-opus-decoder");
var cargarVorbis = () => import("@wasm-audio-decoders/ogg-vorbis");
async function precargarAudio() {
  await cargarMediabunny();
  if (typeof AudioDecoder === "undefined") await Promise.all([cargarOpus(), cargarVorbis()]);
}
var abrirEntrada = (M, b) => new M.Input({ source: new M.BlobSource(b), formats: M.ALL_FORMATS });
async function dura(p) {
  const [fin, ini] = [await p.computeDuration(), await p.getFirstTimestamp()];
  return fin - Math.max(0, ini);
}
async function duracionDe(b) {
  const M = await cargarMediabunny(), e = abrirEntrada(M, b);
  try {
    const p = await e.getPrimaryAudioTrack();
    return p ? await dura(p) : null;
  } catch (e_) {
    apuntar(e_);
    return null;
  } finally {
    e.dispose();
  }
}
async function aMp3(file, { desde, hasta, avance, kbps = KBPS, sinCodecs = false, tope = TOPE_MEMORIA } = {}) {
  if (!file.size) fallar("vacio");
  const M = await cargarMediabunny(), input = abrirEntrada(M, file);
  try {
    let p = null;
    try {
      p = await input.getPrimaryAudioTrack();
    } catch (e_) {
      apuntar(e_);
      fallar(/\.(m4p|amr|wma|wmv|avi|3gp|aiff?|mid)$/i.test(file.name) ? "audio_no_compatible" : "danado");
    }
    if (!p) fallar(await input.getPrimaryVideoTrack().catch(() => null) ? "sin_audio" : "danado");
    const pista = p, et = await input.getMetadataTags().catch(() => ({}));
    const tags = { title: et.title, artist: et.artist, album: et.album };
    const todo = await dura(pista).catch((e_) => fallar("danado", e_)), tramo2 = desde !== void 0 || hasta !== void 0 ? { a: Math.max(0, desde ?? 0), z: Math.min(todo, hasta ?? todo) } : null;
    const segundos = tramo2 ? tramo2.z - tramo2.a : todo;
    if (tramo2 && !(segundos >= 0.2)) fallar("muy_corto");
    const target = new M.BufferTarget(), output = new M.Output({ format: new M.Mp3OutputFormat(), target }), audio = { codec: "mp3", bitrate: kbps * 1e3 };
    const directo = !sinCodecs && typeof AudioDecoder !== "undefined" && await pista.canDecode().catch(() => false);
    if (directo) {
      const ini = tramo2 ? Math.max(0, await pista.getFirstTimestamp()) : 0;
      const c = await M.Conversion.init({ input, output, ...tramo2 ? { trim: { start: ini + tramo2.a, end: ini + tramo2.z } } : {}, video: { discard: true }, audio: (t) => t.id === pista.id ? { ...audio, numberOfChannels: Math.min(2, pista.numberOfChannels), sampleRate: 44100 } : { discard: true }, tags, showWarnings: false });
      if (!c.isValid) fallar("audio_no_compatible");
      if (avance) c.onProgress = avance;
      try {
        await c.execute();
      } catch (e_) {
        apuntar(e_);
        fallar("danado");
      }
    } else {
      const src = new M.AudioSampleSource(audio);
      output.addAudioTrack(src);
      output.setMetadataTags(tags);
      await output.start();
      try {
        let t = 0, va = 0;
        for await (const p2 of pedazos(M, file, input, pista, todo, tope)) {
          const { hz, parte } = p2, i0 = va;
          let { canales, n } = p2;
          va += n;
          if (tramo2) {
            const a = Math.max(0, Math.round(tramo2.a * hz) - i0), z = Math.min(n, Math.round(tramo2.z * hz) - i0);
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
      } catch (e) {
        await output.cancel().catch(() => void 0);
        throw e;
      }
    }
    return { blob: new Blob([target.buffer], { type: "audio/mpeg" }), segundos, via: directo ? "por partes" : "en memoria" };
  } finally {
    input.dispose();
  }
}
async function soloAudio(M, input, ogg) {
  try {
    const target = new M.BufferTarget(), output = new M.Output({ format: ogg ? new M.OggOutputFormat() : new M.Mp4OutputFormat(), target });
    const c = await M.Conversion.init({ input, output, video: { discard: true }, tags: {}, showWarnings: false });
    if (!c.isValid) return null;
    await c.execute();
    return new Blob([target.buffer]);
  } catch (e_) {
    apuntar(e_);
    return null;
  }
}
var libres = { opus: [], vorbis: [] };
async function tomar(codec) {
  const d = libres[codec].pop();
  if (d) {
    await d.reset();
    return d;
  }
  const n = codec === "opus" ? new (await cargarOpus()).OggOpusDecoder() : new (await cargarVorbis()).OggVorbisDecoder();
  await n.ready;
  return n;
}
async function* pedazos(M, file, input, pista, segundos, tope) {
  const canales = Math.min(2, pista.numberOfChannels), codec = pista.codec;
  if (codec === "opus" || codec === "vorbis") {
    const ini = new Uint8Array(await file.slice(0, 4).arrayBuffer()), esOgg = String.fromCharCode(...ini) === "OggS";
    const b2 = esOgg ? file : await soloAudio(M, input, true);
    if (!b2) return fallar("audio_no_compatible");
    const d = await tomar(codec);
    try {
      const PASO = 1 << 18;
      let hubo = false;
      for (let o = 0; o < b2.size + PASO; o += PASO) {
        const r = o < b2.size ? await d.decode(new Uint8Array(await b2.slice(o, o + PASO).arrayBuffer())) : await d.flush();
        if (!r.samplesDecoded) continue;
        hubo = true;
        yield { canales: r.channelData.slice(0, 2), n: r.samplesDecoded, hz: r.sampleRate, parte: Math.min(1, (o + PASO) / b2.size) };
      }
      if (!hubo) fallar("danado");
    } finally {
      libres[codec].push(d);
    }
    return;
  }
  if (segundos * 44100 * 4 * canales > tope) fallar("muy_largo");
  const conVideo = !!await input.getPrimaryVideoTrack().catch(() => null);
  const datos = await (conVideo && await soloAudio(M, input, false) || file).arrayBuffer();
  let b;
  try {
    b = await new OfflineAudioContext(canales, 1, 44100).decodeAudioData(datos);
  } catch (e_) {
    apuntar(e_);
    throw new Fallo("audio_no_compatible");
  }
  const paso = b.sampleRate * 10, ch = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, k) => b.getChannelData(k));
  for (let o = 0; o < b.length; o += paso) {
    const n = Math.min(paso, b.length - o);
    yield { canales: ch.map((c) => c.subarray(o, o + n)), n, hz: b.sampleRate, parte: (o + n) / b.length };
  }
}
async function picosDe(file, n, { avance, sinCodecs = false, tope = TOPE_MEMORIA, vigente } = {}) {
  if (!file.size) fallar("vacio");
  const M = await cargarMediabunny(), input = abrirEntrada(M, file);
  try {
    let p = null;
    try {
      p = await input.getPrimaryAudioTrack();
    } catch (e_) {
      apuntar(e_);
      fallar(/\.(m4p|amr|wma|wmv|avi|3gp|aiff?|mid)$/i.test(file.name) ? "audio_no_compatible" : "danado");
    }
    if (!p) fallar(await input.getPrimaryVideoTrack().catch(() => null) ? "sin_audio" : "danado");
    const pista = p, duracion = await dura(pista).catch((e_) => fallar("danado", e_)), R = new Float32Array(n);
    const mira = (c, hz, t) => {
      for (let i = 0; i < c.length; i += 16) {
        const k = Math.floor((t + i / hz) / duracion * n), v = Math.abs(c[i]);
        if (k >= 0 && k < n && v > R[k]) R[k] = v;
      }
    };
    if (!sinCodecs && typeof AudioDecoder !== "undefined" && await pista.canDecode().catch(() => false)) {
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
      } catch (e_) {
        apuntar(e_);
        fallar("danado");
      }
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
  } finally {
    input.dispose();
  }
}

// src/lib/kop/recortar-audio/motor.ts
var PICOS = 240;
function sinSilencios(w, duracion, { umbral = 0.06, aire = 0.15 } = {}) {
  const i = w.findIndex((v) => v > umbral);
  let j = w.length - 1;
  while (j >= 0 && !(w[j] > umbral)) j--;
  return i < 0 ? [0, duracion] : [Math.max(0, i / w.length * duracion - aire), Math.min(duracion, (j + 1) / w.length * duracion + aire)];
}
var tramo = async (f, desde, hasta) => (await aMp3(f, { desde, hasta })).blob;
var motor = {
  precargar: precargarAudio,
  mirar: async (f) => {
    const r = await sinLanzar(() => picosDe(f, PICOS), "danado");
    return r.ok ? { ok: true, visto: r.interno } : r;
  },
  convertir: (archivo, extra) => sinLanzar(async () => {
    const o = extra?.opciones ?? fallar("opcion_mala"), r = await aMp3(archivo, { desde: o.desde, hasta: o.hasta, avance: extra?.avance, sinCodecs: o.sinCodecs });
    return { ...r, desde: o.desde, nombre: nom(archivo, "-recorte.mp3") };
  }, "no_se_pudo"),
  armar: (h) => new File([h.blob], h.nombre, { type: "audio/mpeg" }),
  // Se vuelve a abrir el MP3: dura lo que se marcó, con dos décimas de margen.
  comprobar: async (salida, h) => {
    const s = await duracionDe(salida);
    return { completa: s !== null && Math.abs(s - h.segundos) <= 0.2, miniatura: null };
  }
};
export {
  PICOS,
  motor,
  sinSilencios,
  tramo
};
