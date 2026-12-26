/**
 * The formula printed beside a reported number, in the chosen language.
 *
 * The API sends each rate's formula as data (SummaryOut.formulas and friends),
 * keyed by a stable code, because the same formula must appear on the number and
 * on the downloaded report. That value is Spanish. On an English screen we show
 * the English for the code; the code is stable, so this never matches on prose.
 * The downloaded file is still generated in Spanish -- that is a separate pass.
 */
import type { Locale } from "@/lib/i18n";

/** English for each formula code; the Spanish comes from the API. */
const EN: Record<string, string> = {
  // summary rates (scheduling.reporting.FORMULAS)
  confirmation_pct: "confirmed ÷ (confirmed + unconfirmed scheduled) × 100",
  cancellation_pct: "cancelled ÷ total scheduled × 100",
  no_show_pct: "no-show ÷ (completed + no-show) × 100",
  compliance_pct: "completed ÷ total scheduled × 100",
  // doctor report (DOCTOR_FORMULAS)
  days_scheduled: "distinct days with at least one non-cancelled appointment",
  days_worked:
    "distinct days with at least one completed appointment or a recorded arrival (Check-in); a day with no record does not count as worked",
  cancelled_by:
    "cancellations by who they came from: patient, doctor, or clinic; 'unspecified' when staff did not record it",
  // ROI (ROI_FORMULAS)
  rescheduled_by_agent: "reschedules made by the patient with the agent, not at reception",
  no_shows_avoided: "max(0, baseline % × (completed + no-show) ÷ 100 - no-show)",
  value: "(rescheduled with the agent + no-shows avoided) × consultation price",
  cost: "monthly platform cost × days in the range ÷ 30",
  roi_pct: "(value - cost) ÷ cost × 100",
};

/** The formula to show for a code: English in English mode, else the API's Spanish. */
export function formulaText(locale: Locale, key: string, spanish: string | undefined): string {
  if (locale === "en" && EN[key]) return EN[key];
  return spanish ?? "";
}
