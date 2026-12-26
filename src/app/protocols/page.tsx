import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { ProtocolForm } from "@/components/protocol-form";
import { listProtocols } from "@/lib/api";
import { translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { saveProtocol } from "@/lib/actions";

/** Rendered per request: an administrator may change these at any time. */
export const dynamic = "force-dynamic";

// The knowledge base has one topic today (the confirmation note). The page loops,
// so another topic is a line here and a copy key, not a new screen.
const TOPICS = ["confirmation"] as const;

export default async function ProtocolsPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("protocols.title")} locale={locale} />;
  }

  const result = await load("protocols", (clinic) => listProtocols(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const byTopic = new Map(result.data.map((protocol) => [protocol.topic, protocol]));

  return (
    <>
      <PageHeading title={t("protocols.title")} subtitle={t("protocols.subtitle")} />
      <div className="grid gap-6">
        {TOPICS.map((topic) => (
          <ProtocolForm
            key={topic}
            topic={topic}
            existing={byTopic.get(topic) ?? null}
            action={saveProtocol}
            labels={{
              topicLabel: t(`protocols.topic.${topic}` as CopyKey),
              topicHint: t(`protocols.topicHint.${topic}` as CopyKey),
              titleField: t("protocols.titleField"),
              content: t("protocols.content"),
              contentHint: t("protocols.contentHint"),
              active: t("protocols.active"),
              activeHint: t("protocols.activeHint"),
              none: t("protocols.none"),
              save: t("protocols.save"),
              saving: t("protocols.saving"),
            }}
          />
        ))}
      </div>
    </>
  );
}
