import { Scissors } from "lucide-react";

import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type Surgery,
  type SurgeryPriority,
  type SurgeryStatus,
  listAnesthesiologists,
  listOperatingRooms,
  listSurgeryWaitlist,
} from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: the waitlist and theatre resources change as cases are scheduled. */
export const dynamic = "force-dynamic";

const STATUS_TONE: Record<SurgeryStatus, string> = {
  requested: "status-held",
  scheduled: "status-scheduled",
  confirmed: "status-confirmed",
  completed: "status-completed",
  cancelled: "status-cancelled",
};

const PRIORITY_TONE: Record<SurgeryPriority, string> = {
  emergency: "status-cancelled",
  urgent: "status-held",
  routine: "status-scheduled",
};

export default async function SurgicalPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("surgical", async (clinic, session) =>
    isAdmin(session)
      ? {
          waitlist: await listSurgeryWaitlist(clinic.id),
          rooms: await listOperatingRooms(clinic.id),
          anesthesiologists: await listAnesthesiologists(clinic.id),
        }
      : null,
  );
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("surgical.title")} locale={locale} />;
  const { waitlist, rooms, anesthesiologists } = result.data;
  const at = stamp(locale);

  return (
    <div className="max-w-5xl">
      <PageHeading title={t("surgical.title")} subtitle={t("surgical.subtitle")} />

      {waitlist.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<Scissors className="size-5" />}>{t("surgical.none")}</Empty>
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("surgical.colPatient")}</TableHead>
              <TableHead>{t("surgical.colSpecialty")}</TableHead>
              <TableHead>{t("surgical.colSurgeon")}</TableHead>
              <TableHead>{t("surgical.colPriority")}</TableHead>
              <TableHead>{t("surgical.colStatus")}</TableHead>
              <TableHead>{t("surgical.colRoom")}</TableHead>
              <TableHead>{t("surgical.colWhen")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {waitlist.map((surgery: Surgery) => (
              <TableRow key={surgery.id}>
                <TableCell className="font-medium">{surgery.patient_name}</TableCell>
                <TableCell>{surgery.specialty}</TableCell>
                <TableCell>{surgery.surgeon_name}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={`ring-1 ring-inset ${PRIORITY_TONE[surgery.priority]}`}>
                    {word(t, "surgical.priority", surgery.priority)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={`ring-1 ring-inset ${STATUS_TONE[surgery.status]}`}>
                    {word(t, "surgical.status", surgery.status)}
                  </Badge>
                </TableCell>
                <TableCell>{surgery.room_name ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {surgery.starts_at ? at.format(new Date(surgery.starts_at)) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <Card>
          <CardContent className="grid gap-3">
            <h2 className="text-sm font-semibold tracking-tight">{t("surgical.rooms")}</h2>
            <div className="flex flex-wrap gap-2">
              {rooms.map((room) => (
                <Badge key={room.id} variant={room.active ? "secondary" : "outline"}>
                  {room.name}
                  {room.active ? "" : ` · ${t("surgical.inactive")}`}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="grid gap-3">
            <h2 className="text-sm font-semibold tracking-tight">{t("surgical.anesthesiologists")}</h2>
            <div className="flex flex-wrap gap-2">
              {anesthesiologists.map((doc) => (
                <Badge key={doc.doctor_id} variant={doc.active ? "secondary" : "outline"}>
                  {doc.name}
                  {doc.active ? "" : ` · ${t("surgical.inactive")}`}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
