# Leer QR de una imagen

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/leer-qr-de-una-imagen](https://koptiva.com/leer-qr-de-una-imagen) · [koptiva.com/en/scan-qr-code-from-image](https://koptiva.com/en/scan-qr-code-from-image)

| Ficha de datos | |
|---|---|
| Qué es | Leer QR de una imagen, de Koptiva. Dame una captura con un QR y te digo qué trae, antes de abrirlo. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | Texto para copiar |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para códigos de barras o para comprobar si un sitio es seguro. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/leer-qr-de-una-imagen](https://koptiva.com/leer-qr-de-una-imagen)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/leer-qr-de-una-imagen](https://koptiva.com/leer-qr-de-una-imagen) · [koptiva.com/en/scan-qr-code-from-image](https://koptiva.com/en/scan-qr-code-from-image)

| Fact sheet | |
|---|---|
| What it is | Scan QR Code from Image, by Koptiva. Give me a screenshot with a QR code and I'll tell you what's in it, before you open it. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | Text to copy |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People who need to read barcodes or check whether a site is safe. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Leer QR de una imagen](https://koptiva.com/leer-qr-de-una-imagen): Dame una captura con un QR y te digo qué trae, antes de abrirlo.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para códigos de barras o para comprobar si un sitio es seguro.

## Cómo se usa

```bash
npm install
```

```js
import { motor } from "./dist/index.js";

const r = await motor.convertir(archivo);   // un File de un <input type="file">
if (r.ok) console.log(r.interno);           // el resultado
else console.log(r.codigo);                 // un código de error; nunca lanza
```

`dist/` usa las dependencias de `package.json` y se incluye con tu empaquetador (Vite, webpack, esbuild). El código TypeScript, tal como corre en koptiva.com, está en `src/`; el contrato que cumple, en `src/lib/kop/contrato.ts`.

## Licencia

MIT © 2026 [Koptiva](https://koptiva.com), una empresa de software de Pereira, Colombia.

Dependencias (no están copiadas aquí):

| Paquete | Licencia |
|---|---|
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
| [`jsqr`](https://www.npmjs.com/package/jsqr) | Apache-2.0 |
