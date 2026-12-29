import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, CalendarDays, CalendarPlus, Info, Phone, ShieldCheck } from "lucide-react";
import { cn } from "cn";

import { CheckField, SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { ApiFailure, Empty, MaskNotice, PageHeading, StatusBadge } from "@/components/page";
import { ShowContact } from "@/components/patients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addConsent, correctContact, removeConsent } from "@/lib/actions";
import { erasePatient } from "@/lib/actions-admin";
import { getPatient } from "@/lib/api-import";
import { inWords, word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { SendMessage } from "@/components/send-message";
import { dayHref, dayTime, plainDate, stamp } from "@/lib/when";

/** Rendered per request: consents and appointments change under it. */
export const dynamic = "force-dynamic";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

export default async function PatientPage({ params }: { params: Promise<{ patientId: string }> }) {
  const [{ patientId }, locale] = await Promise.all([params, currentLocale()]);
  const t = translator(locale);
  const result = await load("patients/detail", (clinic) => getPatient(clinic.id, patientId));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const patient = result.data;
  const name = `${patient.given_names} ${patient.family_names}`;
  const fields = { patient_id: patient.id };
  const when = dayTime(locale);
  const choices = (group: string, codes: string[]) => codes.map((code) => ({ value: code, label: word(t, group, code) }));

  return (
    <div className="max-w-4xl">
      <Link href="/patients" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-3.5" />
        {t("patient.back")}
      </Link>

      <PageHeading
        title={name}
        subtitle={`${patient.document_type} ${patient.document_number_masked}`}
        action={
          <Button asChild>
            <Link href={`/appointments/new?patient=${patient.id}`}>
              <CalendarPlus className="size-4" />
              {t("patient.book")}
            </Link>
          </Button>
        }
      />
      <MaskNotice locale={locale} />

      <Card>
        <CardContent className="grid gap-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <Fact label={t("patient.birthDate")}>
              {patient.birth_date ? plainDate(locale, patient.birth_date) : "—"}
              {patient.age !== null ? ` (${patient.age})` : ""}
            </Fact>
            <Fact label={t("patients.col.mobile")}>{patient.phone_masked ?? "—"}</Fact>
            <Fact label={t("patients.col.email")}>{patient.email_masked ?? "—"}</Fact>
            <Fact label={t("patients.col.eps")}>{patient.eps ?? "—"}</Fact>
            <Fact label={t("patients.col.secondary")}>
              {[patient.secondary_contact_name, patient.secondary_contact_phone_masked].filter(Boolean).join(" · ") || "—"}
            </Fact>
            <Fact label={t("patient.address")}>
              {[patient.municipality_divipola, patient.neighborhood].filter(Boolean).join(" · ") || "—"}
            </Fact>
          </dl>
          <div className="flex flex-wrap items-start justify-between gap-3 border-t pt-4">
            {/* Staff see it from the pending case that needs it; see the API's rule. */}
            {isAdmin(result.session) ? <ShowContact patientId={patient.id} locale={locale} /> : <span />}
            <FormDialog
              action={correctContact}
              fields={fields}
              label={t("patient.correct")}
              title={t("patient.correctTitle")}
              description={`${name}. ${t("patient.correctHint")}`}
              submit={t("patient.save")}
              cancel={t("common.keep")}
            >
              <TextField label={t("patient.newPhone")} hint={t("patient.newPhoneHint")} name="phone" type="tel" autoComplete="off" maxLength={40} />
              <TextField label={t("patient.newEmail")} name="email" type="email" autoComplete="off" maxLength={254} />
              <CheckField label={t("patient.remove")} name="clear.email" />
              <TextField label={t("patient.newSecondaryName")} name="secondary_contact_name" autoComplete="off" maxLength={200} />
              <CheckField label={t("patient.remove")} name="clear.secondary_contact_name" />
              <TextField label={t("patient.newSecondaryPhone")} name="secondary_contact_phone" type="tel" autoComplete="off" maxLength={40} />
              <CheckField label={t("patient.remove")} name="clear.secondary_contact_phone" />
              <TextField label={t("patient.municipality")} hint={t("patient.municipalityHint")} name="municipality_divipola" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} />
              <TextField label={t("patient.neighborhood")} name="neighborhood" autoComplete="off" maxLength={120} />
            </FormDialog>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4" />
              {t("patient.consents")}
            </CardTitle>
            <p className="text-muted-foreground mt-1.5 flex items-start gap-2 text-sm">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {t("patient.consentsHint")}
            </p>
          </div>
          <FormDialog
            action={addConsent}
            fields={fields}
            label={t("consent.add")}
            title={t("consent.addTitle")}
            description={`${name}. ${t("consent.addHint")}`}
            submit={t("patient.save")}
            cancel={t("common.keep")}
          >
            <SelectField
              label={t("consent.purpose")}
              name="purpose"
              options={choices("purpose", ["appointment_messaging", "sensitive_data", "wellness_checkins", "telemedicine", "emergency_contact"])}
            />
            <SelectField label={t("consent.channel")} name="channel" options={choices("channel", ["whatsapp", "email", "sms", "any"])} />
            <SelectField label={t("consent.evidence")} name="evidence_kind" options={choices("evidence", ["written", "verbal_recorded", "digital_form"])} />
            <TextField label={t("consent.reference")} hint={t("consent.referenceHint")} name="evidence_ref" maxLength={500} />
            <TextField label={t("consent.policy")} name="policy_version" required maxLength={40} />
          </FormDialog>
        </CardHeader>
        <CardContent>
          {patient.consents.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("patient.noConsents")}</p>
          ) : (
            <ul className="divide-border divide-y">
              {patient.consents.map((consent) => (
                <li key={consent.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 basis-64 text-sm">
                    <p className="font-medium">{word(t, "purpose", consent.purpose)}</p>
                    <p className="text-muted-foreground text-xs">
                      {word(t, "channel", consent.channel)} · {word(t, "evidence", consent.evidence_kind)} ·{" "}
                      {stamp(locale).format(new Date(consent.granted_at))} · {t("consent.policyShort")} {consent.policy_version}
                      {consent.revoked_at ? ` · ${t("consent.withdrawn")} ${stamp(locale).format(new Date(consent.revoked_at))}` : ""}
                    </p>
                  </div>
                  <Badge variant="secondary" className={cn("ring-1 ring-inset", consent.active ? "status-confirmed" : "status-cancelled")}>
                    {consent.active ? t("patient.active") : t("patient.inactive")}
                  </Badge>
                  {consent.active ? (
                    <FormDialog
                      action={removeConsent}
                      fields={{ ...fields, purpose: consent.purpose }}
                      label={t("consent.withdraw")}
                      title={t("consent.withdrawTitle")}
                      description={`${name} · ${word(t, "purpose", consent.purpose)}. ${t("consent.withdrawHint")}`}
                      submit={t("consent.withdrawConfirm")}
                      cancel={t("common.keep")}
                      destructive
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Phone className="size-4" />
            {t("patient.phones")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {patient.phone_bindings.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("patient.noPhones")}</p>
          ) : (
            <ul className="divide-border divide-y text-sm">
              {patient.phone_bindings.map((binding) => (
                <li key={binding.id} className="py-2 first:pt-0 last:pb-0">
                  {word(t, "relation", binding.relationship_kind)}
                  {binding.revoked_at ? <span className="text-muted-foreground"> · {t("relation.ended")}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="size-4" />
            {t("patient.appointments")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {patient.appointments.length === 0 ? (
            <Empty icon={<CalendarDays className="size-5" />}>{t("patient.noAppointments")}</Empty>
          ) : (
            <ul className="divide-border divide-y">
              {/* Each appointment labelled, with a link to it (the client's point 18), and what
                  last happened to it with when (point 16). */}
              {patient.appointments.map((appointment) => (
                <li key={appointment.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{when.format(new Date(appointment.start))}</p>
                    <dl className="text-muted-foreground mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs sm:grid-cols-[auto_1fr_auto_1fr]">
                      <dt>{t("patient.appt.doctor")}</dt>
                      <dd className="text-foreground">{appointment.doctor_name}</dd>
                      <dt>{t("patient.appt.specialty")}</dt>
                      <dd className="text-foreground">{appointment.specialty}</dd>
                      <dt>{t("patient.appt.site")}</dt>
                      <dd className="text-foreground">{appointment.location_name}</dd>
                      <dt>{t("patient.appt.duration")}</dt>
                      <dd className="text-foreground">
                        {appointment.duration_minutes} {t("book.minutes")}
                      </dd>
                    </dl>
                    {appointment.last_change ? (
                      <p className="text-muted-foreground mt-1 text-xs">
                        {inWords(appointment.last_change, t)} · {when.format(new Date(appointment.last_change.at))}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={appointment.status} locale={locale} />
                    {["scheduled", "confirmed"].includes(appointment.status) && new Date(appointment.start) > new Date() ? (
                      <SendMessage
                        appointmentId={appointment.id}
                        patientId={patient.id}
                        label={`${when.format(new Date(appointment.start))} · ${appointment.doctor_name}`}
                        locale={locale}
                      />
                    ) : null}
                    <Link href={dayHref(appointment.start)} className="text-primary text-xs font-medium underline-offset-4 hover:underline">
                      {t("patient.appt.open")}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {isAdmin(result.session) ? (
        <div className="mt-6 flex justify-end">
          <FormDialog
            action={erasePatient}
            fields={fields}
            label={t("patient.delete")}
            title={t("patient.deleteTitle")}
            description={`${name}. ${t("patient.deleteHint")}`}
            submit={t("patient.delete")}
            cancel={t("common.keep")}
            destructive
          >
            <SelectField
              label={t("patient.deleteReason")}
              name="reason"
              options={choices("patient.reason", ["suppression_request", "duplicate", "registered_by_mistake", "retention_expired"])}
            />
            <SelectField
              label={t("patient.scans")}
              hint={t("patient.scansHint")}
              name="scans"
              options={choices("patient.scans", ["keep", "erase"])}
            />
          </FormDialog>
        </div>
      ) : null}
    </div>
  );
}
