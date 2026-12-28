# Espacios para Instagram

**Koptiva: herramientas gratuitas para fotos, documentos y audios, sin cuenta ni anuncios.**

Es el motor de código abierto de **[koptiva.com/espacios-para-instagram](https://koptiva.com/espacios-para-instagram)**, **[koptiva.com/letras-para-copiar-y-pegar](https://koptiva.com/letras-para-copiar-y-pegar)**, **[koptiva.com/ordenar-hashtags](https://koptiva.com/ordenar-hashtags)**: es gratis e ilimitado, sin cuenta ni anuncios. Todo se procesa en tu dispositivo y **el archivo no se sube a ningún servidor**: este código no hace ninguna petición con él.

## Qué hace

- [Espacios para Instagram](https://koptiva.com/espacios-para-instagram): Dame tu texto y te lo doy con los espacios que Instagram no borra.
- [Letras para copiar y pegar](https://koptiva.com/letras-para-copiar-y-pegar): Escribe algo y te lo doy en 26 estilos para copiar y pegar.
- [Ordenar hashtags](https://koptiva.com/ordenar-hashtags): Dame tus hashtags y te los doy limpios, sin repetidos y en grupos de cinco.

## Qué no hace

- No sube nada ni usa un servidor.

Y para quién no es:

- Para dar formato a un correo o un documento.
- Para cambiar la letra de un documento o de un diseño.
- Para quien busca hashtags nuevos o de moda.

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
