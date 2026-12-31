# Imágenes de un GIF

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Imágenes de un GIF

Página oficial: [koptiva.com/extraer-imagenes-de-un-gif](https://koptiva.com/extraer-imagenes-de-un-gif) · [koptiva.com/en/gif-to-frames](https://koptiva.com/en/gif-to-frames)

| Ficha de datos | |
|---|---|
| Qué es | Imágenes de un GIF, de Koptiva. Dame un GIF y te doy cada cuadro como una imagen aparte. |
| Recibe | GIF |
| Entrega | PNG, JPG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para sacar fotos de un video. |
| Actualizada | 28 de diciembre de 2026 |

### Imágenes de un PowerPoint

Página oficial: [koptiva.com/extraer-imagenes-de-powerpoint](https://koptiva.com/extraer-imagenes-de-powerpoint) · [koptiva.com/en/extract-images-from-powerpoint](https://koptiva.com/en/extract-images-from-powerpoint)

| Ficha de datos | |
|---|---|
| Qué es | Imágenes de un PowerPoint, de Koptiva. Dame una presentación y te doy todas sus imágenes, en su calidad original. |
| Recibe | PPTX, PPTM, PPSX, POTX, DOCX, DOCM, XLSX, XLSM, ODP, ODT, ODS |
| Entrega | PNG, JPG, GIF, WebP, BMP, SVG, TIFF, EMF, WMF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Máximo ya descomprimido: 1,5 GB |
| Para quién no es | Para convertir cada diapositiva completa en una imagen. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/extraer-imagenes-de-un-gif](https://koptiva.com/extraer-imagenes-de-un-gif)**, **[koptiva.com/extraer-imagenes-de-powerpoint](https://koptiva.com/extraer-imagenes-de-powerpoint)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### GIF to Frames

Official page: [koptiva.com/extraer-imagenes-de-un-gif](https://koptiva.com/extraer-imagenes-de-un-gif) · [koptiva.com/en/gif-to-frames](https://koptiva.com/en/gif-to-frames)

| Fact sheet | |
|---|---|
| What it is | GIF to Frames, by Koptiva. Give me a GIF and I'll give you every frame as a separate image. |
| Accepts | GIF |
| Gives you | PNG, JPG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People who want to take photos out of a video. |
| Updated | December 28, 2026 |

### Extract Images from PowerPoint

Official page: [koptiva.com/extraer-imagenes-de-powerpoint](https://koptiva.com/extraer-imagenes-de-powerpoint) · [koptiva.com/en/extract-images-from-powerpoint](https://koptiva.com/en/extract-images-from-powerpoint)

| Fact sheet | |
|---|---|
| What it is | Extract Images from PowerPoint, by Koptiva. Give me a presentation and I'll give you all its images, in their original quality. |
| Accepts | PPTX, PPTM, PPSX, POTX, DOCX, DOCM, XLSX, XLSM, ODP, ODT, ODS |
| Gives you | PNG, JPG, GIF, WebP, BMP, SVG, TIFF, EMF, WMF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Maximum once unzipped: 1.5 GB |
| Who it’s not for | People who want to turn each whole slide into an image. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Imágenes de un GIF](https://koptiva.com/extraer-imagenes-de-un-gif): Dame un GIF y te doy cada cuadro como una imagen aparte.
- [Imágenes de un PowerPoint](https://koptiva.com/extraer-imagenes-de-powerpoint): Dame una presentación y te doy todas sus imágenes, en su calidad original.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para sacar fotos de un video.
- Para convertir cada diapositiva completa en una imagen.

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
| [`jszip`](https://www.npmjs.com/package/jszip) | (MIT OR GPL-3.0-or-later) |
