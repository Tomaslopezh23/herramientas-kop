# Abrir winmail.dat

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/abrir-winmail-dat](https://koptiva.com/abrir-winmail-dat) · [koptiva.com/en/winmail-dat-opener](https://koptiva.com/en/winmail-dat-opener)

| Ficha de datos | |
|---|---|
| Qué es | Abrir winmail.dat, de Koptiva. Dame el winmail.dat que te llegó y te doy los archivos que venían adentro. |
| Recibe | winmail.dat |
| Entrega | Los archivos que traía adentro |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para otros archivos .dat, como los de juegos o videos. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/abrir-winmail-dat](https://koptiva.com/abrir-winmail-dat)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/abrir-winmail-dat](https://koptiva.com/abrir-winmail-dat) · [koptiva.com/en/winmail-dat-opener](https://koptiva.com/en/winmail-dat-opener)

| Fact sheet | |
|---|---|
| What it is | Winmail.dat Opener, by Koptiva. Give me the winmail.dat you received and I'll give you the files that were inside. |
| Accepts | winmail.dat |
| Gives you | The files that were inside |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People with other .dat files, like the ones from games or videos. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Abrir winmail.dat](https://koptiva.com/abrir-winmail-dat): Dame el winmail.dat que te llegó y te doy los archivos que venían adentro.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para otros archivos .dat, como los de juegos o videos.

## Cómo se usa

```bash
npm install
```

```js
import { motor } from "./dist/index.js";

const r = await motor.convertir(archivo);   // un File de un <input type="file">
if (r.ok) console.log(r.interno);           // el resultado
else console.log(r.codigo);                 // un código de error; nunca lanza
```

`dist/` usa las dependencias de `package.json` y se incluye con tu empaquetador (Vite, webpack, esbuild). El código TypeScript, tal como corre en koptiva.com, está en `src/`; el contrato que cumple, en `src/lib/kop/contrato.ts`.

## Licencia

MIT © 2026 [Koptiva](https://koptiva.com), una empresa de software de Pereira, Colombia.

Dependencias (no están copiadas aquí):

| Paquete | Licencia |
|---|---|
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
