"use client";

/**
 * Per-account actions: a fresh activation link, closing or reopening the
 * account, and switching its role.
 *
 * The rules that stop an administrator locking themselves out — you cannot
 * disable or demote your own only-admin account — live in the API, which
 * answers them in Spanish; this surfaces that answer rather than re-deciding it.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ActivationLinkDialog, type LinkLabels } from "@/components/activation-link-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult, InviteResult } from "@/lib/actions";
import type { ClinicUser } from "@/lib/api";

export interface RowLabels {
  reset: string;
  disable: string;
  enable: string;
  makeAdmin: string;
  makeStaff: string;
  link: LinkLabels;
}

type AnyResult = ActionResult | InviteResult;

export function UserRowActions({
  user,
  resetAction,
  disableAction,
  roleAction,
  labels,
}: {
  user: Pick<ClinicUser, "id" | "role" | "status">;
  resetAction: (form: FormData) => Promise<InviteResult>;
  disableAction: (form: FormData) => Promise<ActionResult>;
  roleAction: (form: FormData) => Promise<ActionResult>;
  labels: RowLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [link, setLink] = useState<{ token: string; expiresAt: string } | null>(null);

  function run(action: (form: FormData) => Promise<AnyResult>, fields: Record<string, string>) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    start(async () => {
      const result = await action(form);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
        if ("token" in result) setLink({ token: result.token, expiresAt: result.expiresAt });
      } else {
        toast.error(result.message);
      }
    });
  }

  const isDisabled = user.status === "disabled";
  const targetRole = user.role === "clinic_admin" ? "staff" : "clinic_admin";

  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(resetAction, { id: user.id })}
      >
        {labels.reset}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(roleAction, { id: user.id, role: targetRole })}
      >
        {user.role === "clinic_admin" ? labels.makeStaff : labels.makeAdmin}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(disableAction, { id: user.id, disabled: String(!isDisabled) })}
      >
        {isDisabled ? labels.enable : labels.disable}
      </Button>

      <ActivationLinkDialog
        link={link}
        labels={labels.link}
        onOpenChange={(open) => !open && setLink(null)}
      />
    </div>
  );
}
