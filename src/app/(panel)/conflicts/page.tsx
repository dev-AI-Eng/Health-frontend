import { CalendarCheck } from "lucide-react";

import { AppointmentActions } from "@/components/appointment-actions";
import { ApiFailure, Empty, PageHeading } from "@/components/page";
import { pageOf, Pager } from "@/components/pager";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listDoctors, listLocations } from "@/lib/api";
import { listConflicts } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { dayTime } from "@/lib/when";

/** Rendered per request: worked out from the agenda as it is now, never stored. */
export const dynamic = "force-dynamic";

const SIZE = 50;

export default async function ConflictsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);
  const page = pageOf(query.page);
  const result = await load("conflicts", async (clinic) => {
    const [conflicts, doctors, locations] = await Promise.all([
      listConflicts(clinic.id, { limit: SIZE, offset: (page - 1) * SIZE }),
      listDoctors(clinic.id, { limit: 200 }),
      listLocations(clinic.id),
    ]);
    return { conflicts, doctors: doctors.items, locations };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { conflicts, doctors, locations } = result.data;
  const when = dayTime(locale);

  return (
    <>
      <PageHeading title={t("conflicts.title")} subtitle={t("conflicts.subtitle")} />
      {conflicts.items.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<CalendarCheck className="size-5" />}>{t("conflicts.none")}</Empty>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {conflicts.items.map(({ kind, detail_es, appointment, other }) => (
            <li key={`${kind}-${appointment.id}`}>
              <Card>
                <CardContent className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-72 text-sm">
                    <Badge variant="secondary" className="status-held ring-1 ring-inset">
                      {word(t, "conflicts", kind)}
                    </Badge>
                    <p className="mt-2 font-medium">{detail_es}</p>
                    <p className="text-muted-foreground mt-1">
                      {appointment.patient_name} · {when.format(new Date(appointment.start))} · {appointment.doctor_name} ·{" "}
                      {appointment.location_name}
                    </p>
                    {other ? (
                      <p className="text-muted-foreground mt-1">
                        {t("conflicts.other")}: {when.format(new Date(other.start))} · {other.doctor_name} · {other.location_name}
                      </p>
                    ) : null}
                  </div>
                  <AppointmentActions appointment={appointment} doctors={doctors} locations={locations} locale={locale} />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} size={SIZE} total={conflicts.total} path="/conflicts" query={{}} locale={locale} />
    </>
  );
}
