import { Activate } from "@/components/sign-in";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { completeActivation, openActivation } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: the content policy's nonce changes with each. */
export const dynamic = "force-dynamic";

export default async function ActivatePage() {
  const locale = await currentLocale();
  return (
    <div className="mx-auto max-w-lg px-5 py-10">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl">{translator(locale)("activate.title")}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Activate locale={locale} open={openActivation} complete={completeActivation} />
        </CardContent>
      </Card>
    </div>
  );
}
