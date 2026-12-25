import Link from "next/link";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** An address that leads nowhere, in the clinic's language rather than the framework's. */
export default async function NotFound() {
  const t = translator(await currentLocale());
  return (
    <main className="mx-auto grid min-h-svh max-w-md place-content-center justify-items-center gap-4 px-6 text-center">
      <span className="bg-accent text-accent-foreground grid size-12 place-items-center rounded-full">
        <SearchX className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">{t("page.notFound")}</h1>
      <p className="text-muted-foreground text-sm">{t("page.notFoundHint")}</p>
      <Button asChild>
        <Link href="/overview">{t("page.home")}</Link>
      </Button>
    </main>
  );
}
