# AVIF a JPG

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/avif-a-jpg](https://koptiva.com/avif-a-jpg)**, **[koptiva.com/jfif-a-jpg](https://koptiva.com/jfif-a-jpg)**, **[koptiva.com/png-a-jpg](https://koptiva.com/png-a-jpg)**, **[koptiva.com/svg-a-png](https://koptiva.com/svg-a-png)**, **[koptiva.com/webp-a-jpg](https://koptiva.com/webp-a-jpg)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [AVIF a JPG](https://koptiva.com/avif-a-jpg): Dame una imagen AVIF y te doy un JPG que abre en cualquier lado.
- [JFIF a JPG](https://koptiva.com/jfif-a-jpg): Dame un archivo .jfif y te lo devuelvo como .jpg, sin tocar la imagen.
- [PNG a JPG](https://koptiva.com/png-a-jpg): Dame una imagen PNG y te doy un JPG, casi siempre más liviano.
- [SVG a PNG](https://koptiva.com/svg-a-png): Dame un SVG y te doy un PNG nítido, del tamaño que necesites.
- [WebP a JPG](https://koptiva.com/webp-a-jpg): Dame una imagen WebP y te doy un JPG que abre en cualquier lado.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para fotos HDR que deben conservar todo su brillo.
- Para quien solo tiene una: cambiarle el nombre a mano es igual de bueno.
- Para logos o imágenes con fondo transparente.
- Para quien va a imprimir en gran formato: ahí conviene el SVG.
- Para quien necesita conservar la transparencia o la animación.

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
