# Cédula en una sola hoja

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/cedula-en-una-hoja](https://koptiva.com/cedula-en-una-hoja) · [koptiva.com/en/id-card-front-and-back-on-one-page](https://koptiva.com/en/id-card-front-and-back-on-one-page)

| Ficha de datos | |
|---|---|
| Qué es | Cédula en una sola hoja, de Koptiva. Dame las fotos de los dos lados y te doy una hoja lista para imprimir. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Fotos por vez: 1–2 |
| Para quién no es | Para pasaportes o documentos que no miden como una cédula. |
| Actualizada | 30 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/cedula-en-una-hoja](https://koptiva.com/cedula-en-una-hoja)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/cedula-en-una-hoja](https://koptiva.com/cedula-en-una-hoja) · [koptiva.com/en/id-card-front-and-back-on-one-page](https://koptiva.com/en/id-card-front-and-back-on-one-page)

| Fact sheet | |
|---|---|
| What it is | ID Card on One Page, by Koptiva. Give me photos of both sides and I'll give you a page ready to print. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Photos at a time: 1–2 |
| Who it’s not for | Passports, or documents that aren't the size of an ID card. |
| Updated | December 30, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Cédula en una sola hoja](https://koptiva.com/cedula-en-una-hoja): Dame las fotos de los dos lados y te doy una hoja lista para imprimir.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para pasaportes o documentos que no miden como una cédula.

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
