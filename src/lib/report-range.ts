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
