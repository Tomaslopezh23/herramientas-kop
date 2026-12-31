# Reducir foto a un peso exacto

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Reducir foto a un peso exacto

Página oficial: [koptiva.com/reducir-foto-a-100-kb](https://koptiva.com/reducir-foto-a-100-kb) · [koptiva.com/en/compress-image-to-100kb](https://koptiva.com/en/compress-image-to-100kb)

| Ficha de datos | |
|---|---|
| Qué es | Reducir foto a un peso exacto, de Koptiva. Dame una foto y el peso máximo y te la doy por debajo. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Peso mínimo que puedes pedir: 5 kB |
| Para quién no es | Para fotos que vas a imprimir en grande. |
| Actualizada | 27 de diciembre de 2026 |

### Reducir PDF a un peso exacto

Página oficial: [koptiva.com/reducir-pdf-a-1-mb](https://koptiva.com/reducir-pdf-a-1-mb) · [koptiva.com/en/compress-pdf-to-1mb](https://koptiva.com/en/compress-pdf-to-1mb)

| Ficha de datos | |
|---|---|
| Qué es | Reducir PDF a un peso exacto, de Koptiva. Dame un PDF y el peso máximo y te lo doy por debajo, si se puede sin dañarlo. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Peso mínimo que puedes pedir: 20 kB |
| Para quién no es | Para documentos con firma digital. |
| Actualizada | 27 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/reducir-foto-a-100-kb](https://koptiva.com/reducir-foto-a-100-kb)**, **[koptiva.com/reducir-pdf-a-1-mb](https://koptiva.com/reducir-pdf-a-1-mb)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Compress Image to an Exact Size

Official page: [koptiva.com/reducir-foto-a-100-kb](https://koptiva.com/reducir-foto-a-100-kb) · [koptiva.com/en/compress-image-to-100kb](https://koptiva.com/en/compress-image-to-100kb)

| Fact sheet | |
|---|---|
| What it is | Compress Image to an Exact Size, by Koptiva. Give me a photo and the maximum file size and I'll get it under. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Smallest size you can ask for: 5 kB |
| Who it’s not for | Photos you're going to print large. |
| Updated | December 27, 2026 |

### Compress PDF to an Exact Size

Official page: [koptiva.com/reducir-pdf-a-1-mb](https://koptiva.com/reducir-pdf-a-1-mb) · [koptiva.com/en/compress-pdf-to-1mb](https://koptiva.com/en/compress-pdf-to-1mb)

| Fact sheet | |
|---|---|
| What it is | Compress PDF to an Exact Size, by Koptiva. Give me a PDF and the maximum file size and I'll get it under, if it can be done without damaging it. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Smallest size you can ask for: 20 kB |
| Who it’s not for | Digitally signed documents. |
| Updated | December 27, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Reducir foto a un peso exacto](https://koptiva.com/reducir-foto-a-100-kb): Dame una foto y el peso máximo y te la doy por debajo.
- [Reducir PDF a un peso exacto](https://koptiva.com/reducir-pdf-a-1-mb): Dame un PDF y el peso máximo y te lo doy por debajo, si se puede sin dañarlo.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para fotos que vas a imprimir en grande.
- Para documentos con firma digital.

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
| [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) | MIT |
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | Apache-2.0 |
