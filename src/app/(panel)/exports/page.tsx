import { FileDown } from "lucide-react";

import { DownloadExport } from "@/components/admin";
import { AreaField, SelectField, TextField } from "@/components/fields";
import { FormDialog, PageForm } from "@/components/forms";
import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { askExport, decideExport } from "@/lib/actions-admin";
import { type DataExport, listExports } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { type Locale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { plainDate, stamp } from "@/lib/when";
import { LiveUpdates } from "@/components/live";

/** Rendered per request: a file becomes ready, and expires, on its own. */
export const dynamic = "force-dynamic";

const SIZE = 20;
const REASONS = ["patient_request", "authority_request", "system_migration", "continuity_of_care", "internal_audit", "other"];
const TONE: Record<DataExport["status"], string> = {
  pending_approval: "status-held",
  approved: "status-scheduled",
  ready: "status-confirmed",
  downloaded: "status-completed",
  rejected: "status-cancelled",
  expired: "status-cancelled",
  failed: "status-no-show",
};

/** Password and code again, for what takes complete data out of the clinic. */
function Identity({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label={t("account.current")} name="password" type="password" required autoComplete="current-password" maxLength={200} />
      <TextField label={t("auth.code")} name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" />
    </div>
  );
}

export default async function ExportsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const page = pageOf(query.page);
  const result = await load("exports", async (clinic, session) =>
    isAdmin(session) ? await listExports(clinic.id, { limit: SIZE, offset: (page - 1) * SIZE }) : null,
  );
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("exports.title")} locale={locale} />;
  const { items, total } = result.data;
  const at = stamp(locale);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading title={t("exports.title")} subtitle={t("exports.subtitle")} />

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-base">{t("exports.ask")}</CardTitle>
          <CardDescription>{t("exports.askHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <PageForm action={askExport} submit={t("exports.submit")} reset>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label={t("exports.startsOn")} name="starts_on" type="date" required />
              <TextField label={t("exports.endsOn")} name="ends_on" type="date" required />
              <SelectField
                label={t("exports.format")}
                hint={t("exports.formatHint")}
                name="format"
                options={[
                  { value: "xlsx", label: "Excel" },
                  { value: "csv", label: "CSV" },
                ]}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={t("exports.reason")}
                name="reason_code"
                options={REASONS.map((reason) => ({ value: reason, label: word(t, "exports.reason", reason) }))}
              />
              <TextField label={t("exports.ticket")} hint={t("exports.ticketHint")} name="ticket_reference" required maxLength={100} />
            </div>
            <AreaField label={t("exports.justification")} hint={`${t("exports.justificationHint")} ${t("common.noData")}`} name="justification" required minLength={20} maxLength={500} />
            <p className="border-t pt-4 text-sm font-semibold">{t("exports.identity")}</p>
            <Identity locale={locale} />
          </PageForm>
        </CardContent>
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{t("exports.list")}</h2>
        <LiveUpdates labels={{ live: t("live.live"), polling: t("live.polling"), updated: t("live.updated") }} />
      </div>
      {items.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<FileDown className="size-5" />}>{t("exports.none")}</Empty>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {items.map((item) => {
            const range = `${plainDate(locale, item.starts_on)} – ${plainDate(locale, item.ends_on)}`;
            const about = `${item.requested_by_name ?? ""} · ${range} · ${word(t, "exports.reason", item.reason_code)}`;
            const buttons = { fields: { export_id: item.id }, description: about, cancel: t("common.keep") };
            return (
              <li key={item.id}>
                <Card>
                  <CardContent className="grid gap-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">
                        {range} · {item.format === "xlsx" ? "Excel" : "CSV"}
                        {item.row_count === null ? "" : ` · ${item.row_count} ${t("exports.records")}`}
                      </p>
                      <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[item.status]}`}>
                        {t(`exports.status.${item.status}`)}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground grid gap-1">
                      <p>
                        {t("exports.askedBy")} {item.requested_by_name ?? "—"} · {at.format(new Date(item.requested_at))}
                      </p>
                      <p>
                        {word(t, "exports.reason", item.reason_code)} ({item.ticket_reference}): {item.justification}
                      </p>
                      {item.decided_by_name && item.decided_at ? (
                        <p>
                          {t("exports.decidedBy")} {item.decided_by_name} · {at.format(new Date(item.decided_at))}
                        </p>
                      ) : null}
                      {item.sha256 ? (
                        <p className="break-all">
                          {t("exports.fingerprint")}: <code className="text-xs">{item.sha256}</code>
                        </p>
                      ) : null}
                      {item.status === "ready" && item.expires_at ? (
                        <p>
                          {t("exports.until")} {at.format(new Date(item.expires_at))}
                        </p>
                      ) : null}
                    </div>
                    {item.status === "ready" && item.mine ? (
                      <DownloadExport id={item.id} name={`pacientes_${item.starts_on}_${item.ends_on}.${item.format}`} locale={locale} />
                    ) : null}
                    {item.can_decide ? (
                      <div className="flex flex-wrap gap-2">
                        <FormDialog action={decideExport} label={t("exports.approve")} title={t("exports.approveTitle")} submit={t("exports.approve")} variant="default" {...buttons}>
                          <Identity locale={locale} />
                        </FormDialog>
                        <FormDialog
                          action={decideExport}
                          label={t("exports.reject")}
                          title={t("exports.rejectTitle")}
                          submit={t("exports.reject")}
                          destructive
                          {...buttons}
                          fields={{ ...buttons.fields, decision: "reject" }}
                        />
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} size={SIZE} total={total} path="/exports" query={{}} locale={locale} />
    </div>
  );
}
