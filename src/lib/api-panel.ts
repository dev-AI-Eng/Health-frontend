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
  status: "active" | "invited" | "locked" | "disabled";
  created_at: string;
  last_sign_in_at: string | null;
}

export interface Invitation {
  user: PanelUser;
  activation_token: string;
  activation_expires_at: string;
}

export const listUsers = (clinicId: string) => get<PanelUser[]>("/review/users", { clinicId });

export const inviteUser = (clinicId: string, body: { full_name: string; email: string; role: string }) =>
  post<Invitation>("/review/users", { clinicId, body });

export const resetUser = (clinicId: string, userId: string) =>
  post<Invitation>(`/review/users/${userId}/reset`, { clinicId });

export const changeUser = (clinicId: string, userId: string, change: "disable" | "enable" | "role", role?: string) =>
  post<PanelUser>(`/review/users/${userId}/${change}`, { clinicId, body: role ? { role } : undefined });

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
