import Link from "next/link";
import { CheckCircle2, Clock, Inbox } from "lucide-react";
import { cn } from "cn";

import { stepsFor } from "@/components/appointment-actions";
import { AreaField, SelectField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { LiveUpdates } from "@/components/live";
import { ApiFailure, Empty, PageHeading, StatusBadge } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter, ShowContact } from "@/components/patients";
import { Card, CardContent } from "@/components/ui/card";
import { attendance, resolve } from "@/lib/actions";
import { listEscalations } from "@/lib/api";
import { getPatient } from "@/lib/api-import";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayHref, dayTime, stamp } from "@/lib/when";

/** Rendered per request: a cached copy would show a case somebody else already dealt with. */
export const dynamic = "force-dynamic";

const SIZE = 50;

export default async function EscalationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; patient?: string; page?: string }>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const status = query.status === "resolved" ? "resolved" : "open";
  const page = pageOf(query.page);
  const result = await load("escalations", async (clinic) => {
    const [cases, patient] = await Promise.all([
      listEscalations(clinic.id, { status, patient_id: query.patient, limit: SIZE, offset: (page - 1) * SIZE }),
      query.patient ? getPatient(clinic.id, query.patient) : null,
    ]);
    return { ...cases, patient };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { items, total, patient } = result.data;
  const only = query.patient ? `&patient=${query.patient}` : "";
  const when = dayTime(locale);
  const now = new Date();

  return (
    <>
      <PageHeading
        title={t("pending.title")}
        subtitle={t("pending.explainer")}
        action={<LiveUpdates labels={{ live: t("live.live"), polling: t("live.polling"), updated: t("live.updated") }} />}
      />
      <nav className="bg-muted mb-5 inline-flex rounded-lg p-1">
        {(["open", "resolved"] as const).map((choice) => (
          <Link
            key={choice}
            href={`/escalations?status=${choice}${only}`}
            aria-current={choice === status ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium",
              choice === status ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {choice === "open" ? t("case.showOpen") : t("case.showResolved")}
            {choice === status ? ` (${total})` : ""}
          </Link>
        ))}
      </nav>
      <PatientFilter locale={locale} path="/escalations" query={{ status }} patient={patient} />

      {items.length === 0 ? (
        <Card className="py-0">
          <Empty icon={status === "open" ? <CheckCircle2 className="size-5" /> : <Inbox className="size-5" />}>
            {status === "open" ? t("pending.empty") : t("case.noneResolved")}
          </Empty>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {items.map((item) => {
            const steps = item.appointment ? stepsFor(item.appointment.status, new Date(item.appointment.start), now) : [];
            return (
              <li key={item.id}>
                <Card>
                  <CardContent className="grid gap-4">
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-semibold">{word(t, "reason", item.reason)}</h2>
                        <span className="text-muted-foreground flex items-center gap-1 text-xs">
                          <Clock className="size-3" aria-hidden />
                          {word(t, "case.origin", item.origin)} · {when.format(new Date(item.created_at))}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm">{item.detail_es}</p>
                      {item.patient_reply ? (
                        <figure className="bg-muted/50 mt-3 rounded-md px-3 py-2 text-sm">
                          <figcaption className="text-muted-foreground text-xs">{t("case.reply")}</figcaption>
                          <blockquote className="mt-1 break-words whitespace-pre-wrap">{item.patient_reply}</blockquote>
                        </figure>
                      ) : null}
                    </div>

                    <div className="grid gap-4 border-t pt-4 text-sm md:grid-cols-2">
                      <div className="grid content-start gap-2">
                        {item.patient_id ? (
                          <>
                            <Link href={`/patients/${item.patient_id}`} className="hover:text-primary font-medium underline-offset-4 hover:underline">
                              {item.patient_name}
                            </Link>
                            <p className="text-muted-foreground font-mono text-xs">
                              {[item.patient_document_masked, item.patient_phone_masked, item.patient_email_masked].filter(Boolean).join(" · ")}
                            </p>
                            {item.status === "open" ? (
                              <ShowContact patientId={item.patient_id} escalationId={item.id} locale={locale} />
                            ) : null}
                          </>
                        ) : (
                          <p className="text-muted-foreground">{t("pending.noPatient")}</p>
                        )}
                      </div>
                      {item.appointment ? (
                        <div>
                          <p className="font-medium">{when.format(new Date(item.appointment.start))}</p>
                          <p className="text-muted-foreground mb-2">
                            {item.appointment.doctor_name} · {item.appointment.location_name} · {item.appointment.appointment_type}
                          </p>
                          <StatusBadge status={item.appointment.status} locale={locale} />
                          {item.status === "open" ? (
                            <Link href={dayHref(item.appointment.start)} className="text-primary ml-3 underline-offset-4 hover:underline">
                              {t("case.toAgenda")}
                            </Link>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {item.status === "open" ? (
                      <div className="flex flex-wrap justify-end gap-2">
                        {item.appointment && steps.length > 0 ? (
                          <FormDialog
                            action={attendance}
                            fields={{ appointment_id: item.appointment.id }}
                            label={t("attendance.open")}
                            title={t("attendance.title")}
                            description={`${item.patient_name ?? ""} · ${when.format(new Date(item.appointment.start))}`}
                            submit={t("attendance.save")}
                            cancel={t("common.keep")}
                          >
                            <SelectField
                              label={t("attendance.what")}
                              name="step"
                              options={steps.map((step) => ({ value: step, label: word(t, "attendance", step) }))}
                            />
                          </FormDialog>
                        ) : null}
                        <FormDialog
                          action={resolve}
                          fields={{ escalation_id: item.id }}
                          label={t("action.resolve")}
                          title={t("resolve.title")}
                          description={item.detail_es}
                          submit={t("resolve.confirm")}
                          cancel={t("common.keep")}
                          variant="default"
                        >
                          <AreaField label={t("case.note")} hint={t("case.noteHint")} name="note" required maxLength={500} />
                        </FormDialog>
                      </div>
                    ) : (
                      <div className="bg-muted/50 rounded-md px-3 py-2 text-sm">
                        <p>{item.resolution_note ?? "—"}</p>
                        <p className="text-muted-foreground mt-1 text-xs">
                          {t("case.resolvedBy")} {item.resolved_by_name ?? "—"}
                          {item.resolved_at ? ` · ${stamp(locale).format(new Date(item.resolved_at))}` : ""}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} size={SIZE} total={total} path="/escalations" query={{ status, patient: query.patient }} locale={locale} />
    </>
  );
}
