# Fotos con precio y catálogo

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/poner-precio-a-fotos](https://koptiva.com/poner-precio-a-fotos) · [koptiva.com/en/add-price-to-photos](https://koptiva.com/en/add-price-to-photos)

| Ficha de datos | |
|---|---|
| Qué es | Fotos con precio y catálogo, de Koptiva. Dame tus fotos con nombre y precio y te doy publicaciones, historias y un catálogo. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG, PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Máximo de líneas en la lista: 500 |
| Para quién no es | Para cobrar o recibir pedidos: solo hace las imágenes y el PDF. |
| Actualizada | 27 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/poner-precio-a-fotos](https://koptiva.com/poner-precio-a-fotos)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/poner-precio-a-fotos](https://koptiva.com/poner-precio-a-fotos) · [koptiva.com/en/add-price-to-photos](https://koptiva.com/en/add-price-to-photos)

| Fact sheet | |
|---|---|
| What it is | Photos with Prices and Catalog, by Koptiva. Give me your photos with a name and price and I'll give you posts, stories and a catalog. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG, PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Maximum lines in the list: 500 |
| Who it’s not for | Taking payments or orders: it only makes the images and the PDF. |
| Updated | December 27, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Fotos con precio y catálogo](https://koptiva.com/poner-precio-a-fotos): Dame tus fotos con nombre y precio y te doy publicaciones, historias y un catálogo.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para cobrar o recibir pedidos: solo hace las imágenes y el PDF.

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
