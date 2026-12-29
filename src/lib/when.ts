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

/**
 * A calendar date with no time, such as a birth date ("1988-03-14"). JavaScript reads it as
 * midnight UTC, which in Bogotá is still the evening before, so it is shown in UTC: the day
 * the clinic wrote, never one earlier.
 */
export const calendarDay = (locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  });

/** What the native date input wants: 2027-01-08. */
export const dayPart = (moment: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(moment);

/** The appointments of the day this one is on, where everything about it can be done. */
export function dayHref(start: string): string {
  const day = dayPart(new Date(start));
  return `/appointments?from=${day}&to=${day}`;
}
