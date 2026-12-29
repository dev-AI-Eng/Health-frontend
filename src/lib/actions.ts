"use server";

/**
 * What a person does in the panel: browser form to Server Action to API.
 *
 * The browser never calls the Python API. It cannot: the API sends no CORS headers and
 * requires a known Host, both deliberate. It also means patient data crosses to the browser
 * only as the field a page chose to show.
 *
 * Every action returns a result rather than throwing; see `attempt`.
 */

import { type ActionResult, attempt, done, instant, optional, required } from "@/lib/action-result";
import {
  type Appointment,
  bookAppointment,
  cancelAppointment,
  confirmAppointment,
  listPatients,
  type Patient,
  rescheduleAppointment,
  resolveEscalation,
} from "@/lib/api";
import {
  type ConversationTurn,
  correctRow,
  getPatient,
  type PatientDetail,
  findSlots,
  recordAttendance,
  runConversationTurn,
  sendClinicMessage,
  type Slot,
} from "@/lib/api-import";
import {
  correctPatient,
  getHistory,
  type HistoryEntry,
  type MessagePreview,
  previewAppointmentMessage,
  sendAppointmentMessage,
  type PatientContact,
  recordConsent,
  revealContact,
  withdrawConsent,
} from "@/lib/api-panel";

type Refused = { ok: false; message: string; requestId?: string };

const minutes = (form: FormData): number => Number(required(form, "duration_minutes", "la duración"));

// ------------------------------------------------------------- appointments

export async function book(form: FormData): Promise<ActionResult & { booked?: Appointment }> {
  return attempt("No se pudo agendar la cita.", async ({ clinic }) => {
    const booked = await bookAppointment(clinic.id, {
      patient_id: required(form, "patient_id", "el paciente"),
      doctor_id: required(form, "doctor_id", "el médico"),
      location_id: required(form, "location_id", "la sede"),
      appointment_type_id: required(form, "appointment_type_id", "el tipo de cita"),
      start: instant(form),
      duration_minutes: minutes(form),
      override_reason: optional(form, "override_reason"),
      // The same form sent twice returns the first appointment instead of booking another.
      idempotency_key: optional(form, "idempotency_key"),
    });
    return { ...done(`Cita agendada para ${booked.patient_name} con ${booked.doctor_name}.`), booked };
  });
}

export async function cancel(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cancelar la cita.", async ({ clinic }) => {
    await cancelAppointment(clinic.id, required(form, "appointment_id", "la cita"), {
      reason: optional(form, "reason"),
      cancelled_by: required(form, "cancelled_by", "quién cancela"),
    });
    return done("Cita cancelada. El horario quedó libre.");
  });
}

export async function confirm(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo confirmar la cita.", async ({ clinic }) => {
    const confirmed = await confirmAppointment(clinic.id, required(form, "appointment_id", "la cita"));
    return done(`Cita confirmada para ${confirmed.patient_name}.`);
  });
}

export async function reschedule(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo reprogramar la cita.", async ({ clinic }) => {
    const moved = await rescheduleAppointment(clinic.id, required(form, "appointment_id", "la cita"), {
      start: instant(form),
      duration_minutes: minutes(form),
      doctor_id: optional(form, "doctor_id"),
      location_id: optional(form, "location_id"),
      override_reason: optional(form, "override_reason"),
    });
    return done(`Cita reprogramada con ${moved.doctor_name}. La anterior queda en el historial.`);
  });
}

const ATTENDANCE: Record<string, string> = {
  check_in: "Llegada registrada.",
  start: "Inicio de la consulta registrado.",
  end: "Consulta terminada.",
  attended: "Quedó registrado que asistió.",
  no_show: "Quedó registrado que no asistió.",
};

export async function attendance(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo registrar.", async ({ clinic }) => {
    const step = required(form, "step", "qué pasó");
    await recordAttendance(clinic.id, required(form, "appointment_id", "la cita"), step);
    return done(ATTENDANCE[step] ?? "Registrado.");
  });
}

export async function history(
  appointmentId: string,
): Promise<{ ok: true; entries: HistoryEntry[] } | Refused> {
  return attempt("No se pudo abrir el historial.", async ({ clinic }) => ({
    ok: true as const,
    entries: await getHistory(clinic.id, appointmentId),
  }));
}

/**
 * Find the times a doctor can actually offer. A read, but the form is interactive and a
 * browser cannot call the API.
 */
/** The API's ceiling: past it the per-day counts would be short, and the screen says so. */
const SLOT_LIMIT = 200;

export async function searchSlots(form: FormData): Promise<{ ok: true; slots: Slot[] } | Refused> {
  return attempt("No se pudieron buscar los horarios.", async ({ clinic }) => ({
    ok: true as const,
    slots: await findSlots(clinic.id, {
      doctor_id: required(form, "doctor_id", "el médico"),
      appointment_type_id: required(form, "appointment_type_id", "el tipo de cita"),
      start_date: required(form, "start_date", "la fecha inicial"),
      end_date: required(form, "end_date", "la fecha final"),
      earliest: optional(form, "earliest"),
      latest: optional(form, "latest"),
      limit: SLOT_LIMIT,
    }),
  }));
}

// ------------------------------------------------------------ pending cases

export async function resolve(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo marcar como resuelto.", async ({ clinic }) => {
    await resolveEscalation(
      clinic.id,
      required(form, "escalation_id", "el pendiente"),
      required(form, "note", "la nota: qué se hizo"),
    );
    return done("Pendiente marcado como resuelto.");
  });
}

/** One patient's phone, document and email in full. The API records who asked and for which case. */
export async function showContact(
  patientId: string,
  escalationId?: string,
): Promise<{ ok: true; contact: PatientContact } | Refused> {
  return attempt("No se pudo mostrar el contacto.", async ({ clinic }) => ({
    ok: true as const,
    contact: await revealContact(clinic.id, patientId, escalationId),
  }));
}

// ----------------------------------------------------------------- patients

/**
 * Look a patient up. An action and not a page address: what is typed here is a name, a phone
 * or a document, and an address is kept in the browser's history and in a server's log.
 */
export async function searchPatients(
  form: FormData,
): Promise<{ ok: true; items: Patient[]; total: number } | Refused> {
  return attempt("No se pudo buscar.", async ({ clinic }) => {
    const found = await listPatients(clinic.id, {
      name: optional(form, "name"),
      document_number: optional(form, "document_number"),
      phone: optional(form, "phone"),
      q: optional(form, "q"),
      limit: 50,
    });
    return { ok: true as const, items: found.items, total: found.total };
  });
}

const CONTACT_FIELDS = [
  "phone",
  "email",
  "secondary_contact_name",
  "secondary_contact_phone",
  "municipality_divipola",
  "neighborhood",
];

/**
 * Correct what was typed and nothing else. The form cannot show the phone it corrects, which
 * is masked, so an empty box means "leave it": clearing one is asked for by its own checkbox.
 */
export async function correctContact(form: FormData): Promise<ActionResult> {
  return attempt("No se pudieron guardar los datos.", async ({ clinic }) => {
    const changes: Record<string, string | null> = {};
    for (const field of CONTACT_FIELDS) {
      const typed = optional(form, field);
      if (typed !== undefined) changes[field] = typed;
      else if (form.get(`clear.${field}`)) changes[field] = null;
    }
    if (Object.keys(changes).length === 0) {
      return { ok: false as const, message: "Escriba al menos un dato para corregir." };
    }
    await correctPatient(clinic.id, required(form, "patient_id", "el paciente"), changes);
    return done("Datos corregidos.");
  });
}

export async function addConsent(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo registrar la autorización.", async ({ clinic }) => {
    await recordConsent(clinic.id, required(form, "patient_id", "el paciente"), {
      purpose: required(form, "purpose", "para qué autoriza"),
      channel: required(form, "channel", "el canal"),
      evidence_kind: required(form, "evidence_kind", "cómo autorizó"),
      evidence_ref: optional(form, "evidence_ref"),
      policy_version: required(form, "policy_version", "la versión de la política"),
    });
    return done("Autorización registrada.");
  });
}

export async function removeConsent(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo retirar la autorización.", async ({ clinic }) => {
    await withdrawConsent(
      clinic.id,
      required(form, "patient_id", "el paciente"),
      required(form, "purpose", "la autorización"),
    );
    return done("Autorización retirada.");
  });
}

// ------------------------------------------------------------------- import

/** Answer one cell of a row the importer could not convert on its own. */
export async function correctImportRow(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo corregir la fila.", async ({ clinic }) => {
    // Keyed by the canonical field, and only the cells that were filled in:
    // sending an empty one would overwrite a value the reviewer left alone.
    const cells: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      if (key.startsWith("cell.") && typeof value === "string" && value !== "") {
        cells[key.slice("cell.".length)] = value;
      }
    }
    if (Object.keys(cells).length === 0) {
      return { ok: false as const, message: "No hay nada que corregir." };
    }
    await correctRow(clinic.id, required(form, "session_id", "la importación"), {
      sheet: required(form, "sheet", "la hoja"),
      row_number: Number(required(form, "row_number", "el número de fila")),
      cells,
    });
    return done("Fila corregida.");
  });
}

// ---------------------------------------------------------------- simulator

/** Whose phone it is: a patient picked from the list, or a number typed in. */
const sender = (form: FormData) => {
  const patient = optional(form, "patient_id");
  return patient ? { patient_id: patient } : { sender_phone: required(form, "sender_phone", "el número del paciente") };
};

/** One patient's file, for a screen that has to show who before acting (point 24). Audited. */
export async function patientFile(patientId: string): Promise<{ ok: true; message: string; patient: PatientDetail } | Refused> {
  return attempt("No se pudo abrir la ficha del paciente.", async ({ clinic }) => ({
    ok: true as const,
    message: "",
    patient: await getPatient(clinic.id, patientId),
  }));
}

/** The patient, and the message a Send button would send for this appointment and why not. */
export async function messagePreview(
  appointmentId: string,
  patientId: string,
): Promise<{ ok: true; message: string; preview: MessagePreview; patient: PatientDetail } | Refused> {
  return attempt("No se pudo preparar el mensaje.", async ({ clinic }) => {
    const [preview, patient] = await Promise.all([
      previewAppointmentMessage(clinic.id, appointmentId),
      getPatient(clinic.id, patientId),
    ]);
    return { ok: true as const, message: "", preview, patient };
  });
}

export async function sendMessage(appointmentId: string): Promise<ActionResult> {
  return attempt("No se pudo enviar el mensaje.", async ({ clinic }) => {
    await sendAppointmentMessage(clinic.id, appointmentId);
    return done("Mensaje enviado por WhatsApp. Queda registrado quién lo envió.");
  });
}

type TurnResult = { ok: true; message: string; turn: ConversationTurn } | Refused;

/**
 * Run one conversation turn through the graph. Returns the whole turn: the screen shows the
 * drafts and what the gate found, which is the only way to see that nothing refused was sent.
 */
export async function simulateTurn(form: FormData): Promise<TurnResult> {
  return attempt("No se pudo procesar el mensaje.", async ({ clinic }) => ({
    ok: true as const,
    message: "",
    turn: await runConversationTurn(clinic.id, {
      ...sender(form),
      text: String(form.get("text") ?? ""),
    }),
  }));
}

/** The message the clinic starts the conversation with, for the simulator. */
export async function simulateClinicMessage(form: FormData): Promise<TurnResult> {
  return attempt("No se pudo enviar el mensaje de la clínica.", async ({ clinic }) => ({
    ok: true as const,
    message: "",
    turn: await sendClinicMessage(clinic.id, { ...sender(form), appointment_id: optional(form, "appointment_id") }),
  }));
}
