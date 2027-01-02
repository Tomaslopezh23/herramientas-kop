# Eliminar páginas de un PDF

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Eliminar páginas de un PDF

Página oficial: [koptiva.com/eliminar-paginas-de-pdf](https://koptiva.com/eliminar-paginas-de-pdf) · [koptiva.com/en/delete-pages-from-pdf](https://koptiva.com/en/delete-pages-from-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Eliminar páginas de un PDF, de Koptiva. Dame un PDF y te lo devuelvo sin las páginas que no quieres. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para un PDF con firma digital que debe seguir siendo válida. |
| Actualizada | 1 de enero de 2027 |

### Ordenar páginas de un PDF

Página oficial: [koptiva.com/ordenar-paginas-de-pdf](https://koptiva.com/ordenar-paginas-de-pdf) · [koptiva.com/en/rearrange-pdf-pages](https://koptiva.com/en/rearrange-pdf-pages)

| Ficha de datos | |
|---|---|
| Qué es | Ordenar páginas de un PDF, de Koptiva. Dame un PDF y te lo devuelvo con las páginas en el orden que quieras. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para juntar varios PDF en uno (eso lo hace Unir PDF). |
| Actualizada | 1 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/eliminar-paginas-de-pdf](https://koptiva.com/eliminar-paginas-de-pdf)**, **[koptiva.com/ordenar-paginas-de-pdf](https://koptiva.com/ordenar-paginas-de-pdf)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Delete PDF pages

Official page: [koptiva.com/eliminar-paginas-de-pdf](https://koptiva.com/eliminar-paginas-de-pdf) · [koptiva.com/en/delete-pages-from-pdf](https://koptiva.com/en/delete-pages-from-pdf)

| Fact sheet | |
|---|---|
| What it is | Delete PDF pages, by Koptiva. Give me a PDF and I'll give it back without the pages you don't want. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone with a digitally signed PDF whose signature has to stay valid. |
| Updated | January 1, 2027 |

### Rearrange PDF pages

Official page: [koptiva.com/ordenar-paginas-de-pdf](https://koptiva.com/ordenar-paginas-de-pdf) · [koptiva.com/en/rearrange-pdf-pages](https://koptiva.com/en/rearrange-pdf-pages)

| Fact sheet | |
|---|---|
| What it is | Rearrange PDF pages, by Koptiva. Give me a PDF and I'll give it back with the pages in the order you want. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to combine several PDFs into one (Merge PDF does that). |
| Updated | January 1, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Eliminar páginas de un PDF](https://koptiva.com/eliminar-paginas-de-pdf): Dame un PDF y te lo devuelvo sin las páginas que no quieres.
- [Ordenar páginas de un PDF](https://koptiva.com/ordenar-paginas-de-pdf): Dame un PDF y te lo devuelvo con las páginas en el orden que quieras.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para un PDF con firma digital que debe seguir siendo válida.
- Para juntar varios PDF en uno (eso lo hace Unir PDF).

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
