import { Info } from "lucide-react";

import { ConversationSimulator } from "@/components/conversation";
import { ApiFailure, PageHeading } from "@/components/page";
import { simulateClinicMessage, simulateTurn } from "@/lib/actions";
import { listAppointments } from "@/lib/api";
import { type CopyKey, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayPart, dayTime } from "@/lib/when";

/** Rendered per request: each turn reads live appointment state. */
export const dynamic = "force-dynamic";

/**
 * M3's conversation prototype (Rev3: "full conversation flow demo").
 *
 * Rev3 says the pipeline is "validated on a lightweight chatbot testing
 * platform". This is that, built here rather than on a third party: no signup,
 * and — the deciding reason — no conversation data leaving the machine, which
 * a hosted bot tester would require while rule 7 forbids it.
 *
 * The screen deliberately shows more than a chat window would. A reply alone
 * proves the pipeline emits Spanish; M3's exit criteria are about the gate, so
 * the drafts, the findings and the verified facts are on screen too.
 */
export default async function ConversationPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  // ponytail: the next 200 appointments; a search by patient when a clinic's list outgrows it.
  const result = await load("conversation", (clinic) =>
    listAppointments(clinic.id, { date_from: dayPart(new Date()), limit: 200 }),
  );

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }

  const when = dayTime(locale);

  return (
    <>
      <PageHeading title={t("chat.title")} subtitle={t("chat.subtitle")} />

      <ConversationSimulator
        action={simulateTurn}
        clinicAction={simulateClinicMessage}
        locale={locale}
        candidates={result.data.items
          .filter((one) => ["scheduled", "confirmed"].includes(one.status) && new Date(one.start) > new Date())
          .map((one) => ({
            id: one.id,
            patientId: one.patient_id,
            label: `${one.patient_name} · ${when.format(new Date(one.start))} · ${one.doctor_name} · ${t(`status.${one.status}` as CopyKey)}`,
          }))}
        // The words a patient would send at each step of the reschedule, so the
        // whole flow can be walked with buttons: the first group, other dates,
        // the second group, cancelling, choosing, confirming.
        flow={[
          { message: "Quiero otra fecha", label: t("chat.flow.ask") },
          { message: "6", label: t("chat.flow.other") },
          { message: "7", label: t("chat.flow.cancel") },
          { message: "2", label: t("chat.flow.pickNumber") },
          { message: "la segunda", label: t("chat.flow.pickWords") },
          { message: "Sí, confirmo", label: t("chat.flow.confirm") },
        ]}
        labels={{
          who: t("chat.who"),
          whoHint: t("chat.whoHint"),
          typeNumber: t("chat.typeNumber"),
          phonePlaceholder: t("patients.search.phonePh"),
          options: t("chat.options"),
          appointment: t("chat.appointment"),
          phone: t("chat.phone"),
          phoneHint: t("chat.phoneHint"),
          message: t("chat.message"),
          messagePlaceholder: t("chat.messagePlaceholder"),
          messageHint: t("chat.messageHint"),
          send: t("chat.send"),
          sendClinic: t("chat.sendClinic"),
          sendClinicHint: t("chat.sendClinicHint"),
          sending: t("chat.sending"),
          patient: t("chat.patient"),
          intent: t("chat.intent"),
          stop: t("chat.stop"),
          attempts: t("chat.attempts"),
          drafts: t("chat.drafts"),
          draftsHint: t("chat.draftsHint"),
          approved: t("chat.approved"),
          refused: t("chat.refused"),
          templated: t("chat.templated"),
          generated: t("chat.generated"),
          facts: t("chat.facts"),
          factsHint: t("chat.factsHint"),
          noFacts: t("chat.noFacts"),
          escalated: t("chat.escalated"),
          nothingSent: t("chat.nothingSent"),
          examples: t("chat.examples"),
          flowTitle: t("chat.flowTitle"),
          flowHint: t("chat.flowHint"),
          noPatient: t("chat.noPatient"),
          resolved: t("chat.resolved"),
        }}
      />

      <p className="text-muted-foreground mt-6 flex items-start gap-2 text-sm">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        {t("chat.subtitle")}
      </p>
    </>
  );
}
