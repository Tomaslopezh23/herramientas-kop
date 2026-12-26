# Revisar marcas de IA

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/revisar-ia](https://koptiva.com/revisar-ia)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Revisar marcas de IA](https://koptiva.com/revisar-ia): Dame una foto y te digo si el archivo declara que se usó IA.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Quien necesite validar la firma de las credenciales o un peritaje. Para la firma está contentcredentials.org/verify.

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
| [`exifr`](https://www.npmjs.com/package/exifr) | MIT |
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`jszip`](https://www.npmjs.com/package/jszip) | (MIT OR GPL-3.0-or-later) |
| [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) | MIT |
