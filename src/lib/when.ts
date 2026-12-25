/**
 * Dates and times as the clinic reads them: always in Bogotá, whatever the zone of the server
 * or of the laptop. A production server runs in UTC, five hours off the clock on the wall.
 */
import { intlLocale, type Locale } from "./i18n.ts";

const timeZone = "America/Bogota";

/** "vie, 08 ene, 09:00 a. m." */
export const dayTime = (locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true, timeZone,
  });

/** With the year, for what stays on record. */
export const stamp = (locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true, timeZone,
  });

/** Today, in full, for the top of the panel: "viernes, 25 de diciembre de 2026". */
export const longDate = (locale: Locale): string =>
  new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "full", timeZone }).format(new Date());

export const clock = (locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), { hour: "numeric", minute: "2-digit", hour12: true, timeZone });

/** What the native date input wants: 2027-01-08. */
export const dayPart = (moment: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(moment);

/** What the native time input wants: 09:00. */
export const timePart = (moment: Date): string =>
  new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(moment);

/** A date that has no hour, such as a birth date: shown as written, in no zone. */
export const plainDate = (locale: Locale, day: string): string =>
  new Intl.DateTimeFormat(intlLocale(locale), { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );

/** The month before or after "2027-01". */
export function shiftMonth(month: string, by: number): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
}

/** The appointments of the day this one is on, where everything about it can be done. */
export function dayHref(start: string): string {
  const day = dayPart(new Date(start));
  return `/appointments?from=${day}&to=${day}`;
}
