# Cambiar tamaño de foto

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/cambiar-tamano-de-foto](https://koptiva.com/cambiar-tamano-de-foto) · [koptiva.com/en/resize-image](https://koptiva.com/en/resize-image)

| Ficha de datos | |
|---|---|
| Qué es | Cambiar tamaño de foto, de Koptiva. Dame tus fotos y la medida que necesitas, y te las doy de ese tamaño. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG, PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Máximo de píxeles por imagen: 16.777.216 |
| Para quién no es | Para aumentar la resolución o recuperar una foto borrosa. |
| Actualizada | 31 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/cambiar-tamano-de-foto](https://koptiva.com/cambiar-tamano-de-foto)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/cambiar-tamano-de-foto](https://koptiva.com/cambiar-tamano-de-foto) · [koptiva.com/en/resize-image](https://koptiva.com/en/resize-image)

| Fact sheet | |
|---|---|
| What it is | Resize Image, by Koptiva. Give me your photos and the size you need, and I'll give them back at that size. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG, PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Maximum pixels per image: 16,777,216 |
| Who it’s not for | People who want to increase the resolution or rescue a blurry photo. |
| Updated | December 31, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Cambiar tamaño de foto](https://koptiva.com/cambiar-tamano-de-foto): Dame tus fotos y la medida que necesitas, y te las doy de ese tamaño.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para aumentar la resolución o recuperar una foto borrosa.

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
