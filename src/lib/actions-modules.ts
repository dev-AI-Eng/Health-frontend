"use server";

/** What the administration does in the clinical modules. The API refuses anybody else. */

import { redirect } from "next/navigation";

import { type ActionResult, attempt, done, instant, optional, required, worded } from "@/lib/action-result";
import {
  cancelCheckin,
  changeSurgery,
  completeTelemedicineSession,
  createTelemedicineSession,
  indexDocument,
  joinTelemedicine,
  linkDocument,
  readDocument,
  requestSurgery,
  saveOperatingRoom,
  scheduleCheckin,
  setAnesthesiologist,
  uploadDocument,
} from "@/lib/api-panel";
import { spanishOf } from "@/lib/errors";

// ------------------------------------------------------------------- surgery

export async function askSurgery(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo solicitar la cirugía.", async ({ clinic }) => {
    const surgery = await requestSurgery(clinic.id, {
      patient_id: required(form, "patient_id", "el paciente"),
      surgeon_id: required(form, "surgeon_id", "el cirujano"),
      specialty: required(form, "specialty", "la especialidad"),
      priority: required(form, "priority", "la prioridad"),
      supplies: (optional(form, "supplies") ?? "").split("\n").map((line) => line.trim()).filter(Boolean),
    });
    return { ...done("Cirugía en la lista de espera."), to: `/surgical/${surgery.id}` };
  });
}

export async function scheduleSurgery(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo programar la cirugía.", async ({ clinic }) => {
    const starts = instant(form);
    const minutes = Number(required(form, "minutes", "la duración"));
    await changeSurgery(clinic.id, required(form, "surgery_id", "la cirugía"), "schedule", {
      room_id: required(form, "room_id", "el quirófano"),
      starts_at: starts,
      ends_at: new Date(Date.parse(starts) + minutes * 60_000).toISOString(),
      anesthesiologist_id: optional(form, "anesthesiologist_id") ?? null,
    });
    return done("Cirugía programada.");
  });
}

export async function approveSurgery(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo registrar la aprobación.", async ({ clinic }) => {
    await changeSurgery(clinic.id, required(form, "surgery_id", "la cirugía"), "approvals", {
      role: required(form, "role", "de quién es la aprobación"),
      approver_doctor_id: required(form, "approver_doctor_id", "el médico"),
    });
    return done("Aprobación registrada.");
  });
}

export async function checkSupply(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo actualizar la lista de insumos.", async ({ clinic }) => {
    await changeSurgery(clinic.id, required(form, "surgery_id", "la cirugía"), "checklist", {
      item: required(form, "item", "el insumo"),
      checked: form.get("checked") === "true",
    });
    return done("Lista de insumos actualizada.");
  });
}

const STEPS: Record<string, string> = {
  confirm: "Cirugía confirmada.",
  complete: "Cirugía marcada como realizada.",
  cancel: "Cirugía cancelada. El quirófano y el equipo quedaron libres.",
};

export async function moveSurgery(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo actualizar la cirugía.", async ({ clinic }) => {
    const step = required(form, "step", "qué hacer");
    const message = STEPS[step];
    if (!message) return { ok: false as const, message: "Esa acción no existe." };
    await changeSurgery(clinic.id, required(form, "surgery_id", "la cirugía"), step);
    return done(message);
  });
}

export async function saveRoom(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo guardar el quirófano.", async ({ clinic }) => {
    await saveOperatingRoom(clinic.id, optional(form, "room_id"), {
      name: required(form, "name", "el nombre del quirófano"),
      active: form.get("active") !== null,
    });
    return done("Quirófano guardado.");
  });
}

export async function changeRoster(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cambiar el equipo de anestesiología.", async ({ clinic }) => {
    const active = form.get("active") === "true";
    await setAnesthesiologist(clinic.id, required(form, "doctor_id", "el médico"), active);
    return done(active ? "Agregado al equipo de anestesiología." : "Retirado del equipo de anestesiología.");
  });
}

// ------------------------------------------------------------------ wellness

export async function planCheckin(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo programar el chequeo.", async ({ clinic }) => {
    const planned = await scheduleCheckin(clinic.id, {
      patient_id: required(form, "patient_id", "el paciente"),
      scheduled_for: instant(form),
    });
    return done(`Chequeo programado para ${planned.patient_name}.`);
  });
}

export async function dropCheckin(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cancelar el chequeo.", async ({ clinic }) => {
    await cancelCheckin(clinic.id, required(form, "checkin_id", "el chequeo"));
    return done("Chequeo cancelado.");
  });
}

// -------------------------------------------------------------- telemedicine

export async function openSession(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo crear la sesión.", async ({ clinic }) => {
    await createTelemedicineSession(clinic.id, required(form, "appointment_id", "la cita"));
    return done("Sesión creada. Copie los enlaces y entréguelos.");
  });
}

export async function closeSession(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cerrar la sesión.", async ({ clinic }) => {
    await completeTelemedicineSession(clinic.id, required(form, "session_id", "la sesión"));
    return done("Sesión cerrada. Los enlaces ya no funcionan.");
  });
}

/** Asked for by a patient or a doctor with the link: nobody is signed in. */
export async function joinSession(form: FormData): Promise<ActionResult> {
  let room: string | null;
  try {
    room = await joinTelemedicine(String(form.get("clinic_id")), String(form.get("token")));
  } catch (error) {
    console.error(`[join] ${error instanceof Error ? error.name : "error"}`); // never the token
    return worded({ ok: false, message: spanishOf(error) });
  }
  if (!room) return worded({ ok: false, message: spanishOf(null) });
  redirect(room);
}

// ----------------------------------------------------------------- documents

export async function sendDocument(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo subir el documento.", async ({ clinic }) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false as const, message: "Falta el archivo." };
    const body = new FormData();
    body.set("file", file, file.name);
    body.set("kind", required(form, "kind", "si es impreso o manuscrito"));
    body.set("authorization_confirmed", String(form.get("authorization_confirmed") !== null));
    const stored = await uploadDocument(clinic.id, body);
    return { ...done("Documento guardado. Confirme de quién es."), to: `/documents/${stored.id}` };
  });
}

export async function readText(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo leer el documento.", async ({ clinic }) => {
    await readDocument(clinic.id, required(form, "document_id", "el documento"));
    return done("Documento leído. Compárelo con el original.");
  });
}

export async function confirmPatient(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo vincular el documento.", async ({ clinic }) => {
    const linked = await linkDocument(
      clinic.id,
      required(form, "document_id", "el documento"),
      required(form, "patient_id", "el paciente"),
    );
    return done(`Documento vinculado a ${linked.patient_name}.`);
  });
}

export async function saveIndex(form: FormData): Promise<ActionResult> {
  return attempt("No se pudieron guardar los datos del documento.", async ({ clinic }) => {
    await indexDocument(clinic.id, required(form, "document_id", "el documento"), {
      document_date: optional(form, "document_date") ?? null,
      document_type: optional(form, "document_type") ?? null,
    });
    return done("Datos del documento guardados.");
  });
}
