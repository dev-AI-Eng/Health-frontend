import Link from "next/link";

import { Button } from "@/components/ui/button";
import { type Locale, translator } from "@/lib/i18n";

/** The page number of an address: 1 when it is absent or is not a number. */
export const pageOf = (value: string | undefined): number => Math.max(1, Math.trunc(Number(value)) || 1);

/** Previous and next, keeping the filters of the address. */
export function Pager({
  page,
  size,
  total,
  more = false,
  path,
  query,
  locale,
}: {
  page: number;
  size: number;
  /** How many there are in all; left out where the API does not say, with `more` instead. */
  total?: number;
  more?: boolean;
  path: string;
  query: Record<string, string | undefined>;
  locale: Locale;
}) {
  const t = translator(locale);
  const pages = total === undefined ? page + (more ? 1 : 0) : Math.max(1, Math.ceil(total / size));
  if (pages === 1) return null;
  const href = (to: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    params.set("page", String(to));
    return `${path}?${params}`;
  };
  return (
    <nav className="mt-4 flex items-center justify-end gap-3">
      <span className="text-muted-foreground text-sm tabular-nums">
        {total === undefined ? page : `${page} / ${pages}`}
      </span>
      {page > 1 ? (
        <Button asChild variant="outline" size="sm">
          <Link href={href(page - 1)}>{t("common.previous")}</Link>
        </Button>
      ) : null}
      {page < pages ? (
        <Button asChild variant="outline" size="sm">
          <Link href={href(page + 1)}>{t("common.next")}</Link>
        </Button>
      ) : null}
    </nav>
  );
}
