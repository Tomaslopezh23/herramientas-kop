# Recortar audio

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/recortar-audio](https://koptiva.com/recortar-audio)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Recortar audio](https://koptiva.com/recortar-audio): Dame una nota de voz y te doy solo el pedazo que quieres, en MP3.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para unir audios, bajar el ruido o editar música por pistas.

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
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
| [`mediabunny`](https://www.npmjs.com/package/mediabunny) | MPL-2.0 |
| [`ogg-opus-decoder`](https://www.npmjs.com/package/ogg-opus-decoder) | MIT |
