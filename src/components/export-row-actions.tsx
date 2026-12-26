"use client";

/**
 * The per-row actions on the exports table: download your own finished file,
 * or decide another administrator's request.
 *
 * Approving re-proves who is approving (password + a phone code) in a dialog,
 * matching the API, which verifies them and keeps nothing. Rejecting discloses
 * nothing, so it needs no step-up. The download is a plain link to a route
 * handler that mints a one-time link and streams the file.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/actions";

export interface RowActionLabels {
  approve: string;
  reject: string;
  download: string;
  approveTitle: string;
  approveHint: string;
  password: string;
  code: string;
  codeHint: string;
  confirm: string;
  working: string;
}

export function ExportRowActions({
  id,
  canDecide,
  canDownload,
  approveAction,
  rejectAction,
  labels,
}: {
  id: string;
  canDecide: boolean;
  canDownload: boolean;
  approveAction: (form: FormData) => Promise<ActionResult>;
  rejectAction: (form: FormData) => Promise<ActionResult>;
  labels: RowActionLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);

  function run(action: (form: FormData) => Promise<ActionResult>, form: FormData, onOk: () => void) {
    start(async () => {
      const result = await action(form);
      if (result.ok) {
        toast.success(result.message);
        onOk();
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function reject() {
    const form = new FormData();
    form.set("id", id);
    run(rejectAction, form, () => {});
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {canDownload ? (
        <Button asChild variant="outline" size="sm">
          <a href={`/api/exports/download?id=${id}`}>{labels.download}</a>
        </Button>
      ) : null}

      {canDecide ? (
        <>
          <Button variant="outline" size="sm" disabled={pending} onClick={reject}>
            {labels.reject}
          </Button>
          <Button size="sm" disabled={pending} onClick={() => setOpen(true)}>
            {labels.approve}
          </Button>
          <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{labels.approveTitle}</DialogTitle>
                <DialogDescription>{labels.approveHint}</DialogDescription>
              </DialogHeader>
              <form
                action={(form) => run(approveAction, form, () => setOpen(false))}
                className="grid gap-4"
              >
                <input type="hidden" name="id" value={id} />
                <div className="grid gap-2">
                  <Label htmlFor={`approve-password-${id}`}>{labels.password}</Label>
                  <Input
                    id={`approve-password-${id}`}
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    disabled={pending}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`approve-code-${id}`}>{labels.code}</Label>
                  <Input
                    id={`approve-code-${id}`}
                    name="code"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    autoComplete="one-time-code"
                    required
                    disabled={pending}
                  />
                  <p className="text-muted-foreground text-xs">{labels.codeHint}</p>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={pending}>
                    {pending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        {labels.working}
                      </>
                    ) : (
                      labels.confirm
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </>
      ) : null}

      {!canDownload && !canDecide ? <span className="text-muted-foreground">—</span> : null}
    </div>
  );
}
