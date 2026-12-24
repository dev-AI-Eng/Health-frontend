import { SignIn } from "@/components/sign-in";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmCode, signIn } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { nextPath } from "@/lib/next-path";

/** Rendered per request: the content policy's nonce and the language change with each. */
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; idle?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      {query.idle ? (
        <p role="status" className="status-held mb-4 rounded-md px-3 py-2 text-sm ring-1 ring-inset">
          {t("auth.idle")}
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl">{t("auth.title")}</h1>
          </CardTitle>
          <CardDescription>{t("auth.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SignIn locale={locale} next={nextPath(query.next)} signIn={signIn} confirmCode={confirmCode} />
        </CardContent>
      </Card>
      <p className="text-muted-foreground mt-4 text-sm">{t("auth.help")}</p>
    </div>
  );
}
