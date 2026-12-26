import Link from "next/link";
import { Calculator, Info } from "lucide-react";

import { BarList, GroupedBars } from "@/components/charts";
import { LiveUpdates } from "@/components/live";
import { ApiFailure, PageHeading } from "@/components/page";
import {
  CancellationTable,
  DoctorTable,
  DownloadLinks,
  PunctualityTable,
  RateCard,
  ReportFilters,
  ZoneTable,
} from "@/components/reports";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listDoctors } from "@/lib/api";
import {
  FIGURES,
  type Figure,
  getDoctorReport,
  getPunctuality,
  getReportSummary,
  getZoneReport,
} from "@/lib/api-import";
import { type CopyKey, translator } from "@/lib/i18n";
import { formulaText } from "@/lib/formulas";
import { load } from "@/lib/load";
import { plainDate } from "@/lib/when";
import { currentLocale } from "@/lib/locale";
import { exportHref, type RangeQuery, resolveRange, withRange } from "@/lib/report-range";

/** The funnel's steps after "scheduled", which the hero figure shows. */
const FUNNEL_STEPS = [
  "offered",
  "confirmed",
  "rescheduled",
  "cancelled",
  "no_show",
  "completed",
] as const satisfies readonly Figure[];

const FIGURE_LABEL: Record<Figure, CopyKey> = {
  offered: "reports.offered",
  scheduled: "reports.scheduled",
  confirmed: "reports.confirmed",
  rescheduled: "reports.rescheduled",
  cancelled: "reports.cancelled",
  no_show: "reports.noShow",
  completed: "reports.completed",
};

const RATE_LABEL: Record<string, CopyKey> = {
  confirmation_pct: "reports.rate.confirmation",
  cancellation_pct: "reports.rate.cancellation",
  no_show_pct: "reports.rate.noShow",
  compliance_pct: "reports.rate.compliance",
};

/** Rendered per request: the numbers change as staff record appointments. */
export const dynamic = "force-dynamic";

/**
 * M4's management panel (Rev3: "Summary panel for a date range").
 *
 * Three views on one page, because a manager comparing the funnel against the
 * geographic breakdown should not have to navigate between them.
 *
 * Every figure here is computed from `appointment_events` rather than from
 * current status. That is ADR-14, and the consequence is visible: an
 * appointment rescheduled twice and then attended appears in both the
 * rescheduled and completed counts, which a status column could never show.
 */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<RangeQuery>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);

  const range = resolveRange(query);

  const result = await load("reports", async (clinic) => {
    const [summary, zones, punctuality, doctors, roster] = await Promise.all([
      getReportSummary(clinic.id, range),
      getZoneReport(clinic.id, range),
      getPunctuality(clinic.id, range),
      getDoctorReport(clinic.id, range),
      listDoctors(clinic.id, { limit: 200 }),
    ]);
    return { summary, zones, punctuality, doctors, roster };
  });

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { summary, zones, punctuality, doctors, roster } = result.data;
  const specialties = [...new Set(roster.items.map((d) => d.specialty))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const drill = Object.fromEntries(
    FIGURES.map((figure) => [figure, `/reports/appointments?${withRange(range, { figure })}`]),
  ) as Record<Figure, string>;

  const actorNames: Record<string, string> = {
    patient: t("reports.actorPatient"),
    staff: t("reports.actorStaff"),
    system: t("reports.actorSystem"),
  };

  const byActor = Object.entries(
    summary.cancellations.reduce<Record<string, number>>((totals, row) => {
      totals[row.actor] = (totals[row.actor] ?? 0) + row.count;
      return totals;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .map(([actor, count]) => ({ key: actor, label: actorNames[actor] ?? actor, value: count }));

  return (
    <>
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <PageHeading title={t("reports.title")} subtitle={t("reports.subtitle")} />
        <LiveUpdates
          labels={{
            live: t("live.live"),
            polling: t("live.polling"),
            updated: t("live.updated"),
          }}
        />
      </div>

      <ReportFilters
        from={range.start_date}
        to={range.end_date}
        specialty={range.specialty}
        specialties={specialties}
        labels={{
          from: t("range.from"),
          to: t("range.to"),
          specialty: t("range.specialty"),
          all: t("range.allSpecialties"),
          apply: t("range.apply"),
        }}
      />

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <DownloadLinks
          label={t("reports.download")}
          links={["xlsx", "pdf"].map((format) => ({
            format,
            href: exportHref("summary", format, range),
          }))}
        />
        <Button asChild variant="outline" size="sm">
          <Link href={`/reports/roi?${withRange(range)}`}>
            <Calculator />
            {t("reports.openRoi")}
          </Link>
        </Button>
      </div>

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-semibold">{t("reports.funnel")}</h2>
        <p className="text-muted-foreground mb-3 text-xs">{t("reports.drillHint")}</p>
        <Card className="py-0">
          <CardContent className="grid gap-6 px-5 py-5 lg:grid-cols-[14rem_1fr] lg:items-center">
            {/* The one hero figure: every rate below is read against it. */}
            <Link
              href={drill.scheduled}
              className="hover:bg-accent/40 rounded-lg p-2 transition-colors lg:border-r lg:pr-6"
            >
              <p className="text-muted-foreground text-xs">{t("reports.scheduled")}</p>
              <p className="text-5xl font-semibold tracking-tight">{summary.funnel.scheduled}</p>
              <p className="text-muted-foreground mt-1 text-xs">
                {plainDate(locale, range.start_date)} – {plainDate(locale, range.end_date)}
              </p>
            </Link>
            <BarList
              max={Math.max(summary.funnel.scheduled, ...FUNNEL_STEPS.map((k) => summary.funnel[k]))}
              rows={FUNNEL_STEPS.map((key) => ({
                key,
                label: t(FIGURE_LABEL[key]),
                value: summary.funnel[key],
                href: drill[key],
              }))}
            />
          </CardContent>
        </Card>
      </section>

      <section className="mb-8">
        <h2 className="mb-1 text-sm font-semibold">{t("reports.rates")}</h2>
        <p className="text-muted-foreground mb-3 flex items-start gap-2 text-xs">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {t("reports.formulaHint")}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(summary.percentages).map(([name, value]) => (
            <RateCard
              key={name}
              label={RATE_LABEL[name] ? t(RATE_LABEL[name]) : name}
              value={value}
              /* The formula comes from the API, not from here: a copy in the
                 frontend is a copy that drifts from the SQL. */
              formula={formulaText(locale, name, summary.formulas[name])}
              noData={t("reports.noData")}
            />
          ))}
        </div>
      </section>

      {summary.cancellations.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">{t("reports.cancellationsBy")}</h2>
          <Card className="overflow-hidden py-0">
            {/* Who cancelled, as bars, when more than one side did: one bar alone
                says nothing the table does not. */}
            {byActor.length > 1 ? (
              <CardContent className="border-b px-5 py-5">
                <BarList rows={byActor} />
              </CardContent>
            ) : null}
            <CancellationTable
              rows={summary.cancellations}
              labels={{
                reason: t("reports.cancellationsBy"),
                actor: t("reports.actor"),
                count: t("count.appointments"),
                actorNames,
              }}
            />
          </Card>
        </section>
      ) : null}

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold">{t("reports.doctors")}</h2>
        <Card>
          <CardContent>
            {doctors.rows.length > 0 ? (
              <div className="mb-6 border-b pb-6">
                <GroupedBars
                  series={[
                    { name: t("reports.completed"), color: "chart-2" },
                    { name: t("reports.noShow"), color: "chart-3" },
                    { name: t("reports.cancelled"), color: "chart-4" },
                  ]}
                  rows={doctors.rows.map((row) => ({
                    key: row.doctor_id,
                    label: row.doctor_name,
                    sub: `${row.specialty} · ${row.scheduled} ${t("reports.scheduled").toLowerCase()}`,
                    values: [row.completed, row.no_show, row.cancelled],
                  }))}
                />
              </div>
            ) : null}
            <DoctorTable
              report={doctors}
              locale={locale}
              labels={{
                doctor: t("nav.doctors"),
                specialty: t("range.specialty"),
                scheduled: t("reports.scheduled"),
                completed: t("reports.completed"),
                noShow: t("reports.noShow"),
                cancelledBy: t("reports.cancelledBy"),
                sides: {
                  patient: t("reports.side.patient"),
                  doctor: t("reports.side.doctor"),
                  clinic: t("reports.side.clinic"),
                  unstated: t("reports.side.unstated"),
                },
                daysScheduled: t("reports.daysScheduled"),
                daysWorked: t("reports.daysWorked"),
                noData: t("reports.noData"),
              }}
            />
          </CardContent>
        </Card>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold">{t("reports.zones")}</h2>
        <Card>
          <CardContent>
            <ZoneTable
              report={zones}
              labels={{
                municipality: t("reports.municipality"),
                neighborhood: t("reports.neighborhood"),
                appointments: t("count.appointments"),
                noShow: t("reports.noShow"),
                suppressed: t("reports.suppressed"),
                suppressedCount: t("reports.suppressedCount"),
                noZoneData: t("reports.noZoneData"),
                hint: t("reports.zonesHint").replace(
                  "{n}",
                  String(zones.minimum_group_size),
                ),
              }}
            />
          </CardContent>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">{t("reports.punctuality")}</h2>
        <Card>
          <CardContent>
            <PunctualityTable
              rows={punctuality}
              labels={{
                doctor: t("nav.doctors"),
                startDelay: t("reports.startDelay"),
                overrun: t("reports.overrun"),
                coverage: t("reports.coverage"),
                minutes: t("reports.minutes"),
                notRecorded: t("reports.notRecorded"),
                hint: t("reports.punctualityHint"),
                noData: t("reports.noData"),
              }}
            />
          </CardContent>
        </Card>
      </section>
    </>
  );
}
