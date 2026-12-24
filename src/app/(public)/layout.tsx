import Link from "next/link";

import { LocaleToggle } from "@/components/shell";
import { currentLocale } from "@/lib/locale";

/** The pages anybody may open: no menu, no clinic, nothing about anybody. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const locale = await currentLocale();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          SOTA
        </Link>
        <LocaleToggle locale={locale} />
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
