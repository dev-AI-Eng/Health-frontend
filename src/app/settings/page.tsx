import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { SettingsForm } from "@/components/settings-form";
import { getSettings } from "@/lib/api";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { saveSettings } from "@/lib/actions";

/** Rendered per request: an administrator may change these at any time. */
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("settings.title")} locale={locale} />;
  }

  const result = await load("settings", (clinic) => getSettings(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }

  return (
    <>
      <PageHeading title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <SettingsForm
        settings={result.data}
        action={saveSettings}
        labels={{
          phone: t("settings.phone"),
          phoneHint: t("settings.phoneHint"),
          arrive: t("settings.arrive"),
          arriveHint: t("settings.arriveHint"),
          sms: t("settings.sms"),
          smsHint: t("settings.smsHint"),
          secondApprover: t("settings.secondApprover"),
          secondApproverHint: t("settings.secondApproverHint"),
          secondApproverLocked: t("settings.secondApproverLocked"),
          needsTwoAdmins: t("settings.needsTwoAdmins"),
          locations: t("settings.locations"),
          address: t("settings.address"),
          noLocations: t("settings.noLocations"),
          save: t("settings.save"),
          saving: t("settings.saving"),
        }}
      />
    </>
  );
}
