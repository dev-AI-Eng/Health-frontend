import Link from "next/link";
import { Info, PhoneCall } from "lucide-react";
import { cn } from "cn";

import { TextField } from "@/components/fields";
import { LiveUpdates } from "@/components/live";
import { ApiFailure, Empty, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter } from "@/components/patients";
import { Badge } from "@/components/ui/badge";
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
import { getFollowUp, getPatient } from "@/lib/api-import";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayPart, dayTime } from "@/lib/when";

/** Rendered per request: who has answered changes through the day. */
export const dynamic = "force-dynamic";

const SIZE = 50;

/**
 * The follow-up list, as the client asked for it.
 *
 * Four states, and the third is the whole point. A `scheduled` appointment
 * means one of two different things — "we reminded them and they went quiet"
 * or "we have not reminded them yet" — and only the first is a phone call.
 * The reminder flags on the appointment are what separate them, which is why
 * this screen works before M4's channels exist at all.
 *
 * Names are shown and identifiers are not. Staff ringing a patient need the
 * name to know who they are calling; the number comes from the patient's own
 * record, where unmasking is audited as a disclosure (ADR-13).
 */
export default async function FollowUpPage({
  searchParams,
}: {
  searchParams: Promise<{ response?: string; from?: string; to?: string; patient?: string; page?: string }>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const selected = query.response ?? "no_response";

  // Who can still be called: from today to 30 days ahead, unless asked.
  const from = query.from || dayPart(new Date());
  const to = query.to || dayPart(new Date(Date.parse(from) + 31 * 86_400_000));
  const page = pageOf(query.page);

  const result = await load("follow-up", async (clinic) => {
    const [found, patient] = await Promise.all([
      getFollowUp(clinic.id, {
        start_date: from,
        end_date: to,
        patient_id: query.patient,
        // Defaults to the call list rather than to everything: that is the
        // reason a receptionist opens this screen.
        response: selected === "all" ? undefined : selected,
        limit: SIZE,
        offset: (page - 1) * SIZE,
      }),
      query.patient ? getPatient(clinic.id, query.patient) : null,
    ]);
    return { ...found, patient };
  });

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { items: rows, total, patient } = result.data;
  const kept = { response: selected, from, to };

  const FILTERS = [
    { value: "no_response", label: t("followUp.noResponse") },
    { value: "not_yet_reminded", label: t("followUp.notYetReminded") },
    { value: "confirmed", label: t("followUp.confirmed") },
    { value: "cancelled", label: t("followUp.cancelled") },
    { value: "all", label: t("followUp.all") },
  ];

  const RESPONSE_LABEL: Record<string, string> = {
    confirmed: t("followUp.confirmed"),
    cancelled: t("followUp.cancelled"),
    no_response: t("followUp.noResponse"),
    not_yet_reminded: t("followUp.notYetReminded"),
  };

  const when = dayTime(locale);

  return (
    <>
      <PageHeading
        title={t("followUp.title")}
        subtitle={t("followUp.subtitle")}
        action={<LiveUpdates labels={{ live: t("live.live"), polling: t("live.polling"), updated: t("live.updated") }} />}
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/follow-up?${new URLSearchParams({ ...kept, response: filter.value, ...(query.patient ? { patient: query.patient } : {}) })}`}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
              selected === filter.value
                ? "border-primary bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <PatientFilter
        locale={locale}
        path="/follow-up"
        query={kept}
        patient={patient}
        active={[query.from, query.to].filter(Boolean).length}
      >
        <form method="get" className="grid grid-cols-2 items-end gap-3 border-t pt-4 md:flex md:flex-wrap">
          <input type="hidden" name="response" value={selected} />
          {query.patient ? <input type="hidden" name="patient" value={query.patient} /> : null}
          <TextField label={t("common.from")} name="from" type="date" defaultValue={from} />
          <TextField label={t("common.to")} name="to" type="date" defaultValue={to} />
          <Button type="submit" variant="outline">
            {t("common.apply")}
          </Button>
        </form>
      </PatientFilter>

      {/* Why this filter means what it means. Without it, "no response" reads
          as a count rather than as an action. */}
      {selected === "no_response" || selected === "not_yet_reminded" ? (
        <p className="text-muted-foreground mb-4 flex items-start gap-2 text-sm">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t(selected === "no_response" ? "followUp.noResponseHint" : "followUp.notYetHint")}
        </p>
      ) : null}

      <Card className="overflow-hidden py-0">
        {rows.length === 0 ? (
          <Empty icon={<PhoneCall className="size-5" />}>{t("followUp.none")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table stack>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("appointments.col.patient")}</TableHead>
                  <TableHead>{t("appointments.col.when")}</TableHead>
                  <TableHead>{t("appointments.col.doctor")}</TableHead>
                  <TableHead>{t("followUp.response")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.appointment_id}>
                    <TableCell className="font-medium">
                      {/* Links to the patient, where an administrator can
                          unmask the number to call them -- and that unmasking
                          is recorded as a disclosure. */}
                      <Link
                        href={`/patients/${row.patient_id}`}
                        className="hover:text-primary underline-offset-4 transition-colors hover:underline"
                      >
                        {row.patient_name}
                      </Link>
                    </TableCell>
                    <TableCell label={t("appointments.col.when")} className="tabular-nums">
                      {when.format(new Date(row.starts_at))}
                    </TableCell>
                    <TableCell label={t("appointments.col.doctor")}>{row.doctor_name}</TableCell>
                    <TableCell label={t("followUp.response")}>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "ring-1 ring-inset",
                          row.response === "confirmed"
                            ? "status-completed"
                            : row.response === "cancelled"
                              ? "status-cancelled"
                              : row.response === "no_response"
                                ? "status-no-show"
                                : "status-held",
                        )}
                      >
                        {RESPONSE_LABEL[row.response] ?? row.response}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
      <Pager page={page} size={SIZE} total={total} path="/follow-up" query={{ ...kept, patient: query.patient }} locale={locale} />
    </>
  );
}
