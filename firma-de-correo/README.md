# Crear firma de correo

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/crear-firma-de-correo](https://koptiva.com/crear-firma-de-correo) · [koptiva.com/en/email-signature-generator](https://koptiva.com/en/email-signature-generator)

| Ficha de datos | |
|---|---|
| Qué es | Crear firma de correo, de Koptiva. Dame tu nombre y tus datos y te doy tu firma lista para pegar en Gmail u Outlook. |
| Recibe | El texto que escribas |
| Entrega | Texto para copiar, PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para firmar un documento o un PDF, ni para poner la misma firma a todos los correos de una empresa de una vez. |
| Actualizada | 2 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/crear-firma-de-correo](https://koptiva.com/crear-firma-de-correo)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/crear-firma-de-correo](https://koptiva.com/crear-firma-de-correo) · [koptiva.com/en/email-signature-generator](https://koptiva.com/en/email-signature-generator)

| Fact sheet | |
|---|---|
| What it is | Email signature generator, by Koptiva. Give me your name and details and I'll give you a signature ready to paste into Gmail or Outlook. |
| Accepts | The text you type |
| Gives you | Text to copy, PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to sign a document or PDF, or set the same signature for a whole company at once. |
| Updated | January 2, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Crear firma de correo](https://koptiva.com/crear-firma-de-correo): Dame tu nombre y tus datos y te doy tu firma lista para pegar en Gmail u Outlook.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para firmar un documento o un PDF, ni para poner la misma firma a todos los correos de una empresa de una vez.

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
