import Link from "next/link";
import { CalendarDays, CalendarPlus } from "lucide-react";

import { AppointmentActions } from "@/components/appointment-actions";
import { SelectField, TextField } from "@/components/fields";
import { LiveUpdates } from "@/components/live";
import { ApiFailure, Empty, PageHeading, StatusBadge } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter } from "@/components/patients";
import { SendMessage } from "@/components/send-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listAppointments, listDoctors, listLocations } from "@/lib/api";
import { getPatient } from "@/lib/api-import";
import { inWords } from "@/lib/change";
import { type CopyKey, intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayPart, dayTime } from "@/lib/when";

/** Rendered per request: the diary changes as staff book and cancel. */
export const dynamic = "force-dynamic";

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
  const page = pageOf(query.page);

  const result = await load("appointments", async (clinic) => {
    const [appointments, doctors, locations, patient] = await Promise.all([
      listAppointments(clinic.id, {
        limit: SIZE,
        offset: (page - 1) * SIZE,
        date_from: from || undefined,
        date_to: query.to || undefined,
        doctor_id: query.doctor || undefined,
        patient_id: query.patient || undefined,
        status: query.status || undefined,
      }),
      listDoctors(clinic.id, { limit: 200 }),
      listLocations(clinic.id),
      query.patient ? getPatient(clinic.id, query.patient) : null,
    ]);
    return { appointments, doctors: doctors.items, locations, patient };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { appointments, doctors, locations, patient } = result.data;
  const filters = { from, to: query.to, doctor: query.doctor, status: query.status };
  const when = dayTime(locale);
  const any = { value: "", label: t("appointments.any") };

  return (
    <>
      <PageHeading
        title={t("appointments.title")}
        subtitle={`${new Intl.NumberFormat(intlLocale(locale)).format(appointments.total)} ${t("appointments.total")}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <LiveUpdates labels={{ live: t("live.live"), polling: t("live.polling"), updated: t("live.updated") }} />
            <Button asChild>
              <Link href="/appointments/new">
                <CalendarPlus className="size-4" />
                {t("appointments.new")}
              </Link>
            </Button>
          </div>
        }
      />

      <PatientFilter
        locale={locale}
        path="/appointments"
        query={filters}
        patient={patient}
        active={[query.from, query.to, query.doctor, query.status].filter(Boolean).length}
      >
        <form method="get" className="grid grid-cols-2 items-end gap-3 border-t pt-4 md:flex md:flex-wrap">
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
      </PatientFilter>

      <Card className="overflow-hidden py-0">
        {appointments.items.length === 0 ? (
          <Empty icon={<CalendarDays className="size-5" />}>{t("appointments.noneMatch")}</Empty>
        ) : (
          <Table stack>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t("appointments.col.when")}</TableHead>
                <TableHead>{t("appointments.col.patient")}</TableHead>
                <TableHead>{t("appointments.col.doctor")}</TableHead>
                <TableHead>{t("appointments.col.status")}</TableHead>
                <TableHead className="text-right">{t("appointments.col.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.items.map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="font-medium">{when.format(new Date(appointment.start))}</div>
                    <div className="text-muted-foreground text-xs">
                      {appointment.duration_minutes} {t("book.minutes")} · {appointment.appointment_type}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/patients/${appointment.patient_id}`} className="hover:text-primary underline-offset-4 hover:underline">
                      {appointment.patient_name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div>{appointment.doctor_name}</div>
                    <div className="text-muted-foreground text-xs">
                      {appointment.specialty} · {appointment.location_name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={appointment.status} locale={locale} />
                    {/* A hold is a live offer: when it lapses decides whether the slot is taken. */}
                    {appointment.expires_at ? (
                      <div className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                        {t("appointments.expires")} {when.format(new Date(appointment.expires_at))}
                      </div>
                    ) : null}
                    {/* The last thing that happened to it. An imported one has no history yet. */}
                    <div className="text-muted-foreground mt-1 max-w-56 text-xs whitespace-normal">
                      {appointment.last_change
                        ? `${inWords(appointment.last_change, t)} · ${when.format(new Date(appointment.last_change.at))}`
                        : t("appointments.imported")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      {["scheduled", "confirmed"].includes(appointment.status) && new Date(appointment.start) > new Date() ? (
                        <SendMessage
                          appointmentId={appointment.id}
                          patientId={appointment.patient_id}
                          label={`${when.format(new Date(appointment.start))} · ${appointment.doctor_name}`}
                          locale={locale}
                        />
                      ) : null}
                      <AppointmentActions appointment={appointment} doctors={doctors} locations={locations} locale={locale} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <Pager
        page={page}
        size={SIZE}
        total={appointments.total}
        path="/appointments"
        query={{ ...filters, patient: query.patient }}
        locale={locale}
      />
    </>
  );
}
