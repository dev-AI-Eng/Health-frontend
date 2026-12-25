/** One doctor's month: what they work, what is taken and what is free, a day at a time. */
import Link from "next/link";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { cn } from "cn";

import { StatusBadge } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Calendar, CalendarDay, Span } from "@/lib/api-panel";
import { intlLocale, type Locale, translator } from "@/lib/i18n";
import { clock, dayPart, shiftMonth } from "@/lib/when";

/** "3 h 20 min" */
export function duration(minutes: number): string {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours ? `${hours} h` : "", rest || !hours ? `${rest} min` : ""].filter(Boolean).join(" ");
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export function Month({ calendar, selected, path, locale }: { calendar: Calendar; selected?: string; path: string; locale: Locale }) {
  const t = translator(locale);
  const label = (options: Intl.DateTimeFormatOptions, day: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), { ...options, timeZone: "UTC" }).format(utc(day));
  const first = calendar.days[0]?.date ?? `${calendar.month}-01`;
  const lead = (utc(first).getUTCDay() + 6) % 7; // the empty cells before a month that does not start on Monday
  const today = dayPart(new Date());
  const open = calendar.days.find((day) => day.date === selected);
  const to = (month: string) => `${path}?month=${month}#agenda`;

  return (
    <Card id="agenda" className="mb-6 scroll-mt-20">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle className="text-base">
          {t("calendar.title")}: <span className="inline-block first-letter:uppercase">{label({ month: "long", year: "numeric" }, first)}</span>
        </CardTitle>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="icon-sm">
            <Link href={to(shiftMonth(calendar.month, -1))} aria-label={t("calendar.previous")}>
              <ChevronLeft />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={to(today.slice(0, 7))}>{t("calendar.today")}</Link>
          </Button>
          <Button asChild variant="outline" size="icon-sm">
            <Link href={to(shiftMonth(calendar.month, 1))} aria-label={t("calendar.next")}>
              <ChevronRight />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {calendar.active ? null : (
          <p className="text-muted-foreground mb-4 flex items-center gap-2 text-sm">
            <Info className="size-3.5 shrink-0" aria-hidden />
            {t("calendar.inactive")}
          </p>
        )}
        <div className="text-muted-foreground mb-2 hidden grid-cols-7 gap-1.5 text-center text-xs font-medium md:grid" aria-hidden>
          {["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"].map((monday) => (
            <span key={monday} className="capitalize">
              {label({ weekday: "short" }, monday)}
            </span>
          ))}
        </div>
        <ol className="grid gap-1.5 md:grid-cols-7">
          {calendar.days.map((day, index) => {
            const summary = daySummary(day, t);
            return (
              <li
                key={day.date}
                className={cn(
                  index === 0 && LEAD[lead],
                  // On a phone the month is a list: days off with nothing booked only lengthen it.
                  day.hours.length === 0 && booked(day) === 0 && !day.holiday && day.date !== today && "max-md:hidden",
                )}
              >
                <Link
                  href={`${path}?month=${calendar.month}&day=${day.date}#agenda`}
                  scroll={false}
                  aria-current={day.date === selected ? "date" : undefined}
                  aria-label={`${label({ weekday: "long", day: "numeric", month: "long" }, day.date)}: ${summary.map((part) => part.text).join(", ")}`}
                  className={cn(
                    "focus-visible:ring-ring/50 hover:border-primary/50 flex h-full min-h-11 items-start gap-3 rounded-md border p-2 text-xs outline-none focus-visible:ring-[3px] md:min-h-24 md:flex-col md:gap-1",
                    day.hours.length === 0 && "bg-muted/50 text-muted-foreground",
                    day.date === selected && "border-primary ring-primary/30 ring-2",
                  )}
                >
                  <span className={cn("shrink-0 text-sm font-semibold tabular-nums", day.date === today && "bg-primary text-primary-foreground rounded-full px-1.5")}>
                    {Number(day.date.slice(8))}
                    <span className="ml-1 text-xs font-normal capitalize md:hidden">{label({ weekday: "short" }, day.date)}</span>
                  </span>
                  <span className="flex min-w-0 flex-wrap gap-x-2 gap-y-0.5 md:flex-col">
                    {summary.map((part) => (
                      <span key={part.text} className={part.tone}>
                        {part.text}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {open ? <DayDetail day={open} title={label({ weekday: "long", day: "numeric", month: "long" }, open.date)} locale={locale} /> : (
          <p className="text-muted-foreground mt-4 text-sm">{t("calendar.pickDay")}</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Written out, because the stylesheet only has the classes it can read in the source. */
const LEAD = ["", "md:col-start-2", "md:col-start-3", "md:col-start-4", "md:col-start-5", "md:col-start-6", "md:col-start-7"];

const booked = (day: CalendarDay): number => day.appointments.length;

function daySummary(day: CalendarDay, t: ReturnType<typeof translator>): { text: string; tone?: string }[] {
  const count = booked(day);
  const allDay = day.time_off.some((off) => off.start === null);
  return [
    ...(day.holiday ? [{ text: t("calendar.holiday"), tone: "text-rose-700 dark:text-rose-300" }] : []),
    ...(day.time_off.length ? [{ text: t("calendar.off"), tone: "text-amber-700 dark:text-amber-300" }] : []),
    ...(count
      ? [{ text: `${count} ${count === 1 ? t("calendar.appointment") : t("calendar.appointments")}`, tone: "text-foreground font-medium" }]
      : []),
    ...(day.free_minutes > 0
      ? [{ text: `${duration(day.free_minutes)} ${t("calendar.free")}`, tone: "text-primary" }]
      : day.hours.length === 0 && !day.holiday && !allDay
        ? [{ text: t("calendar.closed") }]
        : day.hours.length > 0 && count
          ? [{ text: t("calendar.full") }]
          : []),
  ];
}

function DayDetail({ day, title, locale }: { day: CalendarDay; title: string; locale: Locale }) {
  const t = translator(locale);
  const at = clock(locale);
  const span = ({ start, end }: Span) => `${at.format(new Date(start))} – ${at.format(new Date(end))}`;
  const list = (rows: string[], none: string) =>
    rows.length ? <ul className="grid gap-1">{rows.map((row) => <li key={row}>{row}</li>)}</ul> : <p className="text-muted-foreground">{none}</p>;

  return (
    <section className="mt-5 border-t pt-5" aria-label={title}>
      <h3 className="mb-4 font-semibold first-letter:uppercase">
        {title}
        {day.holiday ? <span className="text-muted-foreground font-normal"> · {day.holiday}</span> : null}
      </h3>
      <div className="grid gap-6 text-sm md:grid-cols-[2fr_1fr]">
        <div>
          <h4 className="text-muted-foreground mb-2 text-xs font-medium">{t("calendar.booked")}</h4>
          {day.appointments.length === 0 ? (
            <p className="text-muted-foreground">{t("calendar.noneBooked")}</p>
          ) : (
            <ul className="divide-border divide-y">
              {day.appointments.map((appointment) => (
                <li key={appointment.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 first:pt-0">
                  <span className="tabular-nums">{span(appointment)}</span>
                  <Link href={`/patients/${appointment.patient_id}`} className="hover:text-primary font-medium underline-offset-4 hover:underline">
                    {appointment.patient_name}
                  </Link>
                  <span className="text-muted-foreground flex-1">{appointment.appointment_type}</span>
                  <StatusBadge status={appointment.status} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid content-start gap-5">
          <div>
            <h4 className="text-muted-foreground mb-2 text-xs font-medium">{t("calendar.freeSpans")}</h4>
            {list(day.free.map(span), t("calendar.nothingFree"))}
          </div>
          <div>
            <h4 className="text-muted-foreground mb-2 text-xs font-medium">{t("calendar.hours")}</h4>
            {list(
              day.hours.map((hours) => (hours.location_name ? `${span(hours)} · ${hours.location_name}` : span(hours))),
              t("calendar.closed"),
            )}
          </div>
          {day.time_off.length ? (
            <div>
              <h4 className="text-muted-foreground mb-2 text-xs font-medium">{t("calendar.timeOff")}</h4>
              {list(
                day.time_off.map((off) =>
                  off.start && off.end
                    ? span({ start: `${day.date}T${off.start}-05:00`, end: `${day.date}T${off.end}-05:00` })
                    : t("doctor.allDay"),
                ),
                "",
              )}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
