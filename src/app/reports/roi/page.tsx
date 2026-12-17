import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";

import { ApiFailure, PageHeading } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getRoi, type Roi } from "@/lib/api-import";
import { type CopyKey, intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { type RangeQuery, resolveRange, withRange } from "@/lib/report-range";

export const dynamic = "force-dynamic";

type RoiQuery = RangeQuery & { price?: string; cost?: string; baseline?: string };

/** A non-negative number typed into the form, or undefined. */
function amount(text: string | undefined, max = Number.POSITIVE_INFINITY): number | undefined {
  if (text === undefined || text.trim() === "") return undefined;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 && value <= max ? value : undefined;
}

/**
 * The ROI calculator.
 *
 * The clinic types its own prices; the API computes every component from the
 * appointment events and returns the formula for each, which is printed beside
 * it. Nothing is computed here, so the screen cannot disagree with the SQL.
 */
export default async function RoiPage({ searchParams }: { searchParams: Promise<RoiQuery> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const range = resolveRange(query);
  const price = amount(query.price);
  const cost = amount(query.cost);
  const baseline = amount(query.baseline, 100);

  let roi: Roi | null = null;
  if (price !== undefined && cost !== undefined) {
    const result = await load("roi", (clinic) =>
      getRoi(clinic.id, {
        ...range,
        consultation_price: price,
        monthly_cost: cost,
        baseline_no_show_pct: baseline,
      }),
    );
    if (!result.ok) {
      return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
    }
    roi = result.data;
  }

  const money = new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });
  const number = new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: 1 });
  const field = "border-input bg-background h-9 rounded-md border px-3 text-sm";

  const rows: { key: string; text: string }[] = roi
    ? [
        { key: "days", text: number.format(roi.days) },
        { key: "rescheduled_by_agent", text: number.format(roi.rescheduled_by_agent) },
        { key: "confirmed_by_agent", text: number.format(roi.confirmed_by_agent) },
        { key: "attended_or_missed", text: number.format(roi.attended_or_missed) },
        { key: "no_shows", text: number.format(roi.no_shows) },
        { key: "no_shows_avoided", text: number.format(roi.no_shows_avoided) },
        { key: "value", text: money.format(roi.value) },
        { key: "cost", text: money.format(roi.cost) },
      ]
    : [];

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
        <Link href={`/reports?${withRange(range)}`}>
          <ArrowLeft />
          {t("detail.back")}
        </Link>
      </Button>
      <PageHeading title={t("roi.title")} subtitle={t("roi.subtitle")} />

      <form method="get" className="mb-6 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {range.specialty ? <input type="hidden" name="specialty" value={range.specialty} /> : null}
        <label className="grid gap-1 text-xs font-medium">
          {t("range.from")}
          <input type="date" name="from" defaultValue={range.start_date} className={field} required />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t("range.to")}
          <input type="date" name="to" defaultValue={range.end_date} className={field} required />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t("roi.price")}
          <input type="number" name="price" min={0} step="any" defaultValue={query.price} className={field} required />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t("roi.monthlyCost")}
          <input type="number" name="cost" min={0} step="any" defaultValue={query.cost} className={field} required />
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t("roi.baseline")}
          <input type="number" name="baseline" min={0} max={100} step="any" defaultValue={query.baseline} className={field} />
        </label>
        <Button type="submit" size="sm" className="h-9">
          {t("roi.calculate")}
        </Button>
      </form>

      {roi === null ? (
        <p className="text-muted-foreground flex items-start gap-2 text-sm">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {t("roi.fill")}
        </p>
      ) : (
        <>
          <Card className="mb-4 py-0">
            <CardContent className="px-4 py-4">
              <p className="text-muted-foreground text-xs">{t("roi.roi_pct")}</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums">
                {roi.roi_pct === null ? t("roi.notComputable") : `${number.format(roi.roi_pct)}%`}
              </p>
              <p className="text-muted-foreground mt-1.5 font-mono text-[0.65rem]">
                {roi.formulas.roi_pct}
              </p>
            </CardContent>
          </Card>
          {roi.baseline_no_show_pct === null ? (
            <p className="text-muted-foreground mb-4 flex items-start gap-2 text-xs">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {t("roi.noBaseline")}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map((row) => (
              <Card key={row.key} className="py-0">
                <CardContent className="px-4 py-3.5">
                  <p className="text-muted-foreground text-xs">{t(`roi.${row.key}` as CopyKey)}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{row.text}</p>
                  {roi.formulas[row.key] ? (
                    <p className="text-muted-foreground mt-1.5 font-mono text-[0.65rem] leading-tight">
                      {roi.formulas[row.key]}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}
