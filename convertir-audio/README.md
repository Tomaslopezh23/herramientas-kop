# M4A a MP3

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/m4a-a-mp3](https://koptiva.com/m4a-a-mp3)**, **[koptiva.com/mp4-a-mp3](https://koptiva.com/mp4-a-mp3)**, **[koptiva.com/ogg-a-mp3](https://koptiva.com/ogg-a-mp3)**, **[koptiva.com/opus-a-mp3](https://koptiva.com/opus-a-mp3)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [M4A a MP3](https://koptiva.com/m4a-a-mp3): Dame una grabación M4A del iPhone y te doy un MP3.
- [MP4 a MP3](https://koptiva.com/mp4-a-mp3): Dame un video y te doy solo el audio, en MP3.
- [OGG a MP3](https://koptiva.com/ogg-a-mp3): Dame un audio OGG y te doy un MP3 que suena en todo.
- [Opus a MP3](https://koptiva.com/opus-a-mp3): Dame una nota de voz en Opus y te doy un MP3 que suena en todo.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para canciones de Apple Music u otras con protección.
- Para descargar música o videos de YouTube, TikTok u otras páginas.
- Para editar audio profesional: conviene WAV.
- Para mejorar el sonido o quitar ruido.

## Cómo se usa

```bash
npm install
```

```js
import { motor } from "./dist/index.js";

const r = await motor.convertir(archivo);   // un File de un <input type="file">
if (r.ok) console.log(r.interno);           // el resultado
else console.log(r.codigo);                 // un código de error; nunca lanza
const listo = await motor.armar(r.interno, null); // el archivo final
```

`dist/` usa las dependencias de `package.json` y se incluye con tu empaquetador (Vite, webpack, esbuild). El código TypeScript, tal como corre en koptiva.com, está en `src/`; el contrato que cumple, en `src/lib/kop/contrato.ts`.

## Licencia

MIT © 2026 [Koptiva](https://koptiva.com), una empresa de software de Pereira, Colombia.

Dependencias (no están copiadas aquí):

| Paquete | Licencia |
|---|---|
| [`@mediabunny/mp3-encoder`](https://www.npmjs.com/package/@mediabunny/mp3-encoder) | MPL-2.0 |
| [`@wasm-audio-decoders/ogg-vorbis`](https://www.npmjs.com/package/@wasm-audio-decoders/ogg-vorbis) | MIT |
| [`mediabunny`](https://www.npmjs.com/package/mediabunny) | MPL-2.0 |
| [`ogg-opus-decoder`](https://www.npmjs.com/package/ogg-opus-decoder) | MIT |
