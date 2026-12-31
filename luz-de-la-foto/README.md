# Enderezar fotos

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Enderezar fotos

Página oficial: [koptiva.com/enderezar-fotos](https://koptiva.com/enderezar-fotos) · [koptiva.com/en/fix-photo-rotation](https://koptiva.com/en/fix-photo-rotation)

| Ficha de datos | |
|---|---|
| Qué es | Enderezar fotos, de Koptiva. Dame tus fotos torcidas o de lado y te las doy derechas. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG, PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para corregir edificios que se ven inclinados hacia atrás. |
| Actualizada | 27 de diciembre de 2026 |

### Quitar HDR a una foto

Página oficial: [koptiva.com/quitar-hdr-a-una-foto](https://koptiva.com/quitar-hdr-a-una-foto) · [koptiva.com/en/hdr-to-sdr-photo](https://koptiva.com/en/hdr-to-sdr-photo)

| Ficha de datos | |
|---|---|
| Qué es | Quitar HDR a una foto, de Koptiva. Dame una foto que brilla de más o se ve oscura y te la doy normal. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para quien quiere conservar el brillo HDR en pantallas compatibles. |
| Actualizada | 27 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/enderezar-fotos](https://koptiva.com/enderezar-fotos)**, **[koptiva.com/quitar-hdr-a-una-foto](https://koptiva.com/quitar-hdr-a-una-foto)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Fix Photo Rotation

Official page: [koptiva.com/enderezar-fotos](https://koptiva.com/enderezar-fotos) · [koptiva.com/en/fix-photo-rotation](https://koptiva.com/en/fix-photo-rotation)

| Fact sheet | |
|---|---|
| What it is | Fix Photo Rotation, by Koptiva. Give me your crooked or sideways photos and I'll give them back straight. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG, PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Fixing buildings that look like they're leaning back. |
| Updated | December 27, 2026 |

### HDR to SDR Photo

Official page: [koptiva.com/quitar-hdr-a-una-foto](https://koptiva.com/quitar-hdr-a-una-foto) · [koptiva.com/en/hdr-to-sdr-photo](https://koptiva.com/en/hdr-to-sdr-photo)

| Fact sheet | |
|---|---|
| What it is | HDR to SDR Photo, by Koptiva. Give me a photo that's too bright or looks dark and I'll give it back normal. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who wants to keep the HDR brightness on compatible screens. |
| Updated | December 27, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Enderezar fotos](https://koptiva.com/enderezar-fotos): Dame tus fotos torcidas o de lado y te las doy derechas.
- [Quitar HDR a una foto](https://koptiva.com/quitar-hdr-a-una-foto): Dame una foto que brilla de más o se ve oscura y te la doy normal.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para corregir edificios que se ven inclinados hacia atrás.
- Para quien quiere conservar el brillo HDR en pantallas compatibles.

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
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
