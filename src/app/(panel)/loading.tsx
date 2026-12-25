import { Skeleton } from "@/components/ui/skeleton";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** Shown the moment a section is opened, while the API answers. */
export default async function Loading() {
  const t = translator(await currentLocale());
  return (
    <div role="status">
      <span className="sr-only">{t("page.loading")}</span>
      <Skeleton className="h-8 w-52" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <Skeleton className="mt-8 h-28 w-full rounded-xl" />
      <Skeleton className="mt-5 h-80 w-full rounded-xl" />
    </div>
  );
}
