import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AreaField, SelectField, TextField } from "@/components/fields";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { PatientForm } from "@/components/patients";
import { Card, CardContent } from "@/components/ui/card";
import { askSurgery } from "@/lib/actions-modules";
import { listDoctors } from "@/lib/api";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";

/** Rendered per request: the choices are the clinic's live doctors. */
export const dynamic = "force-dynamic";

export default async function RequestSurgeryPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("surgical/new", async (clinic, session) =>
    isAdmin(session) ? (await listDoctors(clinic.id, { limit: 200 })).items.filter((doctor) => doctor.active) : null,
  );
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("surgical.title")} locale={locale} />;
  const doctors = result.data;

  return (
    <div className="max-w-3xl">
      <Link href="/surgical" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-3.5" aria-hidden />
        {t("surgical.back")}
      </Link>
      <PageHeading title={t("surgical.requestTitle")} subtitle={t("surgical.requestHint")} />
      <Card>
        <CardContent>
          <PatientForm action={askSurgery} submit={t("surgical.request")} locale={locale}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={t("surgical.colSurgeon")}
                name="surgeon_id"
                required
                defaultValue=""
                options={[
                  { value: "", label: t("surgical.pickSurgeon") },
                  ...doctors.map((doctor) => ({ value: doctor.id, label: `${doctor.full_name} · ${doctor.specialty}` })),
                ]}
              />
              <TextField label={t("surgical.colSpecialty")} name="specialty" required maxLength={100} list="specialties" autoComplete="off" />
              <datalist id="specialties">
                {[...new Set(doctors.map((doctor) => doctor.specialty))].map((specialty) => (
                  <option key={specialty} value={specialty} />
                ))}
              </datalist>
            </div>
            <SelectField
              label={t("surgical.colPriority")}
              hint={t("surgical.priorityHint")}
              name="priority"
              options={["routine", "urgent", "emergency"].map((code) => ({ value: code, label: word(t, "surgical.priority", code) }))}
            />
            <AreaField label={t("surgical.supplies")} hint={t("surgical.suppliesHint")} name="supplies" rows={5} maxLength={5000} />
          </PatientForm>
        </CardContent>
      </Card>
    </div>
  );
}
