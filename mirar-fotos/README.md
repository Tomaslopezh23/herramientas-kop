# Comparar dos fotos

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/comparar-dos-fotos](https://koptiva.com/comparar-dos-fotos)**, **[koptiva.com/elegir-la-mejor-foto](https://koptiva.com/elegir-la-mejor-foto)**, **[koptiva.com/probar-logo-sobre-fondos](https://koptiva.com/probar-logo-sobre-fondos)**, **[koptiva.com/revisar-medidas-de-fotos](https://koptiva.com/revisar-medidas-de-fotos)**, **[koptiva.com/donde-poner-texto-en-una-foto](https://koptiva.com/donde-poner-texto-en-una-foto)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Comparar dos fotos](https://koptiva.com/comparar-dos-fotos): Dame dos fotos y te muestro qué cambió entre una y otra.
- [Elegir la mejor foto](https://koptiva.com/elegir-la-mejor-foto): Dame tus fotos y te las muestro de a dos hasta que quede la ganadora.
- [Probar un logo sobre fondos](https://koptiva.com/probar-logo-sobre-fondos): Dame tu logo y te muestro en qué fondos se ve y en cuáles desaparece.
- [Revisar medidas de fotos](https://koptiva.com/revisar-medidas-de-fotos): Dame tus fotos y te digo cuáles no cumplen, antes de publicarlas.
- [Dónde poner texto en una foto](https://koptiva.com/donde-poner-texto-en-una-foto): Dame una foto y te muestro dónde se lee mejor un texto y de qué color.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para reconocer personas o buscar fotos parecidas en internet.
- Para quien quiere que una máquina le ponga nota a su foto.
- Para crear un logo o quitarle el fondo.
- Para juzgar si una foto es buena o está enfocada.
- Para diseñar una pieza completa.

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
| [`heic-to`](https://www.npmjs.com/package/heic-to) | LGPL-3.0 |
| [`heic2any`](https://www.npmjs.com/package/heic2any) | MIT |
