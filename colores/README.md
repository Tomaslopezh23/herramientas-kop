# Comprobar el contraste de dos colores

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Comprobar el contraste de dos colores

Página oficial: [koptiva.com/comprobar-contraste](https://koptiva.com/comprobar-contraste) · [koptiva.com/en/contrast-checker](https://koptiva.com/en/contrast-checker)

| Ficha de datos | |
|---|---|
| Qué es | Comprobar el contraste de dos colores, de Koptiva. Dame el color de la letra y el del fondo y te digo si se lee, o qué color parecido sí. |
| Recibe | El texto que escribas |
| Entrega | El resultado en pantalla, texto para copiar |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para letras sobre una foto o un degradado, ni para revisar una página web completa. |
| Actualizada | 2 de enero de 2027 |

### Sacar los colores de una imagen

Página oficial: [koptiva.com/sacar-colores-de-una-imagen](https://koptiva.com/sacar-colores-de-una-imagen) · [koptiva.com/en/color-palette-from-image](https://koptiva.com/en/color-palette-from-image)

| Ficha de datos | |
|---|---|
| Qué es | Sacar los colores de una imagen, de Koptiva. Dame una foto o un logo y te doy su paleta de colores, con los códigos para copiar. |
| Recibe | JPG, PNG, WebP, HEIC |
| Entrega | Texto para copiar, PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para saber el Pantone o la tinta exacta de una imprenta, ni para cambiar los colores de la foto. |
| Actualizada | 2 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/comprobar-contraste](https://koptiva.com/comprobar-contraste)**, **[koptiva.com/sacar-colores-de-una-imagen](https://koptiva.com/sacar-colores-de-una-imagen)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Color contrast checker

Official page: [koptiva.com/comprobar-contraste](https://koptiva.com/comprobar-contraste) · [koptiva.com/en/contrast-checker](https://koptiva.com/en/contrast-checker)

| Fact sheet | |
|---|---|
| What it is | Color contrast checker, by Koptiva. Give me the text and background colors and I'll tell you if it reads, or which similar color does. |
| Accepts | The text you type |
| Gives you | The result on screen, text to copy |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Text on a photo or gradient, or auditing a whole website. |
| Updated | January 2, 2027 |

### Color palette from image

Official page: [koptiva.com/sacar-colores-de-una-imagen](https://koptiva.com/sacar-colores-de-una-imagen) · [koptiva.com/en/color-palette-from-image](https://koptiva.com/en/color-palette-from-image)

| Fact sheet | |
|---|---|
| What it is | Color palette from image, by Koptiva. Give me a photo or a logo and I'll give you its color palette, with codes ready to copy. |
| Accepts | JPG, PNG, WebP, HEIC |
| Gives you | Text to copy, PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs a print shop's exact Pantone or ink, or wants to change the colors of a photo. |
| Updated | January 2, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Comprobar el contraste de dos colores](https://koptiva.com/comprobar-contraste): Dame el color de la letra y el del fondo y te digo si se lee, o qué color parecido sí.
- [Sacar los colores de una imagen](https://koptiva.com/sacar-colores-de-una-imagen): Dame una foto o un logo y te doy su paleta de colores, con los códigos para copiar.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para letras sobre una foto o un degradado, ni para revisar una página web completa.
- Para saber el Pantone o la tinta exacta de una imprenta, ni para cambiar los colores de la foto.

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
