# Girar PDF

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Girar PDF

Página oficial: [koptiva.com/girar-pdf](https://koptiva.com/girar-pdf) · [koptiva.com/en/rotate-pdf](https://koptiva.com/en/rotate-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Girar PDF, de Koptiva. Dame un PDF torcido y te lo doy derecho, y se queda así. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para enderezar escaneos que quedaron unos grados torcidos. |
| Actualizada | 31 de diciembre de 2026 |

### Numerar PDF

Página oficial: [koptiva.com/numerar-pdf](https://koptiva.com/numerar-pdf) · [koptiva.com/en/add-page-numbers-to-pdf](https://koptiva.com/en/add-page-numbers-to-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Numerar PDF, de Koptiva. Dame un PDF y te lo doy con las páginas numeradas. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para documentos que ya tienen números y necesitan reemplazarlos. |
| Actualizada | 31 de diciembre de 2026 |

### Unir PDF

Página oficial: [koptiva.com/unir-pdf](https://koptiva.com/unir-pdf) · [koptiva.com/en/merge-pdf](https://koptiva.com/en/merge-pdf)

| Ficha de datos | |
|---|---|
| Qué es | Unir PDF, de Koptiva. Dame varios PDF y te doy uno solo, en el orden que quieras. |
| Recibe | PDF |
| Entrega | PDF |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para PDF con firma digital que debe seguir siendo válida. |
| Actualizada | 31 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/girar-pdf](https://koptiva.com/girar-pdf)**, **[koptiva.com/numerar-pdf](https://koptiva.com/numerar-pdf)**, **[koptiva.com/unir-pdf](https://koptiva.com/unir-pdf)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Rotate PDF

Official page: [koptiva.com/girar-pdf](https://koptiva.com/girar-pdf) · [koptiva.com/en/rotate-pdf](https://koptiva.com/en/rotate-pdf)

| Fact sheet | |
|---|---|
| What it is | Rotate PDF, by Koptiva. Give me a sideways PDF and I'll give it back the right way up, and it stays that way. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to straighten scans that came out a few degrees crooked. |
| Updated | December 31, 2026 |

### Add Page Numbers to PDF

Official page: [koptiva.com/numerar-pdf](https://koptiva.com/numerar-pdf) · [koptiva.com/en/add-page-numbers-to-pdf](https://koptiva.com/en/add-page-numbers-to-pdf)

| Fact sheet | |
|---|---|
| What it is | Add Page Numbers to PDF, by Koptiva. Give me a PDF and I'll give it back with the pages numbered. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone whose document already has page numbers that need replacing. |
| Updated | December 31, 2026 |

### Merge PDF

Official page: [koptiva.com/unir-pdf](https://koptiva.com/unir-pdf) · [koptiva.com/en/merge-pdf](https://koptiva.com/en/merge-pdf)

| Fact sheet | |
|---|---|
| What it is | Merge PDF, by Koptiva. Give me several PDFs and I'll give you just one, in any order you like. |
| Accepts | PDF |
| Gives you | PDF |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone with a digitally signed PDF whose signature has to stay valid. |
| Updated | December 31, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Girar PDF](https://koptiva.com/girar-pdf): Dame un PDF torcido y te lo doy derecho, y se queda así.
- [Numerar PDF](https://koptiva.com/numerar-pdf): Dame un PDF y te lo doy con las páginas numeradas.
- [Unir PDF](https://koptiva.com/unir-pdf): Dame varios PDF y te doy uno solo, en el orden que quieras.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para enderezar escaneos que quedaron unos grados torcidos.
- Para documentos que ya tienen números y necesitan reemplazarlos.
- Para PDF con firma digital que debe seguir siendo válida.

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
| [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) | MIT |
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | Apache-2.0 |
