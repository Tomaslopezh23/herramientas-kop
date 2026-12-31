# Etiqueta para impresora térmica

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/etiqueta-de-envio-a-10x15](https://koptiva.com/etiqueta-de-envio-a-10x15)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Etiqueta para impresora térmica](https://koptiva.com/etiqueta-de-envio-a-10x15): Dame la guía de envío en hoja carta y te la doy en 10 × 15 para tu térmica.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para crear una guía o cambiar sus datos.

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
