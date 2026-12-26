import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  ClipboardList,
  CalendarClock,
  CalendarRange,
  Inbox,
  ListChecks,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { cn } from "cn";

import { BarList, Delta, Meter, SegmentedBar, type Series, StackedColumns } from "@/components/charts";
import { LiveUpdates } from "@/components/live";
import { ApiFailure, Empty, PageHeading, StatusBadge } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getSummary, listAppointments, listEscalations } from "@/lib/api";
import {
  type DetailPage,
  type DoctorReport,
  getDoctorReport,
  getFollowUp,
  getReportDetail,
  getReportSummary,
  type ReportSummary,
} from "@/lib/api-import";
import { getSetup } from "@/lib/api-panel";
import { formulaText } from "@/lib/formulas";
import { type CopyKey, intlLocale, type Locale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { dayTime, plainDate } from "@/lib/when";
import {
  clinicDay,
  lastDays,
  nextDays,
  PRESET_DAYS,
  previousRange,
  rangeDays,
  type ResolvedRange,
  withRange,
} from "@/lib/report-range";

/**
 * Rendered per request, never prerendered: the data is a live clinic, and a
 * build-time snapshot would show the counts that existed when it was built.
 */
export const dynamic = "force-dynamic";

/** The most appointments the volume chart reads; the API's page ceiling. */
const DETAIL_CAP = 500;

/**
 * An appointment's current status, folded into the four groups the charts
 * draw. Status is a partition (every appointment has exactly one), which is
 * what makes a stacked or segmented chart of it honest. The event counts in
 * the KPI tiles are not a partition, and are never stacked.
 */
const GROUP_OF: Record<string, 0 | 1 | 2 | 3> = {
  completed: 0,
  no_show: 1,
  scheduled: 2,
  confirmed: 2,
  checked_in: 2,
  held: 2,
  cancelled: 3,
  rescheduled: 3,
};

const GROUP_COLORS: Series["color"][] = ["chart-2", "chart-3", "chart-4", "chart-5"];

const GROUP_LABELS: CopyKey[] = [
  "dash.group.done",
  "dash.group.noShow",
  "dash.group.upcoming",
  "dash.group.cancelled",
];

/**
 * The clinic's dashboard: how the period went, what is coming, and what needs
 * somebody. Every figure comes from the same audited report routes as the
 * Reports screen, for the same range, so the two never disagree.
 */
export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const days = (PRESET_DAYS as readonly number[]).includes(Number(query.days))
    ? Number(query.days)
    : 30;
  const range = lastDays(days);
  const before = previousRange(range);
  const soon = nextDays(14);
  const { start_date: today } = soon;
  const { end_date: weekEnd } = nextDays(7);

  const result = await load("overview", async (clinic, session) => {
    const admin = isAdmin(session);
    const [summary, queue, noReply, onDay, inWeek, report, previous, detail, doctors, setup] = await Promise.all([
      getSummary(clinic.id),
      listEscalations(clinic.id, { status: "open", limit: 200 }),
      getFollowUp(clinic.id, { ...soon, response: "no_response", limit: 6 }),
      // Only how many: each patient returned is an entry in the audit log, so only those shown.
      listAppointments(clinic.id, { date_from: today, date_to: today, limit: 1 }),
      listAppointments(clinic.id, { date_from: today, date_to: weekEnd, limit: 6 }),
      // The figures of the reports are the administration's; staff get what needs doing.
      admin ? getReportSummary(clinic.id, range) : null,
      admin ? getReportSummary(clinic.id, before) : null,
      admin ? getReportDetail(clinic.id, { ...range, figure: "scheduled", limit: DETAIL_CAP }) : null,
      admin ? getDoctorReport(clinic.id, range) : null,
      admin ? getSetup(clinic.id) : null,
    ]);
    const figures = report && previous && detail && doctors ? { report, previous, detail, doctors } : null;
    return { summary, queue, noReply, onDay: onDay.total, inWeek, figures, missing: setup?.steps.filter((step) => !step.done).length ?? 0 };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { summary, queue, noReply, onDay, inWeek, figures, missing } = result.data;

  const nf = new Intl.NumberFormat(intlLocale(locale));
  // --- open cases by reason
  const byReason = new Map<string, number>();
  for (const item of queue.items) byReason.set(item.reason, (byReason.get(item.reason) ?? 0) + 1);
  const reasonRows = [...byReason.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => {
      const key = `reason.${reason}` as CopyKey;
      const label = t(key);
      return { key: reason, label: label === key ? reason : label, value: count, href: "/escalations" };
    });
  if (queue.total > queue.items.length) {
    reasonRows.push({ key: "others", label: t("dash.otherCases"), value: queue.total - queue.items.length, href: "/escalations" });
  }

  const registry: { key: string; label: CopyKey; icon: ReactNode; href?: string }[] = [
    { key: "patients", label: "count.patients", icon: <Users className="size-4" />, href: "/patients" },
    { key: "appointments", label: "count.appointments", icon: <CalendarDays className="size-4" />, href: "/appointments" },
    { key: "doctors", label: "count.doctors", icon: <Stethoscope className="size-4" />, href: "/doctors" },
    // The rules are each doctor's weekly hours, which live on the doctor's page.
    { key: "availability_rules", label: "count.availability_rules", icon: <ClipboardList className="size-4" />, href: "/doctors" },
    { key: "consents", label: "count.consents", icon: <ShieldCheck className="size-4" /> },
    { key: "locations", label: "count.locations", icon: <MapPin className="size-4" /> },
  ];

  const when = dayTime(locale);

  return (
    <>
      <PageHeading
        title={result.session.clinic.name}
        subtitle={t("overview.subtitle")}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <LiveUpdates labels={{ live: t("live.live"), polling: t("live.polling"), updated: t("live.updated") }} />
            <Button asChild>
              <Link href="/appointments/new">
                <CalendarPlus className="size-4" />
                {t("appointments.new")}
              </Link>
            </Button>
          </div>
        }
      />

      {/* Stated plainly: while this is on, the API refuses real patient data
          outright and everything here is invented. */}
      {!summary.real_patient_data_allowed ? (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm dark:border-amber-900/60 dark:bg-amber-950/25">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden />
          <span>
            <span className="font-medium">{t("overview.syntheticTitle")}</span>{" "}
            <span className="text-muted-foreground">{t("overview.syntheticBody")}</span>
          </span>
        </p>
      ) : null}

      {/* Every patient message includes the clinic's phone, so without it the gate refuses
          them all; nothing else would tell staff why no patient is being written to. */}
      {summary.missing_setup?.includes("public_phone_e164") ? (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-sm dark:border-rose-900/60 dark:bg-rose-950/25"
        >
          <PhoneCall className="mt-0.5 size-4 shrink-0 text-rose-700 dark:text-rose-300" aria-hidden />
          <span>
            <span className="font-medium">{t("overview.noPhoneTitle")}</span>{" "}
            <span className="text-muted-foreground">{t("overview.noPhoneBody")}</span>
          </span>
        </p>
      ) : null}

      {/* The day first: what is coming, and what needs a person. One strip, read left to right. */}
      <Card className="mb-5 overflow-hidden py-0">
        <ul className="bg-border grid grid-cols-2 gap-px xl:grid-cols-4">
          {[
            { label: t("dash.today"), value: onDay, icon: CalendarClock, href: `/appointments?from=${today}&to=${today}` },
            { label: t("dash.week"), value: inWeek.total, icon: CalendarDays, href: `/appointments?from=${today}&to=${weekEnd}` },
            { label: t("dash.toResolve"), value: queue.total, icon: Inbox, href: "/escalations", urgent: queue.total > 0 },
            { label: t("dash.toCall"), value: noReply.total, icon: PhoneCall, href: "/follow-up", urgent: noReply.total > 0 },
          ].map(({ label, value, icon: Icon, href, urgent }) => (
            <li key={label} className={cn("bg-card", urgent && "bg-amber-50/70 dark:bg-amber-950/25")}>
              <Link href={href} className="group hover:bg-accent/40 block h-full px-4 py-4 transition-colors sm:px-6 sm:py-5">
                <span className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Icon className={cn("size-4 shrink-0", urgent ? "text-amber-600 dark:text-amber-300" : "text-primary")} aria-hidden />
                  {label}
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-3xl font-semibold tracking-tight sm:text-4xl">{nf.format(value)}</span>
                  <ArrowRight
                    className="text-muted-foreground size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      {missing > 0 ? (
        <Link href="/setup" className="group mb-5 block">
          <Card className="py-0 transition-colors group-hover:border-primary/40">
            <CardContent className="flex items-center gap-4 py-3 text-sm">
              <ListChecks className="text-primary size-5 shrink-0" aria-hidden />
              <p className="flex-1">
                <span className="font-medium">{missing}</span> {t(missing === 1 ? "setup.pendingStep" : "setup.pendingSteps")}
              </p>
              <ArrowRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
            </CardContent>
          </Card>
        </Link>
      ) : null}

      <section className="mb-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          title={t("dash.next")}
          action={
            <Link href="/appointments" className="text-primary text-sm font-medium hover:underline">
              {t("dash.seeAll")}
            </Link>
          }
        >
          {inWeek.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("dash.nextNone")}</p>
          ) : (
            <ul className="-my-3 divide-y">
              {inWeek.items.map((appointment) => (
                <li key={appointment.id} className="flex items-center gap-4 py-3">
                  <span className="border-primary/60 w-32 shrink-0 border-l-2 pl-3 text-sm leading-tight sm:w-44">
                    {when.format(new Date(appointment.start))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link href={`/patients/${appointment.patient_id}`} className="hover:text-primary block truncate text-sm font-medium">
                      {appointment.patient_name}
                    </Link>
                    <span className="text-muted-foreground block truncate text-xs">
                      {appointment.doctor_name} · {appointment.specialty}
                    </span>
                  </span>
                  <StatusBadge status={appointment.status} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("dash.attention")}>
          <h3 className="text-muted-foreground mb-2 text-xs font-medium">{t("dash.openCases")}</h3>
          {reasonRows.length === 0 ? (
            <p className="text-muted-foreground mb-5 text-sm">{t("dash.noCases")}</p>
          ) : (
            <BarList rows={reasonRows} className="mb-5" />
          )}

          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h3 className="text-muted-foreground text-xs font-medium">
              {t("dash.awaitingReply")} · {t("dash.awaitingReplyHint")}
            </h3>
            <Link href="/follow-up" className="text-primary text-xs font-medium hover:underline">
              {t("dash.seeAll")}
            </Link>
          </div>
          {noReply.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("dash.nobodyToCall")}</p>
          ) : (
            <ul className="divide-y">
              {noReply.items.map((row) => (
                <li key={row.appointment_id}>
                  <Link
                    href={`/patients/${row.patient_id}`}
                    className="hover:bg-accent/40 flex items-center gap-3 rounded-sm py-2"
                  >
                    <PhoneCall className="text-muted-foreground size-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.patient_name}</span>
                    <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                      {when.format(new Date(row.starts_at))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>

      {figures ? <Figures {...figures} range={range} days={days} locale={locale} /> : null}

      <Panel title={t("dash.registry")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {registry.map(({ key, label, icon, href }) => {
            const body = (
              <>
                <span className="bg-accent text-accent-foreground grid size-8 shrink-0 place-items-center rounded-md">
                  {icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-lg leading-tight font-semibold">
                    {nf.format(summary.row_counts[key] ?? 0)}
                  </span>
                  <span className="text-muted-foreground block truncate text-xs">{t(label)}</span>
                </span>
              </>
            );
            return (
              <li key={key}>
                {href ? (
                  <Link href={href} className="hover:bg-accent/40 flex items-center gap-3 rounded-md p-1.5">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 p-1.5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}

/** How the period went: the reports' own figures, for the administration. */
function Figures({
  report,
  previous,
  detail,
  doctors,
  range,
  days,
  locale,
}: {
  report: ReportSummary;
  previous: ReportSummary;
  detail: DetailPage;
  doctors: DoctorReport;
  range: ResolvedRange;
  days: number;
  locale: Locale;
}) {
  const t = translator(locale);
  const nf = new Intl.NumberFormat(intlLocale(locale));
  const reportsHref = `/reports?${withRange(range)}`;
  const series: Series[] = GROUP_LABELS.map((key, index) => ({
    name: t(key),
    color: GROUP_COLORS[index] ?? "chart-2",
  }));

  // --- volume over time, by current status
  const weekly = rangeDays(range) > 31;
  const short = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", timeZone: "UTC" });
  const bucketOf = (day: string): string => {
    if (!weekly) return day;
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); // back to Monday
    return date.toISOString().slice(0, 10);
  };
  // Every day of the range gets a column, so an empty day shows as empty
  // rather than disappearing and closing up the gap.
  const buckets = new Map<string, number[]>();
  const cursor = new Date(`${range.start_date}T00:00:00Z`);
  for (let i = 0; i < rangeDays(range); i += 1) {
    const key = bucketOf(cursor.toISOString().slice(0, 10));
    if (!buckets.has(key)) buckets.set(key, [0, 0, 0, 0]);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const statusTotals = [0, 0, 0, 0];
  for (const row of detail.rows) {
    const group = GROUP_OF[row.status] ?? 2;
    const bucket = buckets.get(bucketOf(clinicDay(row.starts_at)));
    if (bucket) bucket[group] = (bucket[group] ?? 0) + 1;
    statusTotals[group] = (statusTotals[group] ?? 0) + 1;
  }
  const columns = [...buckets.entries()].map(([key, values], index, all) => {
    const label = short.format(new Date(`${key}T00:00:00Z`));
    // A tick on every column would collide; every 5th day, or every week.
    const every = weekly ? Math.max(1, Math.ceil(all.length / 8)) : days <= 7 ? 1 : 5;
    return {
      key,
      label: weekly ? t("dash.weekOf").replace("{d}", label) : label,
      tick: index % every === 0 ? label : undefined,
      values,
    };
  });

  // --- doctors, ranked by compliance
  const ranked = doctors.rows
    .filter((row) => row.scheduled > 0)
    .map((row) => ({ row, pct: Math.round((row.completed / row.scheduled) * 100) }))
    .sort((a, b) => b.pct - a.pct);

  const pct = report.percentages;
  const was = previous.percentages;
  const vs = t("dash.vsPrevious");
  const kpis: { label: string; value: string; meter?: number | null; delta: ReactNode; foot?: string }[] = [
    {
      label: t("dash.inRange"),
      value: nf.format(report.funnel.scheduled),
      delta: (
        <Delta current={report.funnel.scheduled} previous={previous.funnel.scheduled} goodWhenUp unit="" label={vs} />
      ),
    },
    {
      label: t("reports.rate.compliance"),
      value: pct.compliance_pct === null ? "—" : `${pct.compliance_pct}%`,
      meter: pct.compliance_pct,
      delta: <Delta current={pct.compliance_pct ?? null} previous={was.compliance_pct ?? null} goodWhenUp unit={t("dash.points")} label={vs} />,
      foot: formulaText(locale, "compliance_pct", report.formulas.compliance_pct),
    },
    {
      label: t("reports.rate.noShow"),
      value: pct.no_show_pct === null ? "—" : `${pct.no_show_pct}%`,
      meter: pct.no_show_pct,
      delta: <Delta current={pct.no_show_pct ?? null} previous={was.no_show_pct ?? null} goodWhenUp={false} unit={t("dash.points")} label={vs} />,
      foot: formulaText(locale, "no_show_pct", report.formulas.no_show_pct),
    },
    {
      label: t("reports.rate.cancellation"),
      value: pct.cancellation_pct === null ? "—" : `${pct.cancellation_pct}%`,
      meter: pct.cancellation_pct,
      delta: <Delta current={pct.cancellation_pct ?? null} previous={was.cancellation_pct ?? null} goodWhenUp={false} unit={t("dash.points")} label={vs} />,
      foot: formulaText(locale, "cancellation_pct", report.formulas.cancellation_pct),
    },
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav className="bg-muted flex w-full rounded-lg border p-1 sm:w-auto">
          {PRESET_DAYS.map((n) => (
            <Link
              key={n}
              href={`/overview?days=${n}`}
              aria-current={n === days ? "page" : undefined}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap transition-colors max-sm:px-1 max-sm:text-xs",
                n === days ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t("dash.lastDays").replace("{n}", String(n))}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            {plainDate(locale, range.start_date)} – {plainDate(locale, range.end_date)}
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href={`/reports?${withRange(range)}`}>
              {t("dash.fullReports")}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>

      {report.funnel.scheduled === 0 && detail.total === 0 ? (
        // A row of zeros and an empty chart say less than one sentence.
        <Card className="mb-5 py-0">
          <Empty icon={<CalendarRange className="size-5" />}>{t("dash.emptyPeriod")}</Empty>
        </Card>
      ) : (
        <>
          <section className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => (
              <Link key={kpi.label} href={reportsHref} className="group">
                <Card className="h-full py-0 transition-colors group-hover:border-primary/40">
                  <CardContent className="px-5 py-4">
                    <p className="text-muted-foreground text-xs font-medium">{kpi.label}</p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight">{kpi.value}</p>
                    {kpi.meter !== undefined ? <Meter value={kpi.meter} label={kpi.label} /> : null}
                    <div className="mt-2 min-h-4">{kpi.delta}</div>
                    {kpi.foot ? (
                      <p className="text-muted-foreground mt-2 text-[0.7rem] leading-snug">{kpi.foot}</p>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </section>

          <section className="mb-5 grid gap-4 lg:grid-cols-3">
            <Panel title={t(weekly ? "dash.weekly" : "dash.daily")} className="lg:col-span-2">
              <StackedColumns
                series={series}
                columns={columns}
                labels={{ table: t("dash.table"), period: t("dash.period"), total: t("dash.total") }}
              />
              {detail.total > detail.rows.length ? (
                <p className="text-muted-foreground mt-2 text-xs">
                  {t("dash.capped")
                    .replace("{shown}", nf.format(detail.rows.length))
                    .replace("{total}", nf.format(detail.total))}
                </p>
              ) : null}
            </Panel>
            <Panel title={t("dash.statusMix")}>
              <p className="mb-4">
                <span className="text-4xl font-semibold tracking-tight">{nf.format(detail.rows.length)}</span>{" "}
                <span className="text-muted-foreground text-sm">{t("count.appointments").toLowerCase()}</span>
              </p>
              <SegmentedBar
                label={t("dash.statusMix")}
                parts={series.map((s, index) => ({ name: s.name, color: s.color, value: statusTotals[index] ?? 0 }))}
              />
            </Panel>
          </section>

          <section className="mb-5">
            <Panel title={t("dash.doctorCompliance")} hint={t("dash.doctorComplianceHint")}>
              {ranked.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("reports.noData")}</p>
              ) : (
                <BarList
                  max={100}
                  rows={ranked.map(({ row, pct: share }) => ({
                    key: row.doctor_id,
                    label: row.doctor_name,
                    value: share,
                    display: `${share}% · ${row.completed}/${row.scheduled}`,
                    tip: `${row.doctor_name} (${row.specialty}): ${share}% · ${row.completed}/${row.scheduled}`,
                  }))}
                />
              )}
            </Panel>
          </section>
        </>
      )}
    </>
  );
}

/** A titled card, the unit every dashboard section is built from. */
function Panel({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 py-0", className)}>
      <CardContent className="px-5 py-5 sm:px-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold tracking-tight">{title}</h2>
          {action}
        </div>
        {hint ? <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p> : null}
        <div className="mt-4">{children}</div>
      </CardContent>
    </Card>
  );
}
