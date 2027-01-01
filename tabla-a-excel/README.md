# CSV a Excel en columnas

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

### CSV a Excel en columnas

Página oficial: [koptiva.com/csv-a-excel](https://koptiva.com/csv-a-excel) · [koptiva.com/en/csv-to-excel](https://koptiva.com/en/csv-to-excel)

| Ficha de datos | |
|---|---|
| Qué es | CSV a Excel en columnas, de Koptiva. Dame el CSV que se abre en una sola columna y te doy un Excel bien separado. |
| Recibe | CSV, TSV, TXT |
| Entrega | XLSX |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Límites | Máximo de filas: 1.048.576 · Máximo de columnas: 16.384 |
| Para quién no es | Para limpiar, cruzar o corregir los datos. |
| Actualizada | 31 de diciembre de 2026 |

### Tabla de ChatGPT a Excel

Página oficial: [koptiva.com/tabla-de-chatgpt-a-excel](https://koptiva.com/tabla-de-chatgpt-a-excel) · [koptiva.com/en/chatgpt-table-to-excel](https://koptiva.com/en/chatgpt-table-to-excel)

| Ficha de datos | |
|---|---|
| Qué es | Tabla de ChatGPT a Excel, de Koptiva. Pega una tabla de ChatGPT y te doy un Excel con cada dato en su celda. |
| Recibe | Texto pegado |
| Entrega | XLSX |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para tablas en foto o en PDF. |
| Actualizada | 31 de diciembre de 2026 |

Es el motor de código abierto de **[koptiva.com/csv-a-excel](https://koptiva.com/csv-a-excel)**, **[koptiva.com/tabla-de-chatgpt-a-excel](https://koptiva.com/tabla-de-chatgpt-a-excel)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

### CSV to Excel in Columns

Official page: [koptiva.com/csv-a-excel](https://koptiva.com/csv-a-excel) · [koptiva.com/en/csv-to-excel](https://koptiva.com/en/csv-to-excel)

| Fact sheet | |
|---|---|
| What it is | CSV to Excel in Columns, by Koptiva. Give me the CSV that opens in a single column and I'll give you a properly separated Excel file. |
| Accepts | CSV, TSV, TXT |
| Gives you | XLSX |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Limits | Maximum rows: 1,048,576 · Maximum columns: 16,384 |
| Who it’s not for | People who need to clean, match or correct the data. |
| Updated | December 31, 2026 |

### ChatGPT Table to Excel

Official page: [koptiva.com/tabla-de-chatgpt-a-excel](https://koptiva.com/tabla-de-chatgpt-a-excel) · [koptiva.com/en/chatgpt-table-to-excel](https://koptiva.com/en/chatgpt-table-to-excel)

| Fact sheet | |
|---|---|
| What it is | ChatGPT Table to Excel, by Koptiva. Paste a table from ChatGPT and I'll give you an Excel file with every value in its own cell. |
| Accepts | Pasted text |
| Gives you | XLSX |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone whose table is in a photo or a PDF. |
| Updated | December 31, 2026 |

It runs entirely in the browser: your files are never uploaded.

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
