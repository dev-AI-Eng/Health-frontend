import { DoctorList } from "@/components/doctors";
import { ApiFailure, PageHeading } from "@/components/page";
import { listDoctors } from "@/lib/api";
import { intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: a build-time snapshot would show a stale clinic. */
export const dynamic = "force-dynamic";

export default async function DoctorsPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("doctors", (clinic) => listDoctors(clinic.id, { limit: 100 }));

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const page = result.data;
  const nf = new Intl.NumberFormat(intlLocale(locale));

  return (
    <>
      <PageHeading
        title={t("doctors.title")}
        subtitle={`${nf.format(page.total)} ${t("appointments.total")}`}
      />

      <DoctorList doctors={page.items} locale={locale} />
    </>
  );
}
