import Link from "next/link";
import { ArrowLeft, ListX } from "lucide-react";

import { ApiFailure, Empty, PageHeading, StatusBadge } from "@/components/page";
import { DownloadLinks, ReportFilters } from "@/components/reports";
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
import { listDoctors } from "@/lib/api";
import { FIGURES, type Figure, getReportDetail } from "@/lib/api-import";
import { type CopyKey, intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { exportHref, type RangeQuery, resolveRange, withRange } from "@/lib/report-range";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

const FIGURE_LABEL: Record<Figure, CopyKey> = {
  offered: "reports.offered",
  scheduled: "reports.scheduled",
  confirmed: "reports.confirmed",
  rescheduled: "reports.rescheduled",
  cancelled: "reports.cancelled",
  no_show: "reports.noShow",
  completed: "reports.completed",
};

/**
 * The appointments behind one summary figure.
 *
 * The API counts these with the same query narrowing as the summary, so the
 * total here equals the figure the manager clicked. Identifiers arrive masked
 * and are shown masked; the API audit-logs the view.
 */
export default async function ReportDetailPage({
  searchParams,
}: {
  searchParams: Promise<RangeQuery & { figure?: string; page?: string }>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const range = resolveRange(query);
  const figure: Figure = (FIGURES as readonly string[]).includes(query.figure ?? "")
    ? (query.figure as Figure)
    : "scheduled";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);

  const result = await load("report-detail", async (clinic) => {
    const [detail, roster] = await Promise.all([
      getReportDetail(clinic.id, {
        ...range,
        figure,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
      listDoctors(clinic.id, { limit: 200 }),
    ]);
    return { detail, roster };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { detail, roster } = result.data;
  const specialties = [...new Set(roster.items.map((d) => d.specialty))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );

  const when = new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  });
  const sides: Record<string, string> = {
    patient: t("reports.side.patient"),
    doctor: t("reports.side.doctor"),
    clinic: t("reports.side.clinic"),
  };
  const first = detail.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const last = (page - 1) * PAGE_SIZE + detail.rows.length;
  const pageHref = (n: number) => `/reports/appointments?${withRange(range, { figure, page: n })}`;

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
        <Link href={`/reports?${withRange(range)}`}>
          <ArrowLeft />
          {t("detail.back")}
        </Link>
      </Button>
      <PageHeading
        title={`${t("detail.title")}: ${t(FIGURE_LABEL[figure])} (${detail.total})`}
        subtitle={t("detail.subtitle")}
      />

      <ReportFilters
        from={range.start_date}
        to={range.end_date}
        specialty={range.specialty}
        specialties={specialties}
        hidden={{ figure }}
        labels={{
          from: t("range.from"),
          to: t("range.to"),
          specialty: t("range.specialty"),
          all: t("range.allSpecialties"),
          apply: t("range.apply"),
        }}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm tabular-nums">
          {t("detail.showing")
            .replace("{shown}", first === 0 ? "0" : `${first}–${last}`)
            .replace("{total}", String(detail.total))}
        </p>
        <DownloadLinks
          label={t("reports.download")}
          links={["xlsx", "csv"].map((format) => ({
            format,
            href: exportHref("appointments", format, range, figure),
          }))}
        />
      </div>

      <Card className="overflow-hidden py-0">
        {detail.rows.length === 0 ? (
          <Empty icon={<ListX className="size-5" />}>{t("detail.none")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table stack>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("appointments.col.when")}</TableHead>
                  <TableHead>{t("appointments.col.patient")}</TableHead>
                  <TableHead>{t("patients.col.document")}</TableHead>
                  <TableHead>{t("detail.col.contact")}</TableHead>
                  <TableHead>{t("appointments.col.doctor")}</TableHead>
                  <TableHead>{t("appointments.col.status")}</TableHead>
                  <TableHead>{t("detail.col.event")}</TableHead>
                  <TableHead>{t("detail.col.by")}</TableHead>
                  <TableHead>{t("detail.col.reason")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detail.rows.map((row, index) => (
                  <TableRow key={`${row.appointment_id}-${index}`}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {when.format(new Date(row.starts_at))}
                    </TableCell>
                    <TableCell className="font-medium">
                      {row.patient_id ? (
                        <Link
                          href={`/patients/${row.patient_id}`}
                          className="hover:text-primary underline-offset-4 hover:underline"
                        >
                          {row.patient_name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground text-xs">{t("detail.deleted")}</span>
                      )}
                    </TableCell>
                    <TableCell label={t("patients.col.document")} className="font-mono text-xs whitespace-nowrap">
                      {row.document_type ? `${row.document_type} ${row.document_number_masked}` : "—"}
                    </TableCell>
                    <TableCell label={t("detail.col.contact")} className="font-mono text-xs">
                      <div>{row.phone_masked ?? "—"}</div>
                      <div className="text-muted-foreground">{row.email_masked ?? ""}</div>
                    </TableCell>
                    <TableCell label={t("appointments.col.doctor")}>{row.doctor_name}</TableCell>
                    <TableCell label={t("appointments.col.status")}>
                      <StatusBadge status={row.status} locale={locale} />
                    </TableCell>
                    <TableCell label={t("detail.col.event")} className="text-xs whitespace-nowrap">
                      {row.event ? t(FIGURE_LABEL[row.event as Figure] ?? "detail.col.event") : "—"}
                      {row.occurred_at ? (
                        <div className="text-muted-foreground tabular-nums">
                          {when.format(new Date(row.occurred_at))}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell label={t("detail.col.by")} className="text-xs">
                      {[row.cancelled_by ? sides[row.cancelled_by] ?? row.cancelled_by : row.actor, row.channel]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </TableCell>
                    <TableCell label={t("detail.col.reason")} className="text-xs">{row.reason ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {detail.total > PAGE_SIZE ? (
        <div className="mt-4 flex justify-end gap-2">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page - 1)}>{t("detail.prev")}</Link>
            </Button>
          ) : null}
          {last < detail.total ? (
            <Button asChild variant="outline" size="sm">
              <Link href={pageHref(page + 1)}>{t("detail.next")}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
