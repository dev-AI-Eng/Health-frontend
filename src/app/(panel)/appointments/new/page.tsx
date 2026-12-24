import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";

import { OverrideField } from "@/components/appointment-actions";
import { BookingForm } from "@/components/booking";
import { ApiFailure, Empty, PageHeading } from "@/components/page";
import { Card, CardContent } from "@/components/ui/card";
import { book } from "@/lib/actions";
import { listAppointmentTypes, listDoctors, listLocations } from "@/lib/api";
import { getPatient } from "@/lib/api-import";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: the choices are the clinic's live doctors and sites. */
export const dynamic = "force-dynamic";

/** Who the appointment is for, by searching, and when and with whom. */
export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<{ patient?: string }> }) {
  const [locale, query] = await Promise.all([currentLocale(), searchParams]);
  const t = translator(locale);

  const result = await load("appointments/new", async (clinic) => {
    const [patient, doctors, locations, types] = await Promise.all([
      query.patient ? getPatient(clinic.id, query.patient) : null,
      listDoctors(clinic.id, { limit: 200 }),
      listLocations(clinic.id),
      listAppointmentTypes(clinic.id),
    ]);
    return { patient, doctors, locations, types };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { patient, doctors, locations, types } = result.data;
  const missing = locations.length === 0 ? t("book.noSites") : types.length === 0 ? t("book.noTypes") : null;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/appointments" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-3.5" />
        {t("appointments.title")}
      </Link>
      <PageHeading title={t("book.title")} subtitle={t("book.subtitle")} />

      {missing ? (
        <Card className="py-0">
          <Empty>{missing}</Empty>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent>
              <BookingForm
                action={book}
                initialPatient={patient}
                locale={locale}
                // Only doctors who still take appointments.
                doctors={doctors.items
                  .filter((doctor) => doctor.active)
                  .map((doctor) => ({ value: doctor.id, label: `${doctor.full_name} · ${doctor.specialty}` }))}
                locations={locations.map((place) => ({ value: place.id, label: place.name }))}
                types={types.map((type) => ({ value: type.id, label: type.name, minutes: type.duration_minutes }))}
              >
                <OverrideField locale={locale} />
              </BookingForm>
            </CardContent>
          </Card>
          <p className="text-muted-foreground mt-4 flex items-center gap-1.5 text-sm">
            <Clock className="size-3.5" />
            {t("book.timezoneNote")}
          </p>
        </>
      )}
    </div>
  );
}
