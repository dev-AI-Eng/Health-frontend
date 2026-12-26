"use client";

/**
 * The account-activation flow, driven entirely in the browser.
 *
 * The token lives in the URL fragment (`/activate#<token>`), which the browser
 * never sends to a server on its own, so it is read here and handed to server
 * actions that talk to the API. Opening the link provisions a TOTP secret and
 * returns a QR to scan; completing it sets the chosen password and confirms the
 * first code. The account has no password until this finishes.
 */

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthResult, OpenActivationResult } from "@/lib/auth-actions";
import type { Enrolment } from "@/lib/api";

export interface ActivateLabels {
  loading: string;
  invalidLink: string;
  scan: string;
  secretHint: string;
  set: string;
  password: string;
  code: string;
  codeHint: string;
  submit: string;
  submitting: string;
  done: string;
  goSignIn: string;
}

type Phase =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "ready"; token: string; enrolment: Enrolment }
  | { kind: "done" };

export function ActivatePanel({
  open,
  complete,
  labels,
}: {
  open: (token: string) => Promise<OpenActivationResult>;
  complete: (form: FormData) => Promise<AuthResult>;
  labels: ActivateLabels;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [pending, start] = useTransition();
  const started = useRef(false);

  useEffect(() => {
    // Strict mode runs effects twice in development; opening the link twice
    // would provision the secret twice, so guard it.
    if (started.current) return;
    started.current = true;

    const token = window.location.hash.slice(1);
    // Resolve either way through the same promise, so the state is only set in
    // the async callback (never synchronously inside the effect body).
    const opened: Promise<OpenActivationResult> = token
      ? open(token)
      : Promise.resolve({ ok: false, message: labels.invalidLink });
    void opened.then((result) => {
      setPhase(
        result.ok
          ? { kind: "ready", token, enrolment: result.enrolment }
          : { kind: "invalid", message: result.message },
      );
    });
  }, [open, labels.invalidLink]);

  if (phase.kind === "loading") {
    return (
      <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm">
        <Loader2 className="size-4 animate-spin" />
        {labels.loading}
      </div>
    );
  }

  if (phase.kind === "invalid") {
    return <p className="text-destructive py-4 text-sm">{phase.message}</p>;
  }

  if (phase.kind === "done") {
    return (
      <div className="grid gap-4 py-2">
        <div className="text-foreground flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="size-5 text-emerald-600" />
          {labels.done}
        </div>
        <Button asChild>
          <Link href="/sign-in">{labels.goSignIn}</Link>
        </Button>
      </div>
    );
  }

  const { token, enrolment } = phase;

  return (
    <div className="grid gap-6">
      <div className="text-sm">
        <p className="font-medium">{enrolment.full_name}</p>
        <p className="text-muted-foreground">{enrolment.email}</p>
        <p className="text-muted-foreground">{enrolment.clinic_name}</p>
      </div>

      <div className="grid gap-2">
        <p className="text-sm font-medium">{labels.scan}</p>
        {/* An SVG data URI from the API; the secret below is the fallback. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrolment.totp_qr} alt="" className="size-44 rounded-md border bg-white p-2" />
        <p className="text-muted-foreground text-xs">{labels.secretHint}</p>
        <code className="bg-muted rounded px-2 py-1 font-mono text-xs break-all">
          {enrolment.totp_secret}
        </code>
      </div>

      <form
        action={(form) =>
          start(async () => {
            const result = await complete(form);
            if (result.ok) {
              toast.success(result.message);
              setPhase({ kind: "done" });
            } else {
              toast.error(result.message);
            }
          })
        }
        className="grid gap-4"
      >
        <input type="hidden" name="token" value={token} />
        <p className="text-sm font-medium">{labels.set}</p>
        <div className="grid gap-2">
          <Label htmlFor="password">{labels.password}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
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
      </form>
    </div>
  );
}
