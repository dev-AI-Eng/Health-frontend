import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { ExportRequestForm } from "@/components/export-request-form";
import { ExportRowActions } from "@/components/export-row-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { approveExportRequest, rejectExportRequest, startExport } from "@/lib/actions";
import { listExports, type ExportFormat, type ExportReason, type ExportStatus } from "@/lib/api";
import { intlLocale, translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: the list changes as files are generated and downloaded. */
export const dynamic = "force-dynamic";

const FORMATS: ExportFormat[] = ["csv", "xlsx"];
const REASONS: ExportReason[] = [
  "patient_request",
  "authority_request",
  "system_migration",
  "continuity_of_care",
  "internal_audit",
  "other",
];

// A file exists to download only once the API has generated it.
const DOWNLOADABLE = new Set<ExportStatus>(["ready", "downloaded"]);

const STATUS_CLASS: Record<ExportStatus, string> = {
  pending_approval: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  approved: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  ready: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  downloaded: "bg-muted text-muted-foreground",
  rejected: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
  failed: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
};

export default async function ExportsPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("exports.title")} locale={locale} />;
  }

  const result = await load("exports", (clinic) => listExports(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const rows = result.data.items;
  const when = stamp(locale);
  const onDay = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC", // the dates are pure calendar dates; UTC keeps them from shifting a day
  });

  return (
    <>
      <PageHeading title={t("exports.title")} subtitle={t("exports.subtitle")} />

      <ExportRequestForm
        action={startExport}
        formats={FORMATS.map((value) => ({ value, label: t(`exports.format.${value}` as CopyKey) }))}
        reasons={REASONS.map((value) => ({ value, label: t(`exports.reason.${value}` as CopyKey) }))}
        labels={{
          request: t("exports.request"),
          start: t("exports.start"),
          end: t("exports.end"),
          format: t("exports.format"),
          reason: t("exports.reason"),
          justification: t("exports.justification"),
          justificationHint: t("exports.justificationHint"),
          ticket: t("exports.ticket"),
          ticketHint: t("exports.ticketHint"),
          password: t("exports.password"),
          code: t("exports.code"),
          codeHint: t("exports.codeHint"),
          submit: t("exports.submit"),
          submitting: t("exports.submitting"),
        }}
      />

      {rows.length === 0 ? (
        <Empty>{t("exports.none")}</Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("exports.colRequested")}</TableHead>
              <TableHead>{t("exports.colWhen")}</TableHead>
              <TableHead>{t("exports.colRange")}</TableHead>
              <TableHead>{t("exports.reason")}</TableHead>
              <TableHead>{t("exports.colStatus")}</TableHead>
              <TableHead className="text-right">{t("exports.colRows")}</TableHead>
              <TableHead className="text-right">{t("exports.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.requested_by_name ?? "—"}</TableCell>
                <TableCell>{when.format(new Date(row.requested_at))}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {onDay.format(new Date(row.starts_on))} – {onDay.format(new Date(row.ends_on))}
                </TableCell>
                <TableCell>{t(`exports.reason.${row.reason_code}` as CopyKey)}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[row.status]}`}
                  >
                    {t(`exports.status.${row.status}` as CopyKey)}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{row.row_count ?? "—"}</TableCell>
                <TableCell className="text-right">
                  <ExportRowActions
                    id={row.id}
                    canDecide={row.can_decide}
                    canDownload={row.mine && DOWNLOADABLE.has(row.status)}
                    approveAction={approveExportRequest}
                    rejectAction={rejectExportRequest}
                    labels={{
                      approve: t("exports.approve"),
                      reject: t("exports.reject"),
                      download: t("exports.download"),
                      approveTitle: t("exports.approveTitle"),
                      approveHint: t("exports.approveHint"),
                      password: t("exports.password"),
                      code: t("exports.code"),
                      codeHint: t("exports.codeHint"),
                      confirm: t("exports.confirm"),
                      working: t("exports.working"),
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
