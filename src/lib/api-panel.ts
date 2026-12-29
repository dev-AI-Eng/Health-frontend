import "server-only";

/**
 * What the panel reads and does beyond the diary itself: the agenda of a month, one patient's
 * data, the accounts, the settings, the audit log and the export of complete data.
 */

import {
  type Appointment,
  type Change,
  get,
  type Page,
  type Patient,
  post,
  request,
  send,
} from "@/lib/api";
import type { Consent } from "@/lib/api-import";
import type { Role } from "@/lib/session";

// ------------------------------------------------------------------- agenda

export interface Span {
  start: string;
  end: string;
}

export interface CalendarDay {
  date: string;
  holiday: string | null;
  hours: (Span & { location_name: string | null })[];
  /** Both null when the doctor is away the whole day. */
  time_off: { start: string | null; end: string | null }[];
  appointments: Appointment[];
  free: Span[];
  free_minutes: number;
}

export interface Calendar {
  doctor_id: string;
  doctor_name: string;
  specialty: string;
  active: boolean;
  month: string;
  days: CalendarDay[];
}

export const getCalendar = (clinicId: string, doctorId: string, month: string) =>
  get<Calendar>(`/review/doctors/${doctorId}/calendar`, { clinicId, params: { month } });

export interface Conflict {
  kind: string;
  detail_es: string;
  appointment: Appointment;
  other: Appointment | null;
}

export const listConflicts = (clinicId: string, params: { limit?: number; offset?: number } = {}) =>
  get<Page<Conflict>>("/review/conflicts", { clinicId, params });

export interface HistoryEntry extends Change {
  appointment_id: string;
  start: string;
}

export const getHistory = (clinicId: string, appointmentId: string) =>
  get<HistoryEntry[]>(`/review/appointments/${appointmentId}/history`, { clinicId });

// ----------------------------------------------------------------- patients

/** One patient's contact, complete. Every request for it is recorded. */
export interface PatientContact {
  document_type: string;
  document_number: string;
  phone_e164: string | null;
  email: string | null;
  secondary_contact_name: string | null;
  secondary_contact_phone: string | null;
}

export const revealContact = (clinicId: string, patientId: string, escalationId?: string) =>
  post<PatientContact>(`/review/patients/${patientId}/contact`, {
    clinicId,
    body: { escalation_id: escalationId ?? null },
  });

/** Only what is sent changes; null clears a field. */
export const correctPatient = (clinicId: string, patientId: string, body: Record<string, string | null>) =>
  request<Patient>(`/review/patients/${patientId}`, { method: "PATCH", clinicId, body });

export const deletePatient = (clinicId: string, patientId: string, reason: string, eraseScans: boolean) =>
  request<void>(`/review/patients/${patientId}`, {
    method: "DELETE",
    clinicId,
    params: { reason, erase_scans: String(eraseScans) },
  });

export const recordConsent = (
  clinicId: string,
  patientId: string,
  body: { purpose: string; channel: string; evidence_kind: string; evidence_ref?: string; policy_version: string },
) => post<Consent>(`/review/patients/${patientId}/consents`, { clinicId, body });

export const withdrawConsent = (clinicId: string, patientId: string, purpose: string) =>
  post<Consent[]>(`/review/patients/${patientId}/consents/withdraw`, { clinicId, body: { purpose } });

// ----------------------------------------------------------------- accounts

export interface PanelUser {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  /** The doctor this account belongs to, if any. */
  doctor_id: string | null;
  status: "active" | "invited" | "locked" | "disabled";
  created_at: string;
  last_sign_in_at: string | null;
}

export interface Invitation {
  user: PanelUser;
  activation_token: string;
  activation_expires_at: string;
}

/** The message a Send button would send now, and every reason it may not (points 24 and 25). */
export interface MessagePreview {
  appointment_id: string;
  /** first, 48h or 24h. */
  kind: string;
  text: string | null;
  refusals: string[];
}

export const previewAppointmentMessage = (clinicId: string, appointmentId: string) =>
  get<MessagePreview>(`/review/appointments/${appointmentId}/message`, { clinicId });

export const sendAppointmentMessage = (clinicId: string, appointmentId: string) =>
  post<{ appointment_id: string; kind: string; text: string }>(`/review/appointments/${appointmentId}/message`, { clinicId });

/** A day off, or hours added on one date, for one doctor (the client's point 20). */
export const addDoctorException = (
  clinicId: string,
  doctorId: string,
  body: { on_date: string; kind: "unavailable" | "extra_hours"; start_time?: string; end_time?: string },
) => post<{ id: string; appointments_on_that_day: number }>(`/review/doctors/${doctorId}/exceptions`, { clinicId, body });

export const listUsers = (clinicId: string) => get<PanelUser[]>("/review/users", { clinicId });

export const inviteUser = (clinicId: string, body: { full_name: string; email: string; role: string }) =>
  post<Invitation>("/review/users", { clinicId, body });

export const resetUser = (clinicId: string, userId: string) =>
  post<Invitation>(`/review/users/${userId}/reset`, { clinicId });

export const changeUser = (clinicId: string, userId: string, change: "disable" | "enable" | "role", role?: string) =>
  post<PanelUser>(`/review/users/${userId}/${change}`, { clinicId, body: role ? { role } : undefined });

/** `null` takes the doctor away from the account. */
export const linkDoctor = (clinicId: string, userId: string, doctorId: string | null) =>
  post<PanelUser>(`/review/users/${userId}/doctor`, { clinicId, body: { doctor_id: doctorId } });

// ----------------------------------------------------------------- settings

export interface ClinicSettings {
  phone: string | null;
  locations: { id: string; name: string; address: string }[];
  arrive_minutes_early: number;
  sms_enabled: boolean;
  export_second_approver: boolean;
  active_admins: number;
}

export const getSettings = (clinicId: string) => get<ClinicSettings>("/review/settings", { clinicId });

export const saveSettings = (
  clinicId: string,
  body: Omit<ClinicSettings, "active_admins" | "locations"> & { locations: { id: string; address: string }[] },
) => request<ClinicSettings>("/review/settings", { method: "PUT", clinicId, body });

export interface SetupStatus {
  steps: { key: string; done: boolean; count: number; detail_es: string }[];
  imports: {
    id: string;
    filename: string;
    status: string;
    started_at: string;
    started_by_name: string | null;
    rows_total: number | null;
    rows_valid: number | null;
    rows_review: number | null;
    rows_invalid: number | null;
  }[];
}

export const getSetup = (clinicId: string) => get<SetupStatus>("/review/onboarding-status", { clinicId });

// ---------------------------------------------------------------- audit log

export interface AuditEntry {
  id: number;
  occurred_at: string;
  actor_kind: string;
  actor_id: string | null;
  actor_name: string | null;
  patient_id: string | null;
  patient_name: string | null;
  patient_document_masked: string | null;
  action: string;
  resource: string;
  resource_id: string | null;
  processor: string | null;
  fields_disclosed: string[] | null;
  /** `denied` when the person was refused, `ok` otherwise. Null in entries from before it. */
  outcome: string | null;
  detail: Record<string, unknown> | null;
  row_hash_prefix: string;
}

export type AuditFilters = {
  date_from?: string;
  date_to?: string;
  action?: string;
  actor_kind?: string;
  user_id?: string;
  patient_id?: string;
  resource?: string;
};

export const listAuditLog = (clinicId: string, params: AuditFilters & { limit?: number; offset?: number }) =>
  get<Page<AuditEntry>>("/review/audit-log", { clinicId, params });

/** What the check of the whole chain reports. */
export interface ChainVerification {
  rows_checked: number;
  intact: boolean;
  first_broken_id: number | null;
  truncated_after_id: number | null;
  /** The entry that no longer matches the copy kept outside the system. */
  rewritten_at_id: number | null;
  ends_before_id: number | null;
  external_anchors: number;
}

/**
 * Check every entry of the log. It reads the whole log by design, so it grows with it and is
 * given longer than any other read; the page renders without waiting for it.
 */
export const verifyAuditChain = (clinicId: string) =>
  get<ChainVerification>("/review/audit-log/verify", { clinicId, timeoutMs: 60_000 });

// ---------------------------------------------------- export of complete data

export interface DataExport {
  id: string;
  status: "pending_approval" | "approved" | "ready" | "downloaded" | "rejected" | "expired" | "failed";
  requested_by_name: string | null;
  requested_at: string;
  starts_on: string;
  ends_on: string;
  format: "csv" | "xlsx";
  reason_code: string;
  justification: string;
  ticket_reference: string;
  decided_by_name: string | null;
  decided_at: string | null;
  generated_at: string | null;
  row_count: number | null;
  sha256: string | null;
  expires_at: string | null;
  downloaded_at: string | null;
  mine: boolean;
  can_decide: boolean;
}

export const listExports = (clinicId: string, params: { limit?: number; offset?: number } = {}) =>
  get<Page<DataExport>>("/review/exports", { clinicId, params });

export const requestExport = (clinicId: string, body: Record<string, string>) =>
  post<DataExport>("/review/exports", { clinicId, body });

export const approveExport = (clinicId: string, id: string, body: { password: string; code: string }) =>
  post<DataExport>(`/review/exports/${id}/approve`, { clinicId, body });

export const rejectExport = (clinicId: string, id: string) =>
  post<DataExport>(`/review/exports/${id}/reject`, { clinicId });

export const linkExport = (clinicId: string, id: string) =>
  post<{ token: string; expires_at: string }>(`/review/exports/${id}/link`, { clinicId });

// ---------------------------------------------------- modules (M6-M10)
// The clinical modules, all administrator-only on the API.

// Surgery (M6)
export type SurgeryStatus = "requested" | "scheduled" | "confirmed" | "completed" | "cancelled";
export type SurgeryPriority = "emergency" | "urgent" | "routine";

export interface Surgery {
  id: string;
  status: SurgeryStatus;
  priority: SurgeryPriority;
  specialty: string;
  patient_name: string;
  surgeon_id: string;
  surgeon_name: string;
  room_name: string | null;
  anesthesiologist_id: string | null;
  anesthesiologist_name: string | null;
  starts_at: string | null;
  ends_at: string | null;
}

export type ApprovalRole = "surgeon" | "anesthesiologist";

export interface SurgeryDetail extends Surgery {
  supplies: { item: string; checked: boolean }[];
  approvals: { role: ApprovalRole; approver_name: string; approved_at: string }[];
}

export interface OperatingRoom {
  id: string;
  name: string;
  active: boolean;
}

export interface Anesthesiologist {
  doctor_id: string;
  name: string;
  active: boolean;
}

export const listSurgeryWaitlist = (clinicId: string) =>
  get<Surgery[]>("/surgical/waitlist", { clinicId });

export const listOperatingRooms = (clinicId: string) =>
  get<OperatingRoom[]>("/surgical/rooms", { clinicId });

export const listAnesthesiologists = (clinicId: string) =>
  get<Anesthesiologist[]>("/surgical/anesthesiologists", { clinicId });

/** With a room and a time, newest first; what still waits for one is the waitlist. */
export const listSurgeries = (clinicId: string) => get<Surgery[]>("/surgical/surgeries", { clinicId });

export const getSurgery = (clinicId: string, id: string) =>
  get<SurgeryDetail>(`/surgical/surgeries/${encodeURIComponent(id)}`, { clinicId });

export const requestSurgery = (
  clinicId: string,
  body: { patient_id: string; surgeon_id: string; specialty: string; priority: string; supplies: string[] },
) => post<Surgery>("/surgical/surgeries", { clinicId, body });

/** The surgeries that wait for the approval of the doctor who is signed in. */
export const listMyApprovals = (clinicId: string) => get<Surgery[]>("/surgical/approvals", { clinicId });

/** Signs as whoever is signed in: the API decides which of the two approvals it is. */
export const signSurgery = (clinicId: string, id: string) =>
  post<void>(`/surgical/surgeries/${encodeURIComponent(id)}/approvals`, { clinicId });

/** `step` is the last part of the route: schedule, checklist, confirm, complete, cancel. */
export const changeSurgery = (clinicId: string, id: string, step: string, body?: Record<string, unknown>) =>
  post<Surgery>(`/surgical/surgeries/${encodeURIComponent(id)}/${step}`, { clinicId, body });

export const saveOperatingRoom = (clinicId: string, id: string | undefined, body: { name: string; active: boolean }) =>
  request<OperatingRoom>(id ? `/surgical/rooms/${encodeURIComponent(id)}` : "/surgical/rooms", {
    method: id ? "PUT" : "POST",
    clinicId,
    body,
  });

export const setAnesthesiologist = (clinicId: string, doctorId: string, active: boolean) =>
  request<void>(`/surgical/anesthesiologists/${encodeURIComponent(doctorId)}`, {
    method: "PUT",
    clinicId,
    body: { active },
  });

// Wellness (M7)
export type WellnessStatus = "scheduled" | "sent" | "replied" | "cancelled";

export interface WellnessCheckin {
  id: string;
  patient_name: string;
  status: WellnessStatus;
  scheduled_for: string;
  sent_at: string | null;
  replied_at: string | null;
}

export const listCheckins = (clinicId: string) =>
  get<WellnessCheckin[]>("/wellness/checkins", { clinicId });

export const scheduleCheckin = (clinicId: string, body: { patient_id: string; scheduled_for: string }) =>
  post<WellnessCheckin>("/wellness/checkins", { clinicId, body });

export const cancelCheckin = (clinicId: string, id: string) =>
  post<WellnessCheckin>(`/wellness/checkins/${encodeURIComponent(id)}/cancel`, { clinicId });

// Telemedicine (M9)
export type TelemedicineStatus = "scheduled" | "joined" | "completed";

export interface TelemedicineSession {
  id: string;
  appointment_id: string;
  patient_id: string;
  patient_name: string | null;
  status: TelemedicineStatus;
  provider: string;
  valid_from: string;
  valid_until: string;
  patient_joined_at: string | null;
  doctor_joined_at: string | null;
  created_at: string;
  /** When each link was e-mailed; null while it has not been. */
  patient_link_sent_at: string | null;
  doctor_link_sent_at: string | null;
  patient_link: string;
  doctor_link: string;
}

export const listTelemedicineSessions = (clinicId: string) =>
  get<TelemedicineSession[]>("/telemedicine/sessions", { clinicId });

export const createTelemedicineSession = (clinicId: string, appointmentId: string) =>
  post<TelemedicineSession>("/telemedicine/sessions", { clinicId, body: { appointment_id: appointmentId } });

export const completeTelemedicineSession = (clinicId: string, id: string) =>
  post<TelemedicineSession>(`/telemedicine/sessions/${encodeURIComponent(id)}/complete`, { clinicId });

/** Where a join link leads. Public: the token is the authority, so there is no clinic in session. */
export async function joinTelemedicine(clinicId: string, token: string): Promise<string | null> {
  const answer = await send(`/telemedicine/join/${encodeURIComponent(clinicId)}/${encodeURIComponent(token)}`, {
    redirect: "manual",
  });
  return answer.headers.get("location");
}

// Documents (M8)
export type DocumentKind = "typed" | "handwritten";
export type DocumentStatus = "uploaded" | "extracted" | "linked";

export interface ClinicDocument {
  id: string;
  kind: DocumentKind;
  status: DocumentStatus;
  mime_type: string;
  original_filename: string | null;
  patient_id: string | null;
  patient_name: string | null;
  document_date: string | null;
  document_type: string | null;
  uploaded_at: string;
  ocr_text: string | null;
}

export const listDocuments = (clinicId: string) =>
  get<ClinicDocument[]>("/documents", { clinicId });

export const getDocument = (clinicId: string, id: string) =>
  get<ClinicDocument>(`/documents/${encodeURIComponent(id)}`, { clinicId });

export interface DocumentMatch {
  patient_id: string;
  given_names: string;
  family_names: string;
  document_number_masked: string;
}

export const listMatches = (clinicId: string, id: string) =>
  get<DocumentMatch[]>(`/documents/${encodeURIComponent(id)}/matches`, { clinicId });

export const uploadDocument = (clinicId: string, body: FormData) =>
  post<ClinicDocument>("/documents", { clinicId, body, timeoutMs: 120_000 });

/** A vision model reads the page, which can take over a minute. */
export const readDocument = (clinicId: string, id: string) =>
  post<ClinicDocument>(`/documents/${encodeURIComponent(id)}/ocr`, { clinicId, timeoutMs: 150_000 });

export const linkDocument = (clinicId: string, id: string, patientId: string) =>
  post<ClinicDocument>(`/documents/${encodeURIComponent(id)}/link`, { clinicId, body: { patient_id: patientId } });

export const indexDocument = (
  clinicId: string,
  id: string,
  body: { document_date: string | null; document_type: string | null },
) => post<ClinicDocument>(`/documents/${encodeURIComponent(id)}/index`, { clinicId, body });

export const deleteDocument = (clinicId: string, id: string, reason: string) =>
  request<void>(`/documents/${id}`, { method: "DELETE", clinicId, params: { reason } });

// Protocol knowledge base (M10)
export type ProtocolTopic = "confirmation";

export interface ClinicProtocol {
  topic: ProtocolTopic;
  title: string;
  content: string;
  active: boolean;
  created_at: string;
}

export const listProtocols = (clinicId: string) =>
  get<ClinicProtocol[]>("/review/protocols", { clinicId });

export const setProtocol = (
  clinicId: string,
  topic: string,
  body: { title: string; content: string; active: boolean },
) => request<ClinicProtocol>(`/review/protocols/${topic}`, { method: "PUT", clinicId, body });
