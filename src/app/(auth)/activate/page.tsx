import { Activate } from "@/components/sign-in";
import { completeActivation, openActivation } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: the content policy's nonce changes with each. */
export const dynamic = "force-dynamic";

export default async function ActivatePage() {
  const locale = await currentLocale();
  return (
    <>
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">{translator(locale)("activate.title")}</h1>
      <Activate locale={locale} open={openActivation} complete={completeActivation} />
    </>
  );
}
