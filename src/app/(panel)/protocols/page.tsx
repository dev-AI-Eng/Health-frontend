import { AreaField, CheckField, TextField } from "@/components/fields";
import { PageForm } from "@/components/forms";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { saveProtocol } from "@/lib/actions-admin";
import { type ProtocolTopic, listProtocols } from "@/lib/api-panel";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";

/** Rendered per request: an administrator may have just changed a protocol. */
export const dynamic = "force-dynamic";

/** The topics a clinic may configure. One today; the API rejects any other. */
const TOPICS: ProtocolTopic[] = ["confirmation"];

export default async function ProtocolsPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("protocols", async (clinic, session) =>
    isAdmin(session) ? await listProtocols(clinic.id) : null,
  );
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("protocols.title")} locale={locale} />;
  const byTopic = new Map(result.data.map((protocol) => [protocol.topic, protocol]));

  return (
    <div className="max-w-2xl">
      <PageHeading title={t("protocols.title")} subtitle={t("protocols.subtitle")} />

      <div className="grid gap-6">
        {TOPICS.map((topic) => {
          const current = byTopic.get(topic) ?? null;
          return (
            <Card key={topic}>
              <CardHeader>
                <CardTitle className="text-base">{t(`protocols.topic.${topic}`)}</CardTitle>
                <CardDescription>{t(`protocols.topicHint.${topic}`)}</CardDescription>
              </CardHeader>
              <CardContent>
                {current === null ? (
                  <p className="text-muted-foreground mb-4 text-sm">{t("protocols.none")}</p>
                ) : null}
                <PageForm action={saveProtocol} submit={t("protocols.save")}>
                  <input type="hidden" name="topic" value={topic} />
                  <TextField
                    label={t("protocols.titleField")}
                    name="title"
                    required
                    maxLength={120}
                    defaultValue={current?.title ?? t(`protocols.topic.${topic}`)}
                  />
                  <AreaField
                    label={t("protocols.content")}
                    hint={t("protocols.contentHint")}
                    name="content"
                    required
                    maxLength={200}
                    rows={3}
                    defaultValue={current?.content ?? ""}
                  />
                  <CheckField
                    label={t("protocols.active")}
                    hint={t("protocols.activeHint")}
                    name="active"
                    defaultChecked={current?.active ?? true}
                  />
                </PageForm>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
