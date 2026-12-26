"use client";

/**
 * Ask for a controlled data export.
 *
 * Uncontrolled, like the other admin forms: the browser's FormData is what the
 * action reads. The password and code are typed fresh each time and never kept
 * anywhere — the API verifies them and forgets them, and nothing in the browser
 * stores them. Native selects, so their value posts without a hidden mirror.
 */

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/actions";

const FIELD =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

export interface ExportRequestLabels {
  request: string;
  start: string;
  end: string;
  format: string;
  reason: string;
  justification: string;
  justificationHint: string;
  ticket: string;
  ticketHint: string;
  password: string;
  code: string;
  codeHint: string;
  submit: string;
  submitting: string;
}

export function ExportRequestForm({
  action,
  formats,
  reasons,
  labels,
}: {
  action: (form: FormData) => Promise<ActionResult>;
  formats: { value: string; label: string }[];
  reasons: { value: string; label: string }[];
  labels: ExportRequestLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={form}
      action={(data) =>
        start(async () => {
          const result = await action(data);
          if (result.ok) {
            toast.success(result.message);
            form.current?.reset();
            router.refresh();
          } else {
            toast.error(result.message);
          }
        })
      }
      className="mb-8 max-w-2xl"
    >
      <Card>
        <CardContent className="grid gap-5">
          <h2 className="text-sm font-semibold tracking-tight">{labels.request}</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="starts_on">{labels.start}</Label>
              <Input id="starts_on" name="starts_on" type="date" required disabled={pending} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ends_on">{labels.end}</Label>
              <Input id="ends_on" name="ends_on" type="date" required disabled={pending} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="format">{labels.format}</Label>
              <select id="format" name="format" required disabled={pending} className={FIELD}>
                {formats.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reason_code">{labels.reason}</Label>
              <select
                id="reason_code"
                name="reason_code"
                required
                disabled={pending}
                className={FIELD}
              >
                {reasons.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="justification">{labels.justification}</Label>
            <textarea
              id="justification"
              name="justification"
              required
              minLength={20}
              maxLength={2000}
              rows={3}
              disabled={pending}
              className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="text-muted-foreground text-xs">{labels.justificationHint}</p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="ticket_reference">{labels.ticket}</Label>
            <Input
              id="ticket_reference"
              name="ticket_reference"
              maxLength={100}
              required
              disabled={pending}
            />
            <p className="text-muted-foreground text-xs">{labels.ticketHint}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="password">{labels.password}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                disabled={pending}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="code">{labels.code}</Label>
              <Input
                id="code"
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
          </div>

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {labels.submitting}
                </>
              ) : (
                labels.submit
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
