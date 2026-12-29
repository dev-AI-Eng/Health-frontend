/**
 * The one place that talks to the Python API.
 *
 * Server-side only. Every function here runs in the Node process, never in the
 * browser, and `import "server-only"` makes that a build error rather than a
 * code review note.
 *
 * Three reasons it has to be this way:
 *
 *  - The API sends no CORS headers, so a browser on :3000 cannot call :8000 at
 *    all. That is deliberate, and adding CORS to reach around it would weaken a
 *    documented defence.
 *  - The API requires a loopback `Host`, which guards against DNS rebinding. A
 *    request from this process carries one; a request from a page does not.
 *  - Patient data must not reach the browser unfiltered. Fetching here means a
 *    page renders only what it chose to show.
 */
import "server-only";

import { SESSION_COOKIE_NAME } from "./constants.ts";
import { englishForDetail, fetchFailMessage, genericMessage } from "./error-copy.ts";

/** The dashboard language, "es" | "en". */
type Locale = "es" | "en";

/** Where the Python API listens. Overridden per environment, never per request. */
export const API_BASE = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

/** How long to wait before giving up on the API, in milliseconds. */
export const TIMEOUT_MS = 10_000;

/**
 * A call that did not come back with data.
 *
 * Two messages, deliberately. `message` is English and technical: it names the
 * base URL, the path and the status, and it goes to the server log where a
 * developer reads it. `spanish` is the one sentence a person at the clinic
 * sees, and it never carries a host, a port or a Python command, because none
 * of those mean anything to them and one of them is our internal address.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly path: string;
  /** What the screen says. Spanish, per the product's language rule. */
  readonly spanish: string;
  /** The API's own request id, when it sent one. Logs can be matched on it. */
  readonly requestId?: string;

  // Fields are assigned here rather than declared as constructor parameters so
  // that `node --test` can run this module directly: Node strips types but
  // cannot execute a TypeScript parameter property. Same code, one more line.
  constructor(
    status: number,
    path: string,
    message: string,
    spanish: string,
    requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.path = path;
    this.spanish = spanish;
    this.requestId = requestId;
  }
}

/**
 * The Spanish sentence for a status the API answered with.
 *
 * Only the statuses this dashboard can actually provoke are worded. Anything
 * else falls through to the generic line rather than being guessed at: a wrong
 * explanation is worse than an honest "try again".
 */
export function spanishFor(status: number, detail?: unknown, locale: Locale = "es"): string {
  // What the API wrote itself is more use than anything generic: "ese horario ya está
  // ocupado", "el número de teléfono no es válido", "esta sección es solo para la
  // administración de la clínica". Only a *string* counts: the framework's own validation
  // failure is a list of English objects. A server error's detail is never shown.
  if (status < 500 && typeof detail === "string") {
    if (locale === "en") {
      // The API writes its detail in Spanish. In English, show the English for the
      // ones we have worded; otherwise fall through to the generic English line
      // rather than leak a Spanish sentence onto an English screen.
      const english = englishForDetail(detail);
      if (english) return english;
    } else if (looksSpanish(detail)) {
      return detail;
    }
  }
  return genericMessage(status, locale);
}

/**
 * Whether a message from the API is Spanish prose fit to show a user.
 *
 * The framework's own messages are English ("Not Found"). An accent or a Spanish article is
 * enough to tell; whole words only, because "Not Found" contains "no".
 */
function looksSpanish(text: string): boolean {
  return /[áéíóúñ¿¡]/i.test(text) || /(^|\s)(el|la|los|las|un|una|su|de|ya|esta)(\s|$)/i.test(text);
}

/**
 * What the API must know about the browser behind this call: its session, and its address.
 *
 * As far as the API is concerned this process is the client, so nothing travels unless it is
 * passed. The address is what the API counts failed sign-ins and requests by.
 */
async function browser(): Promise<Record<string, string>> {
  try {
    // Imported here because `next/headers` only resolves inside Next, and the error paths
    // of this file are tested in plain Node.
    const { cookies, headers } = await import("next/headers");
    const session = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    const address = (await headers()).get("x-forwarded-for");
    return {
      ...(session ? { Cookie: `${SESSION_COOKIE_NAME}=${session}` } : {}),
      ...(address ? { "X-Forwarded-For": address } : {}),
    };
  } catch {
    return {};
  }
}

/**
 * Which language to word a failure in: the dashboard's own locale cookie.
 *
 * Read fail-safe exactly like `browser()`: `next/headers` resolves only inside
 * Next, and this file's error paths are exercised in plain Node, where there is
 * no cookie and Spanish (the product's base language) is the right default.
 */
export async function requestLocale(): Promise<Locale> {
  try {
    // "dashboard_locale" is i18n.ts's LOCALE_COOKIE; hard-coded here to keep this
    // module free of a runtime import that `node --test` could not resolve.
    const { cookies } = await import("next/headers");
    return (await cookies()).get("dashboard_locale")?.value === "en" ? "en" : "es";
  } catch {
    return "es";
  }
}

export interface Call {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  clinicId?: string;
  params?: Record<string, string | number | undefined>;
  /** Sent as JSON, unless it is a form with a file. */
  body?: unknown;
  /** Overrides `TIMEOUT_MS` for a call that is legitimately slower. */
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Hands a redirect back instead of following it. */
  redirect?: "manual";
}

/**
 * One call to the API. Returns its answer, or throws an `ApiError` worded for the screen.
 *
 * `clinicId` is separate from `params` because the scoped routes compare it with the clinic
 * of the session and refuse another one.
 */
export async function send(
  path: string,
  { method = "GET", clinicId, params, body, timeoutMs = TIMEOUT_MS, signal, redirect }: Call = {},
): Promise<Response> {
  const url = new URL(path, API_BASE);
  if (clinicId) url.searchParams.set("clinic_id", clinicId);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  const file = body instanceof FormData;
  const locale = await requestLocale();

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      // The data changes as imports run and as staff book, so a cached
      // response would show a receptionist a stale clinic.
      cache: "no-store",
      redirect,
      signal: signal ?? AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: "application/json",
        ...(body === undefined || file ? {} : { "Content-Type": "application/json" }),
        ...(await browser()),
      },
      body: body === undefined ? undefined : file ? body : JSON.stringify(body),
    });
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === "TimeoutError";
    // The path and not the whole address: a search carries what was typed.
    throw new ApiError(
      0,
      path,
      timedOut
        ? `${method} ${API_BASE}${path} timed out after ${timeoutMs}ms.`
        : `${method} ${API_BASE}${path} is unreachable. Is the backend running?`,
      fetchFailMessage(timedOut ? "timeout" : "down", locale),
    );
  }

  if (!response.ok && !(redirect && response.status === 302)) {
    // The API answers errors as {detail, request_id}; fall back to the status
    // when it answered with something else entirely (a proxy, a crash).
    let detail: unknown = response.statusText;
    let requestId: string | undefined;
    try {
      const answer = (await response.json()) as { detail?: unknown; request_id?: string };
      detail = answer.detail ?? detail;
      requestId = answer.request_id;
    } catch {
      /* not JSON; the status is all we have */
    }
    throw new ApiError(
      response.status,
      path,
      `${method} ${path} answered ${response.status}: ${
        typeof detail === "string" ? detail : JSON.stringify(detail)
      }`,
      spanishFor(response.status, detail, locale),
      requestId,
    );
  }
  return response;
}

/** The same, for the answers that are JSON. A 204 has no body and gives `undefined`. */
export async function request<T>(path: string, call: Call = {}): Promise<T> {
  const response = await send(path, call);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** A read. */
export const get = <T>(path: string, call: Omit<Call, "method" | "body"> = {}): Promise<T> =>
  request<T>(path, call);

/**
 * A write.
 *
 * The status codes the scheduling routes use are meaningful and `ApiError.status` carries
 * them: 409 is "another patient took that time", not a server fault, and a caller is
 * expected to tell the user so rather than retry.
 */
export const post = <T>(path: string, call: Omit<Call, "method"> = {}): Promise<T> =>
  request<T>(path, { ...call, method: "POST" });

// ---------------------------------------------------------------- the shapes
// Mirrors of the API's response models. Written from the live responses rather
// than from the Python source, so a field that is masked there is masked here.

/** Counts behind the overview. `app_env` and the flag drive the mode banner. */
export interface Summary {
  clinic_id: string;
  app_env: string;
  real_patient_data_allowed: boolean;
  row_counts: Record<string, number>;
  appointments_by_status: Record<string, number>;
  /** For the menu's counter. */
  open_cases: number;
  /** Clinic settings patient messages need and the clinic has not set. */
  missing_setup?: string[];
}

/** A page of results. Every list route answers in this envelope. */
export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * A patient as the API returns them: the identifiers masked, for every role. The contact of
 * one patient in full is a separate, recorded request (`revealContact`).
 */
export interface Patient {
  id: string;
  clinic_id: string;
  document_type: string;
  document_number_masked: string;
  given_names: string;
  family_names: string;
  birth_date: string | null;
  age: number | null;
  is_minor: boolean;
  phone_masked: string | null;
  email_masked: string | null;
  /** The patient's insurer as the clinic wrote it. Never masked. */
  eps: string | null;
  /** Who to try when the patient does not answer. */
  secondary_contact_name: string | null;
  secondary_contact_phone_masked: string | null;
  municipality_divipola: string | null;
  neighborhood: string | null;
  created_at: string;
}

export interface Doctor {
  id: string;
  clinic_id: string;
  full_name: string;
  specialty: string;
  active: boolean;
  /** How staff reach the doctor. Shown in full: see the API's note on why. */
  phone: string | null;
  secondary_phone: string | null;
  email: string | null;
}

/** What happened to an appointment: who did it, when and through which door. */
export interface Change {
  at: string;
  /** booked, offered, confirmed, rescheduled, cancelled, no_show or completed. */
  kind: string;
  /** patient, staff or system. */
  actor: string;
  /** The member of staff, by name. Null for anybody else. */
  actor_name: string | null;
  channel: string | null;
  reason: string | null;
  cancelled_by: string | null;
}

export interface Appointment {
  id: string;
  clinic_id: string;
  status: string;
  /** ISO 8601 with the clinic's offset, e.g. 2026-10-06T08:00:00-05:00. */
  start: string;
  end: string;
  duration_minutes: number;
  /** Set only while the row is a hold; null on a real booking. */
  expires_at: string | null;
  doctor_id: string;
  doctor_name: string;
  specialty: string;
  patient_id: string;
  /** Already combined by the API. Names are decrypted there, not masked. */
  patient_name: string;
  location_id: string;
  location_name: string;
  appointment_type: string;
  /** The newest change. Null for an appointment that arrived in an import. */
  last_change: Change | null;
}

// ------------------------------------------------------------------ requests

export const getSummary = (clinicId: string) => get<Summary>("/review/summary", { clinicId });

export type PatientSearch = {
  name?: string;
  phone?: string;
  document_number?: string;
  /** Part of the name, the document or the phone: the box that suggests while typing. */
  q?: string;
};

/**
 * Patients of the clinic, optionally narrowed.
 *
 * The name may be part of it, in any order, with or without accents. A phone and a document
 * match exactly, because they are encrypted; the API canonicalises what is typed ("300 111
 * 2233", "1.020.304.050") before looking it up.
 */
export const listPatients = (
  clinicId: string,
  params: PatientSearch & { limit?: number; offset?: number } = {},
) => get<Page<Patient>>("/review/patients", { clinicId, params });

export const listDoctors = (clinicId: string, params?: { limit?: number; offset?: number }) =>
  get<Page<Doctor>>("/review/doctors", { clinicId, params });

export const listAppointments = (
  clinicId: string,
  params?: {
    limit?: number;
    offset?: number;
    status?: string;
    doctor_id?: string;
    patient_id?: string;
    date_from?: string;
    date_to?: string;
  },
) => get<Page<Appointment>>("/review/appointments", { clinicId, params });

// ------------------------------------------------- reference data for booking

/** A clinic site. Returned as a bare array, not a page envelope. */
export interface Location {
  id: string;
  clinic_id: string;
  name: string;
  address: string | null;
}

/**
 * A kind of appointment, carrying how long it takes.
 *
 * `duration_minutes` is what the booking form sends rather than an end time:
 * the length of a consultation is the clinic's decision, not the receptionist's.
 */
export interface AppointmentType {
  id: string;
  clinic_id: string;
  name: string;
  duration_minutes: number;
  buffer_minutes: number;
  sensitivity: string;
}

export const listLocations = (clinicId: string) =>
  get<Location[]>("/review/locations", { clinicId });

export const listAppointmentTypes = (clinicId: string) =>
  get<AppointmentType[]>("/review/appointment-types", { clinicId });

// -------------------------------------------------------------- escalations

/**
 * One thing a human has to deal with.
 *
 * `detail_es` is the sentence written for a receptionist and is what the screen
 * shows; `reason` is the code the queue is filtered by. `patient_name` is null
 * when nobody knows who it is about, which is itself a reason to escalate.
 */
export interface Escalation {
  id: string;
  clinic_id: string;
  reason: string;
  /** Who opened it: the WhatsApp agent, the daily check, or the patient by asking. */
  origin: "agent" | "daily_check" | "patient";
  status: "open" | "resolved";
  detail_es: string;
  context: Record<string, unknown>;
  /** What the patient answered to a wellness check-in. Null on every other case. */
  patient_reply: string | null;
  created_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
  resolved_by_name: string | null;
  patient_id: string | null;
  patient_name: string | null;
  patient_document_masked: string | null;
  patient_phone_masked: string | null;
  patient_email_masked: string | null;
  appointment_id: string | null;
  appointment: {
    id: string;
    start: string;
    end: string;
    status: string;
    doctor_name: string;
    location_name: string;
    appointment_type: string;
  } | null;
}

export const listEscalations = (
  clinicId: string,
  params?: { status?: "open" | "resolved"; patient_id?: string; limit?: number; offset?: number },
) => get<Page<Escalation>>("/review/escalations", { clinicId, params });

export const resolveEscalation = (clinicId: string, escalationId: string, note: string) =>
  post<Escalation>(`/review/escalations/${escalationId}/resolve`, { clinicId, body: { note } });

// ----------------------------------------------------------------- the writes

/**
 * What a booking needs.
 *
 * `start` must carry a UTC offset — the API refuses a naive time, because a
 * time without one leaves the zone to be guessed. `duration_minutes` comes from
 * the appointment type, so the caller does not compute an end.
 *
 * `idempotency_key` is the caller's own name for this intent. Sending it again
 * returns the appointment the first call created rather than booking twice,
 * which is what makes a double-submitted form safe.
 */
export interface BookRequest {
  patient_id: string;
  doctor_id: string;
  location_id: string;
  appointment_type_id: string;
  start: string;
  duration_minutes: number;
  /** Books outside the doctor's working hours. Never over another appointment. */
  override_reason?: string;
  idempotency_key?: string;
}

export const bookAppointment = (clinicId: string, body: BookRequest) =>
  post<Appointment>("/review/appointments", { clinicId, body });

/**
 * The clinic confirms, for a patient who said yes by phone. On a time that is only held, it
 * books it.
 */
export const confirmAppointment = (clinicId: string, appointmentId: string) =>
  post<Appointment>(`/review/appointments/${appointmentId}/confirm`, { clinicId });

export const cancelAppointment = (
  clinicId: string,
  appointmentId: string,
  body: { reason?: string; cancelled_by?: string },
) => post<Appointment>(`/review/appointments/${appointmentId}/cancel`, { clinicId, body });

/**
 * Move an appointment. Answers with the **new** appointment, not the old one.
 *
 * The engine cancels the original and writes a replacement linked back to it,
 * so the id changes. If the new time turns out to be taken, the original is
 * left exactly as it was.
 */
export const rescheduleAppointment = (
  clinicId: string,
  appointmentId: string,
  body: {
    start: string;
    duration_minutes: number;
    doctor_id?: string;
    location_id?: string;
    override_reason?: string;
  },
) => post<Appointment>(`/review/appointments/${appointmentId}/reschedule`, { clinicId, body });
