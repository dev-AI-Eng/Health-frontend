import { Video } from "lucide-react";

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
import { type TelemedicineStatus, listTelemedicineSessions } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: sessions open and complete as consultations run. */
export const dynamic = "force-dynamic";

const TONE: Record<TelemedicineStatus, string> = {
  scheduled: "status-scheduled",
  joined: "status-confirmed",
  completed: "status-completed",
};

export default async function TelemedicinePage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("telemedicine", async (clinic, session) =>
    isAdmin(session) ? await listTelemedicineSessions(clinic.id) : null,
  );
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("telemedicine.title")} locale={locale} />;
  const rows = result.data;
  const at = stamp(locale);

  return (
    <div className="max-w-4xl">
      <PageHeading title={t("telemedicine.title")} subtitle={t("telemedicine.subtitle")} />

      {rows.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<Video className="size-5" />}>{t("telemedicine.none")}</Empty>
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("telemedicine.colPatient")}</TableHead>
              <TableHead>{t("telemedicine.colStatus")}</TableHead>
              <TableHead>{t("telemedicine.colProvider")}</TableHead>
              <TableHead>{t("telemedicine.colWindow")}</TableHead>
              <TableHead>{t("telemedicine.colCreated")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((session) => (
              <TableRow key={session.id}>
                <TableCell className="font-medium">{session.patient_name ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[session.status]}`}>
                    {word(t, "telemedicine.status", session.status)}
                  </Badge>
                </TableCell>
                <TableCell>{session.provider}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {at.format(new Date(session.valid_from))} – {at.format(new Date(session.valid_until))}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {at.format(new Date(session.created_at))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
