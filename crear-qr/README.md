# Crear código QR

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Crear código QR

Página oficial: [koptiva.com/crear-codigo-qr](https://koptiva.com/crear-codigo-qr) · [koptiva.com/en/qr-code-generator](https://koptiva.com/en/qr-code-generator)

| Ficha de datos | |
|---|---|
| Qué es | Crear código QR, de Koptiva. Dame un enlace, un texto o tu wifi y te doy un código QR que no caduca. |
| Recibe | El texto que escribas |
| Entrega | PNG, SVG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para un QR que se pueda cambiar después de impreso o que cuente cuántos lo escanean. |
| Actualizada | 1 de enero de 2027 |

### Enlace de WhatsApp con mensaje

Página oficial: [koptiva.com/enlace-de-whatsapp](https://koptiva.com/enlace-de-whatsapp) · [koptiva.com/en/whatsapp-link-generator](https://koptiva.com/en/whatsapp-link-generator)

| Ficha de datos | |
|---|---|
| Qué es | Enlace de WhatsApp con mensaje, de Koptiva. Dame tu número y te doy el enlace y el QR que abren tu chat con el mensaje listo. |
| Recibe | El texto que escribas |
| Entrega | Texto para copiar, PNG, SVG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para saber cuánta gente tocó el enlace, ni para escribirle a alguien sin que toque enviar. |
| Actualizada | 1 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/crear-codigo-qr](https://koptiva.com/crear-codigo-qr)**, **[koptiva.com/enlace-de-whatsapp](https://koptiva.com/enlace-de-whatsapp)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Create a QR code

Official page: [koptiva.com/crear-codigo-qr](https://koptiva.com/crear-codigo-qr) · [koptiva.com/en/qr-code-generator](https://koptiva.com/en/qr-code-generator)

| Fact sheet | |
|---|---|
| What it is | Create a QR code, by Koptiva. Give me a link, some text or your Wi-Fi and I'll give you a QR code that never expires. |
| Accepts | The text you type |
| Gives you | PNG, SVG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to edit the code after printing it or to count how many people scan it. |
| Updated | January 1, 2027 |

### WhatsApp link with a message

Official page: [koptiva.com/enlace-de-whatsapp](https://koptiva.com/enlace-de-whatsapp) · [koptiva.com/en/whatsapp-link-generator](https://koptiva.com/en/whatsapp-link-generator)

| Fact sheet | |
|---|---|
| What it is | WhatsApp link with a message, by Koptiva. Give me your number and I'll give you the link and QR code that open your chat with the message ready. |
| Accepts | The text you type |
| Gives you | Text to copy, PNG, SVG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who wants to count taps on the link or send messages without the person tapping send. |
| Updated | January 1, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Crear código QR](https://koptiva.com/crear-codigo-qr): Dame un enlace, un texto o tu wifi y te doy un código QR que no caduca.
- [Enlace de WhatsApp con mensaje](https://koptiva.com/enlace-de-whatsapp): Dame tu número y te doy el enlace y el QR que abren tu chat con el mensaje listo.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para un QR que se pueda cambiar después de impreso o que cuente cuántos lo escanean.
- Para saber cuánta gente tocó el enlace, ni para escribirle a alguien sin que toque enviar.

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
| [`jsqr`](https://www.npmjs.com/package/jsqr) | Apache-2.0 |
| [`libphonenumber-js`](https://www.npmjs.com/package/libphonenumber-js) | MIT |
| [`qrcode-generator`](https://www.npmjs.com/package/qrcode-generator) | MIT |
