// contenido/motores/tarjeta-de-evento/textos.ts — Los textos de la caja de «tarjeta-de-evento» (invitacion, paises, aviso, partido y salidas),
// en español y en inglés, escritos a mano y con las mismas claves. `palabras` es lo que sale DENTRO de la tarjeta y en el texto copiado.
// Lo propio de cada página está en contenido/herramientas/<id>/textos.yaml y textos.en.yaml.

import { COMUNES, seguridadLocal } from "../../../src/app/(landing)/_kop/comunes";

export const TEXTOS = {
  seguridad: seguridadLocal("La tarjeta se hace", "crea una tarjeta", "Nunca lo que escribes."),
  funciones: ["Gratis e ilimitado", "Sin cuenta, sin anuncios y sin marca de agua", "Kop Security: lo que escribes no sale del dispositivo"],
  ogPie: "Kop Security · Gratis e ilimitado",
  compartir: { pildora: "Compártela con alguien que organiza", grande: "Pásasela a alguien que organiza" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Empezar", micro: "Gratis e ilimitado, sin marca de agua", arrastra: "Escribe los datos y mira cómo queda",
    listo: ["Tu tarjeta está lista", "Tus N tarjetas están listas"],
    verificado: COMUNES.verificado as string, guardado: COMUNES.guardado as Record<keyof typeof COMUNES.guardado, string>,
    titulos: { invitacion: "¿A qué invitas?", paises: "¿Cuándo es tu evento?", aviso: "¿Qué quieres avisar?", partido: "¿Quién juega?", salidas: "¿Cómo es la salida?" },
    asiQueda: "Así queda", ejemplo: "Es un ejemplo: escribe y cambia aquí.", haciendo: "Preparando y revisando tu tarjeta…", opcional: "{A} (opcional)", quitar: "Quitar {A}", agregar: "Agregar",
    guardarImagen: "Guardar la imagen", descargarImagen: "Descargar la imagen", guardarPdf: "Guardar el PDF para imprimir", descargarPdf: "Descargar el PDF para imprimir", guardarTodas: "Guardar las {N} que están completas",
    copiar: "Copiar el texto", copiado: "Copiado", noCopio: "El navegador no dejó copiar. Mantén presionado el texto y cópialo.", verTexto: "Ver el texto que se copia", nuevo: "Empezar de nuevo",
    estilo: {
      tamano: "Tamaño", tamanos: { historia: "Historia", cuadrada: "Cuadrada", hoja: "Para imprimir" }, hoja: "Hoja", hojas: { carta: "Carta", a4: "A4" }, diseno: "Diseño", disenos: { claro: "Claro", oscuro: "Oscuro", color: "De color" },
      color: "Color principal", otro: "Otro color", escribe: "Escribe el color, como #7C3AED", colores: { violeta: "Violeta", azul: "Azul", verde: "Verde", rojo: "Rojo", naranja: "Naranja", negro: "Negro" }, reloj: "La hora sale así",
      tintaNota: "Con el diseño claro gastas menos tinta.",
    },
    campos: {
      que: "Qué es", quien: "Quién invita", fecha: "Fecha", hora: "Hora", fin: "Hasta qué hora", lugar: "Lugar", direccion: "Dirección", cuanto: "Cuánto cuesta", confirmaA: "Confirmar con", confirmaEn: "Teléfono o correo", confirmaHasta: "Confirmar hasta el", nota: "Qué llevar o cómo vestirse", foto: "Foto",
      evento: "Nombre del evento", origen: "País de quien lo hace", ciudad: "Ciudad", destinos: "Países de quienes lo van a ver",
      titulo: "Título", tituloCambio: "Qué evento o aviso cambió", texto: "Qué pasa", desde: "Desde el", desdeHora: "Desde qué hora", hasta: "Hasta el", hastaHora: "Hasta qué hora", avisa: "Quién avisa", pregunta: "Dónde preguntar", fechaAviso: "Fecha de este aviso", revisa: "Se revisa el", era: "Para qué fecha era", motivo: "Motivo", cambio: "Lo que cambió",
      a: "Un equipo", b: "El otro equipo", competencia: "Torneo o competencia", cancha: "Cancha", escudo: "Escudo de {A}", jugadores: "Jugadores, uno por renglón", suplentes: "Suplentes, uno por renglón", formacion: "Formación", golesA: "Marcador de {A}", golesB: "Marcador de {A}", anotoA: "Quién anotó por {A}", anotoB: "Quién anotó por {A}", penalesA: "Penales de {A}", penalesB: "Penales de {A}",
      distancia: "Distancia", punto: "Punto de encuentro", grupos: "Grupos", nombreGrupo: "Nombre del grupo {N}", ritmo: "Ritmo del grupo {N}", velocidad: "Velocidad del grupo {N}", cada: "Cada cuántos minutos",
    },
    ejemplos: {
      que: "Cumpleaños de Sofía", quien: "Ana y Luis", lugar: "Salón Los Álamos", direccion: "Calle 10 # 5-20, segundo piso", cuanto: "$20.000 por persona", confirmaA: "Ana", confirmaEn: "300 123 4567", nota: "Trae algo para compartir",
      evento: "Clase en vivo de cocina", titulo: "Cerrado por inventario", texto: "No vamos a atender. Los pedidos se entregan al volver.", avisa: "Panadería La Espiga", pregunta: "300 123 4567", tituloCambio: "Bazar del barrio", motivo: "Por la lluvia", antesLugar: "Parque Central", ahoraLugar: "Salón comunal", antesPrecio: "$10.000", ahoraPrecio: "$12.000", antesOtro: "Entrada por la calle 5", ahoraOtro: "Entrada por la calle 8", nombreOtro: "Entrada",
      a: "Halcones", b: "Tigres", competencia: "Torneo del barrio, fecha 5", cancha: "Cancha La Loma", jugadores: "1 Ana\n4 Luz\n10 Sara", suplentes: "12 Eva", anoto: "Sara (2), Luz", distancia: "10", punto: "Entrada del parque", nombresGrupo: ["Tranquilo", "Medio", "Rápido"], ritmo: "6:30", velocidad: "22",
    },
    invitacion: { gratis: "Es gratis", confirmar: "Cómo confirmar", foto: "Agregar una foto", otraFoto: "Cambiar la foto", sinFoto: "Quitar la foto", moverFoto: "Mover la foto", moverAyuda: "Arrastra la foto en la tarjeta para acomodarla." },
    paises: { elige: "Elige un país", ciudadDe: "Ciudad de {A}", juntar: "Juntar los países que tienen la misma hora", tope: "Van {N} países, que es el máximo.", buena: "Buscar una hora buena", desde: "Despiertos desde", hasta: "Hasta", todos: "A estas horas, todos están despiertos. Toca una para ponerla.", casi: "Ninguna hora les sirve a todos. Estas dejan a menos países por fuera:", fuera: "{H}, sin {A}", faltan: "Escribe la fecha y agrega al menos un país." },
    aviso: {
      clase: "Qué clase de aviso", clases: { nuevo: "Aviso nuevo", cambio: "Algo cambió" }, sinFin: "Hasta nuevo aviso", vigencia: "Cuándo aplica", situacion: "Qué pasó", situaciones: { cambio: "Cambió algo", cancelado: "Se canceló", aplazado: "Se aplazó" },
      cosa: "Qué cambió", cosas: { fecha: "La fecha", hora: "La hora", lugar: "El lugar", precio: "El precio", otro: "Otra cosa" }, antes: "Antes", ahora: "Ahora", nombre: "Qué es", igual: "Agregar «Lo demás sigue igual»", otroCambio: "Agregar otro cambio", estimado: "Cambio {N}",
    },
    partido: {
      pieza: "Qué tarjeta", piezas: { previa: "Previa", alineacion: "Alineación", resultado: "Resultado" }, conEscudos: "Escudos", ponerEscudo: "Escudo de {A}", escudoAyuda: "Son los tuyos, desde tu dispositivo. No se guardan.", elEquipo: "De qué equipo", vista: "Cómo sale", vistas: { lista: "En lista", cancha: "En la cancha" },
      canchaAyuda: "Escríbelos en orden: primero el portero, después la defensa y así hasta adelante.", menores: "Si juegan menores de edad, basta con el nombre de pila o el número.", noCuadra: "La formación {F} pide {N} jugadores y escribiste {A}.", sinFormacion: "La cancha sirve para equipos de 5 a 11 jugadores. Escribiste {A}.", enLista: "Ponerla en lista",
      penales: "Hubo penales", guarda: "Los textos del partido quedan guardados en este navegador para que hagas el resultado después. Los escudos no.", trajo: "Trajimos los textos de tu último partido.", borrar: "Borrar lo guardado", borrado: "Borrado. Ya no queda nada guardado.",
    },
    salidas: {
      actividad: "Qué van a hacer", actividades: { correr: "Correr", caminar: "Caminar", bici: "Bici" }, unidad: "Unidad", unidades: { km: "Kilómetros", mi: "Millas" }, ritmoAyuda: { km: "En minutos por kilómetro, como 6:30.", mi: "En minutos por milla, como 9:30." }, velocidadAyuda: { km: "En kilómetros por hora, como 22.", mi: "En millas por hora, como 14." },
      manera: "Cómo salen", maneras: { juntos: "Que lleguen juntos", cada: "Cada tantos minutos" }, ancla: "Qué hora tienes", anclas: { llegada: "La de llegada", primero: "La del primero que sale" }, horas: { llegada: "Hora de llegada", primero: "Hora en que sale el primero" }, empieza: "Quién sale primero", empiezan: { lento: "El más lento", rapido: "El más rápido" },
      agregar: "Agregar otro grupo", duda: "¿Cuál es el ritmo del grupo {N}?", dudaMin: "{A} (minutos y segundos)", dudaDec: "{B} minutos, que son {A}", mismo: "Dos grupos con el mismo ritmo salen a la misma hora.",
    },
    /** Lo que sale dentro de la tarjeta. */
    palabras: {
      cuando: "Cuándo", donde: "Dónde", cuanto: "Cuánto", gratis: "Gratis", confirma: "Confirma con", confirmaSolo: "Confirma", hasta: "Hasta el {A}", hastaEl: "Hasta el {A}", hastaHora: "hasta {A}", nota: "Ten en cuenta", invita: "Invitación de {A}",
      medianoche: "medianoche del {A} al {B}", medianocheFin: "la medianoche del {A} al {B}", ceroHoras: "medianoche", mediodia: "mediodía", deA: "de {A} a {B}", finOtroDia: "{A} del {B}",
      horaEvento: "¿A qué hora es?", lugarCiudad: "{A} ({B})",
      aplica: "Aplica", desdeHasta: "Desde el {A} hasta el {B}", desde: "Desde el {A}", desdeNuevo: "Desde el {A}, hasta nuevo aviso", unDia: "El {A}", nuevoAviso: "Hasta nuevo aviso", avisa: "Avisa", pregunta: "Pregunta en", avisoDel: "Fecha del aviso", revisa: "Se revisa el",
      cambioDe: { fecha: "Cambio de fecha", hora: "Cambio de hora", lugar: "Cambio de lugar", precio: "Cambio de precio" }, cambios: "Hay cambios", cosa: { fecha: "Fecha", hora: "Hora", lugar: "Lugar", precio: "Precio" }, antes: "Antes", ahora: "Ahora", motivo: "Motivo", igual: "Lo demás sigue igual.", cancelado: "Se canceló", aplazado: "Se aplazó", yaNo: "Ya no se hace.", sinFecha: "Todavía no hay fecha nueva.",
      piezas: { previa: "Partido", alineacion: "Alineación", resultado: "Resultado" }, contra: "Contra {A}", vs: "vs", suplentes: "Suplentes", anoto: "Anotó por {A}", penales: "Penales",
      actividad: { correr: "Salida a correr", caminar: "Caminata", bici: "Salida en bici" }, salida: { correr: "Salida a correr: {A}", caminar: "Caminata: {A}", bici: "Salida en bici: {A}" }, distancia: { km: "{N} km", mi: "{N} mi" }, ritmo: { km: "{N} min/km", mi: "{N} min/mi" }, velocidad: { km: "{N} km/h", mi: "{N} mi/h" },
      encuentro: "Punto de encuentro", elGrupo: "Grupo", grupoN: "Grupo {N}", sale: "Sale", llega: "llegada aproximada {A}", anterior: "el día anterior", siguiente: "el día siguiente", diasAntes: "{N} días antes", diasDespues: "{N} días después", aprox: "Son horas aproximadas: no cuentan paradas, subidas ni semáforos.",
      ciudades: {
        nueva_york: "Nueva York", miami: "Miami", chicago: "Chicago", houston: "Houston", denver: "Denver", phoenix: "Phoenix", los_angeles: "Los Ángeles", anchorage: "Anchorage", honolulu: "Honolulu", ciudad_de_mexico: "Ciudad de México", guadalajara: "Guadalajara", monterrey: "Monterrey", cancun: "Cancún", chihuahua: "Chihuahua", ciudad_juarez: "Ciudad Juárez", hermosillo: "Hermosillo", mazatlan: "Mazatlán", tijuana: "Tijuana", matamoros: "Matamoros",
        madrid: "Madrid", canarias: "Canarias", santiago: "Santiago", punta_arenas: "Punta Arenas", isla_de_pascua: "Isla de Pascua", quito: "Quito", galapagos: "Galápagos", sao_paulo: "São Paulo", fortaleza: "Fortaleza", manaos: "Manaos", cuiaba: "Cuiabá", rio_branco: "Río Branco", noronha: "Fernando de Noronha",
        toronto: "Toronto", halifax: "Halifax", st_johns: "St. John’s", winnipeg: "Winnipeg", regina: "Regina", calgary: "Calgary", vancouver: "Vancouver", sidney: "Sídney", melbourne: "Melbourne", brisbane: "Brisbane", adelaida: "Adelaida", darwin: "Darwin", perth: "Perth", hobart: "Hobart",
        moscu: "Moscú", kaliningrado: "Kaliningrado", samara: "Samara", ekaterimburgo: "Ekaterimburgo", omsk: "Omsk", novosibirsk: "Novosibirsk", irkutsk: "Irkutsk", yakutsk: "Yakutsk", vladivostok: "Vladivostok", magadan: "Magadán", kamchatka: "Kamchatka", lisboa: "Lisboa", madeira: "Madeira", azores: "Azores", yakarta: "Yakarta", bali: "Bali", jayapura: "Jayapura", auckland: "Auckland", chatham: "Islas Chatham",
        ulan_bator: "Ulán Bator", hovd: "Hovd", kinsasa: "Kinsasa", lubumbashi: "Lubumbashi", port_moresby: "Port Moresby", bougainville: "Bougainville", nuuk: "Nuuk", qaanaaq: "Qaanaaq", danmarkshavn: "Danmarkshavn", tahiti: "Tahití", marquesas: "Islas Marquesas", gambier: "Islas Gambier", pohnpei: "Pohnpei", chuuk: "Chuuk", tarawa: "Tarawa", kiritimati: "Kiritimati",
      },
    },
    archivos: { invitacion: "invitacion", paises: "hora-por-pais", aviso: "aviso", previa: "partido-previa", alineacion: "partido-alineacion", resultado: "partido-resultado", salidas: "salidas-por-ritmo", historia: "historia", cuadrada: "cuadrada", hoja: "para-imprimir" },
    /** Para revisar: no frenan. */
    ojos: {
      ya_paso: "Esa fecha ya pasó. Si es así, sigue; si no, cámbiala.", sin_hora: "Te van a preguntar a qué hora es.", fin_sin_hora: "Falta la hora en que empieza. Sin esa, la de terminar no sale.", misma_hora: "Empieza y termina a la misma hora: lo escribimos como un día entero. Revísalo.", sin_cuanto: "Te van a preguntar cuánto cuesta. Si no cuesta nada, marca «Es gratis».", sin_confirmar: "Te van a preguntar cómo confirmar.", confirma_tarde: "La fecha para confirmar es después del evento. Revísala.",
      web: "En una imagen no se puede tocar un enlace. Manda también el texto: toca «Copiar el texto».", hora_doble: "Ese día atrasan el reloj en {A} y esa hora pasa dos veces. Usamos la primera.", hora_doble_alla: "Ese día atrasan el reloj y esa hora pasa dos veces en {A}. Avísales cuál es.", reglas_viejas: "Este dispositivo trae reglas de hora viejas para {A}, y esa hora puede estar mal. Actualízalo y vuelve.", muy_lejos: "Faltan más de seis meses y un país puede cambiar su horario. Vuelve a comprobarlo unos días antes.",
      sin_vigencia: "Pon desde cuándo o hasta cuándo aplica, para que se sepa si sigue vigente.", sin_revisar: "Pon cuándo se revisa, para que se sepa si sigue igual.", sin_antes: "Escribe cómo era antes: así se nota qué cambió.", igual_que_antes: "Lo de antes y lo de ahora dicen lo mismo.", sin_era: "Pon para qué fecha era, así nadie se queda con ella.", sin_fecha_aviso: "Pon la fecha del aviso: así se sabe cuál es el más nuevo.", revisa_antes: "La fecha para revisarlo es antes que la del aviso.",
      sin_fecha: "Te van a preguntar qué día es.", sin_cancha: "Te van a preguntar en qué cancha es.", sin_punto: "Te van a preguntar de dónde salen.", sale_antes: "Hay grupos que salen el día anterior. En la tarjeta está escrito.",
    },
    faltaCampo: "Falta: {A}.", acorta: "No cabe todo con una letra que se lea. Acorta «{A}» o elige otro tamaño.",
    /** Uno por cada código del motor, más `carga`, que pone la caja. */
    errores: {
      vacio: "Todavía no hay nada escrito. Llena el primer campo.", falta_dato: "Falta un dato.", carga: "Falta una parte de la herramienta: revisa tu conexión y toca otra vez.", no_se_pudo: "Algo salió mal. Toca otra vez; si sigue, recarga la página.",
      fecha_mala: "Esa fecha no está completa o no existe. Escógela en el calendario.", hora_no_existe: "Ese día adelantan el reloj en ese país y esa hora no existe. Escoge una hora antes o después.", fechas_cruzadas: "El aviso termina antes de empezar. Revisa las fechas y las horas.",
      ritmo_malo: "Ese ritmo no se entiende. Mira el ejemplo debajo del campo.", ritmo_dudoso: "Ese ritmo se puede leer de dos formas. Elige cuál es.", distancia_mala: "Esa distancia no se entiende. Escríbela solo con números, como 10 o 7,5.", minutos_malos: "Escribe los minutos entre salidas: de 1 a 120.", marcador_malo: "Ese marcador no se entiende. Usa solo números; en los penales alguien tiene que ganar.", formacion_mala: "Esa formación no cuadra con los jugadores que escribiste. Elige otra o ponla en lista.",
      texto_largo: "No cabe todo con una letra que se lea. Acorta un texto o elige otro tamaño.", danado: "Esa foto está dañada o no está completa. Elige otra.", imagen_grande: "Esa foto es demasiado grande para este dispositivo. Elige una más chica.", avif_no_compatible: "Este navegador no abre fotos AVIF. Elige una en JPG o PNG.", no_compatible: "Ese archivo no es una foto que se pueda abrir. Elige una en JPG o PNG.",
    },
  },
};
export type Caja = (typeof TEXTOS)["caja"];
export type Palabras = Caja["palabras"];

export const TEXTOS_EN: typeof TEXTOS = {
  seguridad: {
    modo: "local", dispositivo: "Nothing leaves your device.", celular: "Nothing leaves your phone.", computador: "Nothing leaves your computer.", sinRed: "Works offline, too.",
    panel: [
      ["It all happens in your browser.", " Your card is made right here. What you type is never sent to a server, ours or anyone else's."],
      ["See for yourself:", " with this page open, turn on airplane mode and make a card. It still works, because nothing goes online."],
    ],
    nota: "We measure how the page is used, without cookies and without storing your IP. Never what you type.",
  },
  funciones: ["Free and unlimited", "No sign-up, no ads, no watermark", "Kop Security: what you type stays on your device"],
  ogPie: "Kop Security · Free and unlimited",
  compartir: { pildora: "Share it with an organizer", grande: "Send it to an organizer" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Get started", micro: "Free and unlimited, no watermark", arrastra: "Fill in the details and watch it take shape",
    listo: ["Your card is ready", "Your N cards are ready"],
    verificado: "Verified by Kop", guardado: { compartido: "Done", descargado: "Downloaded", descargados: "Downloaded", fallo: "Couldn't save it" },
    titulos: { invitacion: "What are you inviting people to?", paises: "When is your event?", aviso: "What do you need to announce?", partido: "Who's playing?", salidas: "What's the plan?" },
    asiQueda: "Preview", ejemplo: "This is just an example. Start typing to replace it.", haciendo: "Making and checking your card…", opcional: "{A} (optional)", quitar: "Remove {A}", agregar: "Add",
    guardarImagen: "Save image", descargarImagen: "Download image", guardarPdf: "Save printable PDF", descargarPdf: "Download printable PDF", guardarTodas: "Save the {N} finished cards",
    copiar: "Copy as text", copiado: "Copied", noCopio: "Your browser blocked copying. Press and hold the text to copy it.", verTexto: "See the text version", nuevo: "Start over",
    estilo: {
      tamano: "Size", tamanos: { historia: "Story", cuadrada: "Square", hoja: "Printable" }, hoja: "Paper", hojas: { carta: "Letter", a4: "A4" }, diseno: "Style", disenos: { claro: "Light", oscuro: "Dark", color: "Color" },
      color: "Main color", otro: "Another color", escribe: "Type a color, like #7C3AED", colores: { violeta: "Purple", azul: "Blue", verde: "Green", rojo: "Red", naranja: "Orange", negro: "Black" }, reloj: "Time format",
      tintaNota: "The light style uses less ink.",
    },
    campos: {
      que: "What's the occasion", quien: "Hosted by", fecha: "Date", hora: "Time", fin: "Ends at", lugar: "Place", direccion: "Address", cuanto: "Cost", confirmaA: "RSVP to", confirmaEn: "Phone or email", confirmaHasta: "RSVP by", nota: "What to bring or wear", foto: "Photo",
      evento: "Event name", origen: "Host's country", ciudad: "City", destinos: "Where your audience is",
      titulo: "Headline", tituloCambio: "Which event or notice changed", texto: "What's happening", desde: "From", desdeHora: "Start time", hasta: "Until", hastaHora: "End time", avisa: "From whom", pregunta: "Questions? Contact", fechaAviso: "Date of this notice", revisa: "Next update on", era: "Original date", motivo: "Reason", cambio: "What changed",
      a: "First team", b: "Second team", competencia: "League or tournament", cancha: "Field", escudo: "{A} crest", jugadores: "Players, one per line", suplentes: "Subs, one per line", formacion: "Formation", golesA: "{A} score", golesB: "{A} score", anotoA: "{A} scorers", anotoB: "{A} scorers", penalesA: "{A} penalties", penalesB: "{A} penalties",
      distancia: "Distance", punto: "Meeting point", grupos: "Groups", nombreGrupo: "Group {N} name", ritmo: "Group {N} pace", velocidad: "Group {N} speed", cada: "Minutes between groups",
    },
    ejemplos: {
      que: "Sophie's birthday party", quien: "Anna and Luke", lugar: "Maple Hall", direccion: "210 Oak Street, 2nd floor", cuanto: "$15 per person", confirmaA: "Anna", confirmaEn: "305 555 0123", nota: "Bring a dish to share",
      evento: "Live cooking class", titulo: "Closed for inventory", texto: "We won't be open. Orders will go out when we're back.", avisa: "Corner Bakery", pregunta: "305 555 0123", tituloCambio: "Neighborhood yard sale", motivo: "Rain in the forecast", antesLugar: "Central Park", ahoraLugar: "Community hall", antesPrecio: "$10", ahoraPrecio: "$12", antesOtro: "Entrance on 5th Street", ahoraOtro: "Entrance on 8th Street", nombreOtro: "Entrance",
      a: "Hawks", b: "Tigers", competencia: "Sunday League, week 5", cancha: "Hillside Field", jugadores: "1 Anna\n4 Lucy\n10 Sarah", suplentes: "12 Eve", anoto: "Sarah (2), Lucy", distancia: "10", punto: "Park entrance", nombresGrupo: ["Easy", "Steady", "Fast"], ritmo: "6:30", velocidad: "22",
    },
    invitacion: { gratis: "It's free", confirmar: "How to RSVP", foto: "Add a photo", otraFoto: "Change photo", sinFoto: "Remove photo", moverFoto: "Move the photo", moverAyuda: "Drag the photo on the card to reposition it." },
    paises: { elige: "Choose a country", ciudadDe: "City in {A}", juntar: "Combine countries that share the same time", tope: "You've added {N} countries, the maximum.", buena: "Find a good time", desde: "Awake from", hasta: "To", todos: "Everyone is awake at these times. Tap one to use it.", casi: "No time works for everyone. These leave out the fewest countries:", fuera: "{H}, except {A}", faltan: "Enter the date and add at least one country." },
    aviso: {
      clase: "Kind of notice", clases: { nuevo: "New notice", cambio: "Something changed" }, sinFin: "Until further notice", vigencia: "When it applies", situacion: "What happened", situaciones: { cambio: "It changed", cancelado: "Canceled", aplazado: "Postponed" },
      cosa: "What changed", cosas: { fecha: "Date", hora: "Time", lugar: "Place", precio: "Price", otro: "Something else" }, antes: "Before", ahora: "Now", nombre: "What is it", igual: "Add “Everything else stays the same”", otroCambio: "Add another change", estimado: "Change {N}",
    },
    partido: {
      pieza: "Which card", piezas: { previa: "Match day", alineacion: "Lineup", resultado: "Final score" }, conEscudos: "Crests", ponerEscudo: "{A} crest", escudoAyuda: "Use your own, from your device. They aren't saved.", elEquipo: "Whose lineup", vista: "Show it as", vistas: { lista: "A list", cancha: "On the field" },
      canchaAyuda: "List them in order: goalkeeper first, then defenders, and so on up front.", menores: "If the players are minors, a first name or just a number is enough.", noCuadra: "A {F} needs {N} players and you listed {A}.", sinFormacion: "The field view works for teams of 5 to 11 players. You listed {A}.", enLista: "Use a list instead",
      penales: "It went to penalties", guarda: "The match details are saved in this browser so you can make the final score later. Crests aren't.", trajo: "We brought back the details of your last match.", borrar: "Delete saved details", borrado: "Deleted. Nothing is saved anymore.",
    },
    salidas: {
      actividad: "Activity", actividades: { correr: "Running", caminar: "Walking", bici: "Cycling" }, unidad: "Units", unidades: { km: "Kilometers", mi: "Miles" }, ritmoAyuda: { km: "Minutes per kilometer, like 6:30.", mi: "Minutes per mile, like 9:30." }, velocidadAyuda: { km: "Kilometers per hour, like 22.", mi: "Miles per hour, like 14." },
      manera: "How groups start", maneras: { juntos: "Finish together", cada: "Every few minutes" }, ancla: "Which time do you have", anclas: { llegada: "Finish time", primero: "First group's start" }, horas: { llegada: "Finish time", primero: "First group starts at" }, empieza: "Who goes first", empiezan: { lento: "Slowest group", rapido: "Fastest group" },
      agregar: "Add another group", duda: "What's the pace for group {N}?", dudaMin: "{A} (minutes and seconds)", dudaDec: "{B} minutes, which is {A}", mismo: "Groups with the same pace start at the same time.",
    },
    palabras: {
      cuando: "When", donde: "Where", cuanto: "Cost", gratis: "Free", confirma: "RSVP", confirmaSolo: "RSVP", hasta: "By {A}", hastaEl: "Until {A}", hastaHora: "until {A}", nota: "Good to know", invita: "Hosted by {A}",
      medianoche: "midnight between {A} and {B}", medianocheFin: "midnight between {A} and {B}", ceroHoras: "midnight", mediodia: "noon", deA: "{A} to {B}", finOtroDia: "{A} {B}",
      horaEvento: "What time is it?", lugarCiudad: "{A} ({B})",
      aplica: "Applies", desdeHasta: "From {A} to {B}", desde: "From {A}", desdeNuevo: "From {A}, until further notice", unDia: "{A}", nuevoAviso: "Until further notice", avisa: "From", pregunta: "Questions", avisoDel: "Notice date", revisa: "Next update",
      cambioDe: { fecha: "Date change", hora: "Time change", lugar: "Location change", precio: "Price change" }, cambios: "Changes", cosa: { fecha: "Date", hora: "Time", lugar: "Place", precio: "Price" }, antes: "Before", ahora: "Now", motivo: "Reason", igual: "Everything else stays the same.", cancelado: "Canceled", aplazado: "Postponed", yaNo: "It's no longer happening.", sinFecha: "There's no new date yet.",
      piezas: { previa: "Match day", alineacion: "Lineup", resultado: "Final score" }, contra: "vs {A}", vs: "vs", suplentes: "Subs", anoto: "{A} scorers", penales: "Penalties",
      actividad: { correr: "Group run", caminar: "Group walk", bici: "Group ride" }, salida: { correr: "Group run: {A}", caminar: "Group walk: {A}", bici: "Group ride: {A}" }, distancia: { km: "{N} km", mi: "{N} mi" }, ritmo: { km: "{N} min/km", mi: "{N} min/mi" }, velocidad: { km: "{N} km/h", mi: "{N} mph" },
      encuentro: "Meeting point", elGrupo: "Group", grupoN: "Group {N}", sale: "Starts", llega: "finishes around {A}", anterior: "the day before", siguiente: "the next day", diasAntes: "{N} days before", diasDespues: "{N} days later", aprox: "Times are approximate: they don't include stops, hills or traffic lights.",
      ciudades: {
        nueva_york: "New York", miami: "Miami", chicago: "Chicago", houston: "Houston", denver: "Denver", phoenix: "Phoenix", los_angeles: "Los Angeles", anchorage: "Anchorage", honolulu: "Honolulu", ciudad_de_mexico: "Mexico City", guadalajara: "Guadalajara", monterrey: "Monterrey", cancun: "Cancún", chihuahua: "Chihuahua", ciudad_juarez: "Ciudad Juárez", hermosillo: "Hermosillo", mazatlan: "Mazatlán", tijuana: "Tijuana", matamoros: "Matamoros",
        madrid: "Madrid", canarias: "Canary Islands", santiago: "Santiago", punta_arenas: "Punta Arenas", isla_de_pascua: "Easter Island", quito: "Quito", galapagos: "Galápagos", sao_paulo: "São Paulo", fortaleza: "Fortaleza", manaos: "Manaus", cuiaba: "Cuiabá", rio_branco: "Rio Branco", noronha: "Fernando de Noronha",
        toronto: "Toronto", halifax: "Halifax", st_johns: "St. John’s", winnipeg: "Winnipeg", regina: "Regina", calgary: "Calgary", vancouver: "Vancouver", sidney: "Sydney", melbourne: "Melbourne", brisbane: "Brisbane", adelaida: "Adelaide", darwin: "Darwin", perth: "Perth", hobart: "Hobart",
        moscu: "Moscow", kaliningrado: "Kaliningrad", samara: "Samara", ekaterimburgo: "Yekaterinburg", omsk: "Omsk", novosibirsk: "Novosibirsk", irkutsk: "Irkutsk", yakutsk: "Yakutsk", vladivostok: "Vladivostok", magadan: "Magadan", kamchatka: "Kamchatka", lisboa: "Lisbon", madeira: "Madeira", azores: "Azores", yakarta: "Jakarta", bali: "Bali", jayapura: "Jayapura", auckland: "Auckland", chatham: "Chatham Islands",
        ulan_bator: "Ulaanbaatar", hovd: "Hovd", kinsasa: "Kinshasa", lubumbashi: "Lubumbashi", port_moresby: "Port Moresby", bougainville: "Bougainville", nuuk: "Nuuk", qaanaaq: "Qaanaaq", danmarkshavn: "Danmarkshavn", tahiti: "Tahiti", marquesas: "Marquesas Islands", gambier: "Gambier Islands", pohnpei: "Pohnpei", chuuk: "Chuuk", tarawa: "Tarawa", kiritimati: "Kiritimati",
      },
    },
    archivos: { invitacion: "invitation", paises: "event-times", aviso: "notice", previa: "match-day", alineacion: "lineup", resultado: "final-score", salidas: "group-start-times", historia: "story", cuadrada: "square", hoja: "printable" },
    ojos: {
      ya_paso: "That date has already passed. If that's right, carry on; if not, change it.", sin_hora: "People will ask what time it is.", fin_sin_hora: "Add a start time, or the end time won't show.", misma_hora: "It starts and ends at the same time, so we wrote it as a full day. Double-check it.", sin_cuanto: "People will ask how much it costs. If it's free, check “It's free”.", sin_confirmar: "People will ask how to RSVP.", confirma_tarde: "The RSVP date is after the event. Double-check it.",
      web: "Links in an image can't be tapped. Send the text too: use “Copy as text”.", hora_doble: "Clocks go back in {A} that day, so that time happens twice. We used the first one.", hora_doble_alla: "Clocks go back that day, so that time happens twice in {A}. Tell people which one.", reglas_viejas: "This device has outdated time rules for {A}, so that time may be wrong. Update it and come back.", muy_lejos: "It's more than six months away, and countries sometimes change their clocks. Check again a few days before.",
      sin_vigencia: "Add when it starts or ends, so people know if it still applies.", sin_revisar: "Add when you'll update it, so people know if it still applies.", sin_antes: "Add how it was before, so the change stands out.", igual_que_antes: "Before and now say the same thing.", sin_era: "Add the original date, so nobody holds on to it.", sin_fecha_aviso: "Add the notice date, so people know which one is latest.", revisa_antes: "The next update is earlier than the notice date.",
      sin_fecha: "People will ask what day it is.", sin_cancha: "People will ask where it's played.", sin_punto: "People will ask where to meet.", sale_antes: "Some groups start the day before. The card says so.",
    },
    faltaCampo: "Missing: {A}.", acorta: "It doesn't all fit at a readable size. Shorten “{A}” or pick another size.",
    errores: {
      vacio: "Nothing here yet. Fill in the first field.", falta_dato: "Something's missing.", carga: "Part of the tool didn't load: check your connection and tap again.", no_se_pudo: "Something went wrong. Tap again; if it keeps happening, reload the page.",
      fecha_mala: "That date is incomplete or doesn't exist. Pick it from the calendar.", hora_no_existe: "Clocks go forward in that country that day, so that time doesn't exist. Pick an earlier or later one.", fechas_cruzadas: "The notice ends before it starts. Check the dates and times.",
      ritmo_malo: "We can't read that pace. See the example under the field.", ritmo_dudoso: "That pace can be read two ways. Choose the right one.", distancia_mala: "We can't read that distance. Use numbers only, like 10 or 7.5.", minutos_malos: "Enter the minutes between groups, from 1 to 120.", marcador_malo: "We can't read that score. Use numbers only, and a penalty shootout needs a winner.", formacion_mala: "That formation doesn't match the players you listed. Pick another or use a list.",
      texto_largo: "It doesn't all fit at a readable size. Shorten some text or pick another size.", danado: "That photo is damaged or incomplete. Choose another one.", imagen_grande: "That photo is too large for this device. Choose a smaller one.", avif_no_compatible: "This browser can't open AVIF photos. Choose a JPG or PNG.", no_compatible: "That file isn't a photo we can open. Choose a JPG or PNG.",
    },
  },
};
