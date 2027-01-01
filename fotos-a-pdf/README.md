# HEIC a PDF

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### HEIC a PDF

Página oficial: [koptiva.com/heic-a-pdf](https://koptiva.com/heic-a-pdf) · [koptiva.com/en/heic-to-pdf](https://koptiva.com/en/heic-to-pdf)

| Ficha de datos | |
|---|---|
| Qué es | HEIC a PDF, de Koptiva. Dame las fotos HEIC de tu iPhone y te doy un solo PDF. |
| Recibe | HEIC, JPG, PNG, WebP |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para escanear documentos desde cero: la app Notas del iPhone endereza y recorta mejor. |
| Actualizada | 31 de diciembre de 2026 |

### JPG a PDF

Página oficial: [koptiva.com/jpg-a-pdf](https://koptiva.com/jpg-a-pdf) · [koptiva.com/en/jpg-to-pdf](https://koptiva.com/en/jpg-to-pdf)

| Ficha de datos | |
|---|---|
| Qué es | JPG a PDF, de Koptiva. Dame tus fotos y te doy un solo PDF, en el orden que quieras. |
| Recibe | JPG, PNG, WebP, HEIC |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para quien necesita copiar o editar el texto de un documento escaneado. |
| Actualizada | 31 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/heic-a-pdf](https://koptiva.com/heic-a-pdf)**, **[koptiva.com/jpg-a-pdf](https://koptiva.com/jpg-a-pdf)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### HEIC to PDF

Official page: [koptiva.com/heic-a-pdf](https://koptiva.com/heic-a-pdf) · [koptiva.com/en/heic-to-pdf](https://koptiva.com/en/heic-to-pdf)

| Fact sheet | |
|---|---|
| What it is | HEIC to PDF, by Koptiva. Give me the HEIC photos from your iPhone and I'll give you a single PDF. |
| Accepts | HEIC, JPG, PNG, WebP |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone scanning documents from scratch: the iPhone's Notes app straightens and crops better. |
| Updated | December 31, 2026 |

### JPG to PDF

Official page: [koptiva.com/jpg-a-pdf](https://koptiva.com/jpg-a-pdf) · [koptiva.com/en/jpg-to-pdf](https://koptiva.com/en/jpg-to-pdf)

| Fact sheet | |
|---|---|
| What it is | JPG to PDF, by Koptiva. Give me your photos and I'll give you a single PDF, in any order you like. |
| Accepts | JPG, PNG, WebP, HEIC |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to copy or edit the text in a scanned document. |
| Updated | December 31, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [HEIC a PDF](https://koptiva.com/heic-a-pdf): Dame las fotos HEIC de tu iPhone y te doy un solo PDF.
- [JPG a PDF](https://koptiva.com/jpg-a-pdf): Dame tus fotos y te doy un solo PDF, en el orden que quieras.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para escanear documentos desde cero: la app Notas del iPhone endereza y recorta mejor.
- Para quien necesita copiar o editar el texto de un documento escaneado.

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
