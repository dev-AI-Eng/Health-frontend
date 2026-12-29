"use client";

/**
 * "Enviar mensaje" on an appointment: the client's points 24 and 25.
 *
 * The dialog shows who the patient is, which message goes for which appointment, and every
 * reason it may not; confirm is the only way it is sent, and the API checks everything again
 * then. Nothing here writes the text: it is the approved template the gate passed.
 */

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, Loader2, Send } from "lucide-react";

import { report } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { messagePreview, sendMessage } from "@/lib/actions";
import type { PatientDetail } from "@/lib/api-import";
import type { MessagePreview } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { type CopyKey, type Locale, translator } from "@/lib/i18n";
import { stamp } from "@/lib/when";

/** Statuses an appointment can still be acted on in. */
const AHEAD = new Set(["hold", "scheduled", "confirmed", "checked_in"]);

/** Who the patient is, before anything is sent to them (point 24). */
export function PatientSummary({ patient, locale }: { patient: PatientDetail; locale: Locale }) {
  const t = translator(locale);
  const when = stamp(locale);
  const consent = patient.consents.find((one) => one.active && one.purpose === "appointment_messaging");
  const upcoming = patient.appointments.filter(
    (one) => AHEAD.has(one.status) && new Date(one.start) > new Date(),
  );
  return (
    <div className="grid gap-3 rounded-lg border p-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">{t("send.name")}</dt>
        <dd className="font-medium">
          {patient.given_names} {patient.family_names}
        </dd>
        <dt className="text-muted-foreground">{t("send.document")}</dt>
        <dd className="font-mono text-xs">
          {patient.document_type} {patient.document_number_masked ?? "—"}
        </dd>
        <dt className="text-muted-foreground">{t("send.phone")}</dt>
        <dd className="font-mono text-xs">{patient.phone_masked ?? t("send.noPhone")}</dd>
        <dt className="text-muted-foreground">{t("send.eps")}</dt>
        <dd>{patient.eps || "—"}</dd>
        <dt className="text-muted-foreground">{t("send.consent")}</dt>
        <dd className={consent ? "text-teal-700 dark:text-teal-300" : "text-destructive"}>
          {consent ? `${t("send.consentYes")} · ${word(t, "channel", consent.channel)}` : t("send.consentNo")}
        </dd>
      </dl>
      <div>
        <p className="text-muted-foreground mb-1 text-xs font-medium">{t("send.upcoming")}</p>
        {upcoming.length === 0 ? (
          <p className="text-muted-foreground text-xs">{t("send.noUpcoming")}</p>
        ) : (
          <ul className="grid gap-0.5 text-xs">
            {upcoming.map((one) => (
              <li key={one.id}>
                {when.format(new Date(one.start))} · {one.doctor_name} · {t(`status.${one.status}` as CopyKey)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function SendMessage({
  appointmentId,
  patientId,
  label,
  locale,
}: {
  appointmentId: string;
  patientId: string;
  /** Which appointment, in words: the date and the doctor. */
  label: string;
  locale: Locale;
}) {
  const t = translator(locale);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<{ preview: MessagePreview; patient: PatientDetail } | null>(null);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();

  function show() {
    setOpen(true);
    setLoaded(null);
    setProblem("");
    start(async () => {
      const answer = await messagePreview(appointmentId, patientId);
      if (answer.ok) setLoaded(answer);
      else setProblem(answer.message);
    });
  }

  function confirm() {
    start(async () => {
      const result = await sendMessage(appointmentId);
      report(result);
      if (result.ok) {
        setOpen(false);
        router.refresh();
      } else {
        // The checks run again on send: show the newest answer, not the old preview.
        const again = await messagePreview(appointmentId, patientId);
        if (again.ok) setLoaded(again);
      }
    });
  }

  const refusals = loaded?.preview.refusals ?? [];
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={show}>
        <Send className="size-3.5" aria-hidden />
        {t("send.button")}
      </Button>
      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("send.title")}</DialogTitle>
            <DialogDescription>
              {t("send.for")} {label}
            </DialogDescription>
          </DialogHeader>
          {problem ? (
            <p role="alert" className="text-destructive text-sm">
              {problem}
            </p>
          ) : !loaded ? (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("send.loading")}
            </p>
          ) : (
            <div className="grid gap-4">
              <PatientSummary patient={loaded.patient} locale={locale} />
              <div>
                <p className="text-muted-foreground mb-1 text-xs font-medium">
                  {t(`send.kind.${loaded.preview.kind}` as CopyKey)}
                </p>
                {loaded.preview.text ? (
                  <div className="bg-accent/40 rounded-xl rounded-tl-sm border px-3 py-2 text-sm whitespace-pre-line">
                    {loaded.preview.text}
                  </div>
                ) : null}
              </div>
              {refusals.length > 0 ? (
                <div role="alert" className="border-destructive/40 bg-destructive/5 rounded-lg border p-3 text-sm">
                  <p className="mb-1 flex items-center gap-2 font-medium">
                    <AlertTriangle className="text-destructive size-4" aria-hidden />
                    {t("send.refused")}
                  </p>
                  <ul className="ml-6 list-disc">
                    {refusals.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">{t("send.confirmHint")}</p>
              )}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
              {t("common.keep")}
            </Button>
            <Button type="button" disabled={pending || !loaded || refusals.length > 0} onClick={confirm}>
              {pending && loaded ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
              {t("send.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
