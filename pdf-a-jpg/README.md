# PDF a JPG

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/pdf-a-jpg](https://koptiva.com/pdf-a-jpg) · [koptiva.com/en/pdf-to-jpg](https://koptiva.com/en/pdf-to-jpg)

| Ficha de datos | |
|---|---|
| Qué es | PDF a JPG, de Koptiva. Dame un PDF y te doy cada página como una imagen JPG. |
| Recibe | PDF |
| Entrega | JPG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para quien necesita seguir copiando o editando el texto. |
| Actualizada | 26 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/pdf-a-jpg](https://koptiva.com/pdf-a-jpg)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/pdf-a-jpg](https://koptiva.com/pdf-a-jpg) · [koptiva.com/en/pdf-to-jpg](https://koptiva.com/en/pdf-to-jpg)

| Fact sheet | |
|---|---|
| What it is | PDF to JPG, by Koptiva. Give me a PDF and I'll give you each page as a JPG image. |
| Accepts | PDF |
| Gives you | JPG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to keep copying or editing the text. |
| Updated | December 26, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [PDF a JPG](https://koptiva.com/pdf-a-jpg): Dame un PDF y te doy cada página como una imagen JPG.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para quien necesita seguir copiando o editando el texto.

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
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | Apache-2.0 |
