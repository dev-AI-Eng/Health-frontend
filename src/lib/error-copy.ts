/**
 * The user-facing sentence for a failed API call, in the chosen language.
 *
 * Spanish is the product's base language and the API writes its error `detail`
 * in Spanish (rule 10). When the clinic switched the dashboard to English, that
 * detail stayed Spanish, so one screen read half in each language. This maps the
 * errors a user can actually provoke to English, and localises the generic
 * fallbacks, so an English session never shows a Spanish sentence.
 *
 * ponytail: the specific map is keyed on the backend's exact Spanish string. If
 * the backend rewords a message the English is simply missed and the generic
 * English line shows instead -- never the Spanish one -- so a drift degrades,
 * it does not break. The robust upgrade is a stable error `code` from the API,
 * worth it only once these strings start changing. Backend-emitted *labels*
 * (audit actions, report headers, export statuses) are data, not errors, and
 * are not translated here.
 */
/** "es" | "en" — defined locally so `node --test` resolves this without the @/ alias. */
type Locale = "es" | "en";

type Pair = { readonly es: string; readonly en: string };

/** The generic line for a status, when nothing more specific is known. */
const GENERIC: Record<string, Pair> = {
  "401": { es: "Su sesión terminó. Ingrese de nuevo.", en: "Your session has ended. Sign in again." },
  "403": {
    es: "No tiene permiso para esta acción.",
    en: "You don't have permission for this action.",
  },
  "404": {
    es: "Esta información no está disponible en este momento.",
    en: "This information isn't available right now.",
  },
  "409": { es: "Ese horario ya no está disponible. Elija otro.", en: "That time is no longer available. Choose another." },
  "422": {
    es: "Algún dato no es válido. Revise lo que escribió e intente de nuevo.",
    en: "Some data is invalid. Check what you entered and try again.",
  },
  "429": {
    es: "Demasiadas solicitudes seguidas. Espere un minuto e intente de nuevo.",
    en: "Too many requests in a row. Wait a minute and try again.",
  },
  "500": {
    es: "El sistema no pudo responder. Intente de nuevo en unos minutos.",
    en: "The system couldn't respond. Try again in a few minutes.",
  },
  default: {
    es: "No se pudo obtener la información. Intente de nuevo en unos minutos.",
    en: "The information couldn't be loaded. Try again in a few minutes.",
  },
};

/** The generic sentence for a status, in the chosen language. */
export function genericMessage(status: number, locale: Locale): string {
  const key = status >= 500 ? "500" : String(status) in GENERIC ? String(status) : "default";
  const pair = GENERIC[key] ?? GENERIC.default;
  return locale === "en" ? pair.en : pair.es;
}

/** The two ways a call fails before the API answers: no connection, or too slow. */
const FETCH_FAIL: Record<"timeout" | "down", Pair> = {
  timeout: {
    es: "El sistema tardó demasiado en responder. Intente de nuevo.",
    en: "The system took too long to respond. Try again.",
  },
  down: {
    es: "No hay conexión con el sistema. Intente de nuevo en unos minutos.",
    en: "There's no connection to the system. Try again in a few minutes.",
  },
};

export function fetchFailMessage(kind: "timeout" | "down", locale: Locale): string {
  return locale === "en" ? FETCH_FAIL[kind].en : FETCH_FAIL[kind].es;
}

/** The English for a message the API wrote in Spanish, keyed on the exact string. */
const KNOWN: Record<string, string> = {
  // auth
  "Correo o contraseña incorrectos. Después de 5 intentos fallidos la cuenta se bloquea 15 minutos.":
    "Incorrect email or password. After 5 failed attempts, the account is locked for 15 minutes.",
  "El código no es correcto o ya se usó. Espere a que la aplicación muestre uno nuevo.":
    "The code is incorrect or already used. Wait for the app to show a new one.",
  "La contraseña o el código no son correctos. Si acaba de usar un código, espere el siguiente.":
    "The password or code is incorrect. If you just used a code, wait for the next one.",
  "Este enlace ya se usó o venció. Pida uno nuevo a la administración de su clínica.":
    "This link was already used or has expired. Ask your clinic's administration for a new one.",
  // access
  "Inicie sesión para continuar.": "Sign in to continue.",
  "Esta sección es solo para la administración de la clínica.":
    "This section is only for the clinic's administration.",
  "Eso solo lo puede hacer el personal de la clínica.": "Only the clinic's staff can do that.",
  // scheduling
  "Ese horario ya está ocupado. Elija otro.": "That time is already taken. Choose another.",
  "La reserva ya venció. Vuelva a buscar un horario.": "The hold has expired. Search for a time again.",
  "Esa cita no está pendiente de confirmar.": "That appointment is not awaiting confirmation.",
  "No existe ese tipo de cita en esta clínica.": "That appointment type does not exist at this clinic.",
  "Esa cita todavía no ha empezado.": "That appointment hasn't started yet.",
  "Esa cita ya está cancelada, completada o marcada como no asistida.":
    "That appointment is already cancelled, completed, or marked as a no-show.",
  // patients
  "El número de teléfono no es válido.": "The phone number is not valid.",
  "El número de documento no puede llevar espacios ni guiones: escríbalo sin espacios ni guiones, solo con números y letras (por ejemplo 1020304050 o AB1234567).":
    "The document number cannot contain spaces or dashes: write it without spaces or dashes, using only numbers and letters (for example 1020304050 or AB1234567).",
  "Escriba al menos dos letras del nombre o del apellido (máximo 80).":
    "Enter at least two letters of the first or last name (80 max).",
  "El teléfono del paciente no se puede borrar: escriba el número nuevo.":
    "The patient's phone cannot be cleared: enter the new number.",
  "Elija un paciente de la lista o escriba su número, uno de los dos.":
    "Choose a patient from the list or enter their number — one of the two.",
  // patient self-service
  "Esa cita no está a su nombre. Si necesita cambiarla, llame a la clínica.":
    "That appointment is not in your name. If you need to change it, call the clinic.",
  "Ese número no está registrado en esta clínica.": "That number is not registered at this clinic.",
  "Ese número está registrado para varias personas. Llame a la clínica para confirmar de quién es la cita.":
    "That number is registered to more than one person. Call the clinic to confirm whose appointment it is.",
  // protocols
  "Ese texto daría consejo médico o una instrucción de preparación clínica, así que no puede guardarse. Deje una nota administrativa, sin indicaciones clínicas.":
    "That text would give medical advice or a clinical-preparation instruction, so it cannot be saved. Leave an administrative note, with no clinical instructions.",
  // data exports
  "Otra persona de la administración debe decidir sobre su solicitud.":
    "Someone else in administration must decide on your request.",
  "Solo quien pidió esta exportación puede descargarla.":
    "Only the person who requested this export can download it.",
  "Esta exportación no tiene un archivo para descargar.": "This export has no file to download.",
  "Este enlace ya se usó o venció. Pida uno nuevo desde la lista.":
    "This link was already used or has expired. Request a new one from the list.",
  "Su acceso tenía menos de tres días cuando se hizo esta solicitud. Debe aprobarla otra persona de la administración, o pedirse de nuevo más adelante.":
    "Your access was less than three days old when this request was made. It must be approved by someone else in administration, or requested again later.",
  // onboarding
  "Esa importación no existe.": "That import does not exist.",
  "Esta importación ya se completó.": "This import is already complete.",
  // clinic
  "El número de WhatsApp no está conectado. Lo conecta quien administra el sistema.":
    "The WhatsApp number is not connected. The system administrator connects it.",
  "Este paciente no tiene un celular vinculado. Agréguelo en su ficha.":
    "This patient has no mobile number on file. Add it to their record.",
  "Falta el teléfono de la clínica: sin él no sale ningún mensaje.":
    "The clinic's phone number is missing: without it, no message goes out.",
};

/** The interpolated messages, matched by shape and re-emitted with the value kept. */
const PREFIX: ReadonlyArray<{ re: RegExp; en: (m: RegExpMatchArray) => string }> = [
  { re: /^El rango de fechas no puede superar (.+) días\.$/, en: (m) => `The date range cannot exceed ${m[1]} days.` },
  { re: /^Ese día es festivo: (.+)\.$/, en: (m) => `That day is a public holiday: ${m[1]}.` },
  { re: /^No hay una hoja llamada «(.+)»\.$/, en: (m) => `There is no sheet called «${m[1]}».` },
];

/** English for a Spanish detail, or null when it is not one we have worded. */
export function englishForDetail(detail: string): string | null {
  if (detail in KNOWN) return KNOWN[detail];
  for (const { re, en } of PREFIX) {
    const m = detail.match(re);
    if (m) return en(m);
  }
  return null;
}

/** Self-check: run with `node --test src/lib/error-copy.test.ts` or import demo(). */
export function demo(): void {
  const assert = (cond: boolean, msg: string) => {
    if (!cond) throw new Error(msg);
  };
  assert(genericMessage(404, "en") === "This information isn't available right now.", "404 en");
  assert(genericMessage(404, "es").includes("disponible"), "404 es");
  assert(genericMessage(503, "en").startsWith("The system couldn't"), "5xx en");
  assert(englishForDetail("Inicie sesión para continuar.") === "Sign in to continue.", "known");
  assert(englishForDetail("El rango de fechas no puede superar 120 días.") === "The date range cannot exceed 120 days.", "prefix");
  assert(englishForDetail("algo que no conocemos") === null, "unknown → null");
}
