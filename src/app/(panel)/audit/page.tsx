import Link from "next/link";
import { Suspense } from "react";
import { Download, FileCheck2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "cn";

import { SelectField, TextField } from "@/components/fields";
import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter } from "@/components/patients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPatient } from "@/lib/api-import";
import { type AuditEntry, type ChainVerification, listAuditLog, listUsers, verifyAuditChain } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { AUDIT_FILTERS } from "@/lib/constants";
import { intlLocale, type Locale, type T, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";

/** Rendered per request: the log grows with every patient-data access. */
export const dynamic = "force-dynamic";

const SIZE = 100;

const ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "disclose",
  "sign_in",
  "sign_out",
  "export_request",
  "export_approve",
  "export_reject",
  "export_generate",
  "export_download",
];
const KINDS = ["staff", "agent", "system", "patient"];

/**
 * The entries about identifiers without a mask, which is what whoever audits looks for first:
 * a contact shown to a person, and every step of an export. The same rule as the Excel file.
 */
function inFull(entry: AuditEntry): boolean {
  return entry.action === "disclose"
    ? entry.processor === null
    : entry.resource === "data_exports" && entry.action !== "read";
}

/** `summary`, or `summary.xlsx` when it left as a file. */
function reportOf(view: string, t: T): string {
  const [name = "", file] = view.split(".");
  return word(t, "audit.report", name) + (file ? ` (${file.toUpperCase()})` : "");
}

/** What else the entry says, in words. `names` turns an account's id into who it is. */
function detailOf(entry: AuditEntry, names: Map<string, string>, t: T): string {
  const say = (value: unknown): string =>
    typeof value === "boolean"
      ? t(value ? "audit.yes" : "audit.no")
      : String(value)
          .split(", ")
          .map((code) => names.get(code) ?? word(t, "audit.word", code))
          .join(", ");
  return [
    ...Object.entries(entry.detail ?? {})
      .filter(([, value]) => value !== null)
      .map(([key, value]) => `${word(t, "audit.detail", key)}: ${say(value)}`),
    ...(entry.processor ? [`${t("audit.sentTo")}: ${entry.processor}`] : []),
    ...(entry.fields_disclosed?.length ? [`${t("audit.fields")}: ${say(entry.fields_disclosed.join(", "))}`] : []),
  ].join("; ");
}

/** A disclosure stands out: it is the one that revealed real identifiers. */
function actionTone(action: string): string {
  if (action === "disclose" || action === "export_download") return "status-no-show";
  if (action === "delete") return "status-cancelled";
  if (action === "create") return "status-confirmed";
  if (action === "update") return "status-rescheduled";
  return "status-scheduled";
}


/** While the chain is being walked. Says what is happening, not just a spinner. */
function ChainPending({ label }: { label: string }) {
  return (
    <Card className="bg-muted/40 mb-6">
      <CardContent className="flex items-center gap-3 py-1">
        <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" />
        <p className="text-muted-foreground text-sm">{label}</p>
      </CardContent>
    </Card>
  );
}

/**
 * The integrity guarantee, verified rather than asserted in a document.
 *
 * Altering or deleting an entry breaks the chain, and this is the result of
 * actually checking every row just now. Its own component so it can stream:
 * the check is O(n) over the log and the entries beside it are not.
 */
async function ChainStatus({ clinicId, locale }: { clinicId: string; locale: Locale }) {
  const t = translator(locale);
  const nf = new Intl.NumberFormat(intlLocale(locale));

  let chain: ChainVerification;
  try {
    chain = await verifyAuditChain(clinicId);
  } catch {
    // A failed check is not a broken chain, and must not be shown as one.
    return (
      <Card className="bg-muted/40 mb-6">
        <CardContent className="flex items-center gap-3 py-1">
          <ShieldAlert className="text-muted-foreground size-4 shrink-0" />
          <p className="text-muted-foreground text-sm">{t("audit.verifyFailed")}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "mb-6",
        chain.intact
          ? "border-teal-200 bg-teal-50/50 dark:border-teal-900 dark:bg-teal-950/25"
          : "border-destructive/40 bg-destructive/5",
      )}
    >
      <CardContent className="flex items-start gap-3 py-1">
        {chain.intact ? (
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-700 dark:text-teal-300" />
        ) : (
          <ShieldAlert className="text-destructive mt-0.5 size-4 shrink-0" />
        )}
        <div className="min-w-0 text-sm">
          <span className="font-medium">
            {chain.intact ? t("audit.chainIntact") : t("audit.chainBroken")}
          </span>{" "}
          <span className="text-muted-foreground">
            {nf.format(chain.rows_checked)} {t("audit.rowsChecked")} · {t("audit.chainHint")}
          </span>
          <span className="text-muted-foreground">
            {" "}
            {nf.format(chain.external_anchors)} {t("audit.anchors")}.
          </span>
          {chain.rewritten_at_id !== null ? (
            <p className="text-destructive mt-1 font-mono text-xs">
              {t("audit.rewrittenAt")}: #{chain.rewritten_at_id}
            </p>
          ) : null}
          {chain.ends_before_id !== null ? (
            <p className="text-destructive mt-1 font-mono text-xs">
              {t("audit.endsBefore")}: #{chain.ends_before_id}
            </p>
          ) : null}
          {chain.first_broken_id !== null ? (
            <p className="text-destructive mt-1 font-mono text-xs">
              {t("audit.brokenAt")}: #{chain.first_broken_id}
            </p>
          ) : null}
          {chain.truncated_after_id !== null ? (
            <p className="text-destructive mt-1 font-mono text-xs">
              {t("audit.truncatedAfter")}: #{chain.truncated_after_id}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

type Filters = Partial<Record<(typeof AUDIT_FILTERS)[number], string>>;

export default async function AuditPage({ searchParams }: { searchParams: Promise<Filters & { page?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const filters = Object.fromEntries(AUDIT_FILTERS.map((name) => [name, query[name] || undefined])) as Filters;
  const page = pageOf(query.page);

  // The entries and the verification are fetched separately on purpose. The check walks the
  // entire log, so it grows with it; awaiting both would hold the page behind the slow one.
  const result = await load("audit", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [entries, users, patient] = await Promise.all([
      listAuditLog(clinic.id, { ...filters, limit: SIZE, offset: (page - 1) * SIZE }),
      listUsers(clinic.id),
      filters.patient_id ? getPatient(clinic.id, filters.patient_id) : null,
    ]);
    return { entries, users, patient };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("audit.title")} locale={locale} />;
  const { entries, users, patient } = result.data;
  const names = new Map(users.map((user) => [user.id, user.full_name]));
  const nf = new Intl.NumberFormat(intlLocale(locale));
  const when = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: "America/Bogota",
  });
  const any = { value: "", label: t("common.all") };
  const file = (format: string) =>
    `/api/audit/export?${new URLSearchParams({
      ...(Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) as Record<string, string>),
      format,
    })}`;

  return (
    <>
      <PageHeading
        title={t("audit.title")}
        subtitle={`${nf.format(entries.total)} ${t("appointments.total")}`}
        action={
          <div className="flex gap-2">
            {[
              ["xlsx", "Excel"],
              ["csv", "CSV"],
            ].map(([format = "", label]) => (
              <Button key={format} asChild variant="outline" size="sm">
                {/* A plain link: the browser must save it, not open it as a page of the panel. */}
                <a href={file(format)} download>
                  <Download aria-hidden />
                  {t("audit.download")} {label}
                </a>
              </Button>
            ))}
          </div>
        }
      />

      {/* Streamed: the log renders at once and the verification arrives when it finishes. */}
      <Suspense fallback={<ChainPending label={t("audit.verifying")} />}>
        <ChainStatus clinicId={result.session.clinic.id} locale={locale} />
      </Suspense>

      <PatientFilter
        locale={locale}
        path="/audit"
        query={{ ...filters, patient_id: undefined }}
        patient={patient}
        param="patient_id"
        active={Object.entries(filters).filter(([name, value]) => name !== "patient_id" && value).length}
      >
        <form method="get" className="grid grid-cols-2 items-end gap-3 border-t pt-4 md:flex md:flex-wrap">
          <TextField label={t("common.from")} name="date_from" type="date" defaultValue={filters.date_from} />
          <TextField label={t("common.to")} name="date_to" type="date" defaultValue={filters.date_to} />
          <SelectField
            label={t("audit.col.action")}
            name="action"
            defaultValue={filters.action}
            options={[any, ...ACTIONS.map((action) => ({ value: action, label: word(t, "audit.action", action) }))]}
          />
          <SelectField
            label={t("audit.actorKind")}
            name="actor_kind"
            defaultValue={filters.actor_kind}
            options={[any, ...KINDS.map((kind) => ({ value: kind, label: word(t, "audit.kind", kind) }))]}
          />
          <SelectField
            label={t("audit.person")}
            name="user_id"
            defaultValue={filters.user_id}
            options={[any, ...users.map((user) => ({ value: user.id, label: user.full_name }))]}
          />
          {filters.patient_id ? <input type="hidden" name="patient_id" value={filters.patient_id} /> : null}
          <Button type="submit" variant="outline">
            {t("common.apply")}
          </Button>
          <Button asChild variant="ghost">
            <Link href="/audit">{t("common.clear")}</Link>
          </Button>
        </form>
      </PatientFilter>

      <Card className="overflow-hidden py-0">
        {entries.items.length === 0 ? (
          <Empty icon={<FileCheck2 className="size-5" />}>{t("audit.empty")}</Empty>
        ) : (
          <Table stack>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t("audit.col.when")}</TableHead>
                <TableHead>{t("audit.col.action")}</TableHead>
                <TableHead>{t("audit.col.what")}</TableHead>
                <TableHead>{t("audit.col.who")}</TableHead>
                <TableHead>{t("audit.col.result")}</TableHead>
                <TableHead>{t("audit.col.detail")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.items.map((entry) => {
                const [resource = "", view] = entry.resource.split("/");
                const denied = entry.outcome === "denied";
                return (
                  <TableRow key={entry.id} className={cn(inFull(entry) && "bg-rose-50/60 dark:bg-rose-950/20")}>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                      {when.format(new Date(entry.occurred_at))}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={cn("ring-1 ring-inset", actionTone(entry.action))}>
                        {word(t, "audit.action", entry.action)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {word(t, "audit.resource", resource)}
                      {view ? `: ${reportOf(view, t)}` : ""}
                      {entry.patient_id ? (
                        <Link href={`/audit?patient_id=${entry.patient_id}`} className="text-muted-foreground hover:text-primary block text-xs underline-offset-4 hover:underline">
                          {entry.patient_name ? `${entry.patient_name} (${entry.patient_document_masked})` : entry.patient_id.slice(0, 8)}
                        </Link>
                      ) : null}
                    </TableCell>
                    <TableCell label={t("audit.col.who")} className="text-sm">
                      {entry.actor_name ?? (entry.actor_id ? word(t, "audit.actor", entry.actor_id) : "—")}
                      <span className="text-muted-foreground block text-xs">{word(t, "audit.kind", entry.actor_kind)}</span>
                    </TableCell>
                    <TableCell label={t("audit.col.result")} className="text-sm">
                      <span className={cn(denied && "text-destructive font-medium")}>{denied ? t("audit.denied") : t("audit.done")}</span>
                      {inFull(entry) ? (
                        <span className="block text-xs font-medium text-rose-700 dark:text-rose-300">
                          {denied ? t("audit.inFullDenied") : t("audit.inFull")}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell label={t("audit.col.detail")} className="text-muted-foreground max-w-xs min-w-48 text-xs break-words whitespace-normal">
                      {detailOf(entry, names, t) || "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
      <Pager page={page} size={SIZE} total={entries.total} path="/audit" query={filters} locale={locale} />
    </>
  );
}
