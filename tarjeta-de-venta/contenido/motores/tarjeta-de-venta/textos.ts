// contenido/motores/tarjeta-de-venta/textos.ts — Los textos de la caja de «tarjeta-de-venta» y los que van dentro de las imágenes
// (`tarjeta`), en español y en inglés, escritos a mano y con las mismas claves. Lo propio de cada página está en
// contenido/herramientas/<id>/textos.yaml y textos.en.yaml.

import { COMUNES, seguridadLocal } from "../../../src/app/(landing)/_kop/comunes";

export const TEXTOS = {
  seguridad: seguridadLocal("Tus imágenes se hacen", "haz una imagen", "Nunca lo que escribes."),
  funciones: ["Gratis e ilimitado", "Sin cuenta, anuncios ni marca de agua", "Kop Security: lo que escribes no sale del dispositivo"],
  ogPie: "Kop Security · Gratis e ilimitado",
  compartir: { pildora: "Compártela con alguien que venda", grande: "Pásasela a alguien que venda" },
  demo: { objeto: "hoja" as const, icono: "etiqueta" as const },
  caja: {
    boton: "Empezar", micro: "Gratis e ilimitado", arrastra: "Pega aquí tu texto",
    listo: ["Tu imagen está lista", "Tus {N} imágenes están listas"],
    verificado: COMUNES.verificado as string, guardado: COMUNES.guardado as Record<keyof typeof COMUNES.guardado, string>, haciendo: "Haciendo tu imagen…",
    cambiar: "Cambiar algo", nuevo: "Empezar de nuevo", copiado: "Copiado", noCopio: "El navegador no dejó copiar: mantén presionado el texto y cópialo.",
    guardarCelular: ["Guardar la imagen", "Guardar las {N} imágenes"], guardarComputador: ["Descargar la imagen", "Descargar las {N} en un ZIP"], zip: "Guardar todas en un ZIP", unaPorUna: "Una por una", guardarUna: "Guardar", descargarUna: "Descargar",
    texto: "Texto para copiar", copiarTexto: "Copiar el texto", numero: "{N} de {T}", vista: "Así va quedando", ejemplo: "Ejemplo. Aquí vas a ver lo tuyo.", vistaImagen: "Vista previa de la imagen",
    tamano: "Tamaño", tamanos: { publicacion: "Publicación", historia: "Historia" }, tema: "Estilo", temas: { claro: "Claro", oscuro: "Oscuro", color: "De color" },
    negocio: "Tu negocio o usuario, al pie (opcional)", negocioEj: "@tunegocio", quitar: "Quitar", subir: "Subir", bajar: "Bajar", opcional: "Más datos (opcional)",
    comparar: {
      titulo: "¿Qué vas a comparar?", hacer: "Ver cuál sale más barato", producto: "Producto {N}", nombre: "Nombre", nombreEj: "Bolsa grande", precio: "Precio", precioEj: "80", cantidad: "Cantidad", cantidadEj: "500", unidad: "Medida",
      unidades: { g: "gramos (g)", kg: "kilos (kg)", lb: "libras (lb)", oz: "onzas de peso (oz)", ml: "mililitros (ml)", l: "litros (L)", floz: "onzas líquidas de EE. UU. (fl oz)", gal: "galones de EE. UU. (gal)", u: "unidades (c/u)", m: "metros (m)" },
      promo: "Viene en paquete o con promoción", trae: "Cuántos trae el paquete", traeEj: "6", llevo: "Llevo", pago: "Pago", promoAyuda: "3x2: llevo 3, pago 2. Segunda unidad al 50 %: llevo 2, pago 1,5.",
      leido: "Leímos {N}", dudoso: "¿Cuánto es?", agregar: "Agregar otro producto", moneda: "Símbolo de tu moneda (opcional)", monedaEj: "$",
    },
    promocion: {
      titulo: "¿Cuál es tu oferta?", hacer: "Crear mi cartel", tituloTipo: "Qué es", tipos: { descuento: "Descuento", lleva: "2x1 o parecido", regalo: "Regalo", gratis: "Entrada gratis" }, ofreces: "Qué ofreces, en una frase", ofrecesEj: "Todos los zapatos con descuento",
      precio: "Precio (opcional)", precioEj: "$80.000", antes: "Precio de antes (opcional)", antesEj: "$100.000", desde: "Desde qué día", hasta: "Hasta qué día",
      condiciones: "Condiciones: activa las que tengas", cuales: { minima: "Compra mínima", quien: "Para quién es", hacer: "Qué hay que hacer para que sea gratis", maximo: "Máximo por persona", cuantas: "Cuántas unidades o cupos hay", donde: "Dónde vale", pago: "Medio de pago", nosuma: "No se suma a otras promociones", otra: "Otra condición" },
      ejemplos: { minima: "$50.000", quien: "clientes nuevos", hacer: "comprar una bebida", maximo: "2", cuantas: "30 pares", donde: "tienda del centro", pago: "efectivo o transferencia", otra: "No incluye domicilio" },
      como: "Cómo pedirla (opcional)", comoEj: "Escríbenos al 300 123 4567", foto: "Poner una foto (opcional)", cambiarFoto: "Cambiar la foto", quitarFoto: "Quitar la foto", encuadre: "Qué parte de la foto se ve", abriendo: "Abriendo la foto…",
      falta: "Antes de publicar, mira si falta esto:", ley: "Cada país tiene sus reglas sobre promociones. Esto no reemplaza revisarlas.",
    },
    ganador: {
      titulo: "¿Quién ganó?", hacer: "Crear mi anuncio", ganadores: "Ganador: usuario o nombre. Si son varios, uno por línea.", ganadoresEj: "@mariagomez", premio: "Qué ganó", premioEj: "Una cena para dos", sale: "En la imagen sale así: {NOMBRES}",
      fecha: "Fecha del sorteo", participaron: "Cuántos participaron", participaronEj: "350", reclama: "Hasta cuándo lo puede reclamar", cuenta: "Desde qué cuenta le vas a escribir", cuentaEj: "@tunegocio", frase: "Avisar que no pedimos claves ni pagos",
      privado: "Mensaje privado para el ganador", privadoAyuda: "Lleva el usuario completo: mándalo solo por mensaje.", copiarPrivado: "Copiar el mensaje", ojo: "Tapar el usuario ayuda, pero los comentarios de tu sorteo siguen a la vista.",
    },
    creditos: {
      titulo: "¿Quién hizo qué?", hacer: "Crear mis créditos", funcion: "Qué hizo", otraCosa: "Otra cosa", otra: "¿Qué hizo?", otraEj: "Producción", quien: "Usuario o nombre", quienEj: "@ana", fotos: "En qué fotos (opcional)", fotosEj: "Todas, 1 o 2-4", enCarrusel: "Decir en qué fotos del carrusel", agregar: "Agregar a alguien", forma: "Cómo va el texto", formas: { renglones: "En renglones", linea: "En una línea" },
      copiar: "Copiar los créditos", etiquetar: "Escribir la @ no etiqueta a nadie: etiquétalos también en Instagram.", permiso: "Dar crédito no es lo mismo que tener permiso.",
    },
    preguntas: {
      titulo: "Tus preguntas y respuestas", hacer: "Crear mi carrusel", separar: "Separar mis preguntas", pegado: "Pega o escribe tus preguntas con sus respuestas", pegadoEj: "¿Hacen envíos?\nSí, a todo el país.\n\n¿Cómo puedo pagar?\nEfectivo o transferencia.",
      pregunta: "Pregunta {N}", respuesta: "Respuesta {N}", agregar: "Agregar una pregunta", una: "Prefiero escribirlas una por una", faltaPregunta: "Falta la pregunta: escríbela, o pasa este texto a donde va.", faltaRespuesta: "Falta la respuesta.", portada: "Con portada", tituloPortada: "Título de la portada", final: "Última imagen: cómo te escriben (opcional)", finalEj: "¿Otra duda? Escríbenos por mensaje.",
    },
    /** Uno por cada código del motor, más `carga`, que pone la caja. */
    errores: {
      vacio: "Falta un dato: llena el campo marcado.", carga: "Falta una parte de la herramienta: revisa tu conexión y toca otra vez.", no_se_pudo: "Algo salió mal. Toca otra vez; si sigue, recarga la página.", opcion_mala: "Esa opción no existe. Recarga la página.",
      precio_malo: "Ese precio no se entiende. Escríbelo solo con números, mayor que cero.", cantidad_mala: "Esa cantidad no se entiende. Escribe un número mayor que cero.", cantidad_dudosa: "Esa cantidad se puede leer de dos formas. Toca la tuya.", promo_mala: "Revisa la promoción: lo que llevas va en números enteros, y lo que pagas no puede ser más.", medidas_distintas: "Este no se puede comparar con los demás: uno va por peso y otro por volumen, unidades o metros.", monedas_distintas: "Este precio está en otra moneda. Pásalos todos a la misma.",
      fechas_mal: "Revisa las fechas: la última no puede ser antes de la primera.", falta_condicion: "Activaste esta condición y está vacía: escríbela o quítala.", texto_largo: "Este texto es demasiado largo: acórtalo.", cantidad: "Son demasiados para una sola vez. Quita algunos.",
      contacto: "Parece un correo o un teléfono. Escribe el usuario o el nombre.", enlace_malo: "Ese enlace no es de un perfil. Escribe el usuario.", usuario_visible: "Aquí sale el ganador con su nombre completo. Quítalo de este campo.", falta_premio: "Falta decir qué ganó.",
      falta_funcion: "Escribe qué hizo esta persona.", fotos_malas: "Escribe los números de las fotos, como 1 o 2-4.", falta_respuesta: "Falta una respuesta: escríbela o quita la pregunta.", falta_pregunta: "Hay un texto sin pregunta: escríbela o quítalo.",
      danado: "La foto está dañada. Prueba con otra.", imagen_grande: "La foto es demasiado grande para este dispositivo. Prueba con otra.", avif_no_compatible: "Este navegador no abre fotos AVIF. Prueba con una JPG.", no_compatible: "Ese archivo no es una foto que podamos abrir. Prueba con una JPG o PNG.",
    },
    /** Lo que va escrito dentro de las imágenes y en el texto para copiar. Una palabra sola en minúscula («libra») el traductor la toma por un
     *  código y la deja en español: por eso van con «por», con {N} o con mayúscula. Los ejemplos de solo números tampoco cambian de idioma. */
    tarjeta: {
      archivos: { comparar: "Cuál sale más barato", promocion: "Cartel de oferta", ganador: "Ganador del sorteo", creditos: "Créditos", preguntas: "Preguntas frecuentes", historia: "Historia" },
      opcion: "Opción {N}", por: "{PRECIO} {MEDIDA}", medidas: { kg: "por kilo", lb: "por libra", oz: "por onza", g100: "por 100 g", l: "por litro", floz: "por onza líquida", gal: "por galón", ml100: "por 100 ml", u: "por unidad", m: "por metro" }, corta: { g: "g", kg: "kg", lb: "lb", oz: "oz", ml: "ml", l: "L", floz: "fl oz", gal: "gal", m: "m" }, unidad: "{N} unid.",
      barato: "Sale más barato", casiIgual: "Salen casi igual", gana: "{NOMBRE} sale más barato", iguales: "{NOMBRES} salen casi igual", ahorras: "Ahorras {PRECIO} {MEDIDA} frente a {NOMBRE}", mas: "{N} % más", menor: "El más barato", casi: "casi igual", soloSi: "El precio de {NOMBRE} vale solo si te llevas {N}.", soloSiFila: "Solo si te llevas {N}",
      tipos: { descuento: "Descuento", lleva: "Promoción", regalo: "De regalo", gratis: "Gratis" }, palabraGratis: "gratis|gratuito|gratuita|free", porciento: "{N} % de descuento", antesAhora: "Antes {ANTES}, ahora {AHORA}", valido: "Válido: {FECHAS}", hasta: "Válido hasta el {FECHA}", desde: "Desde el {FECHA}", soloEl: "Solo el {FECHA}",
      condiciones: { minima: "Compra mínima: {X}", quien: "Para: {X}", hacer: "Para que sea gratis: {X}", maximo: "Máximo por persona: {X}", cuantas: "Disponibles: {X}", donde: "Dónde vale: {X}", pago: "Medio de pago: {X}", nosuma: "No se suma a otras promociones", otra: "{X}" }, siguen: "Más condiciones en la siguiente imagen", masCondiciones: "Condiciones",
      ganador: ["Ganador del sorteo", "Ganadores del sorteo"], anuncio: ["¡Ya hay ganador! {GANADOR}", "¡Ya hay ganadores!"], premio: "Premio", sorteo: "Sorteo del {FECHA}", participaron: "Participaron: {N}", reclama: "Se reclama hasta el {FECHA}", escribimos: "Escribimos desde {CUENTA}.", soloDesde: "Solo escribimos desde {CUENTA}. No pedimos claves, tarjetas ni pagos.", noPedimos: "No pedimos claves, tarjetas ni pagos.",
      privado: "¡Hola, {USUARIO}! Ganaste nuestro sorteo. Tu premio: {PREMIO}.", privadoReclama: "Lo puedes reclamar hasta el {FECHA}. Respóndenos por aquí.", privadoCuidado: "No te vamos a pedir claves, tarjetas ni pagos.",
      creditos: "Créditos", funciones: { foto: "Foto", video: "Video", edicion: "Edición", modelo: "Modelo", maquillaje: "Maquillaje", peinado: "Peinado", ropa: "Ropa", lugar: "Lugar", diseno: "Diseño", musica: "Música" }, enFotos: ["foto {N}", "fotos {N}"],
      preguntas: "Preguntas frecuentes", numero: "{N} de {T}", continua: "{N} de {T} · continúa",
      avisos: {
        solo_si: "{TEXTO}", tambien: "En la otra medida: {TEXTO}", antes_menor: "El precio de antes no es mayor que el de ahora. Revísalo.", sin_porcentaje: "No pudimos leer los dos precios, así que no pusimos el porcentaje.", ya_paso: "El {FECHA} ya pasó. Revisa la fecha.",
        falta_precio: "El precio de ahora: sin él, el de antes no sale en la imagen.", falta_hasta: "Hasta qué día vale.", falta_cuantas: "Cuántas unidades o cupos hay.", falta_donde: "Dónde vale.", falta_hacer: "Si hay que comprar o hacer algo para que sea gratis, dilo.", ganadores_iguales: "Dos ganadores quedan escritos igual. Revisa que no esté repetido, o avísale a cada uno por mensaje.",
        usuario_raro: "«{NOMBRE}» tiene espacios, tildes o signos que Instagram no usa en los usuarios. Revísalo.", puso_arroba: "Les pusimos la @ a: {NOMBRES}. Si alguno es un nombre, escríbelo con apellido.", muy_largo: "Tiene {N} caracteres, e Instagram deja {MAX} en una publicación.", muchas_arrobas: "Tiene {N} usuarios con @, e Instagram deja {MAX} en una publicación.",
        por_fuera: "Instagram deja {MAX} imágenes por carrusel. Quedaron por fuera: {PREGUNTAS}", continuan: "Respuestas largas que siguen en otra imagen: {N}.",
      },
    },
    /** Lo que se ve antes de escribir. Todo inventado. */
    ejemplos: {
      comparar: [["Bolsa pequeña", "80", "500"], ["Bolsa grande", "150", "1000"]], ofreces: "Todos los zapatos con descuento", precio: "$80.000", antes: "$100.000", cuantas: "30 pares", donde: "tienda del centro",
      ganador: "@mariagomez", premio: "Una cena para dos", creditos: [["foto", "@ana"], ["modelo", "@luz"]], pregunta: "¿Hacen envíos?", respuesta: "Sí, a todo el país. Llega en 2 a 5 días.",
    },
  },
};
export type Caja = (typeof TEXTOS)["caja"];
export type Palabras = Caja["tarjeta"];

export const TEXTOS_EN: typeof TEXTOS = {
  seguridad: {
    modo: "local", dispositivo: "Nothing leaves your device.", celular: "Nothing leaves your phone.", computador: "Nothing leaves your computer.", sinRed: "Works offline, too.",
    panel: [
      ["It all happens in your browser.", " Your images are made right here. What you type is never sent to a server, ours or anyone else's."],
      ["See for yourself:", " with this page open, turn on airplane mode and make an image. It still works, because nothing goes online."],
    ],
    nota: "We measure how the page is used, without cookies and without storing your IP. Never what you type.",
  },
  funciones: ["Free and unlimited", "No sign-up, ads or watermark", "Kop Security: what you type stays on your device"],
  ogPie: "Kop Security · Free and unlimited",
  compartir: { pildora: "Share it with someone who sells", grande: "Send it to someone who sells" },
  demo: { objeto: "hoja" as const, icono: "etiqueta" as const },
  caja: {
    boton: "Get started", micro: "Free and unlimited", arrastra: "Paste your text here",
    listo: ["Your image is ready", "Your {N} images are ready"],
    verificado: "Verified by Kop", guardado: { compartido: "Done", descargado: "Downloaded", descargados: "Downloaded", fallo: "Couldn't save it" }, haciendo: "Making your image…",
    cambiar: "Edit", nuevo: "Start over", copiado: "Copied", noCopio: "Your browser blocked copying: press and hold the text to copy it.",
    guardarCelular: ["Save image", "Save all {N} images"], guardarComputador: ["Download image", "Download all {N} as a ZIP"], zip: "Save them all as a ZIP", unaPorUna: "One at a time", guardarUna: "Save", descargarUna: "Download",
    texto: "Text to copy", copiarTexto: "Copy text", numero: "{N} of {T}", vista: "Live preview", ejemplo: "Just an example. Yours will show up here.", vistaImagen: "Image preview",
    tamano: "Size", tamanos: { publicacion: "Post", historia: "Story" }, tema: "Style", temas: { claro: "Light", oscuro: "Dark", color: "Color" },
    negocio: "Your business or handle, at the bottom (optional)", negocioEj: "@yourbusiness", quitar: "Remove", subir: "Move up", bajar: "Move down", opcional: "More details (optional)",
    comparar: {
      titulo: "What are you comparing?", hacer: "See which is cheaper", producto: "Item {N}", nombre: "Name", nombreEj: "Large bag", precio: "Price", precioEj: "80", cantidad: "Amount", cantidadEj: "500", unidad: "Unit",
      unidades: { g: "grams (g)", kg: "kilograms (kg)", lb: "pounds (lb)", oz: "ounces, weight (oz)", ml: "milliliters (ml)", l: "liters (L)", floz: "US fluid ounces (fl oz)", gal: "US gallons (gal)", u: "count (each)", m: "meters (m)" },
      promo: "It's a multipack or has a deal", trae: "How many in the pack", traeEj: "6", llevo: "I get", pago: "I pay for", promoAyuda: "3 for 2: get 3, pay for 2. Second one half off: get 2, pay for 1.5.",
      leido: "We read {N}", dudoso: "Which one is it?", agregar: "Add another item", moneda: "Currency symbol (optional)", monedaEj: "$",
    },
    promocion: {
      titulo: "What's your offer?", hacer: "Create my poster", tituloTipo: "Type of offer", tipos: { descuento: "Discount", lleva: "BOGO or similar", regalo: "Free gift", gratis: "Free entry" }, ofreces: "Your offer in one sentence", ofrecesEj: "All shoes on sale",
      precio: "Price (optional)", precioEj: "$40", antes: "Original price (optional)", antesEj: "$50", desde: "First day", hasta: "Last day",
      condiciones: "Terms: turn on the ones that apply", cuales: { minima: "Minimum purchase", quien: "Who it's for", hacer: "What people must do to get it free", maximo: "Limit per person", cuantas: "How many are available", donde: "Where it's valid", pago: "Payment method", nosuma: "Can't be combined with other offers", otra: "Something else" },
      ejemplos: { minima: "$25", quien: "new customers", hacer: "buy any drink", maximo: "2", cuantas: "30 pairs", donde: "downtown store", pago: "cash or card", otra: "Delivery not included" },
      como: "How to get it (optional)", comoEj: "Text us at 305 555 0123", foto: "Add a photo (optional)", cambiarFoto: "Change photo", quitarFoto: "Remove photo", encuadre: "Which part of the photo shows", abriendo: "Opening your photo…",
      falta: "Before you post, check if you're missing:", ley: "Every country has its own rules on promotions. This doesn't replace checking them.",
    },
    ganador: {
      titulo: "Who won?", hacer: "Create my announcement", ganadores: "Winner's handle or name. More than one? One per line.", ganadoresEj: "@mariagomez", premio: "What they won", premioEj: "Dinner for two", sale: "On the image: {NOMBRES}",
      fecha: "Giveaway date", participaron: "Number of entries", participaronEj: "350", reclama: "Last day to claim it", cuenta: "Account you'll message them from", cuentaEj: "@yourbusiness", frase: "Say we never ask for passwords or payments",
      privado: "Private message for the winner", privadoAyuda: "It includes their full handle, so only send it as a message.", copiarPrivado: "Copy message", ojo: "Hiding the handle helps, but your giveaway comments are still public.",
    },
    creditos: {
      titulo: "Who did what?", hacer: "Create my credits", funcion: "Role", otraCosa: "Something else", otra: "What did they do?", otraEj: "Production", quien: "Handle or name", quienEj: "@ana", fotos: "Which photos (optional)", fotosEj: "All, 1 or 2-4", enCarrusel: "Say which carousel photos", agregar: "Add someone", forma: "Text layout", formas: { renglones: "One per line", linea: "All on one line" },
      copiar: "Copy credits", etiquetar: "Typing the @ on an image doesn't tag anyone: tag them on Instagram, too.", permiso: "Giving credit isn't the same as having permission.",
    },
    preguntas: {
      titulo: "Your questions and answers", hacer: "Create my carousel", separar: "Split my questions", pegado: "Paste or type your questions with their answers", pegadoEj: "Do you ship?\nYes, nationwide.\n\nHow can I pay?\nCash or card.",
      pregunta: "Question {N}", respuesta: "Answer {N}", agregar: "Add a question", una: "I'd rather type them one by one", faltaPregunta: "This has no question: write one, or move the text where it belongs.", faltaRespuesta: "This one needs an answer.", portada: "Add a cover", tituloPortada: "Cover title", final: "Last image: how to reach you (optional)", finalEj: "Still have questions? Send us a message.",
    },
    errores: {
      vacio: "Something's missing: fill in the highlighted field.", carga: "Part of the tool didn't load: check your connection and tap again.", no_se_pudo: "Something went wrong. Tap again; if it keeps happening, reload the page.", opcion_mala: "That option doesn't exist. Reload the page.",
      precio_malo: "We can't read that price. Use numbers only, greater than zero.", cantidad_mala: "We can't read that amount. Type a number greater than zero.", cantidad_dudosa: "That amount can be read two ways. Tap yours.", promo_mala: "Check the deal: what you get must be a whole number, and you can't pay for more than that.", medidas_distintas: "This one can't be compared with the rest: one is by weight and the other by volume, count or length.", monedas_distintas: "This price is in another currency. Convert them all to the same one.",
      fechas_mal: "Check the dates: the last one can't come before the first.", falta_condicion: "You turned this on but left it empty: fill it in or turn it off.", texto_largo: "This text is too long: shorten it.", cantidad: "That's too many at once. Remove a few.",
      contacto: "That looks like an email or phone number. Use a handle or a name.", enlace_malo: "That link isn't a profile. Type the handle instead.", usuario_visible: "This field shows the winner's full name. Take it out.", falta_premio: "Say what they won.",
      falta_funcion: "Say what this person did.", fotos_malas: "Type the photo numbers, like 1 or 2-4.", falta_respuesta: "An answer is missing: write it or remove the question.", falta_pregunta: "There's text without a question: write one or remove it.",
      danado: "That photo is damaged. Try another one.", imagen_grande: "That photo is too large for this device. Try another one.", avif_no_compatible: "This browser can't open AVIF photos. Try a JPG.", no_compatible: "We can't open that file as a photo. Try a JPG or PNG.",
    },
    tarjeta: {
      archivos: { comparar: "Which is cheaper", promocion: "Sale poster", ganador: "Giveaway winner", creditos: "Credits", preguntas: "Frequently asked questions", historia: "Story" },
      opcion: "Option {N}", por: "{PRECIO} {MEDIDA}", medidas: { kg: "per kg", lb: "per lb", oz: "per oz", g100: "per 100 g", l: "per liter", floz: "per fl oz", gal: "per gallon", ml100: "per 100 ml", u: "per unit", m: "per meter" }, corta: { g: "g", kg: "kg", lb: "lb", oz: "oz", ml: "ml", l: "L", floz: "fl oz", gal: "gal", m: "m" }, unidad: "{N} ct",
      barato: "Cheaper", casiIgual: "Almost the same", gana: "{NOMBRE} is cheaper", iguales: "{NOMBRES} cost almost the same", ahorras: "You save {PRECIO} {MEDIDA} vs. {NOMBRE}", mas: "{N}% more", menor: "Cheapest", casi: "almost the same", soloSi: "The {NOMBRE} price only works if you get {N}.", soloSiFila: "Only if you get {N}",
      tipos: { descuento: "Discount", lleva: "Special offer", regalo: "Free gift", gratis: "Free" }, palabraGratis: "free", porciento: "{N}% off", antesAhora: "Was {ANTES}, now {AHORA}", valido: "Valid {FECHAS}", hasta: "Valid through {FECHA}", desde: "Starts {FECHA}", soloEl: "Only on {FECHA}",
      condiciones: { minima: "Minimum purchase: {X}", quien: "For: {X}", hacer: "To get it free: {X}", maximo: "Limit per person: {X}", cuantas: "Available: {X}", donde: "Valid at: {X}", pago: "Payment: {X}", nosuma: "Can't be combined with other offers", otra: "{X}" }, siguen: "More terms on the next image", masCondiciones: "Terms",
      ganador: ["Giveaway winner", "Giveaway winners"], anuncio: ["We have a winner! {GANADOR}", "We have our winners!"], premio: "Prize", sorteo: "Giveaway held {FECHA}", participaron: "Entries: {N}", reclama: "Claim by {FECHA}", escribimos: "We'll message from {CUENTA}.", soloDesde: "We only message from {CUENTA}. We never ask for passwords, cards or payments.", noPedimos: "We never ask for passwords, cards or payments.",
      privado: "Hi, {USUARIO}! You won our giveaway. Your prize: {PREMIO}.", privadoReclama: "You can claim it through {FECHA}. Just reply here.", privadoCuidado: "We'll never ask you for passwords, cards or payments.",
      creditos: "Credits", funciones: { foto: "Photo", video: "Video", edicion: "Editing", modelo: "Model", maquillaje: "Makeup", peinado: "Hair", ropa: "Wardrobe", lugar: "Location", diseno: "Design", musica: "Music" }, enFotos: ["photo {N}", "photos {N}"],
      preguntas: "Frequently asked questions", numero: "{N} of {T}", continua: "{N} of {T} · continued",
      avisos: {
        solo_si: "{TEXTO}", tambien: "In the other unit: {TEXTO}", antes_menor: "The original price isn't higher than the current one. Check it.", sin_porcentaje: "We couldn't read both prices, so we left out the percentage.", ya_paso: "{FECHA} has already passed. Check the date.",
        falta_precio: "The current price: without it, the original one doesn't show.", falta_hasta: "The last day it's valid.", falta_cuantas: "How many are available.", falta_donde: "Where it's valid.", falta_hacer: "If people have to buy or do something to get it free, say so.", ganadores_iguales: "Two winners look the same once hidden. Make sure it isn't a repeat, or message each one.",
        usuario_raro: "“{NOMBRE}” has spaces, accents or symbols that Instagram handles don't use. Check it.", puso_arroba: "We added the @ to: {NOMBRES}. If one is a name, include the last name.", muy_largo: "It has {N} characters, and Instagram allows {MAX} per post.", muchas_arrobas: "It has {N} @ handles, and Instagram allows {MAX} per post.",
        por_fuera: "Instagram allows {MAX} images per carousel. Left out: {PREGUNTAS}", continuan: "Long answers that continue on another image: {N}.",
      },
    },
    ejemplos: {
      comparar: [["Small bag", "80", "500"], ["Large bag", "150", "1000"]], ofreces: "All shoes on sale", precio: "$40", antes: "$50", cuantas: "30 pairs", donde: "downtown store",
      ganador: "@mariagomez", premio: "Dinner for two", creditos: [["foto", "@ana"], ["modelo", "@luz"]], pregunta: "Do you ship?", respuesta: "Yes, nationwide. It takes 2 to 5 days.",
    },
  },
};
