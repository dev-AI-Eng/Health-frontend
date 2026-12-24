import { ApiFailure, MaskNotice, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientSearch, PatientTable } from "@/components/patients";
import { listPatients } from "@/lib/api";
import { intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";

/** Rendered per request: a build-time snapshot would show a stale clinic. */
export const dynamic = "force-dynamic";

const SIZE = 50;

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [locale, role, query] = await Promise.all([currentLocale(), currentRole(), searchParams]);
  const number = pageOf(query.page);
  const t = translator(locale);
  const result = await load("patients", (clinic) => listPatients(clinic.id, { limit: SIZE, offset: (number - 1) * SIZE }));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const page = result.data;
  const nf = new Intl.NumberFormat(intlLocale(locale));

  return (
    <>
      <PageHeading
        title={t("patients.title")}
        subtitle={`${nf.format(page.total)} ${t("appointments.total")} · ${t("appointments.showing")} ${page.items.length}`}
      />
      <MaskNotice masked={page.items[0]?.identifiers_masked ?? role !== "admin"} locale={locale} />
      <PatientSearch locale={locale}>
        <PatientTable patients={page.items} locale={locale} />
        <Pager page={number} size={SIZE} total={page.total} path="/patients" query={{}} locale={locale} />
      </PatientSearch>
    </>
  );
}
