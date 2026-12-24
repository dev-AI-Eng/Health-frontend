"use client";

/** The pieces of the administration's screens that need the browser. */

import { type ReactNode, useState, useTransition } from "react";
import { Copy, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { FormDialog } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type InvitationResult, openExport } from "@/lib/actions-admin";
import { type Locale, translator } from "@/lib/i18n";
import { stamp } from "@/lib/when";

/** Create an account, or reset one, and show the link once. */
export function InvitationDialog({
  action,
  fields,
  label,
  title,
  description,
  submit,
  variant,
  locale,
  children,
}: {
  action: (form: FormData) => Promise<InvitationResult>;
  fields?: Record<string, string>;
  label: string;
  title: string;
  description: string;
  submit: string;
  variant?: "default" | "outline" | "ghost";
  locale: Locale;
  children?: ReactNode;
}) {
  const t = translator(locale);
  const [made, setMade] = useState<{ name: string; link: string; expiresAt: string } | null>(null);
  return (
    <>
      <FormDialog
        action={async (form) => {
          const answer = await action(form);
          if (answer.ok) setMade(answer);
          return answer;
        }}
        fields={fields}
        label={label}
        title={title}
        description={description}
        submit={submit}
        cancel={t("common.keep")}
        variant={variant}
      >
        {children}
      </FormDialog>
      {/* Closed only on purpose: the link inside is not shown twice. */}
      <Dialog open={made !== null} onOpenChange={(open) => !open && setMade(null)}>
        <DialogContent className="sm:max-w-md" onInteractOutside={(event) => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("users.linkFor").replace("{name}", made?.name ?? "")}</DialogTitle>
            <DialogDescription>{t("users.linkHint")}</DialogDescription>
          </DialogHeader>
          <code className="bg-muted rounded-md px-3 py-2 text-xs break-all select-all">{made?.link}</code>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-muted-foreground text-xs">
              {t("users.linkUntil")} {made ? stamp(locale).format(new Date(made.expiresAt)) : ""}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(made?.link ?? "");
                toast.success(t("users.copied"));
              }}
            >
              <Copy className="size-3.5" aria-hidden />
              {t("users.copy")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Take the file of an export. It is handed over once, so the click asks for a key and uses it. */
export function DownloadExport({ id, name, locale }: { id: string; name: string; locale: Locale }) {
  const t = translator(locale);
  const [pending, start] = useTransition();

  async function take(): Promise<void> {
    const key = await openExport(id);
    if (!key.ok) return void toast.error(key.message);
    const body = new FormData();
    body.set("token", key.token);
    const answer = await fetch(`/api/exports/${id}`, { method: "POST", body });
    if (!answer.ok) return void toast.error(await answer.text());
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await answer.blob());
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    toast.success(t("exports.downloaded"));
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" disabled={pending} onClick={() => start(take)}>
        {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Download className="size-3.5" aria-hidden />}
        {t("exports.download")}
      </Button>
      <span className="text-muted-foreground text-xs">{t("exports.downloadHint")}</span>
    </div>
  );
}
