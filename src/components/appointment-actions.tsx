/** Everything a person may do to one appointment, wherever it is listed. */
import { SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { History } from "@/components/history";
import { attendance, cancel, confirm, reschedule } from "@/lib/actions";
import type { Appointment, Doctor, Location } from "@/lib/api";
import { type Locale, translator } from "@/lib/i18n";
import { dayPart, dayTime, timePart } from "@/lib/when";

/** What can still be recorded about the visit, from where the appointment is now. */
export function stepsFor(status: string, start: Date, now: Date): string[] {
  if (status === "checked_in") return ["start", "end", "attended"];
  if (status !== "scheduled" && status !== "confirmed") return [];
  const today = dayPart(start) === dayPart(now);
  return [...(today ? ["check_in"] : []), ...(start <= now ? ["attended", "no_show"] : [])];
}

/** One reason box, for a time the doctor does not work. */
export function OverrideField({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return <TextField label={t("book.override")} hint={t("book.overrideHint")} name="override_reason" minLength={10} maxLength={200} />;
}

export function AppointmentActions({
  appointment,
  doctors,
  locations,
  locale,
}: {
  appointment: Appointment;
  doctors: Doctor[];
  locations: Location[];
  locale: Locale;
}) {
  const t = translator(locale);
  const start = new Date(appointment.start);
  const now = new Date();
  const about = `${appointment.patient_name} · ${dayTime(locale).format(start)} · ${appointment.doctor_name}`;
  const fields = { appointment_id: appointment.id };
  const steps = stepsFor(appointment.status, start, now);
  const active = ["hold", "scheduled", "confirmed", "checked_in"].includes(appointment.status);

  return (
    // Small enough for the four to stay on one line, on a phone and at the end of a row.
    <div className="flex flex-wrap gap-1 md:justify-end xl:flex-nowrap [&_button]:px-2 [&_button]:text-xs">
      {["hold", "scheduled"].includes(appointment.status) && start > now ? (
        <FormDialog
          action={confirm}
          fields={fields}
          label={t("action.confirm")}
          title={t("confirm.title")}
          description={about}
          submit={t("confirmHold.confirm")}
          cancel={t("common.keep")}
        />
      ) : null}
      {steps.length > 0 ? (
        <FormDialog
          action={attendance}
          fields={fields}
          label={t("attendance.open")}
          title={t("attendance.title")}
          description={about}
          submit={t("attendance.save")}
          cancel={t("common.keep")}
        >
          <SelectField
            label={t("attendance.what")}
            name="step"
            options={steps.map((step) => ({ value: step, label: t(`attendance.${step}` as Parameters<typeof t>[0]) }))}
          />
        </FormDialog>
      ) : null}
      {active ? (
        <>
          <FormDialog
            action={reschedule}
            fields={{ ...fields, duration_minutes: appointment.duration_minutes }}
            label={t("action.reschedule")}
            title={t("reschedule.title")}
            description={about}
            submit={t("action.move")}
            cancel={t("common.keep")}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t("book.date")} name="date" type="date" required defaultValue={dayPart(start)} />
              <TextField label={t("book.time")} name="time" type="time" required step={300} defaultValue={timePart(start)} />
            </div>
            <SelectField
              label={t("book.doctor")}
              name="doctor_id"
              defaultValue={appointment.doctor_id}
              options={doctors
                .filter((doctor) => doctor.active || doctor.id === appointment.doctor_id)
                .map((doctor) => ({ value: doctor.id, label: `${doctor.full_name} · ${doctor.specialty}` }))}
            />
            <SelectField
              label={t("book.site")}
              name="location_id"
              defaultValue={appointment.location_id}
              options={locations.map((place) => ({ value: place.id, label: place.name }))}
            />
            <OverrideField locale={locale} />
          </FormDialog>
          {/* The dialog names the patient and the time: the point is knowing which of fifty
              rows is about to change. */}
          <FormDialog
            action={cancel}
            fields={fields}
            label={t("action.cancel")}
            title={t("cancel.title")}
            description={about}
            submit={t("cancel.confirm")}
            cancel={t("common.keep")}
            destructive
          >
            <SelectField
              label={t("cancel.by")}
              name="cancelled_by"
              options={(["patient", "doctor", "clinic"] as const).map((who) => ({ value: who, label: t(`cancel.by.${who}`) }))}
            />
            <TextField label={t("cancel.reason")} hint={t("common.noData")} name="reason" maxLength={200} />
          </FormDialog>
        </>
      ) : null}
      <History appointmentId={appointment.id} about={about} locale={locale} />
    </div>
  );
}
