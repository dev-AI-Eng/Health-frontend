import { Scissors } from "lucide-react";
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
import { listAnesthesiologists, listOperatingRooms, listSurgeryWaitlist } from "@/lib/api";
import { translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: the waitlist changes as surgeries are requested and scheduled. */
export const dynamic = "force-dynamic";

const STATUSES = ["requested", "scheduled", "confirmed", "completed", "cancelled"];
const PRIORITIES = ["emergency", "urgent", "routine"];

/** Emergency stands out, routine recedes: the order the waitlist is sorted by. */
function priorityTone(priority: string): string {
  if (priority === "emergency") return "status-no-show";
  if (priority === "urgent") return "status-rescheduled";
  return "status-scheduled";
}

export default async function SurgicalPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("surgical.title")} locale={locale} />;
  }

  const result = await load("surgical", async (clinic) => {
    const [waitlist, rooms, roster] = await Promise.all([
      listSurgeryWaitlist(clinic.id),
      listOperatingRooms(clinic.id),
      listAnesthesiologists(clinic.id),
    ]);
    return { waitlist, rooms, roster };
  });

  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const { waitlist, rooms, roster } = result.data;
  const when = stamp(locale);
  const priorityLabel = (p: string) =>
    PRIORITIES.includes(p) ? t(`surgical.priority.${p}` as CopyKey) : p;
  const statusLabel = (s: string) => (STATUSES.includes(s) ? t(`surgical.status.${s}` as CopyKey) : s);

  return (
    <>
      <PageHeading title={t("surgical.title")} subtitle={t("surgical.subtitle")} />

      <h2 className="mb-3 text-sm font-semibold tracking-tight">{t("surgical.waitlist")}</h2>
      <Card className="mb-8 overflow-hidden py-0">
        {waitlist.length === 0 ? (
          <Empty icon={<Scissors className="size-5" />}>{t("surgical.empty")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("surgical.col.patient")}</TableHead>
                  <TableHead>{t("surgical.col.surgeon")}</TableHead>
                  <TableHead>{t("surgical.col.specialty")}</TableHead>
                  <TableHead>{t("surgical.col.priority")}</TableHead>
                  <TableHead>{t("surgical.col.status")}</TableHead>
                  <TableHead>{t("surgical.col.room")}</TableHead>
                  <TableHead>{t("surgical.col.when")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {waitlist.map((surgery) => (
                  <TableRow key={surgery.id}>
                    <TableCell className="font-medium">{surgery.patient_name}</TableCell>
                    <TableCell className="text-muted-foreground">{surgery.surgeon_name}</TableCell>
                    <TableCell className="text-muted-foreground">{surgery.specialty}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn("ring-1 ring-inset", priorityTone(surgery.priority))}
                      >
                        {priorityLabel(surgery.priority)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="ring-border ring-1 ring-inset">
                        {statusLabel(surgery.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {surgery.room_name ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {surgery.starts_at ? when.format(new Date(surgery.starts_at)) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold tracking-tight">{t("surgical.rooms")}</h2>
          <Card className="overflow-hidden py-0">
            {rooms.length === 0 ? (
              <Empty icon={<Scissors className="size-5" />}>{t("surgical.noRooms")}</Empty>
            ) : (
              <ul className="divide-y">
                {rooms.map((room) => (
                  <li key={room.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="font-medium">{room.name}</span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "ring-1 ring-inset",
                        room.active ? "status-confirmed" : "status-cancelled",
                      )}
                    >
                      {room.active ? t("doctors.active") : t("doctors.inactive")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold tracking-tight">{t("surgical.roster")}</h2>
          <Card className="overflow-hidden py-0">
            {roster.length === 0 ? (
              <Empty icon={<Scissors className="size-5" />}>{t("surgical.noRoster")}</Empty>
            ) : (
              <ul className="divide-y">
                {roster.map((anes) => (
                  <li
                    key={anes.doctor_id}
                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium">{anes.name}</span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "ring-1 ring-inset",
                        anes.active ? "status-confirmed" : "status-cancelled",
                      )}
                    >
                      {anes.active ? t("doctors.active") : t("doctors.inactive")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
