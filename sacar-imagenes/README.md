# Imágenes de un GIF

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/extraer-imagenes-de-un-gif](https://koptiva.com/extraer-imagenes-de-un-gif)**, **[koptiva.com/extraer-imagenes-de-powerpoint](https://koptiva.com/extraer-imagenes-de-powerpoint)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Imágenes de un GIF](https://koptiva.com/extraer-imagenes-de-un-gif): Dame un GIF y te doy cada cuadro como una imagen aparte.
- [Imágenes de un PowerPoint](https://koptiva.com/extraer-imagenes-de-powerpoint): Dame una presentación y te doy todas sus imágenes, en su calidad original.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para sacar fotos de un video.
- Para convertir cada diapositiva completa en una imagen.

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
| [`jszip`](https://www.npmjs.com/package/jszip) | (MIT OR GPL-3.0-or-later) |
