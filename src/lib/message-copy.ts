/**
 * The sentence a pop-up shows after an action, for somebody who reads the panel in English.
 *
 * The actions are written in Spanish, the product's language, and `attempt` passes what they
 * return through here once. A sentence with no English stays in Spanish: "it was done" in the
 * wrong language is better than nothing said. The test reads the actions' own source and fails
 * when a sentence is missing, so a new one cannot be forgotten.
 */

/** What `required` says is missing: "Falta la cita." */
const FIELDS: Record<string, string> = {
  "cómo autorizó": "How they authorized it",
  "de quién es la aprobación": "Whose approval it is",
  "el archivo": "The file",
  "el cambio": "The change",
  "el canal": "The channel",
  "el chequeo": "The check-in",
  "el cirujano": "The surgeon",
  "el contenido": "The content",
  "el correo": "The email",
  "el código": "The code",
  "el documento": "The document",
  "el formato": "The format",
  "el insumo": "The supply",
  "el motivo": "The reason",
  "el médico": "The doctor",
  "el nombre": "The name",
  "el nombre del quirófano": "The room name",
  "el número de fila": "The row number",
  "el número del paciente": "The patient's number",
  "el paciente": "The patient",
  "el pendiente": "The pending case",
  "el quirófano": "The room",
  "el rol": "The role",
  "el teléfono de la clínica": "The clinic's phone number",
  "el tema": "The topic",
  "el tipo de cita": "The appointment type",
  "el tipo de excepción": "The exception kind",
  "el título": "The title",
  "la autorización": "The authorization",
  "la cirugía": "The surgery",
  "la cita": "The appointment",
  "la cuenta": "The account",
  "la duración": "The duration",
  "la especialidad": "The specialty",
  "la exportación": "The export",
  "la fecha": "The date",
  "la fecha final": "The end date",
  "la fecha inicial": "The start date",
  "la hoja": "The sheet",
  "la hora": "The time",
  "la importación": "The import",
  "la justificación": "The justification",
  "la nota: qué se hizo": "The note on what was done",
  "la prioridad": "The priority",
  "la referencia": "The reference",
  "la sede": "The site",
  "la sesión": "The session",
  "la versión de la política": "The policy version",
  "los minutos de anticipación": "The number of minutes to arrive early",
  "para qué autoriza": "What they authorize",
  "quién cancela": "Who is cancelling",
  "qué hacer": "What to do",
  "qué hacer con los documentos escaneados": "What to do with the scanned documents",
  "qué pasó": "What happened",
  "si es impreso o manuscrito": "Whether it is printed or handwritten",
  "su contraseña": "Your password",
};

const SENTENCES: Record<string, string> = {
  "Ocurrió un error inesperado. Intente de nuevo en unos minutos.":
    "An unexpected error occurred. Try again in a few minutes.",
  // appointments
  "No se pudo agendar la cita.": "The appointment could not be booked.",
  "No se pudo cancelar la cita.": "The appointment could not be cancelled.",
  "Cita cancelada. El horario quedó libre.": "Appointment cancelled. The time is free again.",
  "No se pudo confirmar la cita.": "The appointment could not be confirmed.",
  "No se pudo reprogramar la cita.": "The appointment could not be rescheduled.",
  "Llegada registrada.": "Arrival recorded.",
  "Inicio de la consulta registrado.": "Start of the visit recorded.",
  "Consulta terminada.": "Visit finished.",
  "Quedó registrado que asistió.": "Recorded as attended.",
  "Quedó registrado que no asistió.": "Recorded as a no-show.",
  "Registrado.": "Recorded.",
  "No se pudo registrar.": "It could not be recorded.",
  "No se pudo abrir el historial.": "The history could not be opened.",
  "No se pudieron buscar los horarios.": "The times could not be searched.",
  // pending cases and patients
  "No se pudo marcar como resuelto.": "It could not be marked as resolved.",
  "Pendiente marcado como resuelto.": "Case marked as resolved.",
  "No se pudo mostrar el contacto.": "The contact details could not be shown.",
  "No se pudo buscar.": "The search could not be done.",
  "No se pudieron guardar los datos.": "The details could not be saved.",
  "Escriba al menos un dato para corregir.": "Enter at least one detail to correct.",
  "Datos corregidos.": "Details corrected.",
  "No se pudo registrar la autorización.": "The authorization could not be recorded.",
  "Autorización registrada.": "Authorization recorded.",
  "No se pudo retirar la autorización.": "The authorization could not be withdrawn.",
  "Autorización retirada.": "Authorization withdrawn.",
  "No se pudo eliminar al paciente.": "The patient could not be deleted.",
  "Paciente eliminado.": "Patient deleted.",
  // import and simulator
  "No se pudo corregir la fila.": "The row could not be corrected.",
  "No hay nada que corregir.": "There is nothing to correct.",
  "Fila corregida.": "Row corrected.",
  "No se pudo procesar el mensaje.": "The message could not be processed.",
  "No se pudo enviar el mensaje de la clínica.": "The clinic's message could not be sent.",
  // administration
  "Cuenta lista. Copie el enlace: se muestra una sola vez.": "Account ready. Copy the link: it is shown only once.",
  "No se pudo crear la cuenta.": "The account could not be created.",
  "No se pudo restablecer el acceso.": "The access could not be reset.",
  "Cuenta cerrada. Sus sesiones terminaron.": "Account closed. Its sessions have ended.",
  "Cuenta reabierta.": "Account reopened.",
  "Cuenta vinculada al médico.": "Account linked to the doctor.",
  "La cuenta ya no es de un médico.": "The account no longer belongs to a doctor.",
  "Rol cambiado.": "Role changed.",
  "No se pudo cambiar la cuenta.": "The account could not be changed.",
  "No se pudo cambiar el médico de la cuenta.": "The account's doctor could not be changed.",
  "Ese cambio no existe.": "That change does not exist.",
  "No se pudo guardar la configuración.": "The settings could not be saved.",
  "Configuración guardada.": "Settings saved.",
  "No se pudo guardar el protocolo.": "The protocol could not be saved.",
  "Protocolo guardado.": "Protocol saved.",
  "No se pudo cambiar la contraseña.": "The password could not be changed.",
  "No se pudo pedir la exportación.": "The export could not be requested.",
  "Exportación pedida. Falta que otra persona de la administración la apruebe.":
    "Export requested. Another administrator still has to approve it.",
  "Exportación pedida. El archivo estará listo en unos minutos.":
    "Export requested. The file will be ready in a few minutes.",
  "No se pudo registrar la decisión.": "The decision could not be recorded.",
  "Exportación rechazada.": "Export rejected.",
  "Exportación aprobada. El archivo estará listo en unos minutos.":
    "Export approved. The file will be ready in a few minutes.",
  "No se pudo preparar la descarga.": "The download could not be prepared.",
  // surgery
  "No se pudo solicitar la cirugía.": "The surgery could not be requested.",
  "Cirugía en la lista de espera.": "Surgery added to the waitlist.",
  "No se pudo programar la cirugía.": "The surgery could not be scheduled.",
  "Cirugía programada.": "Surgery scheduled.",
  "No se pudo registrar la aprobación.": "The approval could not be recorded.",
  "Aprobación registrada.": "Approval recorded.",
  "No se pudo actualizar la lista de insumos.": "The supplies list could not be updated.",
  "Lista de insumos actualizada.": "Supplies list updated.",
  "Cirugía confirmada.": "Surgery confirmed.",
  "Cirugía marcada como realizada.": "Surgery marked as completed.",
  "Cirugía cancelada. El quirófano y el equipo quedaron libres.": "Surgery cancelled. The room and the team are free again.",
  "No se pudo actualizar la cirugía.": "The surgery could not be updated.",
  "Esa acción no existe.": "That action does not exist.",
  "No se pudo guardar el quirófano.": "The room could not be saved.",
  "Quirófano guardado.": "Room saved.",
  "No se pudo cambiar el equipo de anestesiología.": "The anaesthesiology team could not be changed.",
  "Agregado al equipo de anestesiología.": "Added to the anaesthesiology team.",
  "Retirado del equipo de anestesiología.": "Removed from the anaesthesiology team.",
  // wellness, telemedicine and documents
  "No se pudo programar el chequeo.": "The check-in could not be scheduled.",
  "No se pudo cancelar el chequeo.": "The check-in could not be cancelled.",
  "Chequeo cancelado.": "Check-in cancelled.",
  "No se pudo crear la sesión.": "The session could not be created.",
  "Sesión creada.": "Session created.",
  "No se pudo cerrar la sesión.": "The session could not be closed.",
  "Sesión cerrada. Los enlaces ya no funcionan.": "Session closed. The links no longer work.",
  "No se pudo subir el documento.": "The document could not be uploaded.",
  "Documento guardado. Confirme de quién es.": "Document saved. Confirm whose it is.",
  "No se pudo leer el documento.": "The document could not be read.",
  "Documento leído. Compárelo con el original.": "Document read. Compare it with the original.",
  "No se pudo vincular el documento.": "The document could not be linked.",
  "No se pudieron guardar los datos del documento.": "The document details could not be saved.",
  "Datos del documento guardados.": "Document details saved.",
  "No se pudo eliminar el documento.": "The document could not be deleted.",
  "Documento eliminado.": "Document deleted.",
  "No se pudo abrir la ficha del paciente.": "The patient's file could not be opened.",
  "No se pudo preparar el mensaje.": "The message could not be prepared.",
  "No se pudo enviar el mensaje.": "The message could not be sent.",
  "Mensaje enviado por WhatsApp. Queda registrado quién lo envió.": "Message sent by WhatsApp. Who sent it is recorded.",
  "No se pudo agregar la excepción.": "The exception could not be added.",
  "Excepción agregada. Los horarios disponibles ya la tienen en cuenta.": "Exception added. The free times already take it into account.",
};

/** The sentences with a name in them. */
const NAMED: ReadonlyArray<readonly [RegExp, string]> = [
  [/^Cita agendada para (.+) con (.+)\.$/, "Appointment booked for $1 with $2."],
  [/^Cita confirmada para (.+)\.$/, "Appointment confirmed for $1."],
  [
    /^Cita reprogramada con (.+)\. La anterior queda en el historial\.$/,
    "Appointment rescheduled with $1. The previous one stays in the history.",
  ],
  [/^Chequeo programado para (.+)\.$/, "Check-in scheduled for $1."],
  [/^Documento vinculado a (.+)\.$/, "Document linked to $1."],
  [
    /^Excepción agregada\. Citas que ya tiene ese día: (.+)\. Aparecen en el mes del médico como fuera de horario, para moverlas\.$/,
    "Exception added. Appointments already on that day: $1. They appear in the doctor's month as outside hours, to be moved.",
  ],
];

/** The kinds of record an import names (`_RECORD_NOUNS` in the API's onboarding routes). */
const NOUNS: Record<string, string> = {
  paciente: "patient",
  pacientes: "patients",
  médico: "doctor",
  médicos: "doctors",
  especialidad: "specialty",
  especialidades: "specialties",
  horario: "schedule",
  horarios: "schedules",
  cita: "appointment",
  citas: "appointments",
};

const importedList = (_: string, list: string) =>
  `Imported ${list.replace(/(\d+) (\p{L}+)/gu, (_whole, n: string, noun: string) => `${n} ${NOUNS[noun] ?? noun}`).replace(" y ", " and ")}.`;

/** What an import did, which the API writes (`_commit_summary` in its onboarding routes) in up to four pieces. */
const IMPORTED: ReadonlyArray<readonly [RegExp, string | ((...found: string[]) => string)]> = [
  [/^Se import(?:aron|ó) ([^.]+)\./, importedList],
  [/^No se importó nada: todas las filas están por revisar o se excluyeron\./, "Nothing was imported: every row is still to review or was excluded."],
  [/ (\d+) filas? con errores no se import(?:aron|ó)\./, " $1 row(s) with errors were not imported."],
  [
    / (\d+) registro\(s\) ya existían y se reemplazaron con los datos del archivo; lo que se había corregido a mano en ellos se perdió\./,
    " $1 record(s) already existed and were replaced with the file's data; what had been corrected by hand in them was lost.",
  ],
  [/ Las columnas quedaron guardadas para el próximo archivo con esta forma\./, " The columns were saved for the next file of this shape."],
];

export function englishMessage(message: string): string {
  const field = /^Falta (.+)\.$/.exec(message)?.[1];
  if (field && Object.hasOwn(FIELDS, field)) return `${FIELDS[field]} is missing.`;
  if (Object.hasOwn(SENTENCES, message)) return SENTENCES[message];
  const named = NAMED.find(([shape]) => shape.test(message));
  if (named) return message.replace(named[0], named[1]);
  return IMPORTED.reduce(
    (text, [piece, english]) => (typeof english === "string" ? text.replace(piece, english) : text.replace(piece, english)),
    message,
  );
}
