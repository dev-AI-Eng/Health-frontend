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
const COPY = {
  // -------------------------------------------------------------- navigation
  "nav.overview": ["Resumen", "Overview"],
  "nav.patients": ["Pacientes", "Patients"],
  "nav.doctors": ["Médicos", "Doctors"],
  "nav.appointments": ["Citas", "Appointments"],
  "nav.pending": ["Pendientes", "Pending"],
  "app.tagline": [
    "Agendamiento de citas para clínicas en Colombia",
    "Appointment scheduling for clinics in Colombia",
  ],
  "lang.switchToEnglish": ["English", "English"],
  "lang.switchToSpanish": ["Español", "Español"],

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
  "patients.search.name": ["Nombre", "Name"],
  "patients.search.found": ["resultados", "results"],
  "patients.search.first": ["Se muestran los primeros {n}. Escriba más del nombre para encontrar a los demás.", "Showing the first {n}. Type more of the name to find the rest."],
  "patients.choose": ["Elegir", "Choose"],
  "patients.search.namePh": ["Escriba el nombre", "Type the name"],
  "patients.search.documentPh": ["Escriba el documento", "Type the document"],
  "patients.search.phonePh": ["Escriba el celular", "Type the mobile"],
  "patients.search.everyone": ["Ver todos los pacientes", "Show every patient"],
  "patients.search.document": ["Documento", "Document"],
  "patients.search.phone": ["Celular", "Mobile"],
  "patients.search.submit": ["Buscar", "Search"],
  "patients.search.clear": ["Limpiar", "Clear"],
  // Said on the screen, not left to be discovered: a document or a phone is
  // matched in full because both are encrypted, and a receptionist who types half a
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
  "doctors.search": ["Buscar médico", "Find a doctor"],
  "doctors.searchPh": ["Escriba el nombre, la especialidad, el celular o el correo", "Type the name, specialty, mobile or email"],
  "doctors.noneMatch": ["Ningún médico coincide. Revise lo que escribió.", "No doctor matches. Check what you typed."],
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
  "appointments.col.when": ["Cuándo", "When"],
  "appointments.col.patient": ["Paciente", "Patient"],
  "appointments.col.doctor": ["Médico", "Doctor"],
  "appointments.col.site": ["Sede", "Site"],
  "appointments.col.status": ["Estado", "Status"],
  "appointments.col.actions": ["Acciones", "Actions"],
  "appointments.new": ["Nueva cita", "New appointment"],
  "appointments.expires": ["vence", "expires"],
  "appointments.total": ["en total", "in total"],
  "appointments.showing": ["mostrando", "showing"],

  // -------------------------------------------------------------- the actions
  "action.cancel": ["Cancelar", "Cancel"],
  "action.cancelling": ["Cancelando…", "Cancelling…"],
  "action.confirm": ["Confirmar", "Confirm"],
  "action.confirming": ["Confirmando…", "Confirming…"],
  "action.reschedule": ["Reprogramar", "Reschedule"],
  "action.move": ["Mover", "Move"],
  "action.moving": ["Moviendo…", "Moving…"],
  "action.resolve": ["Marcar resuelto", "Mark resolved"],
  "action.saving": ["Guardando…", "Saving…"],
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
  "reschedule.description": [
    "Se cancela la cita actual y se crea una nueva. Si el horario está ocupado, la cita original no cambia.",
    "The current appointment is cancelled and a new one created. If the slot is taken, the original is left alone.",
  ],
  "cancel.title": ["¿Cancelar la cita?", "Cancel the appointment?"],
  "cancel.description": [
    "El horario quedará libre para otro paciente. La cita se conserva en el historial.",
    "The slot will be freed for another patient. The appointment stays in the history.",
  ],
  "cancel.confirm": ["Sí, cancelar", "Yes, cancel"],
  "book.another": ["Agendar otro paciente", "Book another patient"],
  "book.changePatient": ["Cambiar de paciente", "Choose another patient"],
  "book.complete": ["Complete el campo", "Complete the field"],
  "book.done": ["Cita agendada", "Appointment booked"],
  "book.duration": ["Duración", "Length"],
  "book.durationHint": ["La usual del tipo de cita. Puede cambiarla solo para esta cita.", "The usual one for the type. You can change it for this appointment only."],
  "book.see": ["Ver en Citas", "See it in Appointments"],
  "chat.appointment": ["Cita", "Appointment"],
  "chat.options": ["Responder con una opción", "Answer with an option"],
  "chat.typeNumber": ["Escribir un número de celular", "Type a mobile number"],
  "chat.who": ["Paciente y cita", "Patient and appointment"],
  "chat.whoHint": [
    "Elija la cita y envíe primero el mensaje de la clínica: las respuestas son sobre esa cita. También puede escribir un número.",
    "Pick the appointment and send the clinic's message first: the replies are about that appointment. You can also type a number.",
  ],
  "appointments.any": ["Cualquiera", "Any"],
  "appointments.noneMatch": ["No hay citas con esos filtros.", "No appointments match those filters."],
  "common.apply": ["Filtrar", "Filter"],
  "common.clear": ["Quitar filtros", "Clear filters"],
  "common.from": ["Desde", "From"],
  "common.next": ["Siguientes", "Next"],
  "common.previous": ["Anteriores", "Previous"],
  "common.to": ["Hasta", "To"],
  "common.keep": ["No, volver", "No, go back"],
  "confirmHold.title": ["¿Confirmar la reserva?", "Confirm the held slot?"],
  "confirmHold.description": [
    "La reserva pasa a ser una cita agendada.",
    "The held slot becomes a scheduled appointment.",
  ],
  "confirmHold.confirm": ["Sí, confirmar", "Yes, confirm"],
  "resolve.title": ["¿Marcar como resuelto?", "Mark as resolved?"],
  "resolve.description": [
    "El pendiente sale de la lista de abiertos y queda el registro de quién lo resolvió.",
    "The item leaves the open list and a record is kept of who resolved it.",
  ],
  "resolve.confirm": ["Sí, resuelto", "Yes, resolved"],

  // -------------------------------------------------------------- the queue
  "pending.title": ["Pendientes", "Pending"],
  "pending.none": ["Nada pendiente.", "Nothing pending."],
  "pending.empty": ["No hay pendientes.", "Nothing pending."],
  "pending.countOne": ["cosa por atender", "item to deal with"],
  "pending.countMany": ["cosas por atender", "items to deal with"],
  "pending.explainerShort": [
    "El sistema no las resuelve solo: una persona decide.",
    "The system does not decide these on its own: a person does.",
  ],
  "pending.explainer": [
    "Aquí llega todo lo que el sistema no debe resolver solo: una cita que no se pudo ofrecer, o una asistencia que nadie registró. Nada se borra de esta lista — se marca como resuelto y queda el registro.",
    "Everything the system must not decide on its own lands here: an appointment that could not be offered, or an attendance nobody recorded. Nothing is deleted from this list — it is marked resolved and the record stays.",
  ],
  "pending.open": ["pendiente", "open"],
  "pending.resolved": ["resuelto", "resolved"],
  "pending.patient": ["Paciente", "Patient"],
  "pending.noPatient": ["Sin paciente identificado", "No patient identified"],
  "pending.resolvedAt": ["resuelto", "resolved"],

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

  // --------------------------------------------------- the shell and session
  "shell.clinic": ["Clínica", "Clinic"],
  "auth.signIn": ["Ingresar", "Sign in"],
  "auth.signOut": ["Salir", "Sign out"],
  "auth.admin": ["Administrador", "Administrator"],
  "auth.staff": ["Recepción", "Reception"],
  "auth.title": ["Ingresar como administrador", "Sign in as administrator"],
  "auth.subtitle": [
    "Un administrador ve los documentos, teléfonos y correos completos. Cada consulta queda registrada.",
    "An administrator sees full documents, phones and emails. Every such view is recorded.",
  ],
  "auth.password": ["Contraseña", "Password"],
  "auth.submit": ["Ingresar", "Sign in"],
  "auth.submitting": ["Verificando…", "Checking…"],
  "auth.signedIn": ["Sesión de administrador iniciada.", "Signed in as administrator."],
  "auth.signedOut": ["Sesión cerrada.", "Signed out."],
  "auth.wrongPassword": ["Contraseña incorrecta.", "Incorrect password."],
  "auth.notConfigured": [
    "No hay una contraseña de administrador configurada en este servidor.",
    "No administrator password is configured on this server.",
  ],
  "auth.backToDashboard": ["Volver al panel", "Back to the dashboard"],

  // ------------------------------------------------------- masked or not
  "mask.masked": ["Datos enmascarados", "Data masked"],
  "mask.maskedHint": [
    "Los documentos, teléfonos y correos se muestran parcialmente. Ingrese como administrador para verlos completos.",
    "Documents, phones and emails are partly hidden. Sign in as an administrator to see them in full.",
  ],
  "mask.unmasked": ["Datos completos visibles", "Full data visible"],
  "mask.unmaskedHint": [
    "Está viendo documentos, teléfonos y correos completos. Cada consulta queda registrada en la bitácora.",
    "You are seeing full documents, phones and emails. Every view is recorded in the audit log.",
  ],

  // ---------------------------------------------------- M1: the importer
  "nav.import": ["Importar", "Import"],
  "import.title": ["Importar datos", "Import data"],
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
  "import.recent": ["Importaciones recientes", "Recent imports"],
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
  "import.step.read": ["Leer", "Read"],
  "import.step.map": ["Revisar columnas", "Review columns"],
  "import.step.check": ["Revisar filas", "Review rows"],
  "import.step.commit": ["Importar", "Import"],

  // the mapping screen
  "import.file": ["Archivo", "File"],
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
  "slots.earliest": ["No antes de", "Not before"],
  "slots.latest": ["No después de", "Not after"],
  "slots.search": ["Buscar horarios", "Find times"],
  "slots.searching": ["Buscando…", "Searching…"],
  "slots.found": ["horarios disponibles", "times available"],
  "slots.none": [
    "No hay horarios que cumplan esos límites. En una conversación real, esto es lo que se escala a una persona.",
    "No times fit those limits. In a real conversation, this is what gets escalated to a person.",
  ],
  "slots.book": ["Agendar este horario", "Book this time"],
  "slots.anyHour": ["Cualquier hora", "Any time"],

  // ----------------------------------- M1: phones shared between patients
  "nav.handsets": ["Teléfonos compartidos", "Shared phones"],
  "handsets.title": ["Teléfonos compartidos", "Shared phones"],
  "handsets.subtitle": [
    "Números con más de un paciente. Un recordatorio enviado aquí lo lee quien contesta, así que M4 debe consultar esta lista antes de enviar.",
    "Numbers with more than one patient on them. A reminder sent here is read by whoever answers, so M4 has to consult this list before sending.",
  ],
  "handsets.adminOnly": [
    "Esta lista nombra varios pacientes juntos, así que requiere una sesión de administrador.",
    "This list names several patients together, so it requires an administrator session.",
  ],
  "handsets.noneMatch": ["Este paciente no comparte su teléfono.", "This patient does not share their phone."],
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
  "rows.corrected": ["Fila corregida.", "Row corrected."],
  "rows.correctTitle": ["Corregir la fila", "Correct the row"],
  "rows.correctHint": [
    "El valor original del archivo se conserva. Su respuesta se guarda al lado, para que el registro siga sirviendo como evidencia de lo que llegó.",
    "The file's original value is kept. Your answer is stored beside it, so the log keeps working as evidence of what arrived.",
  ],
  "rows.viewRows": ["Ver filas por revisar", "See the rows to review"],

  // ------------------------------------------------- M0: the audit log
  "nav.audit": ["Bitácora", "Audit log"],
  "audit.title": ["Bitácora de accesos", "Access audit log"],
  "audit.subtitle": [
    "Cada lectura y cada escritura de datos de paciente queda registrada. La bitácora no se puede editar ni borrar.",
    "Every read and write of patient data is recorded. The log cannot be edited or deleted.",
  ],
  "audit.adminOnly": [
    "La bitácora nombra pacientes, así que requiere una sesión de administrador.",
    "The log names patients, so it requires an administrator session.",
  ],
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
  "audit.col.why": ["Propósito", "Purpose"],
  "audit.col.fields": ["Campos revelados", "Fields disclosed"],
  "audit.action.read": ["lectura", "read"],
  "audit.action.create": ["creación", "create"],
  "audit.action.update": ["actualización", "update"],
  "audit.action.delete": ["eliminación", "delete"],
  "audit.action.disclose": ["revelación", "disclose"],
  "audit.filter.all": ["Todas las acciones", "All actions"],
  "audit.empty": ["No hay registros todavía.", "No entries yet."],
  "audit.discloseHint": [
    "Una revelación es una consulta de datos completos, sin enmascarar.",
    "A disclosure is a view of full, unmasked data.",
  ],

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
  "patient.noAppointments": ["Sin citas.", "No appointments."],
  "patient.purpose": ["Propósito", "Purpose"],
  "patient.channel": ["Canal", "Channel"],
  "patient.evidence": ["Evidencia", "Evidence"],
  "patient.active": ["Vigente", "Active"],
  "patient.inactive": ["No vigente", "Not active"],
  "patient.relationship": ["Relación", "Relationship"],
  "patient.birthDate": ["Fecha de nacimiento", "Date of birth"],

  // ------------------------------------------------------------ the failures
  "error.title": ["No se pudo cargar la información", "Could not load the data"],
  "error.reference": ["referencia", "reference"],

  // --- M3: the conversation pipeline
  "nav.conversation": ["Conversación", "Conversation"],
  "chat.title": ["Simulador de conversación", "Conversation simulator"],
  "chat.subtitle": [
    "Escriba lo que enviaría un paciente. El mensaje pasa por el grafo real: identificación, consentimiento, intención, herramientas y la compuerta de seguridad.",
    "Type what a patient would send. The message runs through the real graph: identification, consent, intent, tools and the safety gate.",
  ],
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
  "chat.clinic": ["Clínica", "Clinic"],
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
    "Quién confirmó, quién canceló y quién no ha respondido. La tercera columna es la lista de llamadas.",
    "Who confirmed, who cancelled, and who has not answered. The third column is the call list.",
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

  // ---------------------------------------------- M11: admin-only screens
  "common.adminOnly": [
    "Esta pantalla nombra pacientes, así que requiere una sesión de administrador.",
    "This screen names patients, so it requires an administrator session.",
  ],

  // --- M6: surgical scheduling
  "nav.surgical": ["Cirugías", "Surgeries"],
  "surgical.title": ["Cirugías", "Surgeries"],
  "surgical.subtitle": [
    "La lista de espera por prioridad y luego por orden de llegada, los quirófanos y el equipo de anestesia. Las confirmaciones, los conflictos de recurso y el turno nocturno se controlan en el motor, no aquí.",
    "The waitlist by priority then arrival, the operating rooms and the anaesthesia roster. Confirmations, resource conflicts and the night shift are enforced in the engine, not here.",
  ],
  "surgical.waitlist": ["Lista de espera", "Waitlist"],
  "surgical.empty": ["No hay cirugías solicitadas.", "No surgeries requested."],
  "surgical.col.patient": ["Paciente", "Patient"],
  "surgical.col.surgeon": ["Cirujano", "Surgeon"],
  "surgical.col.specialty": ["Especialidad", "Specialty"],
  "surgical.col.priority": ["Prioridad", "Priority"],
  "surgical.col.status": ["Estado", "Status"],
  "surgical.col.room": ["Quirófano", "Room"],
  "surgical.col.when": ["Cuándo", "When"],
  "surgical.rooms": ["Quirófanos", "Operating rooms"],
  "surgical.roster": ["Anestesiólogos", "Anaesthesiologists"],
  "surgical.noRooms": ["No hay quirófanos registrados.", "No operating rooms registered."],
  "surgical.noRoster": ["No hay anestesiólogos en el equipo.", "No anaesthesiologists on the roster."],
  "surgical.status.requested": ["solicitada", "requested"],
  "surgical.status.scheduled": ["programada", "scheduled"],
  "surgical.status.confirmed": ["confirmada", "confirmed"],
  "surgical.status.completed": ["completada", "completed"],
  "surgical.status.cancelled": ["cancelada", "cancelled"],
  "surgical.priority.emergency": ["emergencia", "emergency"],
  "surgical.priority.urgent": ["urgente", "urgent"],
  "surgical.priority.routine": ["rutinaria", "routine"],

  // --- M7: wellness check-ins
  "nav.wellness": ["Bienestar", "Wellness"],
  "wellness.title": ["Chequeos de bienestar", "Wellness check-ins"],
  "wellness.subtitle": [
    "Chequeos enviados como plantillas aprobadas. La respuesta de un paciente llega a Pendientes; aquí se ve el estado de cada chequeo, no su respuesta.",
    "Check-ins sent as approved templates. A patient's reply lands in Pending; this shows each check-in's status, not its reply.",
  ],
  "wellness.empty": ["No hay chequeos de bienestar.", "No wellness check-ins."],
  "wellness.col.patient": ["Paciente", "Patient"],
  "wellness.col.status": ["Estado", "Status"],
  "wellness.col.scheduled": ["Programado", "Scheduled"],
  "wellness.col.sent": ["Enviado", "Sent"],
  "wellness.col.replied": ["Respondió", "Replied"],
  "wellness.status.scheduled": ["programado", "scheduled"],
  "wellness.status.sent": ["enviado", "sent"],
  "wellness.status.replied": ["respondió", "replied"],
  "wellness.status.cancelled": ["cancelado", "cancelled"],

  // --- M9: telemedicine sessions
  "nav.telemedicine": ["Telemedicina", "Telemedicine"],
  "telemedicine.title": ["Telemedicina", "Telemedicine"],
  "telemedicine.subtitle": [
    "Sesiones de video vinculadas a una cita. Los enlaces de ingreso se envían por los canales de la clínica; aquí se ve el estado y cuándo ingresó cada parte.",
    "Video sessions tied to an appointment. Join links are sent through the clinic's channels; this shows status and when each side joined.",
  ],
  "telemedicine.empty": ["No hay sesiones de telemedicina.", "No telemedicine sessions."],
  "telemedicine.col.patient": ["Paciente", "Patient"],
  "telemedicine.col.status": ["Estado", "Status"],
  "telemedicine.col.window": ["Ventana", "Window"],
  "telemedicine.col.patientJoined": ["Ingresó el paciente", "Patient joined"],
  "telemedicine.col.doctorJoined": ["Ingresó el médico", "Doctor joined"],
  "telemedicine.col.provider": ["Proveedor", "Provider"],
  "telemedicine.status.scheduled": ["programada", "scheduled"],
  "telemedicine.status.joined": ["en curso", "in progress"],
  "telemedicine.status.completed": ["completada", "completed"],

  // --- M8: scanned documents
  "nav.documents": ["Documentos", "Documents"],
  "documents.title": ["Documentos escaneados", "Scanned documents"],
  "documents.subtitle": [
    "Historias en papel escaneadas, cifradas. Un documento se vincula a un paciente solo con la confirmación del personal, y cada acceso queda registrado.",
    "Scanned paper records, encrypted. A document is linked to a patient only on staff confirmation, and every access is audited.",
  ],
  "documents.empty": ["No hay documentos.", "No documents."],
  "documents.col.file": ["Archivo", "File"],
  "documents.col.kind": ["Tipo", "Kind"],
  "documents.col.status": ["Estado", "Status"],
  "documents.col.patient": ["Paciente", "Patient"],
  "documents.col.date": ["Fecha del documento", "Document date"],
  "documents.col.uploaded": ["Cargado", "Uploaded"],
  "documents.kind.typed": ["digitado", "typed"],
  "documents.kind.handwritten": ["manuscrito", "handwritten"],
  "documents.status.uploaded": ["cargado", "uploaded"],
  "documents.status.extracted": ["con texto", "extracted"],
  "documents.status.linked": ["vinculado", "linked"],
  "documents.unlinked": ["Sin vincular", "Unlinked"],

  // --- M5: clinic settings
  "nav.settings": ["Configuración", "Settings"],
  "settings.title": ["Configuración de la clínica", "Clinic settings"],
  "settings.subtitle": [
    "Lo que un administrador puede cambiar de su propia clínica. Cada cambio queda registrado.",
    "What an administrator can change about their own clinic. Every change is recorded.",
  ],
  "settings.phone": ["Teléfono público", "Public phone"],
  "settings.phoneHint": [
    "En formato internacional, p. ej. +57 601 555 0101. Todos los mensajes al paciente lo incluyen, así que sin él no se envía nada.",
    "In international format, e.g. +57 601 555 0101. Every patient message gives it, so nothing is sent without it.",
  ],
  "settings.arrive": ["Minutos de antelación", "Minutes to arrive early"],
  "settings.arriveHint": [
    "Cuánto antes de la cita se le pide llegar al paciente.",
    "How long before the appointment the patient is asked to arrive.",
  ],
  "settings.sms": ["Enviar SMS", "Send SMS"],
  "settings.smsHint": [
    "Activa el SMS como canal, además de WhatsApp.",
    "Turns SMS on as a channel, alongside WhatsApp.",
  ],
  "settings.secondApprover": [
    "Exigir un segundo aprobador para exportar",
    "Require a second approver for exports",
  ],
  "settings.secondApproverHint": [
    "Una exportación de datos completos necesita que la apruebe un segundo administrador. Requiere dos administradores, y una vez activado solo el operador del servidor puede quitarlo.",
    "A full-data export needs a second administrator to approve it. It needs two administrators, and once on only the server operator can remove it.",
  ],
  "settings.secondApproverLocked": [
    "Activado. Solo el operador del servidor puede quitarlo.",
    "On. Only the server operator can remove it.",
  ],
  "settings.needsTwoAdmins": [
    "Requiere al menos dos administradores.",
    "Needs at least two administrators.",
  ],
  "settings.locations": ["Sedes", "Sites"],
  "settings.address": ["Dirección", "Address"],
  "settings.noLocations": ["No hay sedes registradas.", "No sites registered."],
  "settings.save": ["Guardar", "Save"],
  "settings.saving": ["Guardando…", "Saving…"],

  // --- M10/M11: clinic protocol knowledge base
  "nav.protocols": ["Protocolos", "Protocols"],
  "protocols.title": ["Protocolos de la clínica", "Clinic protocols"],
  "protocols.subtitle": [
    "La redacción propia de la clínica que el agente añade a sus mensajes. Es un dato verificado como cualquier otro: un texto que daría consejo médico o una indicación de preparación se rechaza al guardar, no después.",
    "The clinic's own wording that the agent adds to its messages. It is a verified fact like any other: text that would give medical advice or a preparation instruction is refused on save, not later.",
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
  "protocols.none": [
    "Aún no hay un protocolo para este tema. Escriba uno y guárdelo.",
    "No protocol for this topic yet. Write one and save it.",
  ],
  "protocols.save": ["Guardar", "Save"],
  "protocols.saving": ["Guardando…", "Saving…"],

  // --- M5/M11: controlled data exports
  "nav.exports": ["Exportaciones", "Exports"],
  "exports.title": ["Exportación de datos", "Data export"],
  "exports.subtitle": [
    "La exportación completa y sin enmascarar de los pacientes de un rango de fechas. Exige su contraseña y un código de su teléfono, y donde la clínica lo pide, la aprobación de otra persona de la administración. El archivo se descarga una sola vez y cada paso queda registrado.",
    "The full, unmasked export of a date range's patients. It requires your password and a code from your phone, and where the clinic requires it, another administrator's approval. The file downloads once and every step is logged.",
  ],
  "exports.request": ["Nueva solicitud", "New request"],
  "exports.start": ["Fecha inicial", "Start date"],
  "exports.end": ["Fecha final", "End date"],
  "exports.format": ["Formato", "Format"],
  "exports.format.csv": ["CSV", "CSV"],
  "exports.format.xlsx": ["Excel (XLSX)", "Excel (XLSX)"],
  "exports.reason": ["Motivo", "Reason"],
  "exports.reason.patient_request": ["Solicitud del paciente", "Patient request"],
  "exports.reason.authority_request": ["Solicitud de una autoridad", "Authority request"],
  "exports.reason.system_migration": ["Migración de sistema", "System migration"],
  "exports.reason.continuity_of_care": ["Continuidad de la atención", "Continuity of care"],
  "exports.reason.internal_audit": ["Auditoría interna", "Internal audit"],
  "exports.reason.other": ["Otro", "Other"],
  "exports.justification": ["Justificación", "Justification"],
  "exports.justificationHint": [
    "Al menos 20 caracteres. Por qué se necesita esta exportación.",
    "At least 20 characters. Why this export is needed.",
  ],
  "exports.ticket": ["Referencia", "Reference"],
  "exports.ticketHint": [
    "La solicitud, oficio o caso que esto atiende.",
    "The request, letter or case this answers.",
  ],
  "exports.password": ["Su contraseña", "Your password"],
  "exports.code": ["Código de su teléfono", "Code from your phone"],
  "exports.codeHint": ["Los seis dígitos que muestra la app.", "The six digits the app shows."],
  "exports.submit": ["Solicitar exportación", "Request export"],
  "exports.submitting": ["Enviando…", "Submitting…"],
  // Table + statuses
  "exports.colRequested": ["Solicitada por", "Requested by"],
  "exports.colWhen": ["Fecha", "When"],
  "exports.colRange": ["Rango", "Range"],
  "exports.colStatus": ["Estado", "Status"],
  "exports.colRows": ["Filas", "Rows"],
  "exports.colActions": ["Acciones", "Actions"],
  "exports.status.pending_approval": ["Pendiente de aprobación", "Pending approval"],
  "exports.status.approved": ["Aprobada", "Approved"],
  "exports.status.ready": ["Lista", "Ready"],
  "exports.status.downloaded": ["Descargada", "Downloaded"],
  "exports.status.rejected": ["Rechazada", "Rejected"],
  "exports.status.expired": ["Vencida", "Expired"],
  "exports.status.failed": ["Falló", "Failed"],
  "exports.download": ["Descargar", "Download"],
  "exports.approve": ["Aprobar", "Approve"],
  "exports.reject": ["Rechazar", "Reject"],
  "exports.approveTitle": ["Aprobar exportación", "Approve export"],
  "exports.approveHint": [
    "Confírmelo con su contraseña y un código de su teléfono.",
    "Confirm with your password and a code from your phone.",
  ],
  "exports.confirm": ["Confirmar", "Confirm"],
  "exports.working": ["Un momento…", "One moment…"],
  "exports.none": ["Aún no hay exportaciones.", "No exports yet."],

  // --- M5/M11: user accounts
  "nav.users": ["Cuentas", "Accounts"],
  "users.title": ["Cuentas del personal", "Staff accounts"],
  "users.subtitle": [
    "Cada cuenta se crea con un enlace de activación de un solo uso, nunca con una contraseña: la persona elige la suya y registra su teléfono. El enlace se muestra una vez para entregarlo; no se envía por correo.",
    "Each account is created with a one-time activation link, never a password: the person chooses their own and registers their phone. The link is shown once to hand over; it is not emailed.",
  ],
  "users.invite": ["Nueva cuenta", "New account"],
  "users.name": ["Nombre completo", "Full name"],
  "users.email": ["Correo", "Email"],
  "users.role": ["Rol", "Role"],
  "users.role.clinic_admin": ["Administrador", "Administrator"],
  "users.role.staff": ["Recepción", "Reception"],
  "users.send": ["Crear cuenta", "Create account"],
  "users.sending": ["Creando…", "Creating…"],
  "users.colName": ["Nombre", "Name"],
  "users.colEmail": ["Correo", "Email"],
  "users.colRole": ["Rol", "Role"],
  "users.colStatus": ["Estado", "Status"],
  "users.colLastSignIn": ["Último ingreso", "Last sign-in"],
  "users.colActions": ["Acciones", "Actions"],
  "users.status.active": ["Activa", "Active"],
  "users.status.invited": ["Invitada", "Invited"],
  "users.status.locked": ["Bloqueada", "Locked"],
  "users.status.disabled": ["Cerrada", "Disabled"],
  "users.reset": ["Nuevo enlace", "New link"],
  "users.disable": ["Cerrar", "Disable"],
  "users.enable": ["Reabrir", "Enable"],
  "users.makeAdmin": ["Hacer administrador", "Make administrator"],
  "users.makeStaff": ["Hacer recepción", "Make reception"],
  "users.never": ["Nunca", "Never"],
  "users.none": ["Aún no hay cuentas.", "No accounts yet."],
  "users.linkTitle": ["Enlace de activación", "Activation link"],
  "users.linkHint": [
    "Entréguelo en persona o por un canal seguro. Se muestra una sola vez.",
    "Hand it over in person or through a secure channel. It is shown only once.",
  ],
  "users.copy": ["Copiar", "Copy"],
  "users.copied": ["Copiado", "Copied"],
  "users.expires": ["Vence", "Expires"],
  "users.close": ["Cerrar", "Close"],

  // --- M5/M11: account activation (public page)
  "activate.title": ["Active su cuenta", "Activate your account"],
  "activate.subtitle": [
    "Escanee el código con una app de autenticación, elija su contraseña y confirme el código que la app muestra.",
    "Scan the code with an authenticator app, choose your password and confirm the code the app shows.",
  ],
  "activate.loading": ["Abriendo el enlace…", "Opening the link…"],
  "activate.invalidLink": [
    "Este enlace no es válido. Pida uno nuevo a la administración de su clínica.",
    "This link is not valid. Ask your clinic's administration for a new one.",
  ],
  "activate.scan": ["1. Escanee este código", "1. Scan this code"],
  "activate.secretHint": [
    "¿No puede escanear? Escriba esta clave en su app:",
    "Can't scan? Type this key into your app:",
  ],
  "activate.set": ["2. Elija su contraseña y confirme", "2. Choose your password and confirm"],
  "activate.password": ["Contraseña nueva", "New password"],
  "activate.code": ["Código de la app", "Code from the app"],
  "activate.codeHint": ["Los seis dígitos que muestra la app.", "The six digits the app shows."],
  "activate.submit": ["Activar la cuenta", "Activate account"],
  "activate.submitting": ["Activando…", "Activating…"],
  "activate.done": ["Cuenta activada. Ya puede ingresar.", "Account activated. You can sign in now."],
  "activate.incomplete": [
    "Complete la contraseña y el código.",
    "Fill in the password and the code.",
  ],
  "activate.goSignIn": ["Ir a ingresar", "Go to sign in"],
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
