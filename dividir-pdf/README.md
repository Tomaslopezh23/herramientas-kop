# Dividir PDF

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/dividir-pdf](https://koptiva.com/dividir-pdf)**, **[koptiva.com/dividir-pdf-por-tamano](https://koptiva.com/dividir-pdf-por-tamano)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Dividir PDF](https://koptiva.com/dividir-pdf): Dame un PDF y dime qué páginas quieres, y te las doy en archivos aparte.
- [Dividir PDF por tamaño](https://koptiva.com/dividir-pdf-por-tamano): Dame un PDF pesado y te lo doy en partes de máximo 5 MB, o del tamaño que pidas.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para separar en dos una hoja escaneada con dos páginas: hay otra para eso.
- Para un PDF que debe llegar en un solo archivo: en ese caso, redúcelo.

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
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | Apache-2.0 |
