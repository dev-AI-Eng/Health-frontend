"use server";

/**
 * The write path: browser form to Server Action to API.
 *
 * The browser never calls the Python API. It cannot: the API sends no CORS
 * headers and requires a loopback Host, both deliberate. A Server Action runs
 * in this Node process, so it can, and that keeps those two protections intact
 * instead of reaching around them.
 *
 * It also means patient data never crosses to the client except as the field a
 * page chose to render, which is what role-based access will need in M5.
 *
 * Every action returns a result object rather than throwing. A form needs to
 * show a receptionist what happened — "that time is taken, pick another" — and
 * an exception crossing the Server Action boundary arrives in the browser as a
 * generic digest with the message stripped, which is no use to anybody.
 */

import { revalidatePath } from "next/cache";

import {
  ApiError,
  approveExport,
  bookAppointment,
  cancelAppointment,
  confirmHold,
  inviteUser as apiInviteUser,
  listPatients,
  putProtocol,
  rejectExport,
  requestExport,
  rescheduleAppointment,
  resetUser,
  resolveEscalation,
  setUserDisabled,
  setUserRole,
  updateSettings,
  type Appointment,
  type ExportFormat,
  type ExportReason,
  type Patient,
  type UserRole,
} from "@/lib/api";
import {
  correctRow,
  findSlots,
  runConversationTurn,
  sendClinicMessage,
  type ConversationTurn,
  type Sender,
  type Slot,
} from "@/lib/api-import";
import { currentClinic } from "@/lib/clinic";

/** What a form gets back. `ok: false` always carries something to display. */
export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; requestId?: string };

/**
 * Turn a thrown error into a sentence a receptionist can act on.
 *
 * 409 is the one that matters: the scheduling routes use it to mean another
 * patient committed that time first, so the request was fine and the answer is
 * simply no. The API's own Spanish detail is preferred when it sent one,
 * because it is more specific than anything generic here — it names the
 * expired hold, or the appointment that does not exist.
 */
function failure(error: unknown, fallback: string): ActionResult {
  if (error instanceof ApiError) {
    const detail = typeof error.message === "string" ? error.message : "";
    console.error(`[action] ${detail}`);
    return {
      ok: false,
      message: error.spanish,
      requestId: error.requestId,
    };
  }
  console.error(`[action] ${error instanceof Error ? error.message : String(error)}`);
  return { ok: false, message: fallback };
}

/**
 * Combine a date and a time from a form into an instant with Colombia's offset.
 *
 * The API refuses a time with no offset, and rightly: a naive time leaves the
 * zone to be guessed. The form collects what a receptionist reads off the wall
 * clock, and the offset is added here rather than in the browser, because a
 * staff laptop set to another zone would otherwise book the wrong hour.
 *
 * Colombia is UTC-5 year round with no daylight saving, so the offset is fixed.
 * If the product ever serves a zone that observes DST, this becomes a lookup
 * rather than a constant.
 */
function colombianInstant(date: string, time: string): string {
  return `${date}T${time}:00-05:00`;
}

/** Read one required field from a form, or explain which one is missing. */
function required(form: FormData, name: string, label: string): string {
  const value = form.get(name);
  if (typeof value !== "string" || value.trim() === "") {
    throw new MissingField(`Falta ${label}.`);
  }
  return value;
}

class MissingField extends Error {
  readonly spanish: string;
  constructor(spanish: string) {
    super(spanish);
    this.name = "MissingField";
    this.spanish = spanish;
  }
}

export async function book(form: FormData): Promise<ActionResult & { booked?: Appointment }> {
  try {
    const clinic = await currentClinic();
    const typeId = required(form, "appointment_type_id", "el tipo de cita");
    const minutes = Number(form.get("duration_minutes"));
    if (!Number.isInteger(minutes) || minutes < 1) {
      return { ok: false, message: "La duración de la cita no es válida." };
    }

    const appointment = await bookAppointment(clinic.id, {
      patient_id: required(form, "patient_id", "el paciente"),
      doctor_id: required(form, "doctor_id", "el médico"),
      location_id: required(form, "location_id", "la sede"),
      appointment_type_id: typeId,
      start: colombianInstant(
        required(form, "date", "la fecha"),
        required(form, "time", "la hora"),
      ),
      duration_minutes: minutes,
      // A double-clicked submit, or a retry after a dropped connection, returns the
      // first appointment rather than creating a second one. The key is the form's own:
      // made from the patient and the hour, it refused the same hour after a cancellation.
      idempotency_key: required(form, "idempotency_key", "la clave del formulario"),
    });

    revalidatePath("/appointments");
    revalidatePath("/");
    return {
      ok: true,
      message: `Cita agendada para ${appointment.patient_name} con ${appointment.doctor_name}.`,
      booked: appointment,
    };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo agendar la cita.");
  }
}

export async function cancel(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const id = required(form, "appointment_id", "la cita");
    const reason = form.get("reason");
    await cancelAppointment(
      clinic.id,
      id,
      typeof reason === "string" && reason.trim() !== "" ? reason : undefined,
    );

    revalidatePath("/appointments");
    revalidatePath("/");
    return { ok: true, message: "Cita cancelada. El horario quedó libre." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo cancelar la cita.");
  }
}

/**
 * A patient cancelling their own appointment.
 *
 * Separate from `cancel` on purpose, and the separation is the control. This
 * one forwards the patient's phone, so the API resolves it against the
 * clinic's phone bindings and refuses the call for anybody else's appointment.
 * `cancel` forwards nothing and may cancel any appointment in the clinic,
 * which is the staff path.
 *
 * Two functions rather than one with an optional argument, because a caller
 * that forgot the argument would silently get the staff path -- the more
 * permissive one. Forgetting here means calling the wrong function, which is
 * visible at the call site and in review.
 *
 * The phone comes from the form, which is the patient confirming the number
 * the clinic holds for them. It is not identity on its own -- ADR-18 is
 * explicit that a number asserts contactability -- which is why the API
 * refuses a number bound to several patients instead of guessing which family
 * member is asking.
 */
export async function cancelOwn(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const id = required(form, "appointment_id", "la cita");
    const phone = required(form, "patient_phone", "su número de teléfono");
    const reason = form.get("reason");
    await cancelAppointment(
      clinic.id,
      id,
      typeof reason === "string" && reason.trim() !== "" ? reason : undefined,
      phone,
    );

    revalidatePath("/appointments");
    revalidatePath("/");
    return { ok: true, message: "Su cita quedó cancelada. El horario está libre." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    // The API's Spanish is better than anything this layer could invent: it
    // distinguishes "that appointment is not in your name" from "that number
    // is not registered" from "that number belongs to several people", and a
    // patient needs to know which.
    return failure(error, "No se pudo cancelar la cita.");
  }
}

export async function confirm(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const id = required(form, "appointment_id", "la reserva");
    const appointment = await confirmHold(clinic.id, id);

    revalidatePath("/appointments");
    revalidatePath("/");
    return {
      ok: true,
      message: `Reserva confirmada para ${appointment.patient_name}.`,
    };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    // A lapsed hold answers 409, and the API's own Spanish says so: its slot
    // was free in the meantime and may belong to somebody else now.
    return failure(error, "No se pudo confirmar la reserva.");
  }
}

export async function reschedule(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const id = required(form, "appointment_id", "la cita");
    const minutes = Number(form.get("duration_minutes"));
    if (!Number.isInteger(minutes) || minutes < 1) {
      return { ok: false, message: "La duración de la cita no es válida." };
    }

    const moved = await rescheduleAppointment(clinic.id, id, {
      start: colombianInstant(
        required(form, "date", "la nueva fecha"),
        required(form, "time", "la nueva hora"),
      ),
      duration_minutes: minutes,
    });

    revalidatePath("/appointments");
    revalidatePath("/");
    return {
      ok: true,
      // Said plainly, because the id changes: the engine cancels the old row
      // and writes a new one linked to it, which is what the history needs.
      message: `Cita reprogramada. Es un registro nuevo (${moved.id.slice(0, 8)}), con el anterior cancelado.`,
    };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo reprogramar la cita.");
  }
}

export async function resolve(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const id = required(form, "escalation_id", "el pendiente");
    await resolveEscalation(clinic.id, id);

    revalidatePath("/escalations");
    revalidatePath("/");
    return { ok: true, message: "Pendiente marcado como resuelto." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo marcar como resuelto.");
  }
}

/**
 * Find the times a doctor can actually offer.
 *
 * A read rather than a write, but it goes through an action because the form
 * is interactive: a page cannot call the API, and the alternative would be a
 * round trip through the URL on every search.
 */
export async function searchSlots(
  form: FormData,
): Promise<{ ok: true; slots: Slot[] } | { ok: false; message: string }> {
  try {
    const clinic = await currentClinic();
    const doctorId = required(form, "doctor_id", "el médico");
    const typeId = required(form, "appointment_type_id", "el tipo de cita");
    const earliest = form.get("earliest");
    const latest = form.get("latest");

    const slots = await findSlots(clinic.id, {
      doctor_id: doctorId,
      appointment_type_id: typeId,
      start_date: required(form, "start_date", "la fecha inicial"),
      end_date: required(form, "end_date", "la fecha final"),
      earliest: typeof earliest === "string" && earliest !== "" ? earliest : undefined,
      latest: typeof latest === "string" && latest !== "" ? latest : undefined,
      limit: 60,
    });
    return { ok: true, slots };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    const result = failure(error, "No se pudieron buscar los horarios.");
    return { ok: false, message: result.message };
  }
}

/** Answer one cell of a row the importer could not convert on its own. */
export async function correctImportRow(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const sessionId = required(form, "session_id", "la importación");
    const sheet = required(form, "sheet", "la hoja");
    const rowNumber = Number(form.get("row_number"));
    if (!Number.isInteger(rowNumber)) {
      return { ok: false, message: "El número de fila no es válido." };
    }

    // Keyed by the file's own heading, which is what the API asks for, and only
    // the cells that were filled in: an empty one is no answer.
    const cells: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      if (key.startsWith("cell.") && typeof value === "string" && value !== "") {
        cells[key.slice("cell.".length)] = value;
      }
    }
    if (Object.keys(cells).length === 0) {
      return { ok: false, message: "No hay nada que corregir." };
    }

    await correctRow(clinic.id, sessionId, {
      sheet,
      row_number: rowNumber,
      cells,
    });

    revalidatePath(`/import/${sessionId}/rows`);
    revalidatePath(`/import/${sessionId}`);
    return { ok: true, message: "Fila corregida." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo corregir la fila.");
  }
}

/**
 * Save the clinic's settings.
 *
 * The addresses arrive as `address.<locationId>` fields, one per site, so a
 * form that shows three sites sends three of them and the action rebuilds the
 * list the API expects. The checkboxes are read as present-or-absent, which is
 * how an unchecked box submits: it sends nothing.
 *
 * The API owns the two rules the form cannot: a second approver needs two
 * administrators, and it can be turned on here but never off (only the operator
 * drops it). Both come back as a 409 with Spanish the receptionist can read, so
 * the form does not re-implement them and cannot disagree with the backend.
 */
export async function saveSettings(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const minutes = Number(form.get("arrive_minutes_early"));
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 180) {
      return { ok: false, message: "Los minutos de antelación no son válidos." };
    }
    const locations: { id: string; address: string }[] = [];
    for (const [key, value] of form.entries()) {
      if (key.startsWith("address.") && typeof value === "string") {
        locations.push({ id: key.slice("address.".length), address: value.trim() });
      }
    }
    await updateSettings(clinic.id, {
      phone: String(form.get("phone") ?? "").trim(),
      arrive_minutes_early: minutes,
      sms_enabled: form.get("sms_enabled") !== null,
      export_second_approver: form.get("export_second_approver") !== null,
      locations,
    });
    revalidatePath("/settings");
    revalidatePath("/");
    return { ok: true, message: "Configuración guardada." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo guardar la configuración.");
  }
}

/**
 * Save a clinic protocol.
 *
 * The content gate lives in the API, not here: wording that would give medical
 * advice comes back as a 422 with Spanish the receptionist reads, so the form
 * cannot disagree with how the conversation agent gates the same text.
 */
export async function saveProtocol(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const topic = required(form, "topic", "el tema");
    const title = required(form, "title", "el título");
    const content = required(form, "content", "el contenido");
    await putProtocol(clinic.id, topic, {
      title,
      content,
      active: form.get("active") !== null,
    });
    revalidatePath("/protocols");
    return { ok: true, message: "Protocolo guardado." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo guardar el protocolo.");
  }
}

/**
 * Ask for a controlled data export.
 *
 * The password and phone code are re-proved here and never stored: the API
 * verifies them against the signed-in account and forgets them. A clinic that
 * requires a second approver answers 409 when it has none; a wrong password or
 * code answers 403. Both arrive as Spanish the administrator reads.
 */
export async function startExport(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    await requestExport(clinic.id, {
      password: required(form, "password", "la contraseña"),
      code: required(form, "code", "el código"),
      starts_on: required(form, "starts_on", "la fecha inicial"),
      ends_on: required(form, "ends_on", "la fecha final"),
      format: required(form, "format", "el formato") as ExportFormat,
      reason_code: required(form, "reason_code", "el motivo") as ExportReason,
      justification: required(form, "justification", "la justificación"),
      ticket_reference: required(form, "ticket_reference", "la referencia"),
    });
    revalidatePath("/exports");
    return { ok: true, message: "Solicitud de exportación registrada." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo registrar la solicitud.");
  }
}

/** Approve another administrator's export, re-proving who is approving. */
export async function approveExportRequest(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    await approveExport(clinic.id, required(form, "id", "la solicitud"), {
      password: required(form, "password", "la contraseña"),
      code: required(form, "code", "el código"),
    });
    revalidatePath("/exports");
    return { ok: true, message: "Exportación aprobada." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo aprobar la exportación.");
  }
}

/** Reject another administrator's export. No step-up: rejecting discloses nothing. */
export async function rejectExportRequest(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    await rejectExport(clinic.id, required(form, "id", "la solicitud"));
    revalidatePath("/exports");
    return { ok: true, message: "Exportación rechazada." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo rechazar la exportación.");
  }
}

/**
 * What an invite or reset returns: the one-time activation token and when it
 * expires, so the screen can show the link for the administrator to hand over.
 * The token is shown once; the API keeps only its hash.
 */
export type InviteResult =
  | { ok: true; message: string; token: string; expiresAt: string }
  | { ok: false; message: string; requestId?: string };

function inviteFailure(error: unknown, fallback: string): InviteResult {
  if (error instanceof MissingField) {
    return { ok: false, message: error.spanish };
  }
  if (error instanceof ApiError) {
    console.error(`[action] ${error.message}`);
    return { ok: false, message: error.spanish, requestId: error.requestId };
  }
  console.error(`[action] ${error instanceof Error ? error.message : String(error)}`);
  return { ok: false, message: fallback };
}

/** Create an account and its activation link. */
export async function inviteUser(form: FormData): Promise<InviteResult> {
  try {
    const clinic = await currentClinic();
    const invitation = await apiInviteUser(clinic.id, {
      full_name: required(form, "full_name", "el nombre"),
      email: required(form, "email", "el correo"),
      role: required(form, "role", "el rol") as UserRole,
    });
    revalidatePath("/users");
    return {
      ok: true,
      message: "Cuenta creada. Comparta el enlace de activación.",
      token: invitation.activation_token,
      expiresAt: invitation.activation_expires_at,
    };
  } catch (error) {
    return inviteFailure(error, "No se pudo crear la cuenta.");
  }
}

/** A fresh activation link for someone who lost their phone or password. */
export async function resetUserAccount(form: FormData): Promise<InviteResult> {
  try {
    const clinic = await currentClinic();
    const invitation = await resetUser(clinic.id, required(form, "id", "la cuenta"));
    revalidatePath("/users");
    return {
      ok: true,
      message: "Enlace nuevo generado. Compártalo con la persona.",
      token: invitation.activation_token,
      expiresAt: invitation.activation_expires_at,
    };
  } catch (error) {
    return inviteFailure(error, "No se pudo generar el enlace.");
  }
}

/** Close or reopen an account. The `disabled` field says which. */
export async function toggleUserDisabled(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    const disabled = form.get("disabled") === "true";
    await setUserDisabled(clinic.id, required(form, "id", "la cuenta"), disabled);
    revalidatePath("/users");
    return { ok: true, message: disabled ? "Cuenta cerrada." : "Cuenta reabierta." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo cambiar la cuenta.");
  }
}

/** Change what an account may do. The person signs in again with the new role. */
export async function changeUserRole(form: FormData): Promise<ActionResult> {
  try {
    const clinic = await currentClinic();
    await setUserRole(
      clinic.id,
      required(form, "id", "la cuenta"),
      required(form, "role", "el rol") as UserRole,
    );
    revalidatePath("/users");
    return { ok: true, message: "Rol actualizado." };
  } catch (error) {
    if (error instanceof MissingField) {
      return { ok: false, message: error.spanish };
    }
    return failure(error, "No se pudo cambiar el rol.");
  }
}

/** Whose phone it is: a patient picked from the list, or a number typed in. */
function sender(form: FormData): Sender {
  const patient = form.get("patient_id");
  return typeof patient === "string" && patient !== ""
    ? { patient_id: patient }
    : { sender_phone: required(form, "sender_phone", "el número") };
}

/**
 * Run one conversation turn through the graph (M3).
 *
 * Returns the whole turn, not a message: the screen is a review surface and
 * needs the drafts and the gate's findings, which is the only way to see that
 * nothing refused was sent.
 *
 * Nothing is revalidated. A turn can change an appointment — confirming or
 * cancelling one — but the simulator exists to show the pipeline rather than
 * to drive the diary, and revalidating the whole layout on every keystroke of
 * a demo would be noise. A reviewer checking the effect opens /appointments.
 */
export async function simulateTurn(
  form: FormData,
): Promise<ActionResult & { turn?: ConversationTurn }> {
  try {
    const clinic = await currentClinic();
    const turn = await runConversationTurn(clinic.id, {
      ...sender(form),
      text: String(form.get("text") ?? ""),
    });
    return { ok: true, message: "", turn };
  } catch (error) {
    return failure(error, "No se pudo procesar el mensaje.");
  }
}

/** The message the clinic starts the conversation with, for the simulator. */
export async function simulateClinicMessage(
  form: FormData,
): Promise<ActionResult & { turn?: ConversationTurn }> {
  try {
    const clinic = await currentClinic();
    const turn = await sendClinicMessage(clinic.id, {
      ...sender(form),
      appointment_id: String(form.get("appointment_id") ?? "") || undefined,
    });
    return { ok: true, message: "", turn };
  } catch (error) {
    return failure(error, "No se pudo enviar el mensaje de la clínica.");
  }
}

/**
 * Look a patient up. An action and not a page address: what is typed here is a name, a phone
 * or a document, and an address is kept in the browser's history and in a server's log.
 */
export async function searchPatients(
  form: FormData,
): Promise<{ ok: true; items: Patient[]; total: number } | { ok: false; message: string }> {
  const typed = (field: string) => String(form.get(field) ?? "").trim() || undefined;
  try {
    const clinic = await currentClinic();
    const found = await listPatients(clinic.id, {
      name: typed("name"),
      documentNumber: typed("document_number"),
      phone: typed("phone"),
      limit: 50,
    });
    return { ok: true, items: found.items, total: found.total };
  } catch (error) {
    return { ok: false, message: failure(error, "No se pudo buscar.").message };
  }
}
