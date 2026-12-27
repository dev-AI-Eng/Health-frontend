import { unstable_rethrow } from "next/navigation";

import { type NavGroup, type NavItem, Shell } from "@/components/shell";
import { getSummary } from "@/lib/api";
import { signOut } from "@/lib/auth-actions";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { isAdmin, requireSession, type Session } from "@/lib/session";
import { currentTheme } from "@/lib/theme";
import { longDate } from "@/lib/when";

/** Everything behind the sign-in, inside the shell. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [locale, theme] = await Promise.all([currentLocale(), currentTheme()]);
  const t = translator(locale);

  let session: Session;
  try {
    session = await requireSession();
  } catch (error) {
    unstable_rethrow(error);
    // The API does not answer. The page says so itself, in its own words.
    return <main className="mx-auto w-full max-w-7xl p-6">{children}</main>;
  }

  // The badge and the simulator's link are decoration on every page but their own, so neither
  // may break one: the pages report a failure properly.
  const summary = await getSummary(session.clinic.id).catch(() => null);
  const pending = summary?.open_cases ?? 0;
  const synthetic = summary?.real_patient_data_allowed === false;

  const day: NavItem[] = [
    { href: "/overview", label: t("nav.overview"), icon: "overview" },
    { href: "/appointments", label: t("nav.appointments"), icon: "appointments" },
    { href: "/conflicts", label: t("nav.conflicts"), icon: "conflicts" },
    { href: "/escalations", label: t("nav.pending"), icon: "pending" },
    { href: "/follow-up", label: t("nav.followUp"), icon: "followUp" },
    { href: "/patients", label: t("nav.patients"), icon: "patients" },
    { href: "/doctors", label: t("nav.doctors"), icon: "doctors" },
    ...(session.user.doctor_id ? [{ href: "/approvals", label: t("surgical.mine"), icon: "approvals" as const }] : []),
    ...(synthetic ? [{ href: "/conversation", label: t("nav.conversation"), icon: "conversation" as const }] : []),
  ];
  const nav: NavGroup[] = [{ items: day }];
  // A hidden link is not a permission check: each page and the API refuse on their own account.
  if (isAdmin(session)) {
    nav.push({
      heading: t("role.clinic_admin"),
      items: [
        { href: "/reports", label: t("nav.reports"), icon: "reports" },
        { href: "/import", label: t("nav.import"), icon: "import" },
        { href: "/handsets", label: t("nav.handsets"), icon: "handsets" },
        { href: "/exports", label: t("nav.exports"), icon: "exports" },
        { href: "/audit", label: t("nav.audit"), icon: "audit" },
        { href: "/users", label: t("nav.users"), icon: "users" },
        { href: "/settings", label: t("nav.settings"), icon: "settings" },
        { href: "/setup", label: t("nav.setup"), icon: "setup" },
      ],
    });
    nav.push({
      heading: t("nav.modules"),
      items: [
        { href: "/surgical", label: t("nav.surgical"), icon: "surgical" },
        { href: "/wellness", label: t("nav.wellness"), icon: "wellness" },
        { href: "/telemedicine", label: t("nav.telemedicine"), icon: "telemedicine" },
        { href: "/documents", label: t("nav.documents"), icon: "documents" },
        { href: "/protocols", label: t("nav.protocols"), icon: "protocols" },
      ],
    });
  }

  return (
    <Shell
      locale={locale}
      theme={theme}
      user={{ name: session.user.full_name, role: t(`role.${session.user.role}`) }}
      clinicName={session.clinic.name}
      pendingCount={pending}
      nav={nav}
      labels={{ clinic: t("shell.clinic"), signOut: t("auth.signOut"), menu: t("nav.menu"), today: longDate(locale) }}
      signOut={signOut}
    >
      {children}
    </Shell>
  );
}
