import Link from "next/link";
import { Calculator, Info } from "lucide-react";

import { LiveUpdates } from "@/components/live";
import { ApiFailure, PageHeading } from "@/components/page";
import {
  CancellationTable,
  DoctorTable,
  DownloadLinks,
  FunnelGrid,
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
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { exportHref, type RangeQuery, resolveRange, withRange } from "@/lib/report-range";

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
        <FunnelGrid
          hrefs={drill}
          funnel={summary.funnel}
          labels={{
            offered: t("reports.offered"),
            confirmed: t("reports.confirmed"),
            rescheduled: t("reports.rescheduled"),
            cancelled: t("reports.cancelled"),
            no_show: t("reports.noShow"),
            completed: t("reports.completed"),
            scheduled: t("reports.scheduled"),
          }}
        />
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
              label={name.replace(/_pct$/, "").replace(/_/g, " ")}
              value={value}
              /* The formula comes from the API, not from here: a copy in the
                 frontend is a copy that drifts from the SQL. */
              formula={summary.formulas[name] ?? ""}
              noData={t("reports.noData")}
            />
          ))}
        </div>
      </section>

      {summary.cancellations.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">{t("reports.cancellationsBy")}</h2>
          <Card className="overflow-hidden py-0">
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
            <DoctorTable
              report={doctors}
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
