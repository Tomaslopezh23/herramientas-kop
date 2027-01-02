// contenido/motores/tarjeta-de-cupos/textos.ts — Los textos de la caja de «tarjeta-de-cupos» (citas, cupos, tallas y colecta) y los que
// van dentro de la imagen, en español y en inglés, escritos a mano y con las mismas claves. Lo propio de cada página está en
// contenido/herramientas/<id>/textos.yaml y textos.en.yaml. Las parejas son [uno, varios].

import { COMUNES, seguridadLocal } from "../../../src/app/(landing)/_kop/comunes";

export const TEXTOS = {
  seguridad: seguridadLocal("La imagen se hace", "haz una imagen", "Nunca lo que escribes."),
  funciones: ["Gratis e ilimitado", "Sin cuenta ni anuncios", "Kop Security: lo que escribes no sale del dispositivo"],
  ogPie: "Kop Security · Gratis e ilimitado",
  compartir: { pildora: "Compártela con alguien", grande: "Pásasela a alguien que la necesite" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Hacer mi imagen", micro: "Gratis e ilimitado", sigue: "Aquí está guardada la última que hiciste: al entrar sigues con ella.",
    verificado: COMUNES.verificado as string, guardado: COMUNES.guardado as Record<keyof typeof COMUNES.guardado, string>,
    guardar: "Guardar", descargar: "Descargar", guardarHoja: "Guardar PDF", descargarHoja: "Descargar PDF", haciendo: "Preparando…",
    copiar: "Copiar en texto", copiado: "Copiado", noCopio: "El navegador no dejó copiar.", agrandar: "Ver la imagen en grande", achicar: "Ver la imagen en chico",
    fija: "La imagen no cambia sola: si algo cambia, corrígelo aquí y publica la nueva.",
    titulos: { citas: "¿Qué horas tienes libres?", cupos: "¿Cuántos cupos quedan?", tallas: "¿Qué tallas te quedan?", colecta: "¿Cómo va la meta?" },
    archivos: { citas: "agenda-disponible", cupos: "ultimos-cupos", tallas: "tallas-disponibles", colecta: "como-vamos" },
    comun: {
      medida: "Medida", medidas: { historia: "Historia", publicacion: "Publicación", hoja: "Hoja para imprimir" }, diseno: "Colores", disenos: { claro: "Claro", oscuro: "Oscuro", calido: "Cálido", frio: "Frío" },
      mas: "Cambiar título, colores y más", titulo: "Título", negocio: "Nombre del negocio (opcional)", negocioColecta: "Nombre del grupo (opcional)", negocioEj: "Uñas Lina", grupoEj: "Curso 11 B",
      hacer: "Qué hacer (opcional)", hacerEj: "Escríbeme para reservar", hacerTallas: "Escríbeme para apartar la tuya", hacerColecta: "Pregúntame cómo aportar", seVe: "Cualquiera que vea la imagen verá ese número.",
      actualizado: "Decir cuándo se actualizó", guarda: "Lo que escribes se guarda en este navegador para la próxima vez. Quien más lo use lo puede ver.", noGuarda: "Este navegador no deja guardar lo que escribes: al cerrar la página se pierde.",
      nuevo: "Empezar de nuevo", seguro: "Se borra todo lo que escribiste.", si: "Sí, borrar", volver: "No, seguir", quitar: "Quitar", quitarUna: "Quitar {QUE}",
    },
    citas: {
      otroDia: "Otro día", agregar: "Agregar día", toca: "Toca las horas libres", libres: ["1 hora libre", "{N} horas libres"], ninguna: "Sin horas libres", otraHora: "Otra hora", agregarHora: "Agregar hora",
      ocupo: "Ya se ocupó", ocupada: "Ocupada", libre: "Volver a dejar libre", quitarDia: "Quitar este día", ocupadas: "Las ocupadas", tachadas: "Tachadas", ocultas: "No mostrarlas", reloj: "Hora", de12: "De 12", de24: "De 24",
      servicio: "Servicio (opcional)", servicioEj: "Uñas acrílicas, 2 horas", topeDias: "Van {N} días, que es el tope.", topeHoras: "El tope es de {A} horas por día y {B} en total.",
      pasoDia: ["Este día ya pasó: {DIAS}", "Estos días ya pasaron: {DIAS}"], pasoHora: ["Hoy ya pasó esta hora: {HORAS}", "Hoy ya pasaron estas horas: {HORAS}"], quitarPasado: "Quitar lo que ya pasó",
    },
    cupos: {
      nombre: "Clase o función", nombreEj: "Yoga para empezar", cuando: "Cuándo (opcional)", cuandoEj: "Lunes 6 p. m.", quedan: "Quedan", total: "De cuántos (opcional)", menos: "Uno menos", masUno: "Uno más", otra: "Agregar otra", tope: "Van {N}, que es el tope.",
      esta: "la número {N}", palabra: "Cómo les dices", palabras: { cupos: "Cupos", plazas: "Plazas", lugares: "Lugares", entradas: "Entradas" }, numero: "Mostrar el número", siempre: "Siempre", pocos: "Solo si quedan pocos", cuantos: "Pocos es hasta",
      masQueTotal: "Quedan más que el total: revisa los dos números.",
    },
    tallas: {
      producto: "Producto", productoEj: "Tenis blancos", clase: "Tallas", clases: { letras: "Letras", numeros: "Números", otras: "Otras" }, desde: "Desde", hasta: "Hasta", cada: "De cuánto en cuánto", medio: "Medio", otras: "Escríbelas separadas por comas", otrasEj: "6, 8, 10",
      salieron: "Salieron {N}. Si alguna quedó mal, corrígela arriba.", toca: "Toca cada talla: una vez si hay, dos si queda 1.", estados: { no: "No hay", hay: "Hay", una: "Queda 1" }, separar: "Separar por", nada: "Nada", sede: "Sede", color: "Color",
      nombreSede: "Nombre de la sede", sedeEj: "Centro", nombreColor: "Nombre del color", colorEj: "Azul", otraSede: "Agregar sede", otroColor: "Agregar color", quitarSede: "Quitar esta sede", quitarColor: "Quitar este color", cual: "Cuál estás llenando",
      agotadas: "Las agotadas", tachadas: "Tachadas", ocultas: "No mostrarlas", foto: "Poner la foto de la prenda", otraFoto: "Cambiar la foto", quitarFoto: "Quitar la foto", abriendo: "Abriendo la foto…", noGuarda: "La foto no se guarda para la próxima vez.",
    },
    colecta: {
      nombre: "Nombre de la colecta", nombreEj: "Viaje del curso", tuMeta: "Meta", metaEj: "1.500.000", va: "Cuánto va", vaEj: "450.000", entiende: "Se entiende: {A}", noEntiende: "Ese número no se entiende.", que: "Qué se junta", dinero: "Dinero", otra: "Otra cosa",
      simbolo: "Símbolo", palabra: "Qué es", palabraEj: "boletas", forma: "Forma", termometro: "Termómetro", barra: "Barra", mostrar: "Mostrar", todo: "Cifras y porcentaje", porcentaje: "Solo el porcentaje", hasta: "Hasta cuándo (opcional)",
      porEquipos: "Sumar por equipos o cursos", equipo: "Equipo o curso", equipoEj: "11 A", lleva: "Lleva", otro: "Agregar equipo", suma: "Entre todos: {A}", ayuda: "Pon grupos, no personas: así nadie ve cuánto dio cada quien.", tope: "Van {N}, que es el tope.",
      papel: "Papel", papeles: { carta: "Carta", a4: "A4" }, vacio: "Vacío, para colorear a mano", solo: "Aquí no se recibe dinero ni se comprueba lo que va: el número lo pones tú.",
    },
    noCabe: "No cabe en {MEDIDA}: {QUE}.", noCabeMedidas: { historia: "historia", publicacion: "publicación", hoja: "la hoja" }, usa: "usa historia", sinFoto: "quita la foto", acorta: "acorta los textos",
    quita: { citas: ["quita 1 hora", "quita {N} horas"], cupos: ["quita 1 fila", "quita {N} filas"], tallas: ["quita 1 talla", "quita {N} tallas"], colecta: ["quita 1 equipo", "quita {N} equipos"] },
    /** Lo que dice la imagen. */
    tarjeta: {
      agenda: "Agenda disponible", agendaLlena: "Agenda llena", todoLleno: "Todo lleno", tallas: "Tallas disponibles", meta1: "Nuestra meta", ultimos: { cupos: "Últimos cupos", plazas: "Últimas plazas", lugares: "Últimos lugares", entradas: "Últimas entradas" },
      actualizado: "Actualizado: {FECHA}, {HORA}", ocupadas: "Ocupadas: {HORAS}", agotadas: "Agotadas: {TALLAS}", lleno: "Lleno",
      quedan: { cupos: ["Queda 1 cupo", "Quedan {N} cupos"], plazas: ["Queda 1 plaza", "Quedan {N} plazas"], lugares: ["Queda 1 lugar", "Quedan {N} lugares"], entradas: ["Queda 1 entrada", "Quedan {N} entradas"] },
      quedanDe: { cupos: ["Queda 1 de {T} cupos", "Quedan {N} de {T} cupos"], plazas: ["Queda 1 de {T} plazas", "Quedan {N} de {T} plazas"], lugares: ["Queda 1 de {T} lugares", "Quedan {N} de {T} lugares"], entradas: ["Queda 1 de {T} entradas", "Quedan {N} de {T} entradas"] },
      hay: { cupos: "Hay cupos", plazas: "Hay plazas", lugares: "Hay lugares", entradas: "Hay entradas" }, no: "No hay", si: "Hay", una: "Queda 1", sede: "Sede", color: "Color",
      menosDe: "Menos de {P}", van: "Van {A} de {B}", meta: "Meta: {B}", falta: ["Falta {A}", "Faltan {A}"], cumplida: "Meta cumplida", hasta: "Hasta el {FECHA}", medidas: { historia: "historia", publicacion: "publicacion", hoja: "para-imprimir" },
    },
    /** Uno por cada código del motor y de la foto, más `carga`, que pone la caja. */
    errores: {
      carga: "Falta una parte de la herramienta: revisa tu conexión y toca otra vez.", no_se_pudo: "Algo salió mal. Toca otra vez; si sigue, recarga la página.", vacio: "Todavía no hay nada que mostrar.",
      vacio_citas: "Toca al menos una hora libre.", vacio_cupos: "Escribe al menos una clase y cuántos quedan.", vacio_tallas: "Ninguna talla está marcada: toca las que hay.", vacio_colecta: "Escribe la meta y cuánto va.",
      todo_ocupado: "Todas las horas están ocupadas y elegiste no mostrarlas: no queda nada que publicar.", falta_nombre: "Falta un nombre: llénalo o quita ese renglón.", falta_cupos: "Falta decir cuántos quedan. Si no queda ninguno, pon 0.", quedan_mas: "En una fila quedan más que el total: revisa los dos números.",
      sin_tallas: "Escribe tus tallas, separadas por comas.", muchas_tallas: "Son más de 16 tallas: deja 16 o menos.", meta_mala: "La meta tiene que ser un número mayor que cero, como 1.500.000.", monto_malo: "Hay un número que no se entiende: escríbelo como 450.000.", falta_equipo: "Escribe al menos un equipo y lo que lleva.",
      no_cabe: "No cabe todo: quita algo o acorta los textos.", danado: "No se pudo abrir esa foto: está dañada o incompleta.", imagen_grande: "Esa foto es demasiado grande para este dispositivo.", avif_no_compatible: "Este navegador no abre fotos AVIF: elige una JPG o PNG.", no_compatible: "Ese archivo no es una foto que se pueda abrir.",
    },
  },
};
export type Caja = (typeof TEXTOS)["caja"];

export const TEXTOS_EN: typeof TEXTOS = {
  seguridad: {
    modo: "local", dispositivo: "Nothing leaves your device.", celular: "Nothing leaves your phone.", computador: "Nothing leaves your computer.", sinRed: "Works offline, too.",
    panel: [
      ["It all happens in your browser.", " Your image is made right here. What you type is never sent to a server, ours or anyone else's."],
      ["See for yourself:", " with this page open, turn on airplane mode and make an image. It still works, because nothing goes online."],
    ],
    nota: "We measure how the page is used, without cookies and without storing your IP. Never what you type.",
  },
  funciones: ["Free and unlimited", "No sign-up, no ads", "Kop Security: what you type stays on your device"],
  ogPie: "Kop Security · Free and unlimited",
  compartir: { pildora: "Share it with someone", grande: "Send it to someone who needs it" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Make my image", micro: "Free and unlimited", sigue: "Your last one is saved here: you'll pick up where you left off.",
    verificado: "Verified by Kop", guardado: { compartido: "Done", descargado: "Downloaded", descargados: "Downloaded", fallo: "Couldn't save it" },
    guardar: "Save", descargar: "Download", guardarHoja: "Save PDF", descargarHoja: "Download PDF", haciendo: "Getting it ready…",
    copiar: "Copy as text", copiado: "Copied", noCopio: "Your browser blocked copying.", agrandar: "Make the preview bigger", achicar: "Make the preview smaller",
    fija: "The image doesn't update itself: when something changes, fix it here and post the new one.",
    titulos: { citas: "When are you available?", cupos: "How many spots are left?", tallas: "Which sizes do you have left?", colecta: "How close are you?" },
    archivos: { citas: "available-appointments", cupos: "spots-left", tallas: "available-sizes", colecta: "our-progress" },
    comun: {
      medida: "Size", medidas: { historia: "Story", publicacion: "Post", hoja: "Printable sheet" }, diseno: "Colors", disenos: { claro: "Light", oscuro: "Dark", calido: "Warm", frio: "Cool" },
      mas: "Change title, colors, and more", titulo: "Title", negocio: "Business name (optional)", negocioColecta: "Group name (optional)", negocioEj: "Nails by Lina", grupoEj: "Room 204",
      hacer: "What to do next (optional)", hacerEj: "Text me to book", hacerTallas: "Message me to hold yours", hacerColecta: "Ask me how to give", seVe: "Anyone who sees the image will see that number.",
      actualizado: "Show when it was updated", guarda: "What you type is saved in this browser for next time. Anyone else who uses it can see it.", noGuarda: "This browser won't save what you type: it's gone when you close the page.",
      nuevo: "Start over", seguro: "This erases everything you typed.", si: "Yes, erase it", volver: "No, keep it", quitar: "Remove", quitarUna: "Remove {QUE}",
    },
    citas: {
      otroDia: "Another day", agregar: "Add day", toca: "Tap your open times", libres: ["1 opening", "{N} openings"], ninguna: "No openings", otraHora: "Another time", agregarHora: "Add time",
      ocupo: "Mark as booked", ocupada: "Booked", libre: "Open it up again", quitarDia: "Remove this day", ocupadas: "Booked times", tachadas: "Cross out", ocultas: "Hide", reloj: "Clock", de12: "12-hour", de24: "24-hour",
      servicio: "Service (optional)", servicioEj: "Acrylic set, 2 hours", topeDias: "That's {N} days, the maximum.", topeHoras: "The maximum is {A} times a day and {B} in all.",
      pasoDia: ["This day has passed: {DIAS}", "These days have passed: {DIAS}"], pasoHora: ["This time today has passed: {HORAS}", "These times today have passed: {HORAS}"], quitarPasado: "Remove what has passed",
    },
    cupos: {
      nombre: "Class or event", nombreEj: "Beginner yoga", cuando: "When (optional)", cuandoEj: "Monday 6 PM", quedan: "Left", total: "Out of (optional)", menos: "One less", masUno: "One more", otra: "Add another", tope: "That's {N}, the maximum.",
      esta: "number {N}", palabra: "What you call them", palabras: { cupos: "Spots", plazas: "Seats", lugares: "Places", entradas: "Tickets" }, numero: "Show the number", siempre: "Always", pocos: "Only when few are left", cuantos: "Few means up to",
      masQueTotal: "There are more left than the total: check both numbers.",
    },
    tallas: {
      producto: "Product", productoEj: "White sneakers", clase: "Sizes", clases: { letras: "Letters", numeros: "Numbers", otras: "Other" }, desde: "From", hasta: "To", cada: "Step", medio: "Half", otras: "Type them, separated by commas", otrasEj: "6, 8, 10",
      salieron: "Got {N}. If one looks wrong, fix it above.", toca: "Tap each size: once if you have it, twice if there's 1 left.", estados: { no: "Out", hay: "In stock", una: "1 left" }, separar: "Split by", nada: "Nothing", sede: "Store", color: "Color",
      nombreSede: "Store name", sedeEj: "Downtown", nombreColor: "Color name", colorEj: "Blue", otraSede: "Add store", otroColor: "Add color", quitarSede: "Remove this store", quitarColor: "Remove this color", cual: "Which one you're filling in",
      agotadas: "Sold-out sizes", tachadas: "Cross out", ocultas: "Hide", foto: "Add a photo of the item", otraFoto: "Change photo", quitarFoto: "Remove photo", abriendo: "Opening your photo…", noGuarda: "The photo isn't saved for next time.",
    },
    colecta: {
      nombre: "Fundraiser name", nombreEj: "Class trip", tuMeta: "Goal", metaEj: "5,000", va: "Raised so far", vaEj: "1,500", entiende: "We read that as {A}", noEntiende: "We can't read that number.", que: "What you're collecting", dinero: "Money", otra: "Something else",
      simbolo: "Symbol", palabra: "What it is", palabraEj: "books", forma: "Shape", termometro: "Thermometer", barra: "Bar", mostrar: "Show", todo: "Amounts and percent", porcentaje: "Percent only", hasta: "Deadline (optional)",
      porEquipos: "Add up teams or classes", equipo: "Team or class", equipoEj: "Room 204", lleva: "So far", otro: "Add team", suma: "All together: {A}", ayuda: "Use groups, not people, so no one sees what each person gave.", tope: "That's {N}, the maximum.",
      papel: "Paper", papeles: { carta: "Letter", a4: "A4" }, vacio: "Blank, to color in by hand", solo: "We don't collect money or check the total: the number is up to you.",
    },
    noCabe: "It doesn't fit in {MEDIDA}: {QUE}.", noCabeMedidas: { historia: "a story", publicacion: "a post", hoja: "the sheet" }, usa: "switch to a story", sinFoto: "remove the photo", acorta: "shorten the text",
    quita: { citas: ["remove 1 time", "remove {N} times"], cupos: ["remove 1 row", "remove {N} rows"], tallas: ["remove 1 size", "remove {N} sizes"], colecta: ["remove 1 team", "remove {N} teams"] },
    tarjeta: {
      agenda: "Available appointments", agendaLlena: "Fully booked", todoLleno: "All full", tallas: "Available sizes", meta1: "Our goal", ultimos: { cupos: "Last spots", plazas: "Last seats", lugares: "Last places", entradas: "Last tickets" },
      actualizado: "Updated {FECHA}, {HORA}", ocupadas: "Booked: {HORAS}", agotadas: "Sold out: {TALLAS}", lleno: "Full",
      quedan: { cupos: ["1 spot left", "{N} spots left"], plazas: ["1 seat left", "{N} seats left"], lugares: ["1 place left", "{N} places left"], entradas: ["1 ticket left", "{N} tickets left"] },
      quedanDe: { cupos: ["1 of {T} spots left", "{N} of {T} spots left"], plazas: ["1 of {T} seats left", "{N} of {T} seats left"], lugares: ["1 of {T} places left", "{N} of {T} places left"], entradas: ["1 of {T} tickets left", "{N} of {T} tickets left"] },
      hay: { cupos: "Spots available", plazas: "Seats available", lugares: "Places available", entradas: "Tickets available" }, no: "Out", si: "In stock", una: "1 left", sede: "Store", color: "Color",
      menosDe: "Less than {P}", van: "{A} of {B}", meta: "Goal: {B}", falta: ["{A} to go", "{A} to go"], cumplida: "Goal reached", hasta: "Ends {FECHA}", medidas: { historia: "story", publicacion: "post", hoja: "printable" },
    },
    errores: {
      carga: "Part of the tool didn't load: check your connection and tap again.", no_se_pudo: "Something went wrong. Tap again; if it keeps happening, reload the page.", vacio: "There's nothing to show yet.",
      vacio_citas: "Tap at least one open time.", vacio_cupos: "Add at least one class and how many are left.", vacio_tallas: "No sizes are marked: tap the ones you have.", vacio_colecta: "Enter your goal and what you've raised so far.",
      todo_ocupado: "Every time is booked and you chose to hide those, so there's nothing to post.", falta_nombre: "A name is missing: fill it in or remove that row.", falta_cupos: "Say how many are left. If there are none, enter 0.", quedan_mas: "One row has more left than its total: check both numbers.",
      sin_tallas: "Type your sizes, separated by commas.", muchas_tallas: "That's more than 16 sizes: keep it to 16 or fewer.", meta_mala: "The goal has to be a number above zero, like 5,000.", monto_malo: "We can't read one of the numbers: type it like 1,500.", falta_equipo: "Add at least one team and what it has so far.",
      no_cabe: "It doesn't all fit: remove something or shorten the text.", danado: "That photo won't open: it's damaged or incomplete.", imagen_grande: "That photo is too big for this device.", avif_no_compatible: "This browser can't open AVIF photos: choose a JPG or PNG.", no_compatible: "That file isn't a photo we can open.",
    },
  },
};
