// contenido/motores/horas-trabajadas/textos.ts — Los textos de la caja de «horas-trabajadas», en español y en inglés, escritos a mano y con las
// mismas claves. Lo propio de cada página está en contenido/herramientas/<id>/textos.yaml y textos.en.yaml. Las parejas son [uno, varios].
// {DIA} y {DIAS} son nombres de días en minúscula («lunes, martes y jueves»), menos en resumen.dia, donde empiezan la línea.

import { seguridadLocal } from "../../../src/app/(landing)/_kop/comunes";

export const TEXTOS = {
  seguridad: seguridadLocal("Tus horas se suman", "escribe un turno", "Nunca tus horas."),
  funciones: ["Gratis e ilimitado", "Sin cuenta ni anuncios", "Kop Security: tus horas no salen del dispositivo"],
  ogPie: "Kop Security · Gratis e ilimitado",
  compartir: { pildora: "Compártela con alguien", grande: "Pásasela a alguien que la necesite" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Calcular mis horas", micro: "Gratis e ilimitado", sigue: "Aquí está guardada tu semana: al entrar sigues donde ibas.",
    pregunta: "¿A qué hora entraste y saliste?",
    entrada: "Entrada", salida: "Salida", descanso: "Descanso sin pagar", minutos: "min", turno: "Turno {N}",
    otroTurno: "Agregar otro turno", quitar: "Borrar el turno {N}: {DIA}", tope: "Van {N} turnos, que es el tope por día.",
    repetir: "Repetir en los días de abajo", repetirSeguro: "Ya hay algo escrito en estos días: {DIAS}. ¿Lo reemplazo?", repetirSi: "Sí, reemplazar", repetirNo: "No, dejarlo", repetido: "Copiado en: {DIAS}.",
    otroDia: "Sale al otro día", largo: "Son {HORAS} seguidas. ¿Confundiste a. m. con p. m.? Si está bien, déjalo así.",
    problemas: {
      falta_todo: "Faltan la entrada y la salida: el descanso solo no se resta.", falta_entrada: "Falta la entrada. Este turno todavía no suma.", falta_salida: "Falta la salida. Este turno todavía no suma.",
      entrada_a_medias: "La entrada está a medias: revisa la hora, los minutos y a. m. o p. m.", salida_a_medias: "La salida está a medias: revisa la hora, los minutos y a. m. o p. m.",
      hora_igual: "La entrada y la salida son iguales. Revísalas: este turno no suma.", descanso_malo: "Escribe el descanso en minutos, solo el número. Una hora es 60.", descanso_largo: "El descanso es igual o más largo que el turno. Revísalo: este turno no suma.",
    },
    pisaMismo: "Este turno se pisa con otro del mismo día.", pisaOtro: "Este turno se pisa con el que escribiste en otro día: {DIA}.",
    noche: "Separar las horas de la noche", nocheDesde: "La noche empieza", nocheHasta: "La noche termina", nocheAyuda: "Pon el horario de noche que usan en tu trabajo: cambia según el país.",
    nocheFalta: "Completa las dos horas y separo el día de la noche.", nocheIguales: "Las dos horas son iguales. Revísalas para separar la noche.",
    descansoEn: "¿El descanso fue de día o de noche?", deDia: "De día", deNoche: "De noche",
    noCabe: "En esa parte solo trabajaste {HORAS} y el descanso no cabe. Si fue mitad y mitad, escribe dos turnos, antes y después del descanso, con 0 minutos de descanso.",
    total: "Total de la semana", sinTotal: "Sin total", enDecimal: "= {N}", faltan: "Todavía no suma lo que falta en: {DIAS}.", sePisan: "Hay turnos que se pisan: {DIAS}. Corrígelos y sale el total.", sinSeparar: "Para separar la noche, falta decir de dónde sale el descanso: {DIAS}.",
    copiar: "Copiar resumen", copiado: "Copiado", noCopio: "El navegador no dejó copiar. Abre «Ver lo que se copia» y cópialo a mano.", ver: "Ver lo que se copia",
    guarda: "Lo que escribes queda guardado en este navegador, para llenar la semana día por día. Quien más lo use lo puede ver; «Empezar otra semana» lo borra.", noGuarda: "Este navegador no deja guardar lo que escribes: al cerrar la página se pierde.",
    verano: "Si esa noche cambió la hora de verano o de invierno, el turno puede tener una hora más o menos.",
    nueva: "Empezar otra semana", nuevaSeguro: "Se borran todos los turnos de esta semana. El horario de la noche se queda.", nuevaSi: "Sí, borrar", nuevaNo: "No, seguir",
    /** Las unidades y el texto que se copia. */
    resumen: {
      titulo: "Mis horas trabajadas", horasMinutos: "{A} h {B} min", soloHoras: "{A} h", soloMinutos: "{B} min", decimal: ["{N} hora", "{N} horas"], conDecimal: "{A} ({B})",
      turno: "{A} a {B}", otroDia: "(sale al otro día)", descanso: ", descanso {N} min", dia: "{DIA}: {TURNOS} = {HORAS}", partes: "De día: {A} · De noche: {B}", total: "Total: {A} ({B})", falta: "Falta completar: {DIAS}",
    },
    /** Uno por cada código del motor, más `carga`. */
    errores: {
      vacio: "Escribe a qué hora entraste y saliste, al menos un día.", falta_hora: "Falta una hora: completa la entrada y la salida de al menos un turno.",
      hora_igual: "La entrada y la salida son iguales. Revísalas.", descanso_malo: "Escribe el descanso en minutos, solo el número.", descanso_largo: "El descanso es igual o más largo que el turno. Revísalo.",
      se_pisan: "Corrige primero los turnos que se pisan.", carga: "Falta una parte de la herramienta: revisa tu conexión y toca otra vez.", no_se_pudo: "Algo salió mal. Recarga la página y prueba otra vez.",
    },
  },
};
export type Caja = (typeof TEXTOS)["caja"];

/** El inglés, escrito desde cómo se dice allá. Las mismas claves que TEXTOS. */
export const TEXTOS_EN: typeof TEXTOS = {
  seguridad: {
    modo: "local", dispositivo: "Nothing leaves your device.", celular: "Nothing leaves your phone.", computador: "Nothing leaves your computer.", sinRed: "Works offline, too.",
    panel: [
      ["It all happens in your browser.", " Your hours are added up right here. They're never sent to a server, ours or anyone else's."],
      ["See for yourself:", " with this page open, turn on airplane mode and enter a shift. It still works, because nothing goes online."],
    ],
    nota: "We measure how the page is used, without cookies and without storing your IP. Never your hours.",
  },
  funciones: ["Free and unlimited", "No sign-up, no ads", "Kop Security: your hours stay on your device"],
  ogPie: "Kop Security · Free and unlimited",
  compartir: { pildora: "Share it with someone", grande: "Send it to someone who needs it" },
  demo: { objeto: "hoja" as const, icono: "doc" as const },
  caja: {
    boton: "Add up my hours", micro: "Free and unlimited", sigue: "Your week is saved here: you'll pick up where you left off.",
    pregunta: "When did you start and finish?",
    entrada: "Start", salida: "End", descanso: "Unpaid break", minutos: "min", turno: "Shift {N}",
    otroTurno: "Add another shift", quitar: "Clear shift {N}: {DIA}", tope: "That's {N} shifts, the most you can add per day.",
    repetir: "Copy to the days below", repetirSeguro: "These days already have something: {DIAS}. Replace it?", repetirSi: "Yes, replace", repetirNo: "No, keep it", repetido: "Copied to: {DIAS}.",
    otroDia: "Ends the next day", largo: "That's {HORAS} straight. Did you mix up AM and PM? If it's right, leave it.",
    problemas: {
      falta_todo: "Start and end times missing: a break on its own isn't subtracted.", falta_entrada: "Start time missing. This shift doesn't count yet.", falta_salida: "End time missing. This shift doesn't count yet.",
      entrada_a_medias: "The start time isn't finished: check the hour, minutes, and AM or PM.", salida_a_medias: "The end time isn't finished: check the hour, minutes, and AM or PM.",
      hora_igual: "Start and end are the same. Check them: this shift doesn't count.", descanso_malo: "Enter the break in minutes, just the number. One hour is 60.", descanso_largo: "The break is as long as the shift, or longer. Check it: this shift doesn't count.",
    },
    pisaMismo: "This shift overlaps another one on the same day.", pisaOtro: "This shift overlaps one you entered on another day: {DIA}.",
    noche: "Split out night hours", nocheDesde: "Night starts", nocheHasta: "Night ends", nocheAyuda: "Use the night hours your job goes by. They vary from place to place.",
    nocheFalta: "Fill in both times to split day and night.", nocheIguales: "Both times are the same. Check them to split out night hours.",
    descansoEn: "Was the break during the day or at night?", deDia: "Day", deNoche: "Night",
    noCabe: "You only worked {HORAS} in that part, so the break doesn't fit. If it was half and half, enter two shifts, before and after the break, with a 0-minute break.",
    total: "Total for the week", sinTotal: "No total", enDecimal: "= {N}", faltan: "Not counted yet, something's missing: {DIAS}.", sePisan: "Some shifts overlap: {DIAS}. Fix them to get your total.", sinSeparar: "To split out night hours, say when the break was: {DIAS}.",
    copiar: "Copy summary", copiado: "Copied", noCopio: "Your browser blocked copying. Open “See what gets copied” and copy it by hand.", ver: "See what gets copied",
    guarda: "What you enter is saved in this browser, so you can fill in the week day by day. Anyone else who uses it can see it; “Start a new week” clears it.", noGuarda: "This browser won't save what you enter: it's gone when you close the page.",
    verano: "If the clocks changed that night, the shift may be an hour longer or shorter.",
    nueva: "Start a new week", nuevaSeguro: "This clears every shift in this week. Your night hours setting stays.", nuevaSi: "Yes, clear it", nuevaNo: "No, keep going",
    resumen: {
      titulo: "My hours worked", horasMinutos: "{A} h {B} min", soloHoras: "{A} h", soloMinutos: "{B} min", decimal: ["{N} hour", "{N} hours"], conDecimal: "{A} ({B})",
      turno: "{A} to {B}", otroDia: "(next day)", descanso: ", {N} min break", dia: "{DIA}: {TURNOS} = {HORAS}", partes: "Day: {A} · Night: {B}", total: "Total: {A} ({B})", falta: "Still missing: {DIAS}",
    },
    errores: {
      vacio: "Enter a start and end time for at least one day.", falta_hora: "A time is missing: enter the start and end of at least one shift.",
      hora_igual: "Start and end are the same. Check them.", descanso_malo: "Enter the break in minutes, just the number.", descanso_largo: "The break is as long as the shift, or longer. Check it.",
      se_pisan: "Fix the overlapping shifts first.", carga: "Part of the tool didn't load: check your connection and tap again.", no_se_pudo: "Something went wrong. Reload the page and try again.",
    },
  },
};
