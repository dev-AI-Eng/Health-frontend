import { Users } from "lucide-react";

import { ApiFailure, Empty, MaskNotice, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientSearch, PatientTable } from "@/components/patients";
import { Card } from "@/components/ui/card";
import { listPatients } from "@/lib/api";
import { intlLocale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: a build-time snapshot would show a stale clinic. */
export const dynamic = "force-dynamic";

const SIZE = 50;

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const page = pageOf(query.page);
  const result = await load("patients", (clinic) => listPatients(clinic.id, { limit: SIZE, offset: (page - 1) * SIZE }));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { items, total } = result.data;

  return (
    <>
      <PageHeading
        title={t("patients.title")}
        subtitle={`${new Intl.NumberFormat(intlLocale(locale)).format(total)} ${t("appointments.total")}`}
      />
      <MaskNotice locale={locale} />
      {total === 0 ? (
        <Card className="py-0">
          <Empty icon={<Users className="size-5" />}>{t("patients.empty")}</Empty>
        </Card>
      ) : (
        <PatientSearch locale={locale}>
          <PatientTable patients={items} locale={locale} />
          <Pager page={page} size={SIZE} total={total} path="/patients" query={{}} locale={locale} />
        </PatientSearch>
      )}
    </>
  );
}
