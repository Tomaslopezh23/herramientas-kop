# Dividir PDF

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Dividir PDF

Página oficial: [koptiva.com/dividir-pdf](https://koptiva.com/dividir-pdf) · [koptiva.com/en/split-pdf](https://koptiva.com/en/split-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Dividir PDF, de Koptiva. Dame un PDF y dime qué páginas quieres, y te las doy en archivos aparte. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para separar en dos una hoja escaneada con dos páginas: hay otra para eso. |
| Actualizada | 28 de diciembre de 2026 |

### Dividir PDF por tamaño

Página oficial: [koptiva.com/dividir-pdf-por-tamano](https://koptiva.com/dividir-pdf-por-tamano) · [koptiva.com/en/split-pdf-by-size](https://koptiva.com/en/split-pdf-by-size)

| Ficha de datos | |
|---|---|
| Qué es | Dividir PDF por tamaño, de Koptiva. Dame un PDF pesado y te lo doy en partes de máximo 5 MB, o del tamaño que pidas. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Peso mínimo que puedes pedir: 50 kB |
| Para quién no es | Para un PDF que debe llegar en un solo archivo: en ese caso, redúcelo. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/dividir-pdf](https://koptiva.com/dividir-pdf)**, **[koptiva.com/dividir-pdf-por-tamano](https://koptiva.com/dividir-pdf-por-tamano)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Split PDF

Official page: [koptiva.com/dividir-pdf](https://koptiva.com/dividir-pdf) · [koptiva.com/en/split-pdf](https://koptiva.com/en/split-pdf)

| Fact sheet | |
|---|---|
| What it is | Split PDF, by Koptiva. Give me a PDF, tell me which pages you want, and I'll give them to you as separate files. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People who need to cut a scanned sheet with two pages in half: there's another tool for that. |
| Updated | December 28, 2026 |

### Split PDF by Size

Official page: [koptiva.com/dividir-pdf-por-tamano](https://koptiva.com/dividir-pdf-por-tamano) · [koptiva.com/en/split-pdf-by-size](https://koptiva.com/en/split-pdf-by-size)

| Fact sheet | |
|---|---|
| What it is | Split PDF by Size, by Koptiva. Give me a heavy PDF and I'll give it back in parts of 5 MB at most, or whatever size you ask for. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Smallest size you can ask for: 50 kB |
| Who it’s not for | People whose PDF has to arrive as a single file: in that case, compress it. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Dividir PDF](https://koptiva.com/dividir-pdf): Dame un PDF y dime qué páginas quieres, y te las doy en archivos aparte.
- [Dividir PDF por tamaño](https://koptiva.com/dividir-pdf-por-tamano): Dame un PDF pesado y te lo doy en partes de máximo 5 MB, o del tamaño que pidas.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para separar en dos una hoja escaneada con dos páginas: hay otra para eso.
- Para un PDF que debe llegar en un solo archivo: en ese caso, redúcelo.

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
