import { HeartPulse } from "lucide-react";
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
import { listCheckins } from "@/lib/api";
import { translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: check-ins are sent and replied to over time. */
export const dynamic = "force-dynamic";

const STATUSES = ["scheduled", "sent", "replied", "cancelled"];

function statusTone(status: string): string {
  if (status === "replied") return "status-rescheduled";
  if (status === "sent") return "status-confirmed";
  if (status === "cancelled") return "status-cancelled";
  return "status-scheduled";
}

export default async function WellnessPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("wellness.title")} locale={locale} />;
  }

  const result = await load("wellness", (clinic) => listCheckins(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const checkins = result.data;
  const when = stamp(locale);
  const statusLabel = (s: string) =>
    STATUSES.includes(s) ? t(`wellness.status.${s}` as CopyKey) : s;

  return (
    <>
      <PageHeading title={t("wellness.title")} subtitle={t("wellness.subtitle")} />

      <Card className="overflow-hidden py-0">
        {checkins.length === 0 ? (
          <Empty icon={<HeartPulse className="size-5" />}>{t("wellness.empty")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("wellness.col.patient")}</TableHead>
                  <TableHead>{t("wellness.col.status")}</TableHead>
                  <TableHead>{t("wellness.col.scheduled")}</TableHead>
                  <TableHead>{t("wellness.col.sent")}</TableHead>
                  <TableHead>{t("wellness.col.replied")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {checkins.map((checkin) => (
                  <TableRow key={checkin.id}>
                    <TableCell className="font-medium">{checkin.patient_name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn("ring-1 ring-inset", statusTone(checkin.status))}
                      >
                        {statusLabel(checkin.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {when.format(new Date(checkin.scheduled_for))}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {checkin.sent_at ? when.format(new Date(checkin.sent_at)) : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {checkin.replied_at ? when.format(new Date(checkin.replied_at)) : "—"}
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
