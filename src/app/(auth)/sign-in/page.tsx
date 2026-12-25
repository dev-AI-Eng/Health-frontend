import { Clock } from "lucide-react";

import { SignIn } from "@/components/sign-in";
import { confirmCode, signIn } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { nextPath } from "@/lib/next-path";

/** Rendered per request: the content policy's nonce and the language change with each. */
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; idle?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  return (
    <>
      {query.idle ? (
        <p role="status" className="status-held mb-8 flex items-start gap-2 rounded-md px-3 py-2.5 text-sm ring-1 ring-inset">
          <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {translator(locale)("auth.idle")}
        </p>
      ) : null}
      <SignIn locale={locale} next={nextPath(query.next)} signIn={signIn} confirmCode={confirmCode} />
    </>
  );
}
