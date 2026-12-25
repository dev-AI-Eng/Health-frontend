"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

import { TextField } from "@/components/fields";
import { SubmitButton, useAction } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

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
      inputClassName="h-14 text-center font-mono text-2xl tracking-[0.5em] md:text-2xl"
    />
  );
}

/** Where one is in the two steps, and what this one asks. */
function StepHeading({ step, title, hint, locale }: { step: 1 | 2; title: string; hint: string; locale: Locale }) {
  return (
    <div className="mb-8">
      <div className="mb-6 flex gap-1.5" aria-hidden>
        <span className="bg-primary h-1 flex-1 rounded-full" />
        <span className={cn("h-1 flex-1 rounded-full transition-colors", step === 2 ? "bg-primary" : "bg-border")} />
      </div>
      <p className="text-muted-foreground text-sm">{translator(locale)("auth.step").replace("{n}", String(step))}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="text-muted-foreground mt-2 text-sm">{hint}</p>
    </div>
  );
}

/** A password that can be looked at before it is sent. */
function PasswordField({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <TextField
        label={t("auth.password")}
        name="password"
        type={shown ? "text" : "password"}
        required
        autoComplete="current-password"
        maxLength={200}
        inputClassName="h-12 pr-24"
      />
      <Button type="button" variant="ghost" size="sm" className="text-muted-foreground absolute right-2 bottom-2" onClick={() => setShown(!shown)}>
        {t(shown ? "auth.hide" : "auth.show")}
      </Button>
    </div>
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
  const [email, setEmail] = useState("");

  async function tell(step: typeof signIn, form: FormData): Promise<ActionResult> {
    setRefused("");
    const result = await step(form);
    // Nothing comes back when the code was right: the server has moved on to the next page.
    if (result && !result.ok) setRefused(result.message);
    else if (result?.ok) {
      setEmail(String(form.get("email") ?? ""));
      setCoding(true);
    }
    return result;
  }
  const password = useQuiet((form) => tell(signIn, form));
  const code = useQuiet((form) => tell(confirmCode, form));

  const problem = refused ? (
    <p role="alert" className="border-destructive/30 bg-destructive/5 text-destructive rounded-md border px-3 py-2.5 text-sm">
      {refused}
    </p>
  ) : null;

  if (!coding) {
    return (
      <>
        <StepHeading step={1} title={t("auth.title")} hint={t("auth.subtitle")} locale={locale} />
        <form key="password" onSubmit={password.onSubmit} className="grid gap-5">
          <TextField
            label={t("auth.email")}
            name="email"
            type="email"
            required
            autoFocus
            autoComplete="username"
            maxLength={254}
            defaultValue={email}
            inputClassName="h-12"
          />
          <PasswordField locale={locale} />
          {problem}
          <SubmitButton pending={password.pending} label={t("auth.continue")} size="lg" />
        </form>
        <p className="text-muted-foreground mt-8 text-sm text-pretty">{t("auth.help")}</p>
      </>
    );
  }
  return (
    <>
      <StepHeading step={2} title={t("auth.codeTitle")} hint={t("auth.codeSubtitle")} locale={locale} />
      <form key="code" onSubmit={code.onSubmit} className="grid gap-5">
        <input type="hidden" name="next" value={next} />
        <CodeField label={t("auth.code")} autoFocus />
        {problem}
        <SubmitButton pending={code.pending} label={t("auth.submit")} size="lg" />
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <p className="text-muted-foreground min-w-0 truncate text-sm">{t("auth.codeFor").replace("{email}", email)}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-mx-2.5"
          onClick={() => {
            setCoding(false);
            setRefused("");
          }}
        >
          <ArrowLeft aria-hidden />
          {t("auth.startOver")}
        </Button>
      </div>
    </>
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
    <form onSubmit={onSubmit} className="grid gap-8">
      <p className="text-muted-foreground -mt-4 text-sm">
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
        <img src={enrolment.totp_qr} alt={t("activate.qr")} className="size-48 justify-self-center rounded-xl border bg-white p-3" />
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
      <SubmitButton pending={pending} label={t("activate.submit")} size="lg" />
    </form>
  );
}
