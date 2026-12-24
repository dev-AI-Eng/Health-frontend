import { TextField } from "@/components/fields";
import { PageForm } from "@/components/forms";
import { PageHeading } from "@/components/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { changePassword } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { requireSession } from "@/lib/session";

/** Rendered per request: it is about whoever is signed in. */
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const [locale, { user }] = await Promise.all([currentLocale(), requireSession()]);
  const t = translator(locale);
  const fresh = { type: "password", required: true, minLength: 12, maxLength: 128, autoComplete: "new-password" };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeading title={t("account.title")} subtitle={`${user.full_name} · ${user.email} · ${t(`role.${user.role}`)}`} />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("account.password")}</CardTitle>
          <CardDescription>{t("account.passwordHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <PageForm action={changePassword} submit={t("account.password")} reset>
            <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
            <TextField label={t("account.current")} name="current" type="password" required autoComplete="current-password" maxLength={200} />
            <TextField label={t("auth.code")} name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" />
            <TextField label={t("password.new")} hint={t("password.hint")} name="password" {...fresh} />
            <TextField label={t("password.repeat")} name="repeat" {...fresh} />
          </PageForm>
        </CardContent>
      </Card>
    </div>
  );
}
