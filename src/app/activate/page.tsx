import { KeyRound } from "lucide-react";

import { ActivatePanel } from "@/components/activate-panel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { completeActivation, openActivation } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/**
 * The page an invited person lands on from their activation link. It is public:
 * the person has no account yet, and the token that proves the link is in the
 * URL fragment, read in the browser and never sent to a server by itself.
 */
export const dynamic = "force-dynamic";

export default async function ActivatePage() {
  const t = translator(await currentLocale());

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader>
          <div className="bg-accent text-accent-foreground mb-2 grid size-10 place-items-center rounded-lg">
            <KeyRound className="size-5" />
          </div>
          <CardTitle>{t("activate.title")}</CardTitle>
          <CardDescription>{t("activate.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ActivatePanel
            open={openActivation}
            complete={completeActivation}
            labels={{
              loading: t("activate.loading"),
              invalidLink: t("activate.invalidLink"),
              scan: t("activate.scan"),
              secretHint: t("activate.secretHint"),
              set: t("activate.set"),
              password: t("activate.password"),
              code: t("activate.code"),
              codeHint: t("activate.codeHint"),
              submit: t("activate.submit"),
              submitting: t("activate.submitting"),
              done: t("activate.done"),
              goSignIn: t("activate.goSignIn"),
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
