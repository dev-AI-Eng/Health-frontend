import Link from "next/link";

import { AgendaArt, Logo } from "@/components/brand";
import { LocaleToggle } from "@/components/shell";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** The way in: the form on one side, what the panel is for on the other. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const locale = await currentLocale();
  const t = translator(locale);
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="bg-brand hidden flex-col justify-between gap-10 border-r border-white/10 p-10 text-white lg:flex xl:p-14">
        <Link href="/" className="w-fit rounded-md">
          <Logo />
        </Link>
        <div className="w-full max-w-xl">
          <AgendaArt
            columns={[t("auth.art.one"), t("auth.art.two"), t("auth.art.three")]}
            labels={{ confirmed: t("auth.art.confirmed"), waiting: t("auth.art.waiting"), free: t("auth.art.free") }}
          />
        </div>
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance">{t("auth.claim")}</p>
          <p className="mt-3 text-white/75">{t("auth.claimHint")}</p>
        </div>
      </aside>
      <div className="bg-card flex flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link href="/" className="rounded-md lg:invisible">
            <Logo />
          </Link>
          <LocaleToggle locale={locale} />
        </header>
        <main className="flex flex-1 flex-col justify-center px-5 pt-6 pb-20 sm:px-8">
          <div className="mx-auto w-full max-w-sm">{children}</div>
        </main>
      </div>
    </div>
  );
}
