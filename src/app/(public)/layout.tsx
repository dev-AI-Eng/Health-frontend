import Link from "next/link";

import { Logo } from "@/components/brand";
import { LocaleToggle } from "@/components/shell";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** The pages anybody may open: no menu, no clinic, nothing about anybody. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const locale = await currentLocale();
  const t = translator(locale);
  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-brand text-white [&_button]:hover:bg-white/10 [&_button]:hover:text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="rounded-md">
            <Logo />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/contacto"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white"
            >
              {t("nav.contact")}
            </Link>
            <LocaleToggle locale={locale} />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <p className="text-muted-foreground mx-auto max-w-6xl px-5 py-6 text-xs">
          SOTA.COM · Establecimiento de comercio de Jimy Luis Antonio Mora Russy · NIT 15244605-8 · Medellín, Colombia
        </p>
      </footer>
    </div>
  );
}
