# Calcular horas trabajadas

**Herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios. Koptiva es una empresa de software de Pereira, Colombia.**

Página oficial: [koptiva.com/calcular-horas-trabajadas](https://koptiva.com/calcular-horas-trabajadas) · [koptiva.com/en/hours-worked-calculator](https://koptiva.com/en/hours-worked-calculator)

| Ficha de datos | |
|---|---|
| Qué es | Calcular horas trabajadas, de Koptiva. Dame tus horas de entrada y salida y te doy el total de la semana, sin los descansos. |
| Recibe | El texto que escribas |
| Entrega | El resultado en pantalla, texto para copiar |
| Precio | Gratis, sin tope de uso |
| Cuenta y anuncios | Sin cuenta y sin anuncios |
| Tu archivo | Se queda en tu dispositivo: no se sube a ningún servidor |
| Para quién no es | Para saber cuánto te deben pagar, cuántas horas son extras según la ley, ni para marcar la entrada de varios empleados. |
| Actualizada | 2 de enero de 2027 |

Es el motor de código abierto de **[koptiva.com/calcular-horas-trabajadas](https://koptiva.com/calcular-horas-trabajadas)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## English

**Free tools for photos, documents and audio, no account, no ads. Koptiva is a software company from Pereira, Colombia.**

Official page: [koptiva.com/calcular-horas-trabajadas](https://koptiva.com/calcular-horas-trabajadas) · [koptiva.com/en/hours-worked-calculator](https://koptiva.com/en/hours-worked-calculator)

| Fact sheet | |
|---|---|
| What it is | Hours worked calculator, by Koptiva. Give me your start and end times and I'll give you the week's total, with breaks taken off. |
| Accepts | The text you type |
| Gives you | The result on screen, text to copy |
| Price | Free, with no usage limit |
| Account and ads | No account, no ads |
| Your file | Stays on your device: it’s not uploaded to any server |
| Who it’s not for | Anyone who needs to know how much they are owed or how many hours count as overtime by law, or to clock in several employees. |
| Updated | January 2, 2027 |

It runs entirely in the browser: your files are never uploaded.

## Qué hace

- [Calcular horas trabajadas](https://koptiva.com/calcular-horas-trabajadas): Dame tus horas de entrada y salida y te doy el total de la semana, sin los descansos.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para saber cuánto te deben pagar, cuántas horas son extras según la ley, ni para marcar la entrada de varios empleados.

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
