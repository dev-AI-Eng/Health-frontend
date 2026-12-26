import { Video } from "lucide-react";
import { cn } from "cn";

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
import { listTelemedicineSessions } from "@/lib/api";
import { translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: sessions are created and joined over time. */
export const dynamic = "force-dynamic";

const STATUSES = ["scheduled", "joined", "completed"];

function statusTone(status: string): string {
  if (status === "joined") return "status-confirmed";
  if (status === "completed") return "status-completed";
  return "status-scheduled";
}

export default async function TelemedicinePage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("telemedicine.title")} locale={locale} />;
  }

  const result = await load("telemedicine", (clinic) => listTelemedicineSessions(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const sessions = result.data;
  const when = stamp(locale);
  const statusLabel = (s: string) =>
    STATUSES.includes(s) ? t(`telemedicine.status.${s}` as CopyKey) : s;

  return (
    <>
      <PageHeading title={t("telemedicine.title")} subtitle={t("telemedicine.subtitle")} />

      <Card className="overflow-hidden py-0">
        {sessions.length === 0 ? (
          <Empty icon={<Video className="size-5" />}>{t("telemedicine.empty")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("telemedicine.col.patient")}</TableHead>
                  <TableHead>{t("telemedicine.col.status")}</TableHead>
                  <TableHead>{t("telemedicine.col.provider")}</TableHead>
                  <TableHead>{t("telemedicine.col.window")}</TableHead>
                  <TableHead>{t("telemedicine.col.patientJoined")}</TableHead>
                  <TableHead>{t("telemedicine.col.doctorJoined")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">{session.patient_name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn("ring-1 ring-inset", statusTone(session.status))}
                      >
                        {statusLabel(session.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {session.provider}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {when.format(new Date(session.valid_from))} – {when.format(new Date(session.valid_until))}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {session.patient_joined_at
                        ? when.format(new Date(session.patient_joined_at))
                        : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {session.doctor_joined_at
                        ? when.format(new Date(session.doctor_joined_at))
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </>
  );
}
