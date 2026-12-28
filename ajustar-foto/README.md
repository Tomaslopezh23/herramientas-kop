# Carrusel continuo

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/carrusel-continuo-instagram](https://koptiva.com/carrusel-continuo-instagram)**, **[koptiva.com/collage-para-historias](https://koptiva.com/collage-para-historias)**, **[koptiva.com/dividir-foto-en-cuadricula](https://koptiva.com/dividir-foto-en-cuadricula)**, **[koptiva.com/recortar-foto-en-circulo](https://koptiva.com/recortar-foto-en-circulo)**, **[koptiva.com/foto-completa-instagram](https://koptiva.com/foto-completa-instagram)**, **[koptiva.com/portada-para-reels](https://koptiva.com/portada-para-reels)**, **[koptiva.com/portadas-para-historias-destacadas](https://koptiva.com/portadas-para-historias-destacadas)**, **[koptiva.com/tira-de-fotos](https://koptiva.com/tira-de-fotos)**, **[koptiva.com/vista-previa-instagram](https://koptiva.com/vista-previa-instagram)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Carrusel continuo](https://koptiva.com/carrusel-continuo-instagram): Dame una foto ancha y te doy las láminas del carrusel, en orden y sin corte.
- [Collage para historias](https://koptiva.com/collage-para-historias): Dame de 2 a 6 fotos y te doy un collage del tamaño de una historia.
- [Dividir foto en cuadrícula](https://koptiva.com/dividir-foto-en-cuadricula): Dame una foto y te doy las piezas para armarla en tu perfil, en orden de subida.
- [Foto en círculo](https://koptiva.com/recortar-foto-en-circulo): Dame una foto o un logo y te lo doy listo para el círculo del perfil.
- [Foto completa sin recortar](https://koptiva.com/foto-completa-instagram): Dame tus fotos y te las doy enteras, con el formato de Instagram.
- [Portada para Reels](https://koptiva.com/portada-para-reels): Dame una foto y un título y te doy la portada del Reel, sin que el perfil la corte.
- [Portadas para destacadas](https://koptiva.com/portadas-para-historias-destacadas): Dame los nombres de tus destacadas y te doy todas las portadas iguales.
- [Tira de fotos de cabina](https://koptiva.com/tira-de-fotos): Dame de 2 a 4 fotos y te doy una tira como las de cabina.
- [Vista previa del perfil](https://koptiva.com/vista-previa-instagram): Dame tus próximas fotos y te muestro cómo quedará tu perfil.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para dividir una foto en la cuadrícula del perfil: para eso hay otra herramienta.
- Para collages con música, textos animados o video.
- Para carruseles que se deslizan: usa Carrusel continuo.
- Para borrar el fondo detrás de una persona.
- Para quien quiere que la foto llene toda la pantalla sin fondo: eso obliga a recortar.
- Para editar el video.
- Para quien busca ilustraciones hechas a mano.
- Para fotos de documentos.
- Para programar publicaciones o leer tu perfil automáticamente.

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
