import { AdminOnly } from "@/components/page";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { isAdmin, requireSession } from "@/lib/session";

/** For the administration. The API refuses staff too: this says why instead of an error. */
export default async function AdministrationLayout({ children }: { children: React.ReactNode }) {
  const [locale, session] = await Promise.all([currentLocale(), requireSession()]);
  return isAdmin(session) ? children : <AdminOnly title={translator(locale)("nav.reports")} locale={locale} />;
}
