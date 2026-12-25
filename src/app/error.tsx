"use client";

import { useSyncExternalStore } from "react";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { translator } from "@/lib/i18n";

/** A screen that broke. Says so in the page's language and offers to try again. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Only the server reads the language's cookie; what it chose is on the document.
  const english = useSyncExternalStore(
    () => () => {},
    () => document.documentElement.lang.startsWith("en"),
    () => false,
  );
  const t = translator(english ? "en" : "es");
  return (
    <main className="mx-auto grid min-h-[60svh] max-w-md place-content-center justify-items-center gap-4 px-6 text-center">
      <span className="bg-destructive/10 text-destructive grid size-12 place-items-center rounded-full">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">{t("page.broke")}</h1>
      <p className="text-muted-foreground text-sm">{t("page.brokeHint")}</p>
      {error.digest ? (
        <p className="text-muted-foreground font-mono text-xs">
          {t("error.reference")}: {error.digest}
        </p>
      ) : null}
      <Button onClick={reset}>{t("page.retry")}</Button>
    </main>
  );
}
