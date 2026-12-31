# CSV a Excel en columnas

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/csv-a-excel](https://koptiva.com/csv-a-excel)**, **[koptiva.com/tabla-de-chatgpt-a-excel](https://koptiva.com/tabla-de-chatgpt-a-excel)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [CSV a Excel en columnas](https://koptiva.com/csv-a-excel): Dame el CSV que se abre en una sola columna y te doy un Excel bien separado.
- [Tabla de ChatGPT a Excel](https://koptiva.com/tabla-de-chatgpt-a-excel): Pega una tabla de ChatGPT y te doy un Excel con cada dato en su celda.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para limpiar, cruzar o corregir los datos.
- Para tablas en foto o en PDF.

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
| [`xlsx`](https://www.npmjs.com/package/xlsx) | Apache-2.0 |
