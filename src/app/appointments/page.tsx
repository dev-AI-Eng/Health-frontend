import Link from "next/link";
import { CalendarDays, CalendarPlus } from "lucide-react";

import { ApiFailure, Empty, PageHeading, StatusBadge } from "@/components/page";
import { ConfirmAction, RescheduleDialog } from "@/components/forms";
import { SelectField, TextField } from "@/components/fields";
import { LiveUpdates } from "@/components/live";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter } from "@/components/patients";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cancel, confirm, reschedule } from "@/lib/actions";
import { listAppointments, listDoctors } from "@/lib/api";
import { getPatient } from "@/lib/api-import";
import { type CopyKey, intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayPart } from "@/lib/when";

/** Rendered per request: the diary changes as staff book and cancel. */
export const dynamic = "force-dynamic";

/**
 * Statuses a receptionist can still act on.
 *
 * A completed, cancelled, missed or already-rescheduled appointment is
 * history: the engine refuses to cancel it, so offering the button would be
 * offering a refusal.
 */
const ACTIONABLE = new Set(["hold", "scheduled", "confirmed", "checked_in"]);

/** The date and time inputs want these shapes, in the clinic's own zone. */
const DATE_PART = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });
const TIME_PART = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Bogota",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const SIZE = 50;
const STATUSES = ["hold", "scheduled", "confirmed", "checked_in", "completed", "no_show", "cancelled", "rescheduled"];

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; doctor?: string; status?: string; patient?: string; page?: string }>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  // From today unless asked: what already happened is behind the filter, not on top of it.
  const from = query.from ?? dayPart(new Date());
  const number = pageOf(query.page);

  const result = await load("appointments", async (clinic) => {
    const [page, doctors, patient] = await Promise.all([
      listAppointments(clinic.id, {
        limit: SIZE,
        offset: (number - 1) * SIZE,
        date_from: from || undefined,
        date_to: query.to || undefined,
        doctor_id: query.doctor || undefined,
        status: query.status || undefined,
        patient_id: query.patient || undefined,
      }),
      listDoctors(clinic.id, { limit: 200 }),
      query.patient ? getPatient(clinic.id, query.patient) : null,
    ]);
    return { page, doctors: doctors.items, patient };
  });

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { page, doctors, patient } = result.data;
  const filters = { from, to: query.to, doctor: query.doctor, status: query.status };
  const any = { value: "", label: t("appointments.any") };
  const nf = new Intl.NumberFormat(intlLocale(locale));

  /**
   * The appointment's time, as the clinic reads it.
   *
   * Formatted in Bogotá rather than the viewer's zone: a receptionist means
   * the time on the clinic wall, and a laptop set to another zone would
   * otherwise show a different hour than the patient was told.
   */
  const when = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Bogota",
  });

  return (
    <>
      <PageHeading
        title={t("appointments.title")}
        subtitle={`${nf.format(page.total)} ${t("appointments.total")} · ${t("appointments.showing")} ${page.items.length}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <LiveUpdates
              labels={{
                live: t("live.live"),
                polling: t("live.polling"),
                updated: t("live.updated"),
              }}
            />
            <Button asChild>
              <Link href="/appointments/new">
                <CalendarPlus className="size-4" />
                {t("appointments.new")}
              </Link>
            </Button>
          </div>
        }
      />

      <PatientFilter locale={locale} path="/appointments" query={filters} patient={patient} />
      <form method="get" className="mb-5 grid grid-cols-2 items-end gap-3 md:flex md:flex-wrap">
        {query.patient ? <input type="hidden" name="patient" value={query.patient} /> : null}
        <TextField label={t("common.from")} name="from" type="date" defaultValue={from} />
        <TextField label={t("common.to")} name="to" type="date" defaultValue={query.to} />
        <SelectField
          label={t("appointments.col.doctor")}
          name="doctor"
          defaultValue={query.doctor}
          options={[any, ...doctors.map((doctor) => ({ value: doctor.id, label: doctor.full_name }))]}
        />
        <SelectField
          label={t("appointments.col.status")}
          name="status"
          defaultValue={query.status}
          options={[any, ...STATUSES.map((status) => ({ value: status, label: t(`status.${status}` as CopyKey) }))]}
        />
        <Button type="submit" variant="outline">
          {t("common.apply")}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/appointments">{t("common.clear")}</Link>
        </Button>
      </form>

      <Card className="overflow-hidden py-0">
        {page.items.length === 0 ? (
          <Empty icon={<CalendarDays className="size-5" />}>{t("appointments.noneMatch")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("appointments.col.when")}</TableHead>
                  <TableHead>{t("appointments.col.patient")}</TableHead>
                  <TableHead>{t("appointments.col.doctor")}</TableHead>
                  <TableHead>{t("appointments.col.site")}</TableHead>
                  <TableHead>{t("appointments.col.status")}</TableHead>
                  <TableHead className="text-right">
                    {t("appointments.col.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.items.map((appointment) => {
                  const start = new Date(appointment.start);
                  return (
                    <TableRow key={appointment.id}>
                      <TableCell className="whitespace-nowrap">
                        <div className="font-medium">{when.format(start)}</div>
                        <div className="text-muted-foreground text-xs">
                          {appointment.duration_minutes} {t("book.minutes")} ·{" "}
                          {appointment.appointment_type}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {appointment.patient_name}
                      </TableCell>
                      <TableCell>
                        <div>{appointment.doctor_name}</div>
                        <div className="text-muted-foreground text-xs">
                          {appointment.specialty}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {appointment.location_name}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={appointment.status} locale={locale} />
                        {/* A hold is a live offer, so when it lapses decides
                            whether the slot is really taken. */}
                        {appointment.expires_at ? (
                          <div className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                            {t("appointments.expires")}{" "}
                            {when.format(new Date(appointment.expires_at))}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {ACTIONABLE.has(appointment.status) ? (
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {appointment.status === "hold" ? (
                              <ConfirmAction
                                action={confirm}
                                fields={{ appointment_id: appointment.id }}
                                label={t("action.confirm")}
                                pendingLabel={t("action.confirming")}
                                title={t("confirmHold.title")}
                                description={`${appointment.patient_name} · ${when.format(start)}`}
                                confirmLabel={t("confirmHold.confirm")}
                                cancelLabel={t("common.keep")}
                              />
                            ) : null}
                            <RescheduleDialog
                              action={reschedule}
                              appointmentId={appointment.id}
                              durationMinutes={appointment.duration_minutes}
                              defaultDate={DATE_PART.format(start)}
                              defaultTime={TIME_PART.format(start)}
                              labels={{
                                trigger: t("action.reschedule"),
                                title: t("reschedule.title"),
                                description: `${appointment.patient_name} · ${when.format(start)}`,
                                date: t("book.date"),
                                time: t("book.time"),
                                submit: t("action.move"),
                                submitting: t("action.moving"),
                                cancel: t("common.keep"),
                              }}
                            />
                            {/* The dialog names the patient and the time, which
                                `window.confirm` could not: the point is knowing
                                which of fifty rows is about to change. */}
                            <ConfirmAction
                              action={cancel}
                              fields={{ appointment_id: appointment.id }}
                              label={t("action.cancel")}
                              pendingLabel={t("action.cancelling")}
                              title={t("cancel.title")}
                              description={`${appointment.patient_name} · ${when.format(start)} · ${appointment.doctor_name}`}
                              confirmLabel={t("cancel.confirm")}
                              cancelLabel={t("common.keep")}
                              destructive
                            />
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-right text-xs">—</div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
      <Pager
        page={number}
        size={SIZE}
        total={page.total}
        path="/appointments"
        query={{ ...filters, patient: query.patient }}
        locale={locale}
      />
    </>
  );
}
