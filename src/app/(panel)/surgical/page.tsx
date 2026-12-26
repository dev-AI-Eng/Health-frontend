import Link from "next/link";
import type { ReactNode } from "react";
import { Plus, Scissors } from "lucide-react";

import { CheckField, SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { ScheduleDialog, SurgeryBadge } from "@/components/surgery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { changeRoster, saveRoom } from "@/lib/actions-modules";
import { listDoctors } from "@/lib/api";
import {
  type Surgery,
  listAnesthesiologists,
  listOperatingRooms,
  listSurgeries,
  listSurgeryWaitlist,
} from "@/lib/api-panel";
import { type Locale, translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: the waitlist and theatre resources change as cases are scheduled. */
export const dynamic = "force-dynamic";

function SurgeryTable({ rows, locale, action }: { rows: Surgery[]; locale: Locale; action?: (surgery: Surgery) => ReactNode }) {
  const t = translator(locale);
  const at = stamp(locale);
  return (
    <Card className="overflow-hidden py-0">
      <Table stack>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t("surgical.colPatient")}</TableHead>
            <TableHead>{t("surgical.colSpecialty")}</TableHead>
            <TableHead>{t("surgical.colSurgeon")}</TableHead>
            <TableHead>{t("surgical.colPriority")}</TableHead>
            {action ? (
              <TableHead className="text-right">{t("modules.actions")}</TableHead>
            ) : (
              <>
                <TableHead>{t("surgical.colStatus")}</TableHead>
                <TableHead>{t("surgical.colRoom")}</TableHead>
                <TableHead>{t("surgical.colWhen")}</TableHead>
              </>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((surgery) => (
            <TableRow key={surgery.id}>
              <TableCell className="font-medium">
                <Link href={`/surgical/${surgery.id}`} className="hover:text-primary underline-offset-4 hover:underline">
                  {surgery.patient_name}
                </Link>
              </TableCell>
              <TableCell label={t("surgical.colSpecialty")}>{surgery.specialty}</TableCell>
              <TableCell label={t("surgical.colSurgeon")}>{surgery.surgeon_name}</TableCell>
              <TableCell label={t("surgical.colPriority")}>
                <SurgeryBadge surgery={surgery} show="priority" locale={locale} />
              </TableCell>
              {action ? (
                <TableCell className="text-right">{action(surgery)}</TableCell>
              ) : (
                <>
                  <TableCell label={t("surgical.colStatus")}>
                    <SurgeryBadge surgery={surgery} show="status" locale={locale} />
                  </TableCell>
                  <TableCell label={t("surgical.colRoom")}>{surgery.room_name ?? "—"}</TableCell>
                  <TableCell label={t("surgical.colWhen")} className="whitespace-nowrap">
                    {surgery.starts_at ? at.format(new Date(surgery.starts_at)) : "—"}
                  </TableCell>
                </>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export default async function SurgicalPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("surgical", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [waitlist, surgeries, rooms, team, doctors] = await Promise.all([
      listSurgeryWaitlist(clinic.id),
      listSurgeries(clinic.id),
      listOperatingRooms(clinic.id),
      listAnesthesiologists(clinic.id),
      listDoctors(clinic.id, { limit: 200 }),
    ]);
    return { waitlist, surgeries, rooms, team, doctors: doctors.items };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("surgical.title")} locale={locale} />;
  const { waitlist, surgeries, rooms, doctors } = result.data;
  const team = result.data.team.filter((doctor) => doctor.active);
  const onTeam = new Set(team.map((doctor) => doctor.doctor_id));
  const candidates = doctors.filter((doctor) => doctor.active && !onTeam.has(doctor.id));
  const planned = surgeries.filter((s) => s.status === "scheduled" || s.status === "confirmed").reverse();
  const past = surgeries.filter((s) => s.status === "completed" || s.status === "cancelled");
  const ready = rooms.some((room) => room.active) && team.length > 0;

  return (
    <div className="max-w-5xl">
      <PageHeading
        title={t("surgical.title")}
        subtitle={t("surgical.subtitle")}
        action={
          <Button asChild>
            <Link href="/surgical/new">
              <Plus className="size-4" aria-hidden />
              {t("surgical.request")}
            </Link>
          </Button>
        }
      />

      <h2 className="mb-3 text-base font-semibold">{t("surgical.waitlist")}</h2>
      {waitlist.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<Scissors className="size-5" />}>{t("surgical.none")}</Empty>
        </Card>
      ) : (
        <>
          {ready ? null : (
            <p role="status" className="text-muted-foreground mb-3 text-sm">
              {t("surgical.needsRoom")}
            </p>
          )}
          <SurgeryTable
            rows={waitlist}
            locale={locale}
            action={(surgery) => (ready ? <ScheduleDialog surgery={surgery} rooms={rooms} team={team} locale={locale} /> : null)}
          />
        </>
      )}

      <h2 className="mt-8 mb-3 text-base font-semibold">{t("surgical.planned")}</h2>
      {planned.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("surgical.nonePlanned")}</p>
      ) : (
        <SurgeryTable rows={planned} locale={locale} />
      )}

      {past.length > 0 ? (
        <>
          <h2 className="mt-8 mb-3 text-base font-semibold">{t("surgical.past")}</h2>
          <SurgeryTable rows={past} locale={locale} />
        </>
      ) : null}

      <div className="mt-8 grid items-start gap-6 sm:grid-cols-2">
        <Card>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-tight">{t("surgical.rooms")}</h2>
              <FormDialog
                action={saveRoom}
                fields={{ active: "on" }}
                label={t("surgical.addRoom")}
                title={t("surgical.addRoom")}
                description={t("surgical.roomHint")}
                submit={t("surgical.save")}
                cancel={t("common.keep")}
              >
                <TextField label={t("surgical.roomName")} name="name" required maxLength={80} />
              </FormDialog>
            </div>
            {rooms.length === 0 ? <p className="text-muted-foreground text-sm">{t("surgical.noRooms")}</p> : null}
            <ul className="divide-border divide-y text-sm">
              {rooms.map((room) => (
                <li key={room.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 break-words">
                    {room.name}
                    {room.active ? null : (
                      <Badge variant="outline" className="ml-2">
                        {t("surgical.inactive")}
                      </Badge>
                    )}
                  </span>
                  <FormDialog
                    action={saveRoom}
                    fields={{ room_id: room.id }}
                    label={t("surgical.editRoom")}
                    title={room.name}
                    description={t("surgical.roomHint")}
                    submit={t("surgical.save")}
                    cancel={t("common.keep")}
                    variant="ghost"
                  >
                    <TextField label={t("surgical.roomName")} name="name" required maxLength={80} defaultValue={room.name} />
                    <CheckField label={t("surgical.roomOpen")} name="active" defaultChecked={room.active} />
                  </FormDialog>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-tight">{t("surgical.anesthesiologists")}</h2>
              {candidates.length > 0 ? (
                <FormDialog
                  action={changeRoster}
                  fields={{ active: "true" }}
                  label={t("surgical.addMember")}
                  title={t("surgical.addMember")}
                  description={t("surgical.addMemberHint")}
                  submit={t("surgical.addMember")}
                  cancel={t("common.keep")}
                >
                  <SelectField
                    label={t("surgical.doctor")}
                    name="doctor_id"
                    required
                    defaultValue=""
                    options={[
                      { value: "", label: t("book.select") },
                      ...candidates.map((doctor) => ({ value: doctor.id, label: `${doctor.full_name} · ${doctor.specialty}` })),
                    ]}
                  />
                </FormDialog>
              ) : null}
            </div>
            {team.length === 0 ? <p className="text-muted-foreground text-sm">{t("surgical.noTeam")}</p> : null}
            <ul className="divide-border divide-y text-sm">
              {team.map((doctor) => (
                <li key={doctor.doctor_id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 break-words">{doctor.name}</span>
                  <FormDialog
                    action={changeRoster}
                    fields={{ doctor_id: doctor.doctor_id, active: "false" }}
                    label={t("surgical.removeMember")}
                    title={doctor.name}
                    description={t("surgical.removeMemberHint")}
                    submit={t("surgical.removeMember")}
                    cancel={t("common.keep")}
                    destructive
                  />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
