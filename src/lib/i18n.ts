/**
 * Spanish and English for everything the dashboard says.
 *
 * Spanish is the product language: the clinic reads it, and it is what the
 * client signed off. English exists so a developer who does not read Spanish
 * can work on the thing, and nothing more. Spanish is the default, and
 * switching is per browser, so no clinic ever sees English unless somebody on
 * that machine asks for it.
 *
 * WHY NOT GOOGLE TRANSLATE
 * ------------------------
 * A translate widget sends the page's text to Google, and on these screens
 * that text sits next to patient names -- "Nadie registró si el paciente
 * asistió..." renders a line above "Brayan Camacho Gallego". Rule 7 forbids
 * real patient data leaving our boundary, and while the data is synthetic
 * today, the widget would still be in the code when real data arrives in M5.
 *
 * The Spanish here is also a closed set: our own labels, eight statuses and
 * seven escalation reasons. Translating a closed set in code costs one file and
 * sends nothing anywhere.
 *
 * WHAT IS NOT TRANSLATED
 * ----------------------
 * Two things, deliberately.
 *
 * Patient and doctor names, which are data, not copy.
 *
 * And the escalation sentences the API writes (`detail_es`), which carry a
 * date, a time and sometimes a value from the clinic's own file. Those are
 * composed in Python, server-side, and re-deriving them here would mean this
 * file quietly disagreeing with the backend the first time one is reworded. The
 * escalations page shows the reason code in the chosen language instead, which
 * is what the sentence is about.
 */

import { ADMIN_COPY } from "./copy/admin.ts";
import { AGENDA_COPY } from "./copy/agenda.ts";
import { MODULES_COPY } from "./copy/modules.ts";
import { PEOPLE_COPY } from "./copy/people.ts";
import { PUBLIC_COPY } from "./copy/public.ts";

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Spanish unless the browser has asked otherwise. */
export const DEFAULT_LOCALE: Locale = "es";

/** The cookie the switch sets. Read on the server, so the first render is right. */
export const LOCALE_COOKIE = "dashboard_locale";

export function isLocale(value: string | undefined): value is Locale {
  return value === "es" || value === "en";
}

/**
 * Every string, in both languages.
 *
 * Keyed by meaning rather than by its Spanish text, so rewording the Spanish
 * does not silently orphan the English.
 */
export const COPY = {
  ...PUBLIC_COPY,
  ...AGENDA_COPY,
  ...PEOPLE_COPY,
  ...ADMIN_COPY,
  ...MODULES_COPY,

  // -------------------------------------------------------------- navigation
  "nav.overview": ["Resumen", "Overview"],
  "nav.patients": ["Pacientes", "Patients"],
  "nav.doctors": ["Médicos", "Doctors"],
  "nav.appointments": ["Citas", "Appointments"],
  "nav.pending": ["Pendientes", "Pending"],

  // ----------------------------------------------------------------- overview
  "overview.subtitle": ["Resumen de la clínica", "Clinic overview"],
  "overview.syntheticTitle": ["Modo de datos sintéticos.", "Synthetic data mode."],
  "overview.noPhoneTitle": [
    "Falta el teléfono público de la clínica.",
    "The clinic's public phone is missing.",
  ],
  "overview.noPhoneBody": [
    "Sin él no se envía el primer mensaje ni los recordatorios a ningún paciente, porque todos lo incluyen.",
    "Without it no first message or reminder goes to any patient, because every one of them includes it.",
  ],
  "overview.syntheticBody": [
    "Ningún dato real de paciente puede entrar al sistema mientras esté activo.",
    "No real patient data can enter the system while this is on.",
  ],
  "overview.byStatus": ["Citas por estado", "Appointments by status"],
  "count.patients": ["Pacientes", "Patients"],
  "count.doctors": ["Médicos", "Doctors"],
  "count.appointments": ["Citas", "Appointments"],
  "count.availability_rules": ["Reglas de horario", "Availability rules"],
  "count.consents": ["Consentimientos", "Consents"],
  "count.locations": ["Sedes", "Sites"],

  // ----------------------------------------------------------------- patients
  "patients.title": ["Pacientes", "Patients"],
  "patients.empty": [
    "Todavía no hay pacientes. Importe un archivo para empezar.",
    "No patients yet. Import a file to begin.",
  ],
  "patients.col.patient": ["Paciente", "Patient"],
  "patients.col.document": ["Documento", "Document"],
  "patients.col.age": ["Edad", "Age"],
  "patients.col.mobile": ["Celular", "Mobile"],
  "patients.col.email": ["Correo", "Email"],
  "patients.col.eps": ["EPS", "Insurer (EPS)"],
  "patients.col.secondary": ["Contacto alterno", "Alternate contact"],
  "patients.search.document": ["Documento", "Document"],
  "patients.search.phone": ["Celular", "Mobile"],
  "patients.search.submit": ["Buscar", "Search"],
  "patients.search.clear": ["Limpiar", "Clear"],
  // Said on the screen, not left to be discovered: the match is exact because
  // names and identifiers are encrypted, and a receptionist who types half a
  // number and sees nobody would otherwise conclude the patient is missing.
  "patients.search.hint": [
    "El nombre puede ir incompleto y sin tildes. El documento y el celular se buscan completos: el documento sin espacios ni guiones.",
    "The name may be partial and without accents. Document and mobile are matched in full: the document without spaces or dashes.",
  ],
  "patients.noMatch": [
    "Ningún paciente coincide. Revise lo que escribió.",
    "No patient matches. Check what you typed.",
  ],
  "patients.minor": ["menor", "minor"],

  // ------------------------------------------------------------------ doctors
  "doctors.title": ["Médicos", "Doctors"],
  "doctors.empty": [
    "Todavía no hay médicos registrados.",
    "No doctors registered yet.",
  ],
  "doctors.col.doctor": ["Médico", "Doctor"],
  "doctors.col.phone": ["Celular", "Mobile"],
  "doctors.col.secondaryPhone": ["Teléfono 2", "Second phone"],
  "doctors.col.email": ["Correo", "Email"],
  "doctors.col.specialty": ["Especialidad", "Specialty"],
  "doctors.col.status": ["Estado", "Status"],
  "doctors.active": ["activo", "active"],
  "doctors.inactive": ["inactivo", "inactive"],

  // ------------------------------------------------------------- appointments
  // The live-update indicator. A receptionist who cannot tell whether the
  // screen is current will refresh it herself, and then the feature has not
  // helped -- so the state is shown rather than assumed.
  "live.live": ["En vivo", "Live"],
  "live.polling": ["Revisando cada 45 s", "Checking every 45s"],
  "live.updated": ["Actualizado", "Updated"],
  "appointments.title": ["Citas", "Appointments"],
  "appointments.col.when": ["Fecha de consulta", "Appointment date"],
  "appointments.col.patient": ["Paciente", "Patient"],
  "appointments.col.doctor": ["Médico", "Doctor"],
  "appointments.col.status": ["Estado", "Status"],
  "appointments.col.actions": ["Acciones", "Actions"],
  "appointments.new": ["Nueva cita", "New appointment"],
  "appointments.expires": ["vence", "expires"],
  "appointments.total": ["en total", "in total"],

  // -------------------------------------------------------------- the actions
  "action.cancel": ["Cancelar", "Cancel"],
  "action.confirm": ["Confirmar", "Confirm"],
  "action.reschedule": ["Reprogramar", "Reschedule"],
  "action.move": ["Mover", "Move"],
  "action.resolve": ["Marcar resuelto", "Mark resolved"],
  "action.book": ["Agendar", "Book"],
  "confirm.cancelAppointment": [
    "¿Cancelar la cita? El horario quedará libre.",
    "Cancel this appointment? The slot will be freed.",
  ],
  "confirm.resolve": [
    "¿Marcar este pendiente como resuelto?",
    "Mark this item as resolved?",
  ],

  // ------------------------------------------------------- the booking form
  "book.title": ["Nueva cita", "New appointment"],
  "book.subtitle": [
    "El horario se reserva al guardar; si otro paciente lo toma primero, se le avisa.",
    "The slot is taken on save; if another patient gets it first, you are told.",
  ],
  "book.patient": ["Paciente", "Patient"],
  "book.doctor": ["Médico", "Doctor"],
  "book.site": ["Sede", "Site"],
  "book.type": ["Tipo de cita", "Appointment type"],
  "book.date": ["Fecha", "Date"],
  "book.time": ["Hora", "Time"],
  "book.select": ["Seleccione…", "Select…"],
  "book.minutes": ["min", "min"],
  "book.timezoneNote": [
    "Las citas se guardan en la zona horaria de Colombia (UTC−5).",
    "Appointments are stored in Colombia's time zone (UTC−5).",
  ],
  "book.noSites": ["No hay sedes registradas.", "No sites registered."],
  "book.noTypes": [
    "No hay tipos de cita registrados.",
    "No appointment types registered.",
  ],

  "reschedule.title": ["Reprogramar la cita", "Reschedule the appointment"],
  "cancel.title": ["¿Cancelar la cita?", "Cancel the appointment?"],
  "cancel.confirm": ["Sí, cancelar", "Yes, cancel"],
  "common.keep": ["No, volver", "No, go back"],
  "confirmHold.confirm": ["Sí, confirmar", "Yes, confirm"],
  "resolve.title": ["¿Marcar como resuelto?", "Mark as resolved?"],
  "resolve.confirm": ["Sí, resuelto", "Yes, resolved"],

  // -------------------------------------------------------------- the queue
  "pending.title": ["Pendientes", "Pending"],
  "pending.empty": ["No hay pendientes.", "Nothing pending."],
  "pending.explainer": [
    "Aquí llega todo lo que el sistema no debe resolver solo: una cita que no se pudo ofrecer, o una asistencia que nadie registró. Nada se borra de esta lista — se marca como resuelto y queda el registro.",
    "Everything the system must not decide on its own lands here: an appointment that could not be offered, or an attendance nobody recorded. Nothing is deleted from this list — it is marked resolved and the record stays.",
  ],
  "pending.open": ["pendiente", "open"],
  "pending.resolved": ["resuelto", "resolved"],
  "pending.noPatient": ["Sin paciente identificado", "No patient identified"],

  // ------------------------------------------------------------- the statuses
  "status.hold": ["reservado", "held"],
  "status.scheduled": ["agendada", "scheduled"],
  "status.confirmed": ["confirmada", "confirmed"],
  "status.checked_in": ["en sala", "checked in"],
  "status.completed": ["atendida", "completed"],
  "status.no_show": ["no asistió", "no show"],
  "status.cancelled": ["cancelada", "cancelled"],
  "status.rescheduled": ["reprogramada", "rescheduled"],

  // ------------------------------------------- why something was escalated
  "reason.no_acceptable_slot": ["Sin horario disponible", "No slot available"],
  "reason.attendance_unrecorded": [
    "Asistencia sin registrar",
    "Attendance not recorded",
  ],
  "reason.missing_consent": ["Falta consentimiento", "Consent missing"],
  "reason.unrecognised_sender": ["Remitente desconocido", "Unrecognised sender"],
  "reason.clinical_concern": ["Posible tema clínico", "Possible clinical concern"],
  "reason.evaluator_exhausted": [
    "Revisión automática agotada",
    "Automated review exhausted",
  ],
  "reason.patient_asked_for_a_human": [
    "El paciente pidió hablar con alguien",
    "The patient asked for a person",
  ],
  "reason.no_response": ["No respondió a los mensajes", "Did not reply to the messages"],
  "reason.no_valid_answer": ["No eligió ninguna opción", "Did not choose any option"],
  "reason.wellness_reply": ["Respondió al chequeo de bienestar", "Replied to the wellness check-in"],

  // --------------------------------------------------- the shell and session
  "shell.clinic": ["Clínica", "Clinic"],
  // ------------------------------------------------------- masked or not
  "mask.masked": ["Datos enmascarados.", "Data masked."],
  "mask.maskedHint": [
    "Los documentos, teléfonos y correos se muestran parcialmente en todas las pantallas.",
    "Documents, phones and emails are partly hidden on every screen.",
  ],

  // ---------------------------------------------------- M1: the importer
  "nav.import": ["Importar", "Import"],
  "import.title": ["Importar datos", "Import data"],
  "import.stepsTitle": ["Cómo funciona", "How it works"],
  "import.step1": ["Suba el archivo de la clínica (Excel o CSV).", "Upload the clinic's file (Excel or CSV)."],
  "import.step2": [
    "Revise a qué dato corresponde cada columna y responda las preguntas.",
    "Check which field each column is and answer the questions.",
  ],
  "import.step3": [
    "Pulse «Revisar todas las filas»: verá cada fila con error, con su hoja, fila, columna y motivo.",
    "Press \"Review all rows\": every row with an error appears, with its sheet, row, column and reason.",
  ],
  "import.step4": [
    "Corrija lo que haga falta y pulse «Importar». Solo entonces se guardan los datos.",
    "Fix what is needed and press \"Import\". Only then is anything saved.",
  ],
  "import.onHold": [
    "Hasta el último paso, los datos quedan en espera: no se guarda nada en la clínica.",
    "Until the last step the data is on hold: nothing is saved in the clinic.",
  ],
  "import.warnings": ["Revise antes de importar", "Check before importing"],
  "import.errorCount": ["{n} fila(s) con errores", "{n} row(s) with errors"],
  "import.errorSplit": ["{review} por revisar, {invalid} rechazada(s)", "{review} to review, {invalid} rejected"],
  "import.errorsNotImported": [
    "Las filas con errores no se importarán, y el agente no escribirá a esos pacientes, hasta que se corrijan.",
    "Rows with errors will not be imported, and the agent will not write to those patients, until they are fixed.",
  ],
  "import.seeErrors": ["Ver los errores", "See the errors"],
  "import.errorsTitle": ["Filas con errores", "Rows with errors"],
  "import.errorsHint": [
    "Corrija cada fila con «Corregir», o descargue la lista, corrija el archivo de la clínica y súbalo de nuevo.",
    "Fix each row with \"Fix\", or download the list, correct the clinic's file and upload it again.",
  ],
  "import.downloadErrors": ["Descargar errores en Excel", "Download errors in Excel"],
  "import.col.sheet": ["Hoja", "Sheet"],
  "import.col.value": ["Valor encontrado", "Value found"],
  "import.col.reason": ["Motivo", "Reason"],
  "import.wholeRow": ["Toda la fila", "Whole row"],
  "import.noErrors": ["No hay filas con errores.", "There are no rows with errors."],
  "import.viewImported": ["Ver datos importados", "View imported data"],
  "import.confirmOverwrite": [
    "Algunos pacientes ya existen. Si importa, sus datos se reemplazan con los del archivo, incluido lo que el personal haya corregido a mano. ¿Importar de todos modos?",
    "Some patients already exist. Importing replaces their data with the file's, including anything staff corrected by hand. Import anyway?",
  ],
  "import.subtitle": [
    "Suba el archivo que la clínica ya usa. Nada se guarda hasta que una persona lo apruebe.",
    "Upload the file the clinic already keeps. Nothing is saved until a person approves it.",
  ],
  "import.drop": ["Arrastre un archivo o selecciónelo", "Drag a file here or choose one"],
  "import.formats": ["CSV o Excel (.xlsx, .xls)", "CSV or Excel (.xlsx, .xls)"],
  "import.choose": ["Seleccionar archivo", "Choose a file"],
  "import.reading": ["Leyendo el archivo…", "Reading the file…"],
  "import.noFile": ["Seleccione un archivo primero.", "Choose a file first."],
  "import.uploadFailed": [
    "No se pudo leer el archivo.",
    "The file could not be read.",
  ],
  "import.profiles": ["Perfiles guardados", "Saved profiles"],
  "import.profilesHint": [
    "Cuando vuelve a llegar un archivo con la misma forma, se reutiliza el mapeo que usted confirmó.",
    "When a file of the same shape arrives again, the mapping you confirmed is reused.",
  ],
  "import.noProfiles": [
    "Todavía no hay perfiles. Se guarda uno al confirmar su primera importación.",
    "No profiles yet. One is saved when you confirm your first import.",
  ],

  // the four steps

  // the mapping screen
  "import.sheets": ["Hojas", "Sheets"],
  "import.rows": ["Filas", "Rows"],
  "import.encoding": ["Codificación", "Encoding"],
  "import.delimiter": ["Separador", "Separator"],
  "import.reusedProfile": ["Mapeo reutilizado", "Mapping reused"],
  "import.col.column": ["Columna del archivo", "Column in the file"],
  "import.col.field": ["Campo", "Field"],
  "import.col.quality": ["Convierte", "Converts"],
  "import.col.why": ["Por qué", "Why"],
  "import.unmapped": ["Sin asignar", "Not assigned"],
  "import.ignore": ["Ignorar esta columna", "Ignore this column"],
  "import.entity": ["Esta hoja contiene", "This sheet holds"],
  "import.entity.specialty": ["Especialidades", "Specialties"],
  "import.entity.availability": ["Horarios", "Schedules"],
  "import.confidence.confirmed": ["Confirmado", "Confirmed"],
  "import.confidence.exact": ["Igual", "Exact"],
  "import.confidence.strong": ["Seguro", "Strong"],
  "import.confidence.weak": ["Dudoso", "Weak"],
  "import.confidence.suggested": ["Sugerido", "Suggested"],
  "import.confidence.none": ["Sin importar", "Not imported"],
  "import.dayFirst": ["Día/mes (03/04 es 3 de abril)", "Day/month (03/04 is 3 April)"],
  "import.monthFirst": ["Mes/día (03/04 es 4 de marzo)", "Month/day (03/04 is 4 March)"],
  "import.skipSheet": ["Omitir esta hoja", "Skip this sheet"],
  "import.saveMapping": ["Guardar columnas", "Save columns"],
  "import.savingMapping": ["Guardando…", "Saving…"],
  "import.mappingSaved": ["Columnas guardadas.", "Columns saved."],
  "import.missingRequired": ["Faltan campos obligatorios", "Required fields missing"],
  "import.percentValid": [
    "Porcentaje sobre todas las filas, no sobre una muestra.",
    "Over every row, not a sample.",
  ],

  // questions the file cannot settle
  "import.questions": ["Preguntas sobre el archivo", "Questions about the file"],
  "import.questionsHint": [
    "El archivo no alcanza para decidir esto y el sistema no lo adivina. Rechazar siempre deja la lectura que se habría usado sin preguntar.",
    "The file cannot settle this and the system will not guess. Declining always leaves the reading it would have used unasked.",
  ],
  "import.ifApproved": ["Si aprueba", "If you approve"],
  "import.ifDeclined": ["Si rechaza", "If you decline"],
  "import.approve": ["Aprobar", "Approve"],
  "import.decline": ["Rechazar", "Decline"],
  "import.answered": ["Respondida", "Answered"],
  "import.questionApproved": ["Respuesta guardada: aprobada.", "Answer saved: approved."],
  "import.questionDeclined": ["Respuesta guardada: rechazada.", "Answer saved: declined."],
  "import.columnQuestions": ["Preguntas por columna", "Questions about columns"],

  // validation and commit
  "import.validate": ["Revisar todas las filas", "Check every row"],
  "import.validating": ["Revisando…", "Checking…"],
  "import.readyToCommit": ["Todo listo para importar.", "Ready to import."],
  "import.blocked": ["Hay cosas por resolver antes de importar.", "Some things need resolving first."],
  "import.blocking": ["Falta resolver", "Still to resolve"],
  "import.tolerated": ["Se importará con observaciones", "Will import with notes"],
  "import.valid": ["Listas", "Ready"],
  "import.review": ["Por revisar", "To review"],
  "import.invalid": ["Rechazadas", "Rejected"],
  "import.commit": ["Importar ahora", "Import now"],
  "import.committing": ["Importando…", "Importing…"],
  "import.committed": ["Importación terminada", "Import finished"],
  "import.created": ["Creados", "Created"],
  "import.updated": ["Actualizados", "Updated"],
  "import.skipped": ["Omitidos", "Skipped"],
  "import.conflicts": ["Conflictos", "Conflicts"],
  "import.nothingWritten": [
    "No se escribió nada. Resuelva lo anterior y vuelva a intentar.",
    "Nothing was written. Resolve the above and try again.",
  ],
  "import.viewRows": ["Ver filas por revisar", "See the rows to review"],
  "import.rowNumber": ["Fila", "Row"],
  "import.rowStatus": ["Estado", "Status"],
  "import.rowReason": ["Motivo", "Reason"],
  "import.noRows": ["No hay filas en este estado.", "No rows in this state."],
  "import.backToImport": ["Volver a importar", "Back to import"],

  // the transform log: M1's per-cell evidence
  "log.title": ["Registro de conversión", "Transform log"],
  "log.subtitle": [
    "Cada celda que el importador tocó, con el valor que traía el archivo, el valor en que quedó y la regla que lo decidió.",
    "Every cell the importer touched, with the value the file held, the value it became, and the rule that decided.",
  ],
  "log.all": ["Todas", "All"],
  "log.raw": ["Valor del archivo", "Value in the file"],
  "log.became": ["Quedó como", "Became"],
  "log.rule": ["Regla", "Rule"],
  "log.whatToDo": ["Qué significa y qué hacer", "What it means and what to do"],
  "log.empty": ["No hay celdas en este estado.", "No cells in this state."],
  "log.view": ["Ver registro de conversión", "See the transform log"],

  // ------------------------------------- M2: availability, made visible
  "doctor.back": ["Volver a médicos", "Back to doctors"],
  "doctor.schedule": ["Horario semanal", "Weekly schedule"],
  "doctor.scheduleHint": [
    "Los horarios disponibles se calculan con estas reglas cada vez que alguien pregunta. No se guarda una lista de turnos: una lista queda desactualizada en cuanto el médico cambia su horario o se declara un festivo.",
    "Bookable times are computed from these rules every time somebody asks. No slot list is stored: a list goes stale the moment the doctor changes their hours or a holiday is declared.",
  ],
  "doctor.noRules": [
    "Sin reglas de horario. Este médico no tiene horarios disponibles.",
    "No schedule rules. This doctor has no bookable times.",
  ],
  "doctor.exceptions": ["Excepciones", "Exceptions"],
  "doctor.exceptionsHint": [
    "Días en que el horario normal no aplica: una mañana libre, o horas adicionales.",
    "Days the normal schedule does not apply: a morning off, or extra hours.",
  ],
  "doctor.noExceptions": ["Sin excepciones registradas.", "No exceptions recorded."],
  "doctor.addException": ["Agregar excepción", "Add exception"],
  "doctor.addExceptionHint": [
    "Un día libre, o horas extra en una fecha. Para un día libre completo deje las horas vacías. Las citas ya agendadas no se mueven solas.",
    "A day off, or extra hours on one date. For a whole day off leave the hours empty. Appointments already booked are not moved by themselves.",
  ],
  "doctor.exceptionDate": ["Fecha", "Date"],
  "doctor.exceptionKind": ["Tipo", "Kind"],
  "doctor.exceptionStart": ["Desde la hora", "From hour"],
  "doctor.exceptionEnd": ["Hasta la hora", "Until hour"],
  "doctor.upcomingList": ["Próximas citas", "Upcoming appointments"],
  "doctor.noUpcoming": ["Sin citas próximas.", "No upcoming appointments."],
  "doctor.allUpcoming": ["Ver todas en Citas", "See all in Appointments"],
  "doctor.unavailable": ["No disponible", "Unavailable"],
  "doctor.extraHours": ["Horas adicionales", "Extra hours"],
  "doctor.upcoming": ["Citas próximas", "Upcoming appointments"],
  "doctor.allDay": ["Todo el día", "All day"],

  "slots.title": ["Horarios disponibles", "Available times"],
  "slots.subtitle": [
    "Lo que este médico puede ofrecer realmente: se descuentan los festivos colombianos, las excepciones y lo que ya está en su agenda.",
    "What this doctor can genuinely offer: Colombian holidays, exceptions and whatever already occupies their diary are all taken out.",
  ],
  "slots.from": ["Desde", "From"],
  "slots.to": ["Hasta", "To"],
  "slots.type": ["Tipo de cita", "Appointment type"],
  "slots.earliest": ["Desde la hora", "From hour"],
  "slots.latest": ["Hasta la hora", "Until hour"],
  "slots.book": ["Agendar", "Schedule"],
  "slots.perDay": ["disponibles", "available"],
  "slots.capped": [
    "Se muestran los primeros {n}. Acorte el rango de fechas para ver los conteos completos de cada día.",
    "Showing the first {n}. Shorten the date range to see each day's full count.",
  ],
  "slots.search": ["Buscar horarios", "Find times"],
  "slots.searching": ["Buscando…", "Searching…"],
  "slots.found": ["horarios disponibles", "times available"],
  "slots.none": [
    "No hay horarios que cumplan esos límites. En una conversación real, esto es lo que se escala a una persona.",
    "No times fit those limits. In a real conversation, this is what gets escalated to a person.",
  ],
  "slots.anyHour": ["Cualquier hora", "Any time"],

  // ----------------------------------- M1: phones shared between patients
  "nav.handsets": ["Teléfonos compartidos", "Shared phones"],
  "handsets.title": ["Teléfonos compartidos", "Shared phones"],
  "handsets.subtitle": [
    "Números con más de un paciente. Un recordatorio enviado aquí lo lee quien contesta, así que conviene saber de quiénes es.",
    "Numbers with more than one patient on them. A reminder sent here is read by whoever answers, so it helps to know whose it is.",
  ],
  "handsets.none": [
    "Ningún teléfono está compartido entre pacientes.",
    "No phone is shared between patients.",
  ],
  "handsets.patients": ["pacientes", "patients"],
  "handsets.reference": ["Referencia", "Reference"],
  "handsets.referenceHint": [
    "El número está cifrado y no se devuelve. Esta referencia solo sirve para agrupar.",
    "The number is encrypted and never returned. This reference only groups them.",
  ],

  // ------------------------------------------ M1: reviewing single rows
  "rows.title": ["Filas por revisar", "Rows to review"],
  "rows.subtitle": [
    "Filas que el importador no pudo convertir solo. Corrija una celda aquí, o pida un archivo nuevo si son muchas.",
    "Rows the importer could not convert on its own. Correct a cell here, or ask for a new file if there are many.",
  ],
  "rows.values": ["Valores", "Values"],
  "rows.correct": ["Corregir", "Correct"],
  "rows.correcting": ["Guardando…", "Saving…"],
  "rows.correctHint": [
    "El valor original del archivo se conserva. Su respuesta se guarda al lado, para que el registro siga sirviendo como evidencia de lo que llegó.",
    "The file's original value is kept. Your answer is stored beside it, so the log keeps working as evidence of what arrived.",
  ],
  "rows.viewRows": ["Ver filas por revisar", "See the rows to review"],

  // ------------------------------------------------- M0: the audit log
  "nav.audit": ["Bitácora", "Audit log"],

  // ----------------------------------------------- modules (M6-M10)
  "nav.modules": ["Módulos", "Modules"],
  "nav.surgical": ["Cirugías", "Surgery"],
  "nav.wellness": ["Bienestar", "Wellness"],
  "nav.telemedicine": ["Teleconsulta", "Telemedicine"],
  "nav.documents": ["Documentos", "Documents"],
  "nav.protocols": ["Protocolos", "Protocols"],

  // Surgery (M6)
  "surgical.title": ["Cirugías", "Surgery"],
  "surgical.subtitle": [
    "La lista de espera, las cirugías programadas, los quirófanos y el equipo de anestesiología.",
    "The waitlist, the scheduled surgeries, the operating rooms and the anaesthesiology team.",
  ],
  "surgical.colPatient": ["Paciente", "Patient"],
  "surgical.colSpecialty": ["Especialidad", "Specialty"],
  "surgical.colSurgeon": ["Cirujano", "Surgeon"],
  "surgical.colPriority": ["Prioridad", "Priority"],
  "surgical.colStatus": ["Estado", "Status"],
  "surgical.colRoom": ["Quirófano", "Room"],
  "surgical.colWhen": ["Programada", "Scheduled for"],
  "surgical.status.requested": ["Solicitada", "Requested"],
  "surgical.status.scheduled": ["Programada", "Scheduled"],
  "surgical.status.confirmed": ["Confirmada", "Confirmed"],
  "surgical.status.completed": ["Completada", "Completed"],
  "surgical.status.cancelled": ["Cancelada", "Cancelled"],
  "surgical.priority.emergency": ["Emergencia", "Emergency"],
  "surgical.priority.urgent": ["Urgente", "Urgent"],
  "surgical.priority.routine": ["Rutina", "Routine"],
  "surgical.rooms": ["Quirófanos", "Operating rooms"],
  "surgical.anesthesiologists": ["Anestesiólogos", "Anaesthesiologists"],
  "surgical.inactive": ["inactivo", "inactive"],
  "surgical.none": ["No hay cirugías en la lista de espera.", "No surgeries on the waitlist."],

  // Wellness (M7)
  "wellness.title": ["Bienestar", "Wellness"],
  "wellness.subtitle": [
    "Mensajes de WhatsApp programados que preguntan al paciente cómo sigue. Lo que responda llega a Pendientes.",
    "Scheduled WhatsApp messages that ask patients how they are doing. Their replies arrive in Pending.",
  ],
  "wellness.colPatient": ["Paciente", "Patient"],
  "wellness.colStatus": ["Estado", "Status"],
  "wellness.colScheduled": ["Programado", "Scheduled"],
  "wellness.colSent": ["Enviado", "Sent"],
  "wellness.colReplied": ["Respondido", "Replied"],
  "wellness.status.scheduled": ["Programado", "Scheduled"],
  "wellness.status.sent": ["Enviado", "Sent"],
  "wellness.status.replied": ["Respondido", "Replied"],
  "wellness.status.cancelled": ["Cancelado", "Cancelled"],
  "wellness.none": ["No hay chequeos de bienestar.", "No wellness check-ins."],

  // Telemedicine (M9)
  "telemedicine.title": ["Teleconsulta", "Telemedicine"],
  "telemedicine.subtitle": [
    "Cree la sesión de una cita confirmada y entregue a cada quien su enlace.",
    "Create the session of a confirmed appointment and give each person their link.",
  ],
  "telemedicine.colPatient": ["Paciente", "Patient"],
  "telemedicine.colStatus": ["Estado", "Status"],
  "telemedicine.colWindow": ["Ventana", "Window"],
  "telemedicine.status.scheduled": ["Programada", "Scheduled"],
  "telemedicine.status.joined": ["En curso", "Joined"],
  "telemedicine.status.completed": ["Completada", "Completed"],
  "telemedicine.none": ["No hay sesiones de teleconsulta.", "No telemedicine sessions."],

  // Documents (M8)
  "documents.title": ["Documentos", "Documents"],
  "documents.subtitle": [
    "Los registros históricos escaneados, cifrados como una cédula.",
    "The scanned historical records, encrypted to the same standard as a national ID.",
  ],
  "documents.colFile": ["Archivo", "File"],
  "documents.colKind": ["Tipo", "Kind"],
  "documents.colStatus": ["Estado", "Status"],
  "documents.colPatient": ["Paciente", "Patient"],
  "documents.colDate": ["Fecha del documento", "Document date"],
  "documents.colUploaded": ["Cargado", "Uploaded"],
  "documents.kind.typed": ["Mecanografiado", "Typed"],
  "documents.kind.handwritten": ["Manuscrito", "Handwritten"],
  "documents.status.uploaded": ["Cargado", "Uploaded"],
  "documents.status.extracted": ["Extraído", "Extracted"],
  "documents.status.linked": ["Vinculado", "Linked"],
  "documents.unlinked": ["Sin vincular", "Unlinked"],
  "documents.none": ["No hay documentos.", "No documents."],
  "documents.delete": ["Eliminar", "Delete"],
  "documents.deleteTitle": ["¿Eliminar este documento?", "Delete this document?"],
  "documents.deleteHint": [
    "No se puede deshacer. Un registro clínico tiene un plazo legal de conservación: confírmelo antes de eliminarlo. El motivo queda en la bitácora.",
    "This cannot be undone. A clinical record has a legal retention period: check it before deleting. The reason stays in the audit log.",
  ],
  "documents.deleteConfirm": ["Eliminar documento", "Delete document"],
  "documents.deleteReason": ["Motivo", "Reason"],
  "documents.reason.uploaded_by_mistake": ["Subido por error", "Uploaded by mistake"],
  "documents.reason.duplicate": ["Duplicado", "Duplicate"],
  "documents.reason.retention_expired": ["Venció el plazo de conservación", "Retention period expired"],
  "documents.reason.suppression_request": ["El paciente pidió la supresión", "The patient asked for erasure"],

  // Protocols (M10)
  "protocols.title": ["Protocolos de la clínica", "Clinic protocols"],
  "protocols.subtitle": [
    "La redacción propia de la clínica que el agente añade a sus mensajes. Es un dato verificado: un texto que daría consejo médico o una indicación de preparación se rechaza al guardar.",
    "The clinic's own wording that the agent adds to its messages. It is a verified fact: text that would give medical advice or a preparation instruction is refused on save.",
  ],
  "protocols.topic.confirmation": ["Confirmación de cita", "Appointment confirmation"],
  "protocols.topicHint.confirmation": [
    "La nota con la que termina la confirmación de una cita.",
    "The note a confirmation ends with.",
  ],
  "protocols.titleField": ["Título (para el personal)", "Title (for staff)"],
  "protocols.content": ["Contenido", "Content"],
  "protocols.contentHint": [
    "La redacción propia de la clínica, tal cual. No puede dar consejo médico ni indicaciones de preparación clínica. Máximo 200 caracteres.",
    "The clinic's own wording, verbatim. It may not give medical advice or clinical-preparation instructions. 200 characters max.",
  ],
  "protocols.active": ["Activo", "Active"],
  "protocols.activeHint": [
    "Si se desactiva, se conserva pero el agente no lo usa.",
    "Turned off, it is kept but the agent does not use it.",
  ],
  "protocols.save": ["Guardar protocolo", "Save protocol"],
  "protocols.saved": ["Protocolo guardado.", "Protocol saved."],
  "protocols.none": [
    "Aún no hay un protocolo para este tema. Escriba uno y guárdelo.",
    "No protocol for this topic yet. Write one and save it.",
  ],
  "audit.title": ["Bitácora de accesos", "Access audit log"],
  "audit.verifying": [
    "Verificando la cadena de registros…",
    "Verifying the entry chain…",
  ],
  "audit.verifyFailed": [
    "No se pudo verificar la cadena en este momento. Esto no significa que esté alterada.",
    "The chain could not be verified right now. That does not mean it is altered.",
  ],
  "audit.chainIntact": ["Cadena íntegra", "Chain intact"],
  "audit.chainBroken": ["Cadena alterada", "Chain altered"],
  "audit.chainHint": [
    "Cada registro encadena con el anterior. Si alguien edita o borra uno, la verificación lo detecta.",
    "Each entry chains to the one before it. If somebody edits or deletes one, verification detects it.",
  ],
  "audit.rowsChecked": ["registros verificados", "entries verified"],
  "audit.brokenAt": ["Primer registro alterado", "First altered entry"],
  "audit.truncatedAfter": ["Truncada después de", "Truncated after"],
  "audit.col.when": ["Cuándo", "When"],
  "audit.col.who": ["Quién", "Who"],
  "audit.col.action": ["Acción", "Action"],
  "audit.col.what": ["Sobre qué", "On what"],
  "audit.empty": ["No hay registros todavía.", "No entries yet."],

  // --------------------------------------------- M1/M2: patient detail
  "patient.back": ["Volver a pacientes", "Back to patients"],
  "patient.consents": ["Consentimientos", "Consents"],
  "patient.consentsHint": [
    "Un consentimiento importado es evidencia de que existe, no permiso para enviar mensajes. El permiso se verifica al enviar.",
    "An imported consent is evidence that one exists, not permission to message. Permission is checked at send time.",
  ],
  "patient.noConsents": ["Sin consentimientos registrados.", "No consents recorded."],
  "patient.phones": ["Teléfonos vinculados", "Linked phones"],
  "patient.noPhones": ["Sin teléfonos vinculados.", "No linked phones."],
  "patient.appointments": ["Citas", "Appointments"],
  "patient.appt.doctor": ["Médico", "Doctor"],
  "patient.appt.specialty": ["Especialidad", "Specialty"],
  "patient.appt.site": ["Sede", "Site"],
  "patient.appt.duration": ["Duración", "Duration"],
  "patient.appt.open": ["Ver cita", "Open appointment"],
  "patient.noAppointments": ["Sin citas.", "No appointments."],
  "patient.active": ["Vigente", "Active"],
  "patient.inactive": ["No vigente", "Not active"],
  "patient.birthDate": ["Fecha de nacimiento", "Date of birth"],

  // ------------------------------------------------------------ the failures
  "error.title": ["No se pudo cargar la información", "Could not load the data"],
  "error.reference": ["referencia", "reference"],

  // --- M3: the conversation pipeline
  "nav.conversation": ["Conversación", "Conversation"],
  "chat.title": ["Simulador de conversación", "Conversation simulator"],
  "chat.subtitle": [
    "Escriba lo que enviaría un paciente. La respuesta pasa por los mismos controles que en WhatsApp: identificación, autorización, intención y la compuerta de seguridad.",
    "Type what a patient would send. The reply goes through the same checks as on WhatsApp: identification, consent, intent and the safety gate.",
  ],
  "chat.who": ["Paciente y cita", "Patient and appointment"],
  "chat.whoHint": [
    "Envíe primero el mensaje de la clínica: las respuestas del paciente son sobre esta cita.",
    "Send the clinic's message first: the patient's replies are about this appointment.",
  ],
  "chat.noAppointment": [
    "Este paciente no tiene citas próximas. Sus mensajes se responden sin una cita.",
    "This patient has no upcoming appointments. Their messages are answered without one.",
  ],
  "chat.stepClosed": [
    "No aplica ahora: no hay opciones abiertas, o la cita ya está confirmada.",
    "Does not apply now: no options are open, or the appointment is already confirmed.",
  ],
  "chat.options": ["Responder con una opción", "Answer with an option"],
  "chat.appointment": ["Cita", "Appointment"],
  "chat.phone": ["Número del paciente", "Patient's number"],
  "chat.phoneHint": [
    "El paciente se resuelve desde el número, igual que en WhatsApp. Un número no registrado recibe una respuesta que no menciona a nadie.",
    "The patient is resolved from the number, as WhatsApp would. An unregistered number gets a reply that names nobody.",
  ],
  "chat.message": ["Mensaje del paciente", "Patient's message"],
  "chat.messagePlaceholder": [
    "Escriba el número de la opción: una fecha, otras fechas o cancelar",
    "Type the option number: a date, other dates or cancel",
  ],
  "chat.messageHint": [
    "Para responder a una oferta, el paciente escribe el número de la opción: 1 a 5 son las fechas, 6 pide otras fechas y 7 cancela la cita. En el segundo grupo solo hay 1 a 5 y 6 = cancelar; si el paciente escribe que quiere más fechas, recibe el mensaje de cierre. También se entiende «la segunda», «otras fechas» o «cancelar».",
    "To answer an offer, the patient types the option number: 1 to 5 are the dates, 6 asks for other dates and 7 cancels the appointment. The second group has only 1 to 5 and 6 = cancel; a patient who writes that they want more dates gets the closing message. Words such as \"la segunda\", \"otras fechas\" or \"cancelar\" are understood too.",
  ],
  "chat.flowTitle": ["Reprogramación paso a paso", "Reschedule step by step"],
  "chat.flowHint": [
    "Cada botón escribe el mensaje de un paso. Envíelos en orden con el mismo paciente: pedir fechas (primer grupo de 5) y otras fechas (segundo grupo). Elegir una fecha reprograma la cita. En el segundo grupo, 6 cancela la cita (primero se pregunta si está seguro); escribir que quiere más fechas da el mensaje de cierre y abre un pendiente.",
    "Each button writes the message for one step. Send them in order with the same patient: ask for dates (first group of 5) and other dates (second group). Choosing a date reschedules the appointment. In the second group, 6 cancels the appointment (the patient is asked first); writing that they want more dates gets the closing message and opens a case.",
  ],
  "chat.flow.ask": ["Pedir fechas", "Ask for dates"],
  "chat.flow.other": ["6 · Otras fechas", "6 · Other dates"],
  "chat.flow.cancel": ["7 · Cancelar la cita", "7 · Cancel appointment"],
  "chat.flow.pickNumber": ["2 · Elegir la fecha 2", "2 · Choose date 2"],
  "chat.flow.pickWords": ["«la segunda» · en palabras", "\"la segunda\" · in words"],
  "chat.flow.confirm": ["Confirmar la cita", "Confirm the appointment"],
  "chat.send": ["Enviar", "Send"],
  "chat.sendClinic": ["Enviar el mensaje de la clínica", "Send the clinic's message"],
  "chat.sendClinicHint": [
    "Abre la conversación como en WhatsApp: primero el mensaje inicial de la cita y, si ya se envió, el recordatorio.",
    "Opens the conversation as on WhatsApp: the appointment's first message and, once that has gone out, the reminder.",
  ],
  "chat.sending": ["Procesando…", "Processing…"],
  "chat.patient": ["Paciente", "Patient"],
  "chat.intent": ["Intención", "Intent"],
  "chat.stop": ["Salida temprana", "Early exit"],
  "chat.attempts": ["Intentos de redacción", "Draft attempts"],
  "chat.drafts": ["Borradores y veredictos", "Drafts and verdicts"],
  "chat.draftsHint": [
    "Cada borrador y lo que la compuerta decidió. Nada rechazado se envía, y el límite de reintentos es dos.",
    "Every draft and what the gate decided. Nothing refused is sent, and the retry limit is two.",
  ],
  "chat.approved": ["Aprobado", "Approved"],
  "chat.refused": ["Rechazado", "Refused"],
  "chat.templated": ["Plantilla aprobada", "Approved template"],
  "chat.generated": ["Generado", "Generated"],
  "chat.facts": ["Datos verificados", "Verified facts"],
  "chat.factsHint": [
    "Lo único que el mensaje puede afirmar. Cualquier dato que no esté aquí se rechaza como inventado.",
    "The only things the message may state. Anything not here is refused as fabricated.",
  ],
  "chat.noFacts": ["Ningún dato verificado todavía.", "No verified facts yet."],
  "chat.escalated": ["Escalado a una persona", "Escalated to a person"],
  "chat.nothingSent": [
    "No se envió nada. El paciente no tiene una cita por avisar, no se identificó o pidió no recibir mensajes.",
    "Nothing was sent. The patient has no appointment to be told about, was not identified, or asked for no messages.",
  ],
  "chat.examples": ["Ejemplos", "Examples"],
  "chat.noPatient": ["Número no reconocido", "Number not recognised"],
  "chat.resolved": ["Paciente identificado", "Patient identified"],

  // --- M4: management reporting
  "nav.reports": ["Informes", "Reports"],
  "nav.followUp": ["Seguimiento", "Follow-up"],
  "reports.title": ["Informes de gestión", "Management reports"],
  "reports.subtitle": [
    "Calculado a partir de los eventos de cada cita, no de su estado actual: una cita reprogramada dos veces y luego atendida aparece como ambas cosas.",
    "Computed from each appointment's events rather than its current status: an appointment rescheduled twice and then attended shows as both.",
  ],
  "reports.funnel": ["Embudo de citas", "Appointment funnel"],
  "reports.offered": ["Ofrecidas", "Offered"],
  "reports.confirmed": ["Confirmadas", "Confirmed"],
  "reports.rescheduled": ["Reprogramadas", "Rescheduled"],
  "reports.cancelled": ["Canceladas", "Cancelled"],
  "reports.noShow": ["No asistió", "No-show"],
  "reports.completed": ["Completadas", "Completed"],
  "reports.scheduled": ["Agendadas", "Scheduled"],
  "reports.rates": ["Indicadores", "Rates"],
  "reports.formulaHint": [
    "Cada indicador muestra su fórmula. “% de no asistencia” admite varios denominadores, y un indicador cuyo denominador es implícito se compara mal de un mes a otro.",
    "Each rate shows its formula. \"No-show %\" has several defensible denominators, and a rate with an implicit one gets compared wrongly month to month.",
  ],
  "reports.noData": [
    "Sin datos suficientes en este rango.",
    "Not enough data in this range.",
  ],
  "reports.cancellationsBy": ["Cancelaciones por motivo", "Cancellations by reason"],
  "reports.actor": ["Quién canceló", "Who cancelled"],
  "reports.actorPatient": ["El paciente", "The patient"],
  "reports.actorStaff": ["La clínica", "The clinic"],
  "reports.actorSystem": ["El sistema", "The system"],
  "reports.zones": ["No asistencia por zona", "No-show by zone"],
  "reports.zonesHint": [
    "Los grupos con menos de {n} citas se ocultan: una tasa calculada sobre tres pacientes no es confiable y en un barrio pequeño identifica personas.",
    "Groups with fewer than {n} appointments are hidden: a rate from three patients is unreliable, and in a small neighbourhood it identifies people.",
  ],
  "reports.municipality": ["Municipio (DANE)", "Municipality (DANE)"],
  "reports.neighborhood": ["Barrio", "Neighborhood"],
  "reports.suppressed": ["Oculto", "Hidden"],
  "reports.suppressedCount": [
    "{n} grupo(s) oculto(s) por tamaño",
    "{n} group(s) hidden for size",
  ],
  "reports.noZoneData": [
    "Ninguna cita tiene zona registrada. Las zonas llegan con la importación del archivo de la clínica.",
    "No appointment has a recorded zone. Zones arrive with the clinic's file import.",
  ],
  "reports.punctuality": ["Puntualidad por médico", "Punctuality by doctor"],
  "reports.punctualityHint": [
    "Calculado solo donde se registraron las horas reales. La cobertura indica sobre cuántas citas: un promedio sobre 4 de 90 describe esas 4, no al médico.",
    "Computed only where the actual times were recorded. Coverage says over how many: an average over 4 of 90 describes those 4, not the doctor.",
  ],
  "reports.startDelay": ["Retraso al iniciar", "Start delay"],
  "reports.overrun": ["Exceso de duración", "Overrun"],
  "reports.coverage": ["Cobertura", "Coverage"],
  "reports.minutes": ["min", "min"],
  "reports.notRecorded": ["Sin registrar", "Not recorded"],
  "followUp.title": ["Seguimiento de citas", "Appointment follow-up"],
  "followUp.subtitle": [
    "Quién confirmó, quién canceló y quién no ha respondido.",
    "Who confirmed, who cancelled, and who has not answered.",
  ],
  "followUp.response": ["Respuesta", "Response"],
  "followUp.confirmed": ["Confirmó", "Confirmed"],
  "followUp.cancelled": ["Canceló", "Cancelled"],
  "followUp.noResponse": ["No respondió", "No response"],
  "followUp.notYetReminded": ["Sin recordatorio aún", "Not yet reminded"],
  "followUp.noResponseHint": [
    "Se le envió recordatorio y no contestó. Estos son los pacientes a quienes llamar.",
    "Reminded and did not reply. These are the patients to call.",
  ],
  "followUp.notYetHint": [
    "Todavía no se le ha enviado recordatorio, así que no hay nada que hacer.",
    "No reminder has gone out yet, so nothing is owed.",
  ],
  "followUp.all": ["Todas", "All"],
  "followUp.none": ["Ninguna cita en estas fechas con esta respuesta.", "No appointments with this answer on these dates."],
  "attendance.checkIn": ["Llegó", "Checked in"],
  "attendance.start": ["Inició", "Started"],
  "attendance.end": ["Terminó", "Ended"],
  "attendance.noShow": ["No asistió", "No-show"],
  "attendance.recorded": ["Registrado", "Recorded"],
  "attendance.hint": [
    "El sistema no puede saber por sí mismo cuándo empieza o termina una consulta, así que estas horas solo se registran cuando alguien las marca.",
    "The system cannot know on its own when a consultation starts or ends, so these times are only recorded when somebody marks them.",
  ],
  "range.from": ["Desde", "From"],
  "range.to": ["Hasta", "To"],
  "range.apply": ["Aplicar", "Apply"],
  "range.specialty": ["Especialidad", "Specialty"],
  "range.allSpecialties": ["Todas", "All"],
  "dash.lastDays": ["Últimos {n} días", "Last {n} days"],
  "dash.vsPrevious": ["vs. periodo anterior", "vs. previous period"],
  "dash.points": [" pts", " pts"],
  "dash.inRange": ["Citas en el periodo", "Appointments in period"],
  "dash.daily": ["Citas por día, según su estado actual", "Appointments per day, by current status"],
  "dash.weekly": ["Citas por semana, según su estado actual", "Appointments per week, by current status"],
  "dash.weekOf": ["Semana del {d}", "Week of {d}"],
  "dash.table": ["Ver como tabla", "Show as table"],
  "dash.period": ["Periodo", "Period"],
  "dash.total": ["Total", "Total"],
  "dash.capped": [
    "Se muestran las primeras {shown} de {total} citas del periodo. Use Informes para el total.",
    "Showing the first {shown} of {total} appointments in the period. Use Reports for the total.",
  ],
  "dash.statusMix": ["Estado actual de las citas del periodo", "Current status of the period's appointments"],
  "dash.group.done": ["Atendidas", "Attended"],
  "dash.group.noShow": ["No asistió", "No-show"],
  "dash.group.upcoming": ["Por atender", "To be seen"],
  "dash.group.cancelled": ["Canceladas o movidas", "Cancelled or moved"],
  "dash.doctorCompliance": ["Cumplimiento por médico", "Compliance by doctor"],
  "dash.doctorComplianceHint": [
    "Citas completadas sobre citas agendadas en el periodo.",
    "Completed over scheduled appointments in the period.",
  ],
  "dash.attention": ["Requiere atención", "Needs attention"],
  "dash.openCases": ["Casos abiertos por motivo", "Open cases by reason"],
  "dash.noCases": ["Ningún caso abierto.", "No open cases."],
  "dash.otherCases": ["Otros", "Others"],
  "dash.nobodyToCall": [
    "Nadie pendiente de respuesta en los próximos 14 días.",
    "Nobody awaiting a reply in the next 14 days.",
  ],
  "dash.awaitingReply": ["Sin respuesta al recordatorio", "No reply to the reminder"],
  "dash.awaitingReplyHint": ["Pacientes a quienes llamar.", "Patients to call."],
  "dash.seeAll": ["Ver todo", "See all"],
  "dash.fullReports": ["Informes detallados", "Detailed reports"],
  "dash.registry": ["Datos de la clínica", "Clinic data"],
  "reports.download": ["Descargar", "Download"],
  "reports.rate.confirmation": ["Confirmación", "Confirmation"],
  "reports.rate.cancellation": ["Cancelación", "Cancellation"],
  "reports.rate.noShow": ["Inasistencia", "No-show"],
  "reports.rate.compliance": ["Cumplimiento", "Compliance"],
  "reports.drillHint": [
    "Haga clic en una cifra para ver las citas que la componen.",
    "Click a figure to see the appointments that make it up.",
  ],
  "reports.doctors": ["Informe por médico", "Report by doctor"],
  "reports.daysScheduled": ["Días agendados", "Days scheduled"],
  "reports.daysWorked": ["Días trabajados", "Days worked"],
  "reports.cancelledBy": ["Canceladas por", "Cancelled by"],
  "reports.side.patient": ["Paciente", "Patient"],
  "reports.side.doctor": ["Médico", "Doctor"],
  "reports.side.clinic": ["Clínica", "Clinic"],
  "reports.side.unstated": ["Sin indicar", "Unstated"],
  "reports.openRoi": ["Calcular el retorno de la inversión (ROI)", "Calculate return on investment (ROI)"],
  "detail.title": ["Citas detrás de la cifra", "Appointments behind the figure"],
  "detail.subtitle": [
    "Una línea por cada evento que la cifra contó. Documento, teléfono y correo se muestran enmascarados.",
    "One line per event the figure counted. Document, phone and email are shown masked.",
  ],
  "detail.back": ["Volver a informes", "Back to reports"],
  "detail.showing": ["{shown} de {total}", "{shown} of {total}"],
  "detail.prev": ["Anterior", "Previous"],
  "detail.next": ["Siguiente", "Next"],
  "detail.none": ["Ninguna cita en esta cifra.", "No appointments behind this figure."],
  "detail.deleted": ["Paciente eliminado", "Patient deleted"],
  "detail.col.contact": ["Teléfono / correo", "Phone / email"],
  "detail.col.event": ["Evento", "Event"],
  "detail.col.by": ["Quién / canal", "Who / channel"],
  "detail.col.reason": ["Motivo", "Reason"],
  "roi.title": ["Retorno de la inversión", "Return on investment"],
  "roi.subtitle": [
    "Lo que vale el trabajo del agente frente a lo que cuesta la plataforma. Cada componente muestra su fórmula.",
    "What the agent's work is worth against what the platform costs. Every component shows its formula.",
  ],
  "roi.price": ["Precio promedio de la consulta (COP)", "Average consultation price (COP)"],
  "roi.monthlyCost": ["Costo mensual de la plataforma (COP)", "Monthly platform cost (COP)"],
  "roi.baseline": ["% de inasistencia antes de la plataforma (opcional)", "No-show % before the platform (optional)"],
  "roi.calculate": ["Calcular", "Calculate"],
  "roi.fill": [
    "Ingrese el precio de la consulta y el costo mensual para calcular.",
    "Enter the consultation price and the monthly cost to calculate.",
  ],
  "roi.noBaseline": [
    "Sin % de inasistencia de referencia no se cuentan inasistencias evitadas.",
    "Without a reference no-show %, no avoided no-shows are counted.",
  ],
  "roi.notComputable": ["No calculable: el costo es cero.", "Not computable: the cost is zero."],
  "roi.days": ["Días del rango", "Days in range"],
  "roi.rescheduled_by_agent": ["Reprogramadas con el agente", "Rescheduled with the agent"],
  "roi.confirmed_by_agent": ["Confirmadas con el agente", "Confirmed with the agent"],
  "roi.attended_or_missed": ["Completadas + no asistió", "Completed + no-show"],
  "roi.no_shows": ["No asistió", "No-shows"],
  "roi.no_shows_avoided": ["Inasistencias evitadas", "No-shows avoided"],
  "roi.value": ["Valor generado", "Value generated"],
  "roi.cost": ["Costo en el rango", "Cost in range"],
  "roi.roi_pct": ["ROI", "ROI"],
} as const satisfies Record<string, readonly [string, string]>;

export type CopyKey = keyof typeof COPY;

/**
 * The reader a page or component uses.
 *
 * Returns the key itself if it is ever missing, which shows up on screen rather
 * than rendering blank. `satisfies` above means a typo is a build error, so this
 * is a belt-and-braces path rather than an expected one.
 */
export function translator(locale: Locale) {
  const index = locale === "en" ? 1 : 0;
  return (key: CopyKey): string => COPY[key]?.[index] ?? key;
}

export type T = ReturnType<typeof translator>;

/** The `Intl` locale for dates and numbers, which follows the chosen language. */
export function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-GB" : "es-CO";
}
