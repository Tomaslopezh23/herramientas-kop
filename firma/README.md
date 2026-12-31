# Firma de 10 a 20 KB

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### Firma de 10 a 20 KB

Página oficial: [koptiva.com/firma-10-a-20-kb](https://koptiva.com/firma-10-a-20-kb) · [koptiva.com/en/signature-10kb-to-20kb](https://koptiva.com/en/signature-10kb-to-20kb)

| Ficha de datos | |
|---|---|
| Qué es | Firma de 10 a 20 KB, de Koptiva. Dame tu firma y te la doy en JPG con el peso exacto que pide el formulario. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | JPG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Peso mínimo que puedes pedir: 2 kB |
| Para quién no es | Para firmas digitales con certificado. |
| Actualizada | 28 de diciembre de 2026 |

### Firma sin fondo

Página oficial: [koptiva.com/quitar-fondo-a-firma](https://koptiva.com/quitar-fondo-a-firma) · [koptiva.com/en/remove-signature-background](https://koptiva.com/en/remove-signature-background)

| Ficha de datos | |
|---|---|
| Qué es | Firma sin fondo, de Koptiva. Dame la foto de tu firma en papel y te la doy sin fondo, lista para Word. |
| Recibe | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Entrega | PNG |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para firmar con certificado digital o para usar la firma de otra persona sin su permiso. |
| Actualizada | 28 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/firma-10-a-20-kb](https://koptiva.com/firma-10-a-20-kb)**, **[koptiva.com/quitar-fondo-a-firma](https://koptiva.com/quitar-fondo-a-firma)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### Signature 10 KB to 20 KB

Official page: [koptiva.com/firma-10-a-20-kb](https://koptiva.com/firma-10-a-20-kb) · [koptiva.com/en/signature-10kb-to-20kb](https://koptiva.com/en/signature-10kb-to-20kb)

| Fact sheet | |
|---|---|
| What it is | Signature 10 KB to 20 KB, by Koptiva. Give me your signature and I'll give it back as a JPG at the exact file size the form asks for. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | JPG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Smallest size you can ask for: 2 kB |
| Who it’s not for | People who need certificate-based digital signatures. |
| Updated | December 28, 2026 |

### Remove Signature Background

Official page: [koptiva.com/quitar-fondo-a-firma](https://koptiva.com/quitar-fondo-a-firma) · [koptiva.com/en/remove-signature-background](https://koptiva.com/en/remove-signature-background)

| Fact sheet | |
|---|---|
| What it is | Remove Signature Background, by Koptiva. Give me a photo of your signature on paper and I'll give it back without the background, ready for Word. |
| Accepts | JPG, PNG, WebP, HEIC, AVIF, GIF, SVG |
| Gives you | PNG |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | People who need to sign with a digital certificate, or who want to use someone else's signature without permission. |
| Updated | December 28, 2026 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Firma de 10 a 20 KB](https://koptiva.com/firma-10-a-20-kb): Dame tu firma y te la doy en JPG con el peso exacto que pide el formulario.
- [Firma sin fondo](https://koptiva.com/quitar-fondo-a-firma): Dame la foto de tu firma en papel y te la doy sin fondo, lista para Word.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para firmas digitales con certificado.
- Para firmar con certificado digital o para usar la firma de otra persona sin su permiso.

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
