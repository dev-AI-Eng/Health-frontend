import Link from "next/link";
import { ArrowLeft, CalendarCheck, CalendarOff, CalendarPlus, Info } from "lucide-react";
import { cn } from "cn";

import { SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { ApiFailure, PageHeading, Stat, StatusBadge } from "@/components/page";
import { Month } from "@/components/month";
import { SlotFinder } from "@/components/slot-finder";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { searchSlots } from "@/lib/actions";
import { addException } from "@/lib/actions-admin";
import { listAppointments, listAppointmentTypes } from "@/lib/api";
import { getDoctor } from "@/lib/api-import";
import { getCalendar } from "@/lib/api-panel";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { dayHref, dayPart, plainDate, stamp } from "@/lib/when";

/** What is still ahead in a diary; the rest is history. */
const AHEAD = new Set(["hold", "scheduled", "confirmed", "checked_in"]);

/** Rendered per request: the schedule and the diary both change under it. */
export const dynamic = "force-dynamic";

/** Today and a fortnight out, as the date inputs want them. */
function range(): { from: string; to: string } {
  const today = new Date();
  return { from: dayPart(today), to: dayPart(new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000)) };
}

export default async function DoctorPage({
  params,
  searchParams,
}: {
  params: Promise<{ doctorId: string }>;
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const [{ doctorId }, query, locale] = await Promise.all([params, searchParams, currentLocale()]);
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(query.month ?? "") ? (query.month as string) : dayPart(new Date()).slice(0, 7);
  const t = translator(locale);

  const result = await load("doctors/detail", async (clinic) => {
    const [doctor, types, calendar, upcoming] = await Promise.all([
      getDoctor(clinic.id, doctorId),
      listAppointmentTypes(clinic.id),
      getCalendar(clinic.id, doctorId, month),
      listAppointments(clinic.id, { doctor_id: doctorId, date_from: dayPart(new Date()), limit: 50 }),
    ]);
    return { doctor, types, calendar, upcoming };
  });

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { doctor, types, calendar, upcoming } = result.data;
  const ahead = upcoming.items.filter((appointment) => AHEAD.has(appointment.status));
  const when = stamp(locale);
  const { from, to } = range();

  return (
    <div className="max-w-5xl">
      <Link
        href="/doctors"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <ArrowLeft className="size-3.5" />
        {t("doctor.back")}
      </Link>

      <PageHeading
        title={doctor.full_name}
        subtitle={doctor.specialty || undefined}
        action={
          <Badge
            variant="secondary"
            className={cn(
              "ring-1 ring-inset",
              doctor.active ? "status-confirmed" : "status-cancelled",
            )}
          >
            {doctor.active ? t("doctors.active") : t("doctors.inactive")}
          </Badge>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        <Stat
          label={t("doctor.upcoming")}
          value={doctor.upcoming_active_appointments}
          icon={<CalendarCheck className="size-4" />}
        />
        <Stat
          label={t("doctor.blocks")}
          value={doctor.availability_rules.length}
          icon={<CalendarPlus className="size-4" />}
        />
        <Stat
          label={t("doctor.exceptions")}
          value={doctor.availability_exceptions.length}
          icon={<CalendarOff className="size-4" />}
          tone={doctor.availability_exceptions.length > 0 ? "attention" : "default"}
        />
      </div>

      {/* The client's point 20: who the doctor sees next, without leaving the page. */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{t("doctor.upcomingList")}</CardTitle>
          <Link href={`/appointments?doctor=${doctorId}&from=${dayPart(new Date())}`} className="text-primary text-sm hover:underline">
            {t("doctor.allUpcoming")}
          </Link>
        </CardHeader>
        <CardContent>
          {ahead.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("doctor.noUpcoming")}</p>
          ) : (
            <ul className="divide-border divide-y">
              {ahead.map((appointment) => (
                <li key={appointment.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <Link href={dayHref(appointment.start)} className="hover:text-primary font-medium underline-offset-4 hover:underline">
                      {when.format(new Date(appointment.start))}
                    </Link>
                    <span className="text-muted-foreground">
                      {" · "}
                      <Link href={`/patients/${appointment.patient_id}`} className="hover:text-primary underline-offset-4 hover:underline">
                        {appointment.patient_name}
                      </Link>
                      {` · ${appointment.appointment_type} · ${appointment.location_name}`}
                    </span>
                  </span>
                  <StatusBadge status={appointment.status} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Month calendar={calendar} selected={query.day} path={`/doctors/${doctorId}`} locale={locale} />

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">{t("doctor.schedule")}</CardTitle>
          {/* The decision stated where somebody can see its consequence: these
              rules are the source, and the slots below are derived from them
              every time rather than stored. */}
          <p className="text-muted-foreground flex items-start gap-2 text-sm">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {t("doctor.scheduleHint")}
          </p>
        </CardHeader>
        <CardContent>
          {doctor.availability_rules.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("doctor.noRules")}</p>
          ) : (
            <ul className="divide-border divide-y">
              {doctor.availability_rules.map((rule) => (
                <li
                  key={rule.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0"
                >
                  <span className="font-medium capitalize">{rule.weekday_name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {rule.start_time.slice(0, 5)} – {rule.end_time.slice(0, 5)}
                    {rule.valid_until ? (
                      <span className="ml-2 text-xs">
                        ({t("slots.to").toLowerCase()} {plainDate(locale, rule.valid_until)})
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{t("doctor.exceptions")}</CardTitle>
            {isAdmin(result.session) ? (
              <FormDialog
                action={addException}
                fields={{ doctor_id: doctorId }}
                label={t("doctor.addException")}
                title={t("doctor.addException")}
                description={`${doctor.full_name}. ${t("doctor.addExceptionHint")}`}
                submit={t("doctor.addException")}
                cancel={t("common.keep")}
              >
                <TextField label={t("doctor.exceptionDate")} name="on_date" type="date" required />
                <SelectField
                  label={t("doctor.exceptionKind")}
                  name="kind"
                  options={[
                    { value: "unavailable", label: t("doctor.unavailable") },
                    { value: "extra_hours", label: t("doctor.extraHours") },
                  ]}
                />
                <TextField label={t("doctor.exceptionStart")} name="start_time" type="time" step={300} />
                <TextField label={t("doctor.exceptionEnd")} name="end_time" type="time" step={300} />
              </FormDialog>
            ) : null}
          </div>
          <p className="text-muted-foreground text-sm">{t("doctor.exceptionsHint")}</p>
        </CardHeader>
        <CardContent>
          {doctor.availability_exceptions.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("doctor.noExceptions")}</p>
          ) : (
            <ul className="divide-border divide-y">
              {doctor.availability_exceptions.map((exception) => (
                <li
                  key={exception.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0"
                >
                  <span className="font-medium tabular-nums">{exception.on_date}</span>
                  <span className="flex items-center gap-2">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "ring-1 ring-inset",
                        exception.kind === "unavailable"
                          ? "status-cancelled"
                          : "status-confirmed",
                      )}
                    >
                      {exception.kind === "unavailable"
                        ? t("doctor.unavailable")
                        : t("doctor.extraHours")}
                    </Badge>
                    <span className="text-muted-foreground tabular-nums">
                      {exception.start_time && exception.end_time
                        ? `${exception.start_time.slice(0, 5)} – ${exception.end_time.slice(0, 5)}`
                        : t("doctor.allDay")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="mb-3">
        <h2 className="text-lg font-semibold tracking-tight">{t("slots.title")}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{t("slots.subtitle")}</p>
      </div>

      {/* The doctor is fixed by the page, so it travels as a prop and the
          finder puts it in the form rather than offering a picker that could
          only have one answer. */}
      <SlotFinder
          action={searchSlots}
          doctorId={doctorId}
          types={types.map((type) => ({
            id: type.id,
            name: type.name,
            durationMinutes: type.duration_minutes,
          }))}
          defaultFrom={from}
          defaultTo={to}
          minutesLabel={t("book.minutes")}
          labels={{
            from: t("slots.from"),
            to: t("slots.to"),
            type: t("slots.type"),
            earliest: t("slots.earliest"),
            latest: t("slots.latest"),
            search: t("slots.search"),
            searching: t("slots.searching"),
            found: t("slots.found"),
            none: t("slots.none"),
            anyHour: t("slots.anyHour"),
            book: t("slots.book"),
            perDay: t("slots.perDay"),
            capped: t("slots.capped"),
          }}
      />
    </div>
  );
}
