# Fotos 3×4 en una hoja

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/varias-fotos-3x4-en-una-hoja](https://koptiva.com/varias-fotos-3x4-en-una-hoja)**, **[koptiva.com/imprimir-imagen-en-varias-hojas](https://koptiva.com/imprimir-imagen-en-varias-hojas)**, **[koptiva.com/imprimir-imagen-tamano-exacto](https://koptiva.com/imprimir-imagen-tamano-exacto)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Fotos 3×4 en una hoja](https://koptiva.com/varias-fotos-3x4-en-una-hoja): Dame tus fotos de carné y te doy la hoja llena, lista para imprimir y cortar.
- [Imagen en varias hojas](https://koptiva.com/imprimir-imagen-en-varias-hojas): Dame una imagen y te la doy repartida en hojas, para armar un cartel.
- [Imprimir a tamaño exacto](https://koptiva.com/imprimir-imagen-tamano-exacto): Dame una imagen y su medida en centímetros y te doy la hoja para imprimirla así.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para hacer la foto de carné desde cero.
- Para lonas o impresión profesional en una sola pieza.
- Para carteles más grandes que la hoja: usa Imprimir en varias hojas.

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
