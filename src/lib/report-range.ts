/**
 * The filters every report screen shares, read from and written to the URL.
 *
 * The range is always made explicit, never left to the API's default, so the
 * dates on the form are the dates the figures were computed for, and a link to
 * a drill-down or a download carries exactly the same narrowing.
 */

export type RangeQuery = { from?: string; to?: string; specialty?: string };

export type ResolvedRange = { start_date: string; end_date: string; specialty?: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A day in Bogotá as YYYY-MM-DD (en-CA formats dates that way). */
function bogotaDay(moment: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(moment);
}

/** The URL's range, or the API's own default: the last 30 days to today. */
export function resolveRange(query: RangeQuery, now: Date = new Date()): ResolvedRange {
  const end = query.to && ISO_DATE.test(query.to) ? query.to : bogotaDay(now);
  const start =
    query.from && ISO_DATE.test(query.from)
      ? query.from
      : bogotaDay(new Date(now.getTime() - 30 * 86_400_000));
  const specialty = query.specialty?.trim() || undefined;
  return { start_date: start, end_date: end, specialty };
}

/** The overview's presets, in days ending today. */
export const PRESET_DAYS = [7, 30, 90] as const;

/** The last `days` days ending today in Bogotá, today included. */
export function lastDays(days: number, now: Date = new Date()): ResolvedRange {
  return {
    start_date: bogotaDay(new Date(now.getTime() - (days - 1) * 86_400_000)),
    end_date: bogotaDay(now),
  };
}

/** Today and the `days - 1` days after it, in Bogotá. */
export function nextDays(days: number, now: Date = new Date()): ResolvedRange {
  return {
    start_date: bogotaDay(now),
    end_date: bogotaDay(new Date(now.getTime() + (days - 1) * 86_400_000)),
  };
}

/** The clinic's calendar day of a moment, as YYYY-MM-DD. */
export function clinicDay(iso: string): string {
  return bogotaDay(new Date(iso));
}

/** Whole days from start to end, both included. */
export function rangeDays(range: ResolvedRange): number {
  const ms = Date.parse(`${range.end_date}T00:00:00Z`) - Date.parse(`${range.start_date}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** The same number of days immediately before, for "vs the previous period". */
export function previousRange(range: ResolvedRange): ResolvedRange {
  const days = rangeDays(range);
  const day = (iso: string, shift: number) =>
    new Date(Date.parse(`${iso}T00:00:00Z`) + shift * 86_400_000).toISOString().slice(0, 10);
  return {
    start_date: day(range.start_date, -days),
    end_date: day(range.start_date, -1),
    specialty: range.specialty,
  };
}

/** A query string carrying the range plus anything else, skipping empty values. */
export function withRange(
  range: ResolvedRange,
  extra: Record<string, string | number | undefined> = {},
): string {
  const params = new URLSearchParams();
  params.set("from", range.start_date);
  params.set("to", range.end_date);
  if (range.specialty) params.set("specialty", range.specialty);
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

/** The download route's query: it takes the API's own parameter names. */
export function exportHref(
  kind: "summary" | "appointments",
  format: string,
  range: ResolvedRange,
  figure?: string,
): string {
  const params = new URLSearchParams({
    kind,
    format,
    start_date: range.start_date,
    end_date: range.end_date,
  });
  if (range.specialty) params.set("specialty", range.specialty);
  if (figure) params.set("figure", figure);
  return `/api/reports/export?${params}`;
}
