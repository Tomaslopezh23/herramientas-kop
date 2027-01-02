# Generador de enlaces UTM

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Generador de enlaces UTM

Página oficial: [koptiva.com/generador-de-utm](https://koptiva.com/generador-de-utm) · [koptiva.com/en/utm-builder](https://koptiva.com/en/utm-builder)

| Ficha de datos | |
|---|---|
| Qué es | Generador de enlaces UTM, de Koptiva. Dame tu página y tu lista de creadores y te doy un enlace UTM para cada uno. |
| Recibe | El texto que escribas |
| Entrega | Texto para copiar, CSV |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Máximo de líneas en la lista: 200 |
| Para quién no es | Para contar los clics o las ventas (eso lo muestra Google Analytics en tu página) ni para acortar enlaces. |
| Actualizada | 2 de enero de 2027 |

### Página para dedicar con fotos y canción

Página oficial: [koptiva.com/pagina-para-dedicar](https://koptiva.com/pagina-para-dedicar) · [koptiva.com/en/digital-love-letter](https://koptiva.com/en/digital-love-letter)

| Ficha de datos | |
|---|---|
| Qué es | Página para dedicar con fotos y canción, de Koptiva. Dame tu mensaje, una canción y tus fotos y te doy un enlace con tu dedicatoria. |
| Recibe | El texto que escribas, JPG, PNG, HEIC, WebP |
| Entrega | Texto para copiar, PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Fotos por vez: 3 |
| Para quién no es | Para cambiarla o borrarla después de enviarla, para muchas fotos en buena calidad ni para que la canción suene sola. |
| Actualizada | 2 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/generador-de-utm](https://koptiva.com/generador-de-utm)**, **[koptiva.com/pagina-para-dedicar](https://koptiva.com/pagina-para-dedicar)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### UTM Link Builder

Official page: [koptiva.com/generador-de-utm](https://koptiva.com/generador-de-utm) · [koptiva.com/en/utm-builder](https://koptiva.com/en/utm-builder)

| Fact sheet | |
|---|---|
| What it is | UTM Link Builder, by Koptiva. Give me your page and your creator list and I'll give you a UTM link for each one. |
| Accepts | The text you type |
| Gives you | Text to copy, CSV |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Maximum lines in the list: 200 |
| Who it’s not for | Counting clicks or sales (Google Analytics on your site shows that) or shortening links. |
| Updated | January 2, 2027 |

### Digital love letter with song and photos

Official page: [koptiva.com/pagina-para-dedicar](https://koptiva.com/pagina-para-dedicar) · [koptiva.com/en/digital-love-letter](https://koptiva.com/en/digital-love-letter)

| Fact sheet | |
|---|---|
| What it is | Digital love letter with song and photos, by Koptiva. Give me your message, a song and your photos and I'll give you a link with your letter. |
| Accepts | The text you type, JPG, PNG, HEIC, WebP |
| Gives you | Text to copy, PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Photos at a time: 3 |
| Who it’s not for | Anyone who needs to edit or delete it after sending, send many photos in good quality or have the song play by itself. |
| Updated | January 2, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Generador de enlaces UTM](https://koptiva.com/generador-de-utm): Dame tu página y tu lista de creadores y te doy un enlace UTM para cada uno.
- [Página para dedicar con fotos y canción](https://koptiva.com/pagina-para-dedicar): Dame tu mensaje, una canción y tus fotos y te doy un enlace con tu dedicatoria.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para contar los clics o las ventas (eso lo muestra Google Analytics en tu página) ni para acortar enlaces.
- Para cambiarla o borrarla después de enviarla, para muchas fotos en buena calidad ni para que la canción suene sola.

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
| [`fflate`](https://www.npmjs.com/package/fflate) | MIT |
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
| [`jsqr`](https://www.npmjs.com/package/jsqr) | Apache-2.0 |
| [`qrcode-generator`](https://www.npmjs.com/package/qrcode-generator) | MIT |
