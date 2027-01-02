// contenido/motores/cuentas-de-atencion/textos.ts — Los textos de la caja de «cuentas-de-atencion», en español y en inglés, escritos a mano y con las
// mismas claves. Lo propio de cada página está en contenido/herramientas/<id>/textos.yaml y textos.en.yaml. Las parejas son [uno, varios]; {N},
// {A}, {B}… ya llegan escritos como van («1,5», «18 horas»).

import { seguridadLocal } from "../../../src/app/(landing)/_kop/comunes";

export const TEXTOS = {
  seguridad: seguridadLocal("Tus números se calculan", "cambia un número", "Nunca tus números."),
  funciones: ["Gratis e ilimitado", "Sin cuenta ni anuncios", "Kop Security: tus números no salen del dispositivo"],
  ogPie: "Kop Security · Gratis e ilimitado",
  compartir: { pildora: "Compártela con alguien", grande: "Pásasela a alguien que la necesite" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Hacer la cuenta", micro: "Gratis e ilimitado",
    ejemplo: "Ejemplo", ejemploNota: "Cambia estos números por los tuyos.", enBlanco: "Empezar en blanco", sigue: "Todavía son del ejemplo: {DATOS}.", ejemploCopiar: "Estos números son de ejemplo. Cambia al menos uno por el tuyo y lo copias.",
    laCuenta: "Cómo sale", copiar: "Copiar el resultado", copiarEsto: "Copiar esto", copiado: "Copiado", noCopio: "El navegador no dejó copiar. Selecciona el resultado y cópialo a mano.",
    noGuarda: "No guardamos lo que escribes: al cerrar la página se borra.", borrar: "Borrar todo", quitar: "Quitar: {A}",
    faltan: "Falta: {DATOS}",
    males: { falta: "falta este dato.", no_numero: "escribe solo el número.", entero: "escribe un número entero, sin decimales.", menor: "escribe {N} o más.", mayor: "el máximo es {N}.", cero: "tiene que ser más de 0." },
    unidades: { segundos: ["1 segundo", "{N} segundos"], minutos: ["1 minuto", "{N} minutos"], horas: ["1 hora", "{N} horas"] },
    copia: { linea: "{A}: {B}", cuenta: "La cuenta:", datos: "Con estos datos:", ejemplo: "Del ejemplo, sin cambiar: {DATOS}" },

    personas: {
      chats: "Chats que llegan en un día movido", minutos: "Minutos que le dedicas a cada chat", minutosAyuda: "Suma solo los ratos en que lees y escribes, no la espera. Si atiendes varios a la vez, ya queda contado.", horas: "Horas al día que atienden",
      cambiar: "Cambiar", utilesVan: "Contamos {N} minutos de cada hora respondiendo.", utiles: "Minutos de cada hora que sí pasan respondiendo", utilesAyuda: "Empieza en 50: el resto se va en pausas y en otras cosas.",
      necesitas: ["Necesitas {N} persona", "Necesitas {N} personas"], llena: "Qué tan ocupada queda", llenas: "Qué tan ocupadas quedan", delTiempo: "{N} de su tiempo para responder",
      con: ["Con {N} persona", "Con {N} personas"], alcanza: ["respondes {A} de {B}; {N} queda para mañana", "respondes {A} de {B}; {N} quedan para mañana"], casiLlenas: ["Casi no queda tiempo libre: si varios chats llegan juntos o al final del día, algunos quedan para mañana. Con {N} persona hay margen.", "Casi no queda tiempo libre: si varios chats llegan juntos o al final del día, algunos quedan para mañana. Con {N} personas hay margen."], caben: "Alcanza hasta para", cabenChats: ["{N} chat al día", "{N} chats al día"],
      cuentaTrabajo: "{A} × {B} min = {C} min de trabajo", cuentaUna: "Una persona: {A} h × {B} min = {C} min al día", cuentaFinal: "{A} ÷ {B} = {C}, o sea {D}", enPersonas: ["{N} persona", "{N} personas"],
      nota: "Son personas a la vez, no contratos: no cuenta días libres ni vacaciones. Y es el trabajo de todo el día: no promete contestar en cierto número de segundos.",
      mas: "¿Qué más quieres saber?", masAyuda: "Usan los mismos minutos por chat y por hora de arriba.",
    },
    franjas: {
      tituloBoton: "Qué horas quedan sin nadie", ayuda: "Escribe cada parte del día: cuántos chats llegan y cuántas personas hay. Si no hay nadie, pon 0.",
      desde: "Desde", hasta: "Hasta", chats: "Chats que llegan", personas: "Personas que hay", otra: "Agregar otra franja", franja: "Franja {N}", rango: "{A} a {B}",
      iguales: "{A}: las dos horas son iguales. Cámbiale una.", cruzan: "Estas franjas se cruzan: {DATOS}. Corrige las horas y sale la cuenta.",
      sinNadie: ["Hay {N} franja con chats y sin nadie", "Hay {N} franjas con chats y sin nadie"], esperando: ["Al final del día queda {N} chat esperando", "Al final del día quedan {N} chats esperando"], atrasa: "Hay horas en que se acumulan, pero el día cierra sin pendientes", bien: "Alcanzan en todas las franjas", alFinal: "Al final del día", quedan: ["queda {N} chat esperando", "quedan {N} chats esperando"],
      llegan: ["Llega {N} chat.", "Llegan {N} chats."], pide: ["Para esos hace falta {N} persona; hay {A}.", "Para esos hacen falta {N} personas; hay {A}."], cola: ["Al terminar queda {N} esperando.", "Al terminar quedan {N} esperando."], nada: "No queda nadie esperando.", solos: "Llegan chats y no hay nadie.",
      cuentaHora: "Una persona en una hora: {A} min ÷ {B} min por chat = {C}", cuentaPasa: "Lo que no se alcanza pasa a la franja siguiente. El tiempo que sobra, no.", hueco: "De {A} a {B} no hay ninguna franja: esas horas quedan fuera de la cuenta.", dato: "{A}, {B}",
    },
    alDia: {
      tituloBoton: "Cuánto tardo en ponerme al día", pendientes: "Chats sin responder", nuevos: "Chats nuevos por hora", personas: "Personas que responden",
      tardas: "Te pones al día en {N}", nunca: "Así no te alcanzas a poner al día", ya: "Ya estás al día", yaPero: "Hoy estás al día, pero llegan más chats de los que alcanzas a responder", hacenFalta: "Para lograrlo", alMenos: ["al menos {N} persona", "al menos {N} personas"],
      cuentaPendiente: "Pendientes: {A} × {B} min = {C} min", cuentaHora: "Cada hora responden {A} min y llegan {B} min de chats nuevos", cuentaFinal: "{A} ÷ ({B} − {C}) = {D}", cuentaNunca: "Lo que llega en una hora es igual o más de lo que alcanzan a responder", nota: "Son horas de atención seguidas. Si también llegan chats cuando nadie atiende, súmalos a los que están sin responder.",
    },
    turno: {
      tituloBoton: "Cuántas ventas aguanta el turno", personas: "Personas en el turno", compran: "De cada 10 chats, cuántos compran", extra: "Minutos extra por cada venta", extraAyuda: "Cobrar, anotar, empacar.",
      caben: "Caben {A} y {B}", chats: ["{N} chat", "{N} chats"], ventas: ["{N} venta", "{N} ventas"], cuentaChat: "Cada chat pide {A} min + {B} de cada 10 × {C} min = {D} min", cuentaTiempo: "{A} × {B} h × {C} min = {D} min", cuentaFinal: "{A} ÷ {B} = {C}; de esos, {D} de cada 10 compran", nota: "Las horas del turno son las de arriba.",
    },
    reparto: {
      tituloBoton: "Repartir el trabajo", cuentas: "Cuentas o grupos de chats", nombre: "Nombre", chats: "Chats al día", personas: "Personas", horas: "Horas al día", otraCuenta: "Agregar otra cuenta", otraPersona: "Agregar otra persona", cuenta: "Cuenta {N}", persona: "Persona {N}", ejemploCuentas: ["Instagram", "WhatsApp", "Facebook"], ejemploPersonas: ["Ana", "Luis"],
      cabe: "Alcanzan a responder todo", noCabe: ["No cabe todo: falta {N} de trabajo", "No cabe todo: faltan {N} de trabajo"], toca: "Le toca: {A}.", nada: "No le toca ninguna cuenta.", usa: "Son {A} de {B} que alcanza a responder.", sobra: ["Le sobra {N}.", "Le sobran {N}."], justo: "No le sobra tiempo.", falta: ["No cabe {A}: falta {N}, cerca de {C}.", "No cabe {A}: faltan {N}, cerca de {C}."],
      cuentaUna: "Cada cuenta: sus chats × {A} min", cuentaTiempo: "Cada persona: sus horas × {A} min", cuentaComo: "De todas las formas de repartir, esta es la que menos deja por fuera y la más pareja. Una cuenta no se parte.", datoPersona: "{A} h",
    },
    publicar: {
      tituloBoton: "Cuánto ahorra publicar la respuesta", veces: "Veces al día que preguntan lo mismo", evita: "De cada 10, cuántas se evitarían", evitaAyuda: "Si la respuesta estuviera publicada. Empieza en 5: cámbialo por lo que creas.",
      menos: ["{N} chat menos al día", "{N} chats menos al día"], nada: "Así no te ahorras ningún chat", tiempoMenos: "Tiempo que te ahorras", alDia: "{N} al día", cuentaChats: "{A} × {B} de cada 10 = {C}", cuentaTiempo: "{A} × {B} min por chat = {C}", nota: "Es una suposición tuya, no un pronóstico.", muchas: "Son más que los chats que te llegan en un día. Revisa el dato.",
    },

    ventas: {
      escribieron: "Personas que te escribieron", escribieronAyuda: "Cuenta personas, no mensajes.", compraron: "Cuántas compraron", compraronAyuda: "Si alguien compró dos veces, cuenta una.", abiertas: "Siguen sin decidir", abiertasAyuda: "Las que todavía pueden comprar.",
      deCada: ["{N} de cada {B} chats termina en venta", "{N} de cada {B} chats terminan en venta"], ninguna: "Por ahora ningún chat terminó en venta", todas: "Todos los chats terminaron en venta", noSeSabe: "Todavía no se sabe: son muy pocos chats",
      minimo: "Si no compra nadie más", maximo: "Si compran todas las que faltan", real: "Tu número real puede estar", entre: "entre {A} y {B}", pocos: "Con tan pocos chats, tu número real puede estar entre {A} y {B}.",
      cuentaUna: "{A} ÷ {B} = {C}", cuentaMaxima: "Con las que faltan: ({A} + {B}) ÷ {C} = {D}", pasan: "Compraron {A}, pero solo escribieron {B}. Revisa uno de los dos.", pasanAbiertas: "{A} que compraron y {B} sin decidir son {C}, y solo escribieron {D}. Revisa esos datos.",
      nota: "¿Es bueno o malo? Depende de lo que vendes y de su precio: compáralo con tu mes anterior o con otra campaña tuya.", notaAbiertas: "Las que siguen sin decidir no están perdidas: escríbeles y vuelve a hacer la cuenta.",
      comparar: "Comparar campañas", unaSola: "Volver a una sola", campana: "Campaña {N}", nombre: "Nombre", otra: "Agregar otra campaña", ejemploCampanas: ["Anuncio del video", "Anuncio de la foto"],
      gana: "{A} vende más", noSabeCual: "Todavía no se sabe cuál vende más", ganaA: "{A} vende más que: {DATOS}.", resumen: "{A}: {B} de {C}.", margen: "Puede estar entre {A} y {B}.", hastaAbiertas: "Con las que faltan, hasta {A}.", dato: "escribieron {A}, compraron {B}, sin decidir {C}",
      cuentaComparar: "Cada una: compraron ÷ escribieron. Solo decimos que una vende más si la diferencia no cabe en el margen, aunque compren todas las que faltan en las demás.", notaComparar: "Que una venda más no prueba que sea por el anuncio: también cambian el público, el producto y los días.",
    },

    pico: {
      cada: "Cada número es de", dia: "Un día", semana: "Una semana", casillaDia: "Día {N}", casillaSemana: "Semana {N}", numeros: "Tus números", numerosAyuda: "Mensajes, ventas o visitas: lo que cuentes. Deja vacío lo que no sepas; un 0 sí cuenta.", otra: "Agregar más", pegar: "Pegar una lista", pegarAyuda: "Uno por renglón. Si dice «lunes 14», leemos el 14.", usar: "Usar esta lista",
      leidos: ["Leímos {N} número. Revísalo en la casilla.", "Leímos {N} números. Revísalos en las casillas."], saltados: ["Saltamos {N} renglón sin número.", "Saltamos {N} renglones sin número."], recortados: "Solo caben {N}: los demás quedaron fuera.", sinNumeros: "Ahí no hay ningún número. Pega uno por renglón.",
      toca: "Toca un número para sacarlo o devolverlo", sacar: "Sacar {A}: {B}", devolver: "Devolver {A}: {B}", tope: "No se puede sacar más: siempre quedan 3 números o más, y nunca se saca más de la mitad.", pocos: "Escribe al menos {N} números para saber qué es lo normal", muchos: "Sacaste demasiados. Devuelve alguno o agrega más números.", automatico: "Volver a sacar solo el más alto",
      hoyDia: "Hoy llegaron (opcional)", hoySemana: "Esta semana llegaron (opcional)", normalDia: "Lo normal es {N} al día", normalSemana: "Lo normal es {N} a la semana", noSeSale: "Tu número más alto no se sale tanto de los demás", quedate: "Quédate con el promedio completo: {N}. Sacar el más alto lo cambiaría sin una buena razón.",
      conTodo: "Promedio con todo", sinMas: "Promedio sin el más alto", movieron: "Los demás se movieron entre", rango: "{A} y {B}", deMas: "El pico trajo de más", hoy: "{N} de hoy", hoyS: "{N} de esta semana", dentro: "cabe en lo normal", encima: "por encima de lo normal", debajo: "por debajo de lo normal",
      cuentaSalen: "Sin contar {DATOS}", cuentaSuma: "{A} = {B}", cuentaSumaLarga: "Los otros {A} números suman {B}", cuentaDivide: "{A} ÷ {B} = {C}", cuentaTodo: "Con todo: {A} ÷ {B} = {C}", otroAlto: "{DATOS} también se sale de los demás. Si es del mismo pico, tócalo para sacarlo: así el promedio queda más cerca de lo normal.", empate: "Hay más de uno igual en lo más alto. Sacamos uno solo: si los otros también son raros, tócalos.",
      nota: "«Normal» es lo que pasó en esas fechas, no un pronóstico. Si hay días que siempre son más altos, como los sábados, no son un pico.", dato: "{A}: {B}",
    },

    guardada: {
      veces: "Veces a la semana que la escribes", escribir: "Lo que tardas en escribirla", minutos: "Minutos", segundos: "Segundos", usar: "Segundos en buscarla guardada y cambiarle el nombre", preparar: "Minutos en dejarla lista, una sola vez",
      medir: "Medir cuánto tardo", medirAyuda: "Escríbela aquí una vez, como siempre. Contamos de la primera a la última tecla; el texto no se guarda.", medirCampo: "Escribe tu respuesta", medirVan: "Van {N}", medirUsar: "Usar este tiempo", medirCerrar: "Cerrar", medirGolpe: "Entró un bloque de golpe: pegar, dictar o autocompletar no sirve para medir. Bórralo y escríbela a mano.", medirCorta: "Todavía es muy corta. Escríbela completa.", medirOtra: "Medir otra vez",
      ahorras: "Ahorras {N} a la semana", noConviene: "No te conviene guardarla", noRecupera: "En un año no recuperas lo que tomó prepararla", tarda: "Buscarla guardada te toma lo mismo o más que escribirla.",
      desde: "Conviene guardarla", desdeVez: "desde la {N}.ª vez", llegas: "Llegas a esas veces", enSemanas: ["en la primera semana", "en {N} semanas"], anio: "Ahorras en el primer año", faltaria: "Tendrías que usarla {A} veces, y en un año la escribes {B}.",
      cuentaCada: "Cada vez ahorras {A} − {B} = {C}", cuentaDesde: ["Prepararla: {A} ÷ {B} = {N} vez", "Prepararla: {A} ÷ {B} = {N} veces"], cuentaSemana: "{A} × {B} = {C} a la semana", cuentaAnio: "{A} × 52 semanas − {B} de prepararla = {C}", nota: "El año son 52 semanas, sin descontar vacaciones. Para que no suene a robot, el tiempo de usarla ya incluye cambiarle el nombre.", tiempoCero: "Escribe cuánto tardas en escribirla: más de 0 segundos.",
    },

    dudas: {
      antes: "Antes de aclarar", despues: "Después de aclarar", preguntas: "Preguntas que llegaron", personas: "Personas que la vieron", medida: "Usa en los dos lados la misma duda, los mismos días desde que publicaste y el mismo dato de personas: alcance con alcance, no con visualizaciones.", opcional: "Si todavía no tienes el después, déjalo vacío.",
      porMil: ["{N} pregunta por cada mil personas", "{N} preguntas por cada mil personas"], bajaron: "Las preguntas bajaron {N}", subieron: "Las preguntas subieron {N}", multiplico: "Las preguntas se multiplicaron por {N}", noSeSabe: "Todavía no se sabe si cambió", iguales: "Siguen igual: {N} por cada mil", antesMil: "Antes, por cada mil", despuesMil: "Después, por cada mil", sinCambio: "Si nada hubiera cambiado, habrían llegado", llegaron: ["{A}; llegó {N}", "{A}; llegaron {N}"],
      clara: "La diferencia es clara: es difícil que salga así por casualidad.", casualidad: "Una diferencia así puede ser casualidad. Espera a tener más preguntas y vuelve a hacer la cuenta.", sinAntes: "Antes no llegó ninguna pregunta: no hay de dónde sacar cuánto cambió.", ninguna: "No llegó ninguna pregunta en ninguno de los dos.", revisa: "{A}: hay más preguntas que personas. Revisa el dato; si está bien, déjalo así.",
      cuentaUna: "{A} ÷ {B} × 1.000 = {C}", cuentaLado: "{A}: {B}", cuentaHabrian: "Personas de ahora: {A} × {B} por cada mil = {C}", nota: "Que la diferencia sea clara no prueba que fue por aclararlo: también pudo cambiar el público.",
    },

    /** Uno por cada código del motor, más `carga`. */
    errores: { carga: "Falta una parte de la herramienta: revisa tu conexión y toca otra vez.", no_se_pudo: "Algo salió mal. Recarga la página y prueba otra vez." },
  },
};
export type Caja = (typeof TEXTOS)["caja"];

/** El inglés, escrito desde cómo se dice allá. Las mismas claves que TEXTOS. */
export const TEXTOS_EN: typeof TEXTOS = {
  seguridad: {
    modo: "local", dispositivo: "Nothing leaves your device.", celular: "Nothing leaves your phone.", computador: "Nothing leaves your computer.", sinRed: "Works offline, too.",
    panel: [
      ["It all happens in your browser.", " Your numbers are worked out right here. They're never sent to a server, ours or anyone else's."],
      ["See for yourself:", " with this page open, turn on airplane mode and change a number. It still works, because nothing goes online."],
    ],
    nota: "We measure how the page is used, without cookies and without storing your IP. Never your numbers.",
  },
  funciones: ["Free and unlimited", "No sign-up, no ads", "Kop Security: your numbers stay on your device"],
  ogPie: "Kop Security · Free and unlimited",
  compartir: { pildora: "Share it with someone", grande: "Send it to someone who needs it" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Run the numbers", micro: "Free and unlimited",
    ejemplo: "Example", ejemploNota: "Swap these numbers for your own.", enBlanco: "Start blank", sigue: "Still from the example: {DATOS}.", ejemploCopiar: "These are example numbers. Change at least one to yours, then copy.",
    laCuenta: "How it adds up", copiar: "Copy the result", copiarEsto: "Copy this part", copiado: "Copied", noCopio: "Your browser blocked copying. Select the result and copy it by hand.",
    noGuarda: "We don't save what you enter: it's gone when you close the page.", borrar: "Clear everything", quitar: "Remove: {A}",
    faltan: "Missing: {DATOS}",
    males: { falta: "this one is missing.", no_numero: "enter just the number.", entero: "enter a whole number, no decimals.", menor: "enter {N} or more.", mayor: "the maximum is {N}.", cero: "it has to be more than 0." },
    unidades: { segundos: ["1 second", "{N} seconds"], minutos: ["1 minute", "{N} minutes"], horas: ["1 hour", "{N} hours"] },
    copia: { linea: "{A}: {B}", cuenta: "The math:", datos: "Based on:", ejemplo: "Left as in the example: {DATOS}" },

    personas: {
      chats: "Chats on a busy day", minutos: "Minutes you spend on each chat", minutosAyuda: "Count only the time you spend reading and typing, not the waiting. If you handle several at once, that's already covered.", horas: "Hours you're open per day",
      cambiar: "Adjust", utilesVan: "We count {N} minutes of every hour as replying.", utiles: "Minutes of each hour actually spent replying", utilesAyuda: "Starts at 50: the rest goes to breaks and everything else.",
      necesitas: ["You need {N} person", "You need {N} people"], llena: "How busy they'd be", llenas: "How busy they'd be", delTiempo: "{N} of their reply time",
      con: ["With {N} person", "With {N} people"], alcanza: ["you answer {A} of {B}; {N} waits until tomorrow", "you answer {A} of {B}; {N} wait until tomorrow"], casiLlenas: ["There's almost no slack: if chats come in all at once or late in the day, some will wait until tomorrow. {N} person would give you room.", "There's almost no slack: if chats come in all at once or late in the day, some will wait until tomorrow. {N} people would give you room."], caben: "Enough for up to", cabenChats: ["{N} chat a day", "{N} chats a day"],
      cuentaTrabajo: "{A} × {B} min = {C} min of work", cuentaUna: "One person: {A} h × {B} min = {C} min a day", cuentaFinal: "{A} ÷ {B} = {C}, so {D}", enPersonas: ["{N} person", "{N} people"],
      nota: "That's people working at the same time, not hires: days off and vacations aren't included. And it covers the whole day's work: it doesn't promise replies within a set number of seconds.",
      mas: "What else do you want to know?", masAyuda: "These use the same minutes per chat and per hour as above.",
    },
    franjas: {
      tituloBoton: "Which hours have no one on", ayuda: "Enter each part of the day: how many chats come in and how many people are on. If no one is, enter 0.",
      desde: "From", hasta: "To", chats: "Chats coming in", personas: "People on", otra: "Add another time slot", franja: "Slot {N}", rango: "{A} to {B}",
      iguales: "{A}: both times are the same. Change one.", cruzan: "These slots overlap: {DATOS}. Fix the times to see the result.",
      sinNadie: ["{N} slot gets chats with no one on", "{N} slots get chats with no one on"], esperando: ["{N} chat is still waiting at the end of the day", "{N} chats are still waiting at the end of the day"], atrasa: "Chats pile up at times, but the day ends all caught up", bien: "You're covered in every slot", alFinal: "End of the day", quedan: ["{N} chat still waiting", "{N} chats still waiting"],
      llegan: ["{N} chat comes in.", "{N} chats come in."], pide: ["Those take {N} person; you have {A}.", "Those take {N} people; you have {A}."], cola: ["{N} still waiting at the end.", "{N} still waiting at the end."], nada: "No one left waiting.", solos: "Chats come in and no one is on.",
      cuentaHora: "One person in one hour: {A} min ÷ {B} min per chat = {C}", cuentaPasa: "Whatever isn't answered moves to the next slot. Spare time doesn't.", hueco: "There's no slot from {A} to {B}, so those hours aren't counted.", dato: "{A}, {B}",
    },
    alDia: {
      tituloBoton: "How long it takes to catch up", pendientes: "Unanswered chats", nuevos: "New chats per hour", personas: "People replying",
      tardas: "You'll be caught up in {N}", nunca: "At this rate, you won't catch up", ya: "You're all caught up", yaPero: "You're caught up today, but more chats come in than you can answer", hacenFalta: "To catch up", alMenos: ["at least {N} person", "at least {N} people"],
      cuentaPendiente: "Backlog: {A} × {B} min = {C} min", cuentaHora: "Each hour they get through {A} min of chats, and {B} min of new ones come in", cuentaFinal: "{A} ÷ ({B} − {C}) = {D}", cuentaNunca: "As much comes in every hour as they can answer, or more", nota: "That's hours of replying, back to back. If chats also come in while you're closed, add them to the unanswered ones.",
    },
    turno: {
      tituloBoton: "How many sales a shift can handle", personas: "People on the shift", compran: "Out of 10 chats, how many buy", extra: "Extra minutes per sale", extraAyuda: "Taking payment, writing it down, packing.",
      caben: "Room for {A} and {B}", chats: ["{N} chat", "{N} chats"], ventas: ["{N} sale", "{N} sales"], cuentaChat: "Each chat takes {A} min + {B} in 10 × {C} min = {D} min", cuentaTiempo: "{A} × {B} h × {C} min = {D} min", cuentaFinal: "{A} ÷ {B} = {C}; of those, {D} in 10 buy", nota: "The shift uses the hours you entered above.",
    },
    reparto: {
      tituloBoton: "Split up the work", cuentas: "Accounts or groups of chats", nombre: "Name", chats: "Chats per day", personas: "People", horas: "Hours per day", otraCuenta: "Add another account", otraPersona: "Add another person", cuenta: "Account {N}", persona: "Person {N}", ejemploCuentas: ["Instagram", "WhatsApp", "Facebook"], ejemploPersonas: ["Anna", "Luke"],
      cabe: "They can answer everything", noCabe: ["It doesn't all fit: {N} of work left over", "It doesn't all fit: {N} of work left over"], toca: "Gets: {A}.", nada: "No accounts to cover.", usa: "That's {A} out of the {B} they can spend replying.", sobra: ["{N} to spare.", "{N} to spare."], justo: "No time to spare.", falta: ["{A} won't fit: {N} short, about {C}.", "{A} won't fit: {N} short, about {C}."],
      cuentaUna: "Each account: its chats × {A} min", cuentaTiempo: "Each person: their hours × {A} min", cuentaComo: "Of every way to split it, this one leaves the least undone and is the most even. An account is never split.", datoPersona: "{A} h",
    },
    publicar: {
      tituloBoton: "What posting the answer would save", veces: "Times a day you get the same question", evita: "Out of 10, how many would go away", evitaAyuda: "If the answer were posted. Starts at 5: change it to your best guess.",
      menos: ["{N} fewer chat a day", "{N} fewer chats a day"], nada: "This wouldn't save you any chats", tiempoMenos: "Time you'd save", alDia: "{N} a day", cuentaChats: "{A} × {B} in 10 = {C}", cuentaTiempo: "{A} × {B} min per chat = {C}", nota: "That's your own guess, not a forecast.", muchas: "That's more than the chats you get in a day. Check the number.",
    },

    ventas: {
      escribieron: "People who messaged you", escribieronAyuda: "Count people, not messages.", compraron: "How many bought", compraronAyuda: "If someone bought twice, count them once.", abiertas: "Still deciding", abiertasAyuda: "The ones who might still buy.",
      deCada: ["{N} in {B} chats ends in a sale", "{N} in {B} chats end in a sale"], ninguna: "No chats have ended in a sale yet", todas: "Every chat ended in a sale", noSeSabe: "Too early to tell: that's very few chats",
      minimo: "If no one else buys", maximo: "If everyone still deciding buys", real: "Your real rate could be", entre: "between {A} and {B}", pocos: "With so few chats, your real rate could be anywhere between {A} and {B}.",
      cuentaUna: "{A} ÷ {B} = {C}", cuentaMaxima: "Counting the undecided: ({A} + {B}) ÷ {C} = {D}", pasan: "{A} bought, but only {B} messaged you. Check one of the two.", pasanAbiertas: "{A} who bought plus {B} still deciding is {C}, but only {D} messaged you. Check those numbers.",
      nota: "Is that good or bad? It depends on what you sell and what it costs: compare it with last month, or with another campaign of yours.", notaAbiertas: "The ones still deciding aren't lost: follow up with them, then run this again.",
      comparar: "Compare campaigns", unaSola: "Back to just one", campana: "Campaign {N}", nombre: "Name", otra: "Add another campaign", ejemploCampanas: ["Video ad", "Photo ad"],
      gana: "{A} sells more", noSabeCual: "Too early to tell which one sells more", ganaA: "{A} sells more than: {DATOS}.", resumen: "{A}: {B} of {C}.", margen: "Could be between {A} and {B}.", hastaAbiertas: "With the undecided, up to {A}.", dato: "{A} messaged, {B} bought, {C} still deciding",
      cuentaComparar: "For each one: bought ÷ messaged. We only say one sells more if the gap is bigger than the margin, even if everyone still deciding in the others ends up buying.", notaComparar: "Selling more doesn't prove it was the ad: the audience, the product and the dates change, too.",
    },

    pico: {
      cada: "Each number is for", dia: "One day", semana: "One week", casillaDia: "Day {N}", casillaSemana: "Week {N}", numeros: "Your numbers", numerosAyuda: "Messages, sales or visits: whatever you're counting. Leave blank what you don't know; a 0 does count.", otra: "Add more", pegar: "Paste a list", pegarAyuda: "One per line. If it says “Monday 14”, we read the 14.", usar: "Use this list",
      leidos: ["We read {N} number. Check it in the box.", "We read {N} numbers. Check them in the boxes."], saltados: ["We skipped {N} line with no number.", "We skipped {N} lines with no number."], recortados: "There's only room for {N}: the rest were left out.", sinNumeros: "There are no numbers in there. Paste one per line.",
      toca: "Tap a number to take it out or put it back", sacar: "Take out {A}: {B}", devolver: "Put back {A}: {B}", tope: "You can't take out any more: at least 3 numbers always stay, and never fewer than half.", pocos: "Enter at least {N} numbers to see what's normal", muchos: "You took out too many. Put one back or add more numbers.", automatico: "Go back to taking out only the highest",
      hoyDia: "Today you got (optional)", hoySemana: "This week you got (optional)", normalDia: "Your normal is {N} a day", normalSemana: "Your normal is {N} a week", noSeSale: "Your highest number isn't that far from the rest", quedate: "Stick with the full average: {N}. Taking out the highest would change it for no good reason.",
      conTodo: "Average with everything", sinMas: "Average without the highest", movieron: "The rest ranged between", rango: "{A} and {B}", deMas: "Extra from the spike", hoy: "Today's {N}", hoyS: "This week's {N}", dentro: "within your normal range", encima: "above your normal range", debajo: "below your normal range",
      cuentaSalen: "Leaving out {DATOS}", cuentaSuma: "{A} = {B}", cuentaSumaLarga: "The other {A} numbers add up to {B}", cuentaDivide: "{A} ÷ {B} = {C}", cuentaTodo: "With everything: {A} ÷ {B} = {C}", otroAlto: "{DATOS} also stands out from the rest. If it's part of the same spike, tap it to take it out: that brings the average closer to your normal.", empate: "More than one is tied for the highest. We took out just one: if the others are unusual too, tap them.",
      nota: "“Normal” is what happened on those dates, not a forecast. If some days are always higher, like Saturdays, they're not a spike.", dato: "{A}: {B}",
    },

    guardada: {
      veces: "Times a week you type it", escribir: "How long it takes to type", minutos: "Minutes", segundos: "Seconds", usar: "Seconds to find the saved one and change the name", preparar: "Minutes to set it up, just once",
      medir: "Time myself typing", medirAyuda: "Type it here once, the way you always do. We count from the first key to the last; the text isn't saved.", medirCampo: "Type your reply", medirVan: "{N} so far", medirUsar: "Use this time", medirCerrar: "Close", medirGolpe: "A whole chunk came in at once: pasting, dictating or autofill can't be timed. Delete it and type it out.", medirCorta: "That's still very short. Type the whole thing.", medirOtra: "Time it again",
      ahorras: "You save {N} a week", noConviene: "It's not worth saving", noRecupera: "A year isn't enough to earn back the setup time", tarda: "Finding the saved one takes you as long as typing it, or longer.",
      desde: "Worth saving", desdeVez: "from use number {N}", llegas: "You'll get there", enSemanas: ["in the first week", "in {N} weeks"], anio: "Saved in the first year", faltaria: "You'd need to use it {A} times, and you type it {B} times a year.",
      cuentaCada: "Each time you save {A} − {B} = {C}", cuentaDesde: ["Setup: {A} ÷ {B} = {N} use", "Setup: {A} ÷ {B} = {N} uses"], cuentaSemana: "{A} × {B} = {C} a week", cuentaAnio: "{A} × 52 weeks − {B} of setup = {C}", nota: "A year is 52 weeks, with no time off taken out. So it doesn't sound robotic, the time to use it already includes changing the name.", tiempoCero: "Enter how long it takes to type: more than 0 seconds.",
    },

    dudas: {
      antes: "Before you clarified it", despues: "After you clarified it", preguntas: "Questions you got", personas: "People who saw it", medida: "On both sides, use the same question, the same number of days since posting, and the same people count: reach with reach, not with views.", opcional: "No “after” yet? Leave it blank.",
      porMil: ["{N} question per thousand people", "{N} questions per thousand people"], bajaron: "Questions went down {N}", subieron: "Questions went up {N}", multiplico: "You're getting {N} times as many questions", noSeSabe: "Too early to tell if it changed", iguales: "No change: {N} per thousand", antesMil: "Before, per thousand", despuesMil: "After, per thousand", sinCambio: "If nothing had changed, you'd have gotten", llegaron: ["{A}; you got {N}", "{A}; you got {N}"],
      clara: "The difference is clear: it's unlikely to be just chance.", casualidad: "A difference like this could be chance. Wait until you have more questions, then run it again.", sinAntes: "There were no questions before, so there's nothing to measure the change against.", ninguna: "There were no questions on either side.", revisa: "{A}: there are more questions than people. Check the number; if it's right, leave it.",
      cuentaUna: "{A} ÷ {B} × 1,000 = {C}", cuentaLado: "{A}: {B}", cuentaHabrian: "People now: {A} × {B} per thousand = {C}", nota: "A clear difference doesn't prove the clarification did it: your audience could have changed, too.",
    },

    errores: { carga: "Part of the tool didn't load: check your connection and tap again.", no_se_pudo: "Something went wrong. Reload the page and try again." },
  },
};
