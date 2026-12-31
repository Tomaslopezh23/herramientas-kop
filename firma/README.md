# Firma de 10 a 20 KB

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/firma-10-a-20-kb](https://koptiva.com/firma-10-a-20-kb)**, **[koptiva.com/quitar-fondo-a-firma](https://koptiva.com/quitar-fondo-a-firma)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Firma de 10 a 20 KB](https://koptiva.com/firma-10-a-20-kb): Dame tu firma y te la doy en JPG con el peso exacto que pide el formulario.
- [Firma sin fondo](https://koptiva.com/quitar-fondo-a-firma): Dame la foto de tu firma en papel y te la doy sin fondo, lista para Word.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para firmas digitales con certificado.
- Para firmar con certificado digital o para usar la firma de otra persona sin su permiso.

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
