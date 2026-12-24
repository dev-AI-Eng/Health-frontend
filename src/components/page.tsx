/**
 * Page-level building blocks, shared by every screen.
 *
 * Server components: none of these hold state, so none of them needs to be
 * shipped to the browser.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, EyeOff, Inbox, Lock } from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { type Locale, translator } from "@/lib/i18n";

export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  /** A primary action for this screen, right-aligned on a wide viewport. */
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/**
 * A single number worth reading at a glance.
 *
 * The number is large and the label small, rather than the reverse: somebody
 * scanning this is looking for the value, and already knows what they came for.
 */
export function Stat({
  label,
  value,
  icon,
  tone,
  href,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  /** Highlights a figure that means somebody has to do something. */
  tone?: "default" | "attention";
  /**
   * Where the figure's own screen is. When given, the whole card is the link:
   * a receptionist looking at "Médicos 8" expects to click it and see the
   * eight, and a small arrow she has to aim at is a worse target than the
   * card. Left off for a count with no screen of its own, so nothing on the
   * overview looks clickable and then goes nowhere.
   */
  href?: string;
}) {
  const card = (
    <Card
      className={cn(
        tone === "attention" && "border-amber-200 dark:border-amber-900/60",
        href && "group-hover:border-primary/40 transition-colors",
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 py-1">
        <div className="min-w-0">
          <p className="text-muted-foreground truncate text-xs font-medium tracking-wide uppercase">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
        {icon ? (
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg",
              tone === "attention"
                ? "status-held ring-1 ring-inset"
                : "bg-accent text-accent-foreground",
            )}
          >
            {icon}
          </span>
        ) : null}
      </CardContent>
    </Card>
  );

  if (!href) return card;
  return (
    <Link
      href={href}
      className="group focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-[3px]"
    >
      {card}
    </Link>
  );
}

/** What a page shows when the API could not answer. */
export function ApiFailure({
  detail,
  requestId,
  locale = "es",
}: {
  detail: string;
  requestId?: string;
  locale?: Locale;
}) {
  const t = translator(locale);
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex gap-3">
        <AlertTriangle className="text-destructive mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">{t("error.title")}</p>
          <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
          {requestId ? (
            <p className="text-muted-foreground mt-2 font-mono text-xs">
              {t("error.reference")}: {requestId}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

/** Nothing here yet. An icon and a sentence, not a blank panel. */
export function Empty({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="bg-muted text-muted-foreground grid size-11 place-items-center rounded-full">
        {icon ?? <Inbox className="size-5" />}
      </span>
      <p className="text-muted-foreground max-w-sm text-sm">{children}</p>
    </div>
  );
}

/**
 * Says that the identifiers on this screen are masked, so a receptionist seeing `******8842`
 * knows it is masking rather than bad data.
 */
export function MaskNotice({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <p className="text-muted-foreground mb-6 flex items-start gap-2 text-sm">
      <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        <span className="text-foreground font-medium">{t("mask.masked")}</span> {t("mask.maskedHint")}
      </span>
    </p>
  );
}

/**
 * What a member of staff sees on an administrator's page. The API refuses the data on its own
 * account; this says why, to somebody who followed a link.
 */
export function AdminOnly({ title, locale }: { title: string; locale: Locale }) {
  return (
    <>
      <PageHeading title={title} />
      <Card className="py-0">
        <Empty icon={<Lock className="size-5" />}>{translator(locale)("auth.adminOnly")}</Empty>
      </Card>
    </>
  );
}

/** The engine's eight statuses, each with its own fixed colour. */
const STATUS_UTILITY: Record<string, string> = {
  hold: "status-held",
  scheduled: "status-scheduled",
  confirmed: "status-confirmed",
  checked_in: "status-checked-in",
  completed: "status-completed",
  no_show: "status-no-show",
  cancelled: "status-cancelled",
  rescheduled: "status-rescheduled",
};

const STATUS_KEYS = Object.keys(STATUS_UTILITY);

export function StatusBadge({ status, locale }: { status: string; locale: Locale }) {
  const t = translator(locale);
  // An unknown status shows its raw value rather than nothing: a status the
  // engine added and this file has not learned should be visible, not hidden.
  const label = STATUS_KEYS.includes(status)
    ? t(`status.${status}` as Parameters<typeof t>[0])
    : status;

  return (
    <Badge
      variant="secondary"
      className={cn(
        "ring-1 ring-inset",
        STATUS_UTILITY[status] ?? "bg-muted text-muted-foreground ring-border",
      )}
    >
      {label}
    </Badge>
  );
}
