"use client";

/**
 * Create a staff account. On success the activation link is shown once for the
 * administrator to hand over; the account has no password until the person sets
 * one through that link.
 */

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ActivationLinkDialog, type LinkLabels } from "@/components/activation-link-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { InviteResult } from "@/lib/actions";

const FIELD =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

export interface InviteLabels {
  invite: string;
  name: string;
  email: string;
  role: string;
  send: string;
  sending: string;
  link: LinkLabels;
}

export function UserInviteForm({
  action,
  roles,
  labels,
}: {
  action: (form: FormData) => Promise<InviteResult>;
  roles: { value: string; label: string }[];
  labels: InviteLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [link, setLink] = useState<{ token: string; expiresAt: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  return (
    <>
      <form
        ref={form}
        action={(data) =>
          start(async () => {
            const result = await action(data);
            if (result.ok) {
              toast.success(result.message);
              form.current?.reset();
              router.refresh();
              setLink({ token: result.token, expiresAt: result.expiresAt });
            } else {
              toast.error(result.message);
            }
          })
        }
        className="mb-8 max-w-2xl"
      >
        <Card>
          <CardContent className="grid gap-5">
            <h2 className="text-sm font-semibold tracking-tight">{labels.invite}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="full_name">{labels.name}</Label>
                <Input id="full_name" name="full_name" required disabled={pending} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">{labels.role}</Label>
                <select id="role" name="role" required disabled={pending} className={FIELD}>
                  {roles.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">{labels.email}</Label>
              <Input id="email" name="email" type="email" required disabled={pending} />
            </div>
            <div>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {labels.sending}
                  </>
                ) : (
                  labels.send
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <ActivationLinkDialog
        link={link}
        labels={labels.link}
        onOpenChange={(open) => !open && setLink(null)}
      />
    </>
  );
}
