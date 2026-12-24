"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { history } from "@/lib/actions";
import type { HistoryEntry } from "@/lib/api-panel";
import { inWords, word } from "@/lib/change";
import { type Locale, translator } from "@/lib/i18n";
import { dayTime, stamp } from "@/lib/when";

/** Everything that happened to one appointment, newest last, read when it is opened. */
export function History({ appointmentId, about, locale }: { appointmentId: string; about: string; locale: Locale }) {
  const t = translator(locale);
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [pending, start] = useTransition();

  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) return;
        start(async () => {
          const answer = await history(appointmentId);
          if (answer.ok) setEntries(answer.entries);
          else toast.error(answer.message);
        });
      }}
    >
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm">
          {t("history.open")}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("history.title")}</SheetTitle>
          <SheetDescription>{about}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {pending && !entries ? (
            <p role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("history.loading")}
            </p>
          ) : entries?.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("history.empty")}</p>
          ) : (
            <ol className="border-border ml-1 grid gap-5 border-l pl-4">
              {entries?.map((entry, index) => {
                const before = entries[index - 1];
                return (
                  <li key={`${entry.at}-${entry.kind}`} className="relative text-sm">
                    <span className="bg-primary absolute top-1.5 -left-[1.3rem] size-2 rounded-full" aria-hidden />
                    <p className="font-medium">{inWords(entry, t)}</p>
                    <p className="text-muted-foreground text-xs">{stamp(locale).format(new Date(entry.at))}</p>
                    {before && before.start !== entry.start ? (
                      <p className="mt-1">
                        {t("history.moved")} {dayTime(locale).format(new Date(entry.start))}
                      </p>
                    ) : null}
                    {entry.cancelled_by ? (
                      <p className="text-muted-foreground mt-1">
                        {t("cancel.by")}: {word(t, "cancel.by", entry.cancelled_by)}
                      </p>
                    ) : null}
                    {entry.reason ? (
                      <p className="text-muted-foreground mt-1">
                        {t("change.reason")}: {entry.reason}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
