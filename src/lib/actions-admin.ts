"use server";

/** What only the clinic's administration does. The API refuses anybody else on its own account. */

import { headers } from "next/headers";

import { type ActionResult, attempt, done, optional, required } from "@/lib/action-result";
import {
  addDoctorException,
  approveExport,
  changeUser,
  deleteDocument,
  deletePatient,
  type Invitation,
  inviteUser,
  linkDoctor,
  linkExport,
  rejectExport,
  requestExport,
  resetUser,
  saveSettings,
  setProtocol,
} from "@/lib/api-panel";

type Refused = { ok: false; message: string; requestId?: string };
export type InvitationResult =
  | { ok: true; message: string; name: string; link: string; expiresAt: string }
  | Refused;

/** The link to activate an account. The secret goes after the `#`, which no server receives. */
async function invitation({ user, activation_token, activation_expires_at }: Invitation): Promise<InvitationResult> {
  const sent = await headers();
  const host = sent.get("x-forwarded-host") ?? sent.get("host") ?? "";
  const scheme = sent.get("x-forwarded-proto") ?? "http";
  return {
    ...done("Cuenta lista. Copie el enlace: se muestra una sola vez."),
    name: user.full_name,
    link: `${scheme}://${host}/activate#${activation_token}`,
    expiresAt: activation_expires_at,
  };
}

export async function invite(form: FormData): Promise<InvitationResult> {
  return attempt("No se pudo crear la cuenta.", async ({ clinic }) =>
    invitation(
      await inviteUser(clinic.id, {
        full_name: required(form, "full_name", "el nombre"),
        email: required(form, "email", "el correo"),
        role: required(form, "role", "el rol"),
      }),
    ) as Promise<Extract<InvitationResult, { ok: true }>>,
  );
}

export async function resetAccess(form: FormData): Promise<InvitationResult> {
  return attempt("No se pudo restablecer el acceso.", async ({ clinic }) =>
    invitation(await resetUser(clinic.id, required(form, "user_id", "la cuenta"))) as Promise<
      Extract<InvitationResult, { ok: true }>
    >,
  );
}

const CHANGED = {
  disable: "Cuenta cerrada. Sus sesiones terminaron.",
  enable: "Cuenta reabierta.",
  role: "Rol cambiado.",
} as const;

export async function changeAccount(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cambiar la cuenta.", async ({ clinic }) => {
    const change = required(form, "change", "el cambio") as keyof typeof CHANGED;
    if (!(change in CHANGED)) return { ok: false as const, message: "Ese cambio no existe." };
    await changeUser(clinic.id, required(form, "user_id", "la cuenta"), change, optional(form, "role"));
    return done(CHANGED[change]);
  });
}

export async function changeDoctor(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo cambiar el médico de la cuenta.", async ({ clinic }) => {
    const doctor = optional(form, "doctor_id") ?? null;
    await linkDoctor(clinic.id, required(form, "user_id", "la cuenta"), doctor);
    return done(doctor ? "Cuenta vinculada al médico." : "La cuenta ya no es de un médico.");
  });
}

export async function saveClinic(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo guardar la configuración.", async ({ clinic }) => {
    await saveSettings(clinic.id, {
      phone: required(form, "phone", "el teléfono de la clínica"),
      arrive_minutes_early: Number(required(form, "arrive_minutes_early", "los minutos de anticipación")),
      sms_enabled: form.get("sms_enabled") !== null,
      export_second_approver: form.get("export_second_approver") !== null,
      locations: [...form.keys()]
        .filter((key) => key.startsWith("address."))
        .map((key) => ({ id: key.slice("address.".length), address: optional(form, key) ?? "" })),
    });
    return done("Configuración guardada.");
  });
}

export async function addException(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo agregar la excepción.", async ({ clinic }) => {
    const kind = required(form, "kind", "el tipo de excepción") === "extra_hours" ? "extra_hours" : "unavailable";
    const added = await addDoctorException(clinic.id, required(form, "doctor_id", "el médico"), {
      on_date: required(form, "on_date", "la fecha"),
      kind,
      start_time: optional(form, "start_time"),
      end_time: optional(form, "end_time"),
    });
    const left = added.appointments_on_that_day;
    return done(
      left > 0
        ? `Excepción agregada. Ese día tiene ${left} ${left === 1 ? "cita" : "citas"}: aparecen en el mes del médico como fuera de horario, para moverlas.`
        : "Excepción agregada. Los horarios disponibles ya la tienen en cuenta.",
    );
  });
}

export async function saveProtocol(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo guardar el protocolo.", async ({ clinic }) => {
    await setProtocol(clinic.id, required(form, "topic", "el tema"), {
      title: required(form, "title", "el título"),
      content: required(form, "content", "el contenido"),
      active: form.get("active") !== null,
    });
    return done("Protocolo guardado.");
  });
}

/** Not `done`: the page this was asked on no longer exists. */
export async function erasePatient(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo eliminar al paciente.", async ({ clinic }) => {
    await deletePatient(
      clinic.id,
      required(form, "patient_id", "el paciente"),
      required(form, "reason", "el motivo"),
      required(form, "scans", "qué hacer con los documentos escaneados") === "erase",
    );
    return { ok: true, message: "Paciente eliminado.", to: "/patients" };
  });
}

export async function eraseDocument(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo eliminar el documento.", async ({ clinic }) => {
    await deleteDocument(
      clinic.id,
      required(form, "document_id", "el documento"),
      required(form, "reason", "el motivo"),
    );
    return { ...done("Documento eliminado."), to: "/documents" };
  });
}

export async function askExport(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo pedir la exportación.", async ({ clinic }) => {
    const asked = await requestExport(clinic.id, {
      starts_on: required(form, "starts_on", "la fecha inicial"),
      ends_on: required(form, "ends_on", "la fecha final"),
      format: required(form, "format", "el formato"),
      reason_code: required(form, "reason_code", "el motivo"),
      justification: required(form, "justification", "la justificación"),
      ticket_reference: required(form, "ticket_reference", "la referencia"),
      password: required(form, "password", "su contraseña"),
      code: required(form, "code", "el código"),
    });
    return done(
      asked.status === "pending_approval"
        ? "Exportación pedida. Falta que otra persona de la administración la apruebe."
        : "Exportación pedida. El archivo estará listo en unos minutos.",
    );
  });
}

export async function decideExport(form: FormData): Promise<ActionResult> {
  return attempt("No se pudo registrar la decisión.", async ({ clinic }) => {
    const id = required(form, "export_id", "la exportación");
    if (form.get("decision") === "reject") {
      await rejectExport(clinic.id, id);
      return done("Exportación rechazada.");
    }
    await approveExport(clinic.id, id, {
      password: required(form, "password", "su contraseña"),
      code: required(form, "code", "el código"),
    });
    return done("Exportación aprobada. El archivo estará listo en unos minutos.");
  });
}

/** A key for one download, that works once and for a few minutes. */
export async function openExport(id: string): Promise<{ ok: true; token: string } | Refused> {
  return attempt("No se pudo preparar la descarga.", async ({ clinic }) => ({
    ok: true as const,
    token: (await linkExport(clinic.id, id)).token,
  }));
}
