# Girar PDF

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/girar-pdf](https://koptiva.com/girar-pdf)**, **[koptiva.com/numerar-pdf](https://koptiva.com/numerar-pdf)**, **[koptiva.com/unir-pdf](https://koptiva.com/unir-pdf)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Girar PDF](https://koptiva.com/girar-pdf): Dame un PDF torcido y te lo doy derecho, y se queda así.
- [Numerar PDF](https://koptiva.com/numerar-pdf): Dame un PDF y te lo doy con las páginas numeradas.
- [Unir PDF](https://koptiva.com/unir-pdf): Dame varios PDF y te doy uno solo, en el orden que quieras.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para enderezar escaneos que quedaron unos grados torcidos.
- Para documentos que ya tienen números y necesitan reemplazarlos.
- Para PDF con firma digital que debe seguir siendo válida.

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
| [`pdf-lib`](https://www.npmjs.com/package/pdf-lib) | MIT |
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | Apache-2.0 |
