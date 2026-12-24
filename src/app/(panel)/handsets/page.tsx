import Link from "next/link";
import { Info, PhoneCall, Users } from "lucide-react";

import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { PatientFilter } from "@/components/patients";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getPatient, listSharedHandsets } from "@/lib/api-import";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";

/** Rendered per request: bindings change as patients are imported. */
export const dynamic = "force-dynamic";

const SIZE = 25;

/**
 * Phones with more than one patient on them.
 *
 * A household handset, or a carer's. It matters because a reminder sent there
 * is read by whoever answers, so M4's dispatch gate has to consult this before
 * sending — and staff should know which numbers these are before then.
 *
 * Administrator-only, like the audit log: a row here names several patients
 * together, which is more than a single patient's own record discloses.
 */
export default async function HandsetsPage({ searchParams }: { searchParams: Promise<{ patient?: string; page?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const result = await load("handsets", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [all, patient] = await Promise.all([
      listSharedHandsets(clinic.id),
      query.patient ? getPatient(clinic.id, query.patient) : null,
    ]);
    return { all, patient };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("handsets.title")} locale={locale} />;
  const { all, patient } = result.data;
  const matching = patient ? all.filter((handset) => handset.members.some((member) => member.patient_id === patient.id)) : all;
  const page = pageOf(query.page);
  const handsets = matching.slice((page - 1) * SIZE, page * SIZE);

  return (
    <>
      <PageHeading title={t("handsets.title")} subtitle={t("handsets.subtitle")} />

      <PatientFilter locale={locale} path="/handsets" query={{}} patient={patient} />
      {handsets.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<PhoneCall className="size-5" />}>{t(patient ? "handsets.noneMatch" : "handsets.none")}</Empty>
        </Card>
      ) : (
        <div className="space-y-3">
          {handsets.map((handset) => (
            <Card key={handset.reference}>
              <CardContent>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge className="status-held ring-1 ring-inset">
                    <Users className="mr-1 size-3" />
                    {handset.patient_count} {t("handsets.patients")}
                  </Badge>
                  {/* Not the number: it is encrypted at rest and this route
                      never returns it. The reference only groups the rows. */}
                  <span className="text-muted-foreground font-mono text-xs">
                    {t("handsets.reference")} {handset.reference}
                  </span>
                </div>

                <ul className="divide-border divide-y">
                  {handset.members.map((member) => (
                    <li
                      key={member.patient_id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0"
                    >
                      <Link
                        href={`/patients/${member.patient_id}`}
                        className="hover:text-primary font-medium underline-offset-4 transition-colors hover:underline"
                      >
                        {member.patient_name}
                      </Link>
                      <Badge variant="secondary">{word(t, "relation", member.relationship_kind)}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Pager page={page} size={SIZE} total={matching.length} path="/handsets" query={{ patient: query.patient }} locale={locale} />
      <p className="text-muted-foreground mt-4 flex items-start gap-2 text-sm">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        {t("handsets.referenceHint")}
      </p>
    </>
  );
}
