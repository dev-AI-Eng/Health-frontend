/** SOTA's mark, and the picture of an agenda beside the sign-in. */
import { Check } from "lucide-react";
import { cn } from "cn";

/** Three appointments on a day's agenda, set so that they read as an S. Also in app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-brand-mark" />
        <rect x="12" y="7.5" width="13" height="4.6" rx="2.3" fill="#fff" />
        <rect x="7" y="13.7" width="18" height="4.6" rx="2.3" className="fill-brand-mint" />
        <rect x="7" y="19.9" width="13" height="4.6" rx="2.3" fill="#fff" />
      </svg>
      <span className="text-lg leading-none font-semibold tracking-tight">SOTA</span>
    </span>
  );
}

type Kind = "confirmed" | "waiting" | "free" | "answered";

/** Half hours from 8:00. No patient is named, here or anywhere before the sign-in. */
const DAY: readonly (readonly { row: number; span: number; kind: Kind }[])[] = [
  [
    { row: 1, span: 2, kind: "confirmed" },
    { row: 3, span: 1, kind: "free" },
    { row: 4, span: 2, kind: "confirmed" },
    { row: 7, span: 2, kind: "waiting" },
  ],
  [
    { row: 1, span: 1, kind: "confirmed" },
    { row: 2, span: 2, kind: "answered" },
    { row: 5, span: 1, kind: "confirmed" },
    { row: 6, span: 2, kind: "free" },
  ],
  [
    { row: 2, span: 2, kind: "waiting" },
    { row: 4, span: 1, kind: "confirmed" },
    { row: 5, span: 2, kind: "confirmed" },
    { row: 8, span: 1, kind: "confirmed" },
  ],
];

const LOOK: Record<Kind, string> = {
  confirmed: "bg-brand-mint/20 text-brand-mint",
  waiting: "bg-amber-300/15 text-amber-200",
  free: "border border-dashed border-white/20 text-white/60",
  answered: "agenda-answered",
};

export function AgendaArt({
  columns,
  labels,
}: {
  columns: readonly [string, string, string];
  labels: { confirmed: string; waiting: string; free: string };
}) {
  return (
    <div aria-hidden className="grid grid-cols-[3rem_repeat(3,minmax(0,1fr))] gap-x-2.5 text-xs">
      <span />
      {columns.map((name) => (
        <span key={name} className="truncate pb-3 font-medium text-white/80">
          {name}
        </span>
      ))}
      <div className="grid grid-rows-[repeat(8,2.6rem)] text-white/60">
        {["8:00", "9:00", "10:00", "11:00"].map((hour) => (
          <span key={hour} className="row-span-2 -mt-1.5">
            {hour}
          </span>
        ))}
      </div>
      {DAY.map((blocks, column) => (
        <div
          key={columns[column]}
          className="grid grid-rows-[repeat(8,2.6rem)] bg-[linear-gradient(to_bottom,rgb(255_255_255/0.12)_1px,transparent_1px)] bg-[length:100%_5.2rem]"
        >
          {blocks.map(({ row, span, kind }) => (
            <div key={row} style={{ gridRow: `${row} / span ${span}` }} className={cn("relative mt-1 mb-0.5 truncate rounded-md px-2.5 py-2", LOOK[kind])}>
              {kind === "answered" ? (
                <>
                  <span className="agenda-before">{labels.waiting}</span>
                  <span className="agenda-after absolute inset-x-2.5 top-2 flex items-center gap-1">
                    <Check className="size-3.5 shrink-0" />
                    <span className="truncate">{labels.confirmed}</span>
                  </span>
                </>
              ) : (
                labels[kind]
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
