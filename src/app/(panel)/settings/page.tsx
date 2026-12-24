import { CheckField, TextField } from "@/components/fields";
import { PageForm } from "@/components/forms";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { Card, CardContent } from "@/components/ui/card";
import { saveClinic } from "@/lib/actions-admin";
import { getSettings } from "@/lib/api-panel";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";

/** Rendered per request: another administrator may have just changed it. */
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("settings", async (clinic, session) => (isAdmin(session) ? await getSettings(clinic.id) : null));
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("settings.title")} locale={locale} />;
  const settings = result.data;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeading title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <Card>
        <CardContent>
          <PageForm action={saveClinic} submit={t("settings.save")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t("settings.phone")} hint={t("settings.phoneHint")} name="phone" type="tel" required maxLength={40} defaultValue={settings.phone ?? ""} />
              <TextField label={t("settings.arrive")} hint={t("settings.arriveHint")} name="arrive_minutes_early" type="number" required min={0} max={120} defaultValue={settings.arrive_minutes_early} />
            </div>
            <fieldset className="grid gap-3 border-t pt-4">
              <legend className="sr-only">{t("settings.addresses")}</legend>
              <p aria-hidden className="text-sm font-semibold">
                {t("settings.addresses")} <span className="text-muted-foreground font-normal">{t("settings.addressesHint")}</span>
              </p>
              {settings.locations.map((place) => (
                <TextField key={place.id} label={place.name} name={`address.${place.id}`} maxLength={300} defaultValue={place.address} />
              ))}
            </fieldset>
            <div className="grid gap-4 border-t pt-4">
              <CheckField label={t("settings.sms")} hint={t("settings.smsHint")} name="sms_enabled" defaultChecked={settings.sms_enabled} />
              {settings.export_second_approver ? (
                <p className="text-muted-foreground text-sm">
                  <input type="hidden" name="export_second_approver" value="on" />
                  {t("settings.approverOn")}
                </p>
              ) : (
                <CheckField
                  label={t("settings.approver")}
                  hint={`${t("settings.approverHint").replace("{n}", String(settings.active_admins))} ${t("settings.approverStays")}`}
                  name="export_second_approver"
                />
              )}
            </div>
          </PageForm>
        </CardContent>
      </Card>
    </div>
  );
}
