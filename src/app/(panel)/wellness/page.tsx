import { HeartPulse } from "lucide-react";

import { TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { PatientForm } from "@/components/patients";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dropCheckin, planCheckin } from "@/lib/actions-modules";
import { type WellnessStatus, listCheckins } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { dayPart, stamp } from "@/lib/when";

/** Rendered per request: check-ins are sent and answered over time. */
export const dynamic = "force-dynamic";

const TONE: Record<WellnessStatus, string> = {
  scheduled: "status-scheduled",
  sent: "status-confirmed",
  replied: "status-completed",
  cancelled: "status-cancelled",
};

export default async function WellnessPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("wellness", async (clinic, session) =>
    isAdmin(session) ? await listCheckins(clinic.id) : null,
  );
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("wellness.title")} locale={locale} />;
  const rows = result.data;
  const at = stamp(locale);

  return (
    <div className="max-w-4xl">
      <PageHeading title={t("wellness.title")} subtitle={t("wellness.subtitle")} />

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-base">{t("wellness.new")}</CardTitle>
          <p className="text-muted-foreground text-sm">{t("wellness.newHint")}</p>
        </CardHeader>
        <CardContent>
          <PatientForm action={planCheckin} submit={t("wellness.schedule")} locale={locale}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t("book.date")} name="date" type="date" required min={dayPart(new Date())} />
              <TextField label={t("book.time")} name="time" type="time" required step={300} />
            </div>
          </PatientForm>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<HeartPulse className="size-5" />}>{t("wellness.none")}</Empty>
        </Card>
      ) : (
        <Card className="overflow-hidden py-0">
          <Table stack>
            <TableHeader>
              <TableRow>
                <TableHead>{t("wellness.colPatient")}</TableHead>
                <TableHead>{t("wellness.colStatus")}</TableHead>
                <TableHead>{t("wellness.colScheduled")}</TableHead>
                <TableHead>{t("wellness.colSent")}</TableHead>
                <TableHead>{t("wellness.colReplied")}</TableHead>
                <TableHead className="text-right">{t("modules.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((checkin) => (
                <TableRow key={checkin.id}>
                  <TableCell className="font-medium">{checkin.patient_name}</TableCell>
                  <TableCell label={t("wellness.colStatus")}>
                    <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[checkin.status]}`}>
                      {word(t, "wellness.status", checkin.status)}
                    </Badge>
                  </TableCell>
                  <TableCell label={t("wellness.colScheduled")} className="whitespace-nowrap">
                    {at.format(new Date(checkin.scheduled_for))}
                  </TableCell>
                  <TableCell label={t("wellness.colSent")} className="whitespace-nowrap">
                    {checkin.sent_at ? at.format(new Date(checkin.sent_at)) : "—"}
                  </TableCell>
                  <TableCell label={t("wellness.colReplied")} className="whitespace-nowrap">
                    {checkin.replied_at ? at.format(new Date(checkin.replied_at)) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {checkin.status === "scheduled" ? (
                      <FormDialog
                        action={dropCheckin}
                        fields={{ checkin_id: checkin.id }}
                        label={t("wellness.cancel")}
                        title={t("wellness.cancelTitle")}
                        description={`${checkin.patient_name} · ${at.format(new Date(checkin.scheduled_for))}. ${t("wellness.cancelHint")}`}
                        submit={t("wellness.cancelTitle").replace(/[¿?]/g, "")}
                        cancel={t("common.keep")}
                        destructive
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
