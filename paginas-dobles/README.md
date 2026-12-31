# Separar páginas dobles

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/separar-paginas-dobles-pdf](https://koptiva.com/separar-paginas-dobles-pdf) · [koptiva.com/en/split-double-page-pdf](https://koptiva.com/en/split-double-page-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Separar páginas dobles, de Koptiva. Dame un libro escaneado de a dos páginas y te lo doy con una por hoja. |
| Recibe | PDF, JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para dividir un documento por capítulos o por peso. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/separar-paginas-dobles-pdf](https://koptiva.com/separar-paginas-dobles-pdf)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/separar-paginas-dobles-pdf](https://koptiva.com/separar-paginas-dobles-pdf) · [koptiva.com/en/split-double-page-pdf](https://koptiva.com/en/split-double-page-pdf)

| Fact sheet | |
|---|---|
| What it is | Split Double Pages, by Koptiva. Give me a book scanned two pages at a time and I'll give it back with one per page. |
| Accepts | PDF, JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People who want to divide a document by chapters or by file size. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Separar páginas dobles](https://koptiva.com/separar-paginas-dobles-pdf): Dame un libro escaneado de a dos páginas y te lo doy con una por hoja.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para dividir un documento por capítulos o por peso.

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
