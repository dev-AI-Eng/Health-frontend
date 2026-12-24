"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { TextField } from "@/components/fields";
import { SubmitButton, useAction } from "@/components/forms";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import type { Enrolment } from "@/lib/auth-actions";
import { type Locale, translator } from "@/lib/i18n";

/** The digits of a one-time code, typed or filled in by the phone. */
function CodeField({ label, autoFocus }: { label: string; autoFocus?: boolean }) {
  return (
    <TextField
      label={label}
      name="code"
      required
      autoFocus={autoFocus}
      autoComplete="one-time-code"
      inputMode="numeric"
      pattern="[0-9]{6}"
      maxLength={6}
    />
  );
}

/** E-mail and password, then the code. Neither step says whether the account exists. */
export function SignIn({
  locale,
  next,
  signIn,
  confirmCode,
}: {
  locale: Locale;
  next: string;
  signIn: (form: FormData) => Promise<ActionResult>;
  confirmCode: (form: FormData) => Promise<ActionResult>;
}) {
  const t = translator(locale);
  const [coding, setCoding] = useState(false);
  const [refused, setRefused] = useState("");

  async function tell(step: typeof signIn, form: FormData): Promise<ActionResult> {
    setRefused("");
    const result = await step(form);
    // Nothing comes back when the code was right: the server has moved on to the next page.
    if (result && !result.ok) setRefused(result.message);
    else if (result?.ok) setCoding(true);
    return result;
  }
  const password = useQuiet((form) => tell(signIn, form));
  const code = useQuiet((form) => tell(confirmCode, form));

  const problem = refused ? (
    <p role="alert" className="text-destructive text-sm">
      {refused}
    </p>
  ) : null;

  if (!coding) {
    return (
      <form key="password" onSubmit={password.onSubmit} className="grid gap-4">
        <TextField label={t("auth.email")} name="email" type="email" required autoFocus autoComplete="username" maxLength={254} />
        <TextField label={t("auth.password")} name="password" type="password" required autoComplete="current-password" maxLength={200} />
        {problem}
        <SubmitButton pending={password.pending} label={t("auth.continue")} />
      </form>
    );
  }
  return (
    <form key="code" onSubmit={code.onSubmit} className="grid gap-4">
      <p className="text-muted-foreground text-sm">{t("auth.codeSubtitle")}</p>
      <input type="hidden" name="next" value={next} />
      <CodeField label={t("auth.code")} autoFocus />
      {problem}
      <SubmitButton pending={code.pending} label={t("auth.submit")} />
      <Button type="button" variant="ghost" onClick={() => { setCoding(false); setRefused(""); }}>
        {t("auth.startOver")}
      </Button>
    </form>
  );
}

/** `useAction` without the toast: here the answer belongs beside the field. */
function useQuiet(step: (form: FormData) => Promise<ActionResult>) {
  const [pending, setPending] = useState(false);
  return {
    pending,
    onSubmit: async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setPending(true);
      try {
        await step(form);
      } finally {
        setPending(false);
      }
    },
  };
}

/**
 * Finishing an account from its link.
 *
 * The link's secret comes after the `#`, which a browser never sends to a server, so it is in
 * no log. It is read once here and removed from the address bar and the history.
 */
export function Activate({
  locale,
  open,
  complete,
}: {
  locale: Locale;
  open: (token: string) => Promise<{ ok: true; enrolment: Enrolment } | { ok: false; message: string }>;
  complete: (form: FormData) => Promise<ActionResult>;
}) {
  const t = translator(locale);
  const router = useRouter();
  const [token, setToken] = useState("");
  const [enrolment, setEnrolment] = useState<Enrolment | null>(null);
  const [problem, setProblem] = useState("");
  const started = useRef(false);
  const { pending, onSubmit } = useAction(complete, () => router.push("/sign-in"));

  useEffect(() => {
    // Once only, though React runs an effect twice in development: the hash is gone by then.
    if (started.current) return;
    started.current = true;
    const secret = window.location.hash.slice(1);
    window.history.replaceState(null, "", window.location.pathname);
    void (async () => {
      const answer = secret ? await open(secret) : { ok: false as const, message: t("activate.badLink") };
      if (!answer.ok) return setProblem(answer.message);
      setToken(secret);
      setEnrolment(answer.enrolment);
    })();
  });

  if (problem) return <p role="alert" className="text-destructive text-sm">{problem}</p>;
  if (!enrolment) {
    return (
      <p role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t("activate.opening")}
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <p className="text-sm">
        {t("activate.for")
          .replace("{name}", enrolment.full_name)
          .replace("{clinic}", enrolment.clinic_name)
          .replace("{email}", enrolment.email)}
      </p>
      <input type="hidden" name="token" value={token} />
      {/* For the browser's password manager, which saves the password against it. */}
      <input type="text" name="username" autoComplete="username" value={enrolment.email} readOnly hidden />
      <div className="grid gap-3">
        <p className="text-sm font-medium">{t("activate.scan")}</p>
        {/* A picture drawn by our own API, already inside the answer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrolment.totp_qr} alt={t("activate.qr")} className="size-48 justify-self-center rounded-md bg-white p-2" />
        <p className="text-muted-foreground text-xs">{t("activate.key")}</p>
        <code className="bg-muted rounded-md px-3 py-2 text-center text-sm break-all select-all">{enrolment.totp_secret}</code>
      </div>
      <div className="grid gap-3">
        <p className="text-sm font-medium">{t("activate.choose")}</p>
        <TextField label={t("password.new")} hint={t("password.hint")} name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" />
        <TextField label={t("password.repeat")} name="repeat" type="password" required minLength={12} maxLength={128} autoComplete="new-password" />
      </div>
      <div className="grid gap-3">
        <p className="text-sm font-medium">{t("activate.confirm")}</p>
        <CodeField label={t("auth.code")} />
      </div>
      <SubmitButton pending={pending} label={t("activate.submit")} />
    </form>
  );
}
