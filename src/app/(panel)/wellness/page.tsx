import { HeartPulse } from "lucide-react";

import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type WellnessStatus, listCheckins } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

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

      {rows.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<HeartPulse className="size-5" />}>{t("wellness.none")}</Empty>
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("wellness.colPatient")}</TableHead>
              <TableHead>{t("wellness.colStatus")}</TableHead>
              <TableHead>{t("wellness.colScheduled")}</TableHead>
              <TableHead>{t("wellness.colSent")}</TableHead>
              <TableHead>{t("wellness.colReplied")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((checkin) => (
              <TableRow key={checkin.id}>
                <TableCell className="font-medium">{checkin.patient_name}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[checkin.status]}`}>
                    {word(t, "wellness.status", checkin.status)}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {at.format(new Date(checkin.scheduled_for))}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {checkin.sent_at ? at.format(new Date(checkin.sent_at)) : "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {checkin.replied_at ? at.format(new Date(checkin.replied_at)) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
