/**
 * The report charts, as plain HTML bars: no chart library.
 *
 * Every figure here is a count or a rate compared across a few rows, which a
 * horizontal bar answers best, and a dependency for that would be one more
 * thing to audit. Each bar prints its value at the tip, so colour never
 * carries a number on its own, and a table with the same figures follows each
 * chart on the page.
 *
 * Specs: bars at most 24px thick with a 4px rounded end and a square base, a
 * 2px gap between touching bars, hairline gridless tracks, and a hover or focus
 * tooltip on every bar. Colours come from `--chart-*` in globals.css.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "cn";

/** The hover/focus tooltip. CSS only, so it works in a Server Component. */
function Tip({ children, end = false }: { children: ReactNode; end?: boolean }) {
  // `hidden`, not `invisible`: an invisible tooltip still takes layout space,
  // and one near the right edge widened the whole page. `end` anchors it to
  // the mark's right edge, for marks in the right half of a chart.
  return (
    <span
      role="tooltip"
      className={cn(
        "bg-popover text-popover-foreground pointer-events-none absolute bottom-full z-10 mb-1.5 hidden flex-col gap-0.5 rounded-md border px-2 py-1 text-xs whitespace-nowrap shadow-md group-hover:flex group-focus-visible:flex",
        end ? "right-0" : "left-0",
      )}
    >
      {children}
    </span>
  );
}

function pct(value: number, max: number): string {
  return `${max > 0 ? Math.max(0, (value / max) * 100) : 0}%`;
}

export type BarRow = {
  key: string;
  label: string;
  value: number;
  /** A link to the rows behind the bar, when there is one. */
  href?: string;
  tip?: string;
  /** What the tip of the bar prints, when not the bare value ("58% · 7/12"). */
  display?: string;
};

/**
 * One series of horizontal bars, one per row, sharing a scale.
 *
 * `max` lets a chart scale against a reference (the scheduled total) rather
 * than its own largest bar, so a figure reads against the whole.
 */
export function BarList({
  rows,
  max,
  className,
}: {
  rows: BarRow[];
  max?: number;
  className?: string;
}) {
  const top = max ?? Math.max(0, ...rows.map((row) => row.value));
  return (
    <ul className={cn("grid gap-2.5", className)}>
      {rows.map((row) => {
        const body = (
          <>
            <span className="text-muted-foreground truncate text-xs">{row.label}</span>
            <span className="flex h-4 items-center gap-2">
              {/* A full-width track so every row shows its scale: a value of 0 reads as an
                  empty bar on the rail, not as bare text with nothing beside it. */}
              <span className="bg-chart-1/12 relative block h-full flex-1 overflow-hidden rounded-full">
                <span
                  className="bg-chart-1 absolute inset-y-0 left-0 rounded-full transition-[width] group-hover:opacity-85"
                  style={{ width: pct(row.value, top) }}
                />
              </span>
              <span className="text-sm font-medium whitespace-nowrap tabular-nums">
                {row.display ?? row.value}
              </span>
            </span>
            <Tip>{row.tip ?? `${row.label}: ${row.display ?? row.value}`}</Tip>
          </>
        );
        const shape =
          "group relative grid grid-cols-[minmax(6rem,13rem)_1fr] items-center gap-3 rounded-sm outline-none";
        return (
          <li key={row.key}>
            {row.href ? (
              <Link
                href={row.href}
                className={cn(shape, "hover:bg-accent/40 focus-visible:ring-ring/50 focus-visible:ring-2")}
              >
                {body}
              </Link>
            ) : (
              <div tabIndex={0} className={cn(shape, "focus-visible:ring-ring/50 focus-visible:ring-2")}>
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A 0-100 meter under a rate. The track is a lighter step of the fill's own
 * hue, so the whole bar reads as one scale. A null rate draws no meter: it is
 * "not enough data", and an empty track would read as 0%.
 */
export function Meter({ value, label }: { value: number | null; label: string }) {
  if (value === null) return null;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="bg-chart-1/15 mt-2 block h-2 overflow-hidden rounded-full"
    >
      <span className="bg-chart-1 block h-full rounded-full" style={{ width: `${clamped}%` }} />
    </span>
  );
}

export type Series = { name: string; color: "chart-2" | "chart-3" | "chart-4" | "chart-5" };

/** Text on a fill: near-black on yellow, white on the others (see the palette). */
const FILL: Record<Series["color"], string> = {
  "chart-2": "bg-chart-2 text-white",
  "chart-3": "bg-chart-3 text-white",
  "chart-4": "bg-chart-4 text-white",
  "chart-5": "bg-chart-5 text-neutral-950",
};

/** The legend: a swatch beside each name. Text stays in the text colour. */
export function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {series.map((s) => (
        <li key={s.name} className="text-muted-foreground flex items-center gap-1.5">
          <span aria-hidden className={cn("size-2.5 rounded-sm", FILL[s.color])} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/**
 * Up to three series per row, as grouped (not stacked) bars on one scale.
 *
 * Grouped because the counts are events, not a partition: an appointment can
 * be rescheduled and then completed, so the parts need not add to a whole and
 * a stack would claim they do.
 */
export function GroupedBars({
  series,
  rows,
}: {
  series: Series[];
  rows: { key: string; label: string; sub?: string; values: number[] }[];
}) {
  const top = Math.max(0, ...rows.flatMap((row) => row.values));
  return (
    <div>
      <Legend series={series} />
      <ul className="grid gap-4">
        {rows.map((row) => (
          <li key={row.key} className="grid grid-cols-[minmax(8rem,13rem)_1fr] items-center gap-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{row.label}</span>
              {row.sub ? (
                <span className="text-muted-foreground block truncate text-xs">{row.sub}</span>
              ) : null}
            </span>
            {/* 2px between the touching bars of one row. */}
            <span className="grid gap-0.5">
              {series.map((s, index) => {
                const value = row.values[index] ?? 0;
                return (
                  <span
                    key={s.name}
                    tabIndex={0}
                    className="group relative flex h-2.5 items-center gap-2 outline-none focus-visible:ring-2"
                  >
                    {value > 0 ? (
                      <span
                        className={cn("block h-full rounded-r group-hover:opacity-85", FILL[s.color])}
                        style={{ width: `min(${pct(value, top)}, calc(100% - 2.5rem))` }}
                      />
                    ) : (
                      <span className="bg-border block h-full w-px" />
                    )}
                    <span className="text-muted-foreground text-[0.7rem] leading-none tabular-nums">
                      {value}
                    </span>
                    <Tip>
                      {row.label} · {s.name}: {value}
                    </Tip>
                  </span>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One whole split into parts: the tall segmented bar.
 *
 * Only for a true partition, where every item is in exactly one part (an
 * appointment's current status). Each part prints its share inside when there
 * is room; the legend below names every part with its count.
 */
export function SegmentedBar({
  parts,
  label,
}: {
  parts: { name: string; value: number; color: Series["color"] }[];
  label: string;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const shown = parts.filter((part) => part.value > 0);
  return (
    <div>
      <div role="img" aria-label={label} className="flex h-7 gap-0.5">
        {total === 0 ? (
          <span className="bg-muted block h-full w-full rounded" />
        ) : (
          shown.map((part, position) => {
            const share = Math.round((part.value / total) * 100);
            return (
              <span
                key={part.name}
                tabIndex={0}
                className={cn(
                  "group relative flex h-full items-center rounded px-2 text-xs font-medium outline-none focus-visible:ring-2",
                  FILL[part.color],
                )}
                style={{ flexGrow: part.value, flexBasis: 0 }}
              >
                {/* A label only where it fits; the legend and tooltip carry the rest. */}
                {share >= 8 ? `${share}%` : null}
                <Tip end={position > 0 && position === shown.length - 1}>
                  {part.name}: {part.value} ({share}%)
                </Tip>
              </span>
            );
          })
        )}
      </div>
      <ul className="mt-3 grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
        {parts.map((part) => (
          <li key={part.name} className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-sm", FILL[part.color])} />
            <span className="text-muted-foreground flex-1">{part.name}</span>
            <span className="font-medium tabular-nums">{part.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A clean axis maximum: 1, 2 or 5 times a power of ten, at or above `value`. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].map((step) => step * power).find((step) => step >= value) ?? value);
}

/**
 * Stacked columns over time, one segment per series, for a partition.
 *
 * Ticks at 0, half and the top on a clean scale; a hover tooltip per column
 * with its full breakdown; and the same figures as a table behind a toggle,
 * so no value is readable only from colour or height.
 */
export function StackedColumns({
  series,
  columns,
  labels,
}: {
  series: Series[];
  columns: { key: string; label: string; tick?: string; values: number[] }[];
  labels: { table: string; period: string; total: string };
}) {
  const top = niceMax(Math.max(0, ...columns.map((c) => c.values.reduce((a, b) => a + b, 0))));
  // Counts are whole numbers, so a half-way tick appears only when it is one.
  const ticks = Number.isInteger(top / 2) ? [top, top / 2, 0] : [top, 0];
  return (
    <div>
      <Legend series={series} />
      <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
        <div className="text-muted-foreground flex h-48 flex-col justify-between text-right text-[0.65rem] tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {tick}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {/* Hairline gridlines at the ticks, recessive. */}
          <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((tick) => (
              <span key={tick} className="border-border block border-t" />
            ))}
          </div>
          <div className="relative flex h-full items-end gap-0.5">
            {columns.map((column, position) => {
              const total = column.values.reduce((a, b) => a + b, 0);
              return (
                <div
                  key={column.key}
                  tabIndex={0}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none focus-visible:ring-2"
                >
                  <div
                    className="flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t group-hover:opacity-85"
                    style={{ height: pct(total, top) }}
                  >
                    {series.map((s, index) =>
                      (column.values[index] ?? 0) > 0 ? (
                        <span
                          key={s.name}
                          className={cn("block w-full", FILL[s.color])}
                          style={{ flexGrow: column.values[index], flexBasis: 0 }}
                        />
                      ) : null,
                    )}
                  </div>
                  <Tip end={position >= columns.length / 2}>
                    <span className="font-medium">{column.label}</span>
                    {series.map((s, index) => (
                      <span key={s.name} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn("size-2 rounded-sm", FILL[s.color])} />
                        {s.name}: {column.values[index] ?? 0}
                      </span>
                    ))}
                    <span>
                      {labels.total}: {total}
                    </span>
                  </Tip>
                </div>
              );
            })}
          </div>
        </div>
        <span />
        <div className="text-muted-foreground flex gap-0.5 text-[0.65rem]">
          {columns.map((column) => (
            <span key={column.key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
              {column.tick ?? ""}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-4 text-xs">
        <summary className="text-muted-foreground hover:text-foreground cursor-pointer">
          {labels.table}
        </summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-medium">{labels.period}</th>
                {series.map((s) => (
                  <th key={s.name} className="py-1 text-right font-medium">
                    {s.name}
                  </th>
                ))}
                <th className="py-1 text-right font-medium">{labels.total}</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((column) => (
                <tr key={column.key} className="border-t">
                  <td className="py-1">{column.label}</td>
                  {column.values.map((value, index) => (
                    <td key={series[index]?.name ?? index} className="py-1 text-right">
                      {value}
                    </td>
                  ))}
                  <td className="py-1 text-right font-medium">
                    {column.values.reduce((a, b) => a + b, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/**
 * Change against the previous period, in points for a rate.
 *
 * Coloured by whether the move is good, never by direction alone, and always
 * with an arrow and the signed number, so colour is never the only signal.
 */
export function Delta({
  current,
  previous,
  goodWhenUp,
  unit,
  label,
}: {
  current: number | null;
  previous: number | null;
  goodWhenUp: boolean;
  unit: string;
  label: string;
}) {
  if (current === null || previous === null) return null;
  const change = Math.round((current - previous) * 10) / 10;
  const good = change === 0 ? null : change > 0 === goodWhenUp;
  return (
    <span
      className={cn(
        "text-xs font-medium",
        good === null
          ? "text-muted-foreground"
          : good
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-rose-700 dark:text-rose-400",
      )}
    >
      {change > 0 ? "▲" : change < 0 ? "▼" : "■"} {change > 0 ? "+" : ""}
      {change}
      {unit} <span className="text-muted-foreground font-normal">{label}</span>
    </span>
  );
}
