import { Video } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { FormDialog } from "@/components/forms";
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
import { closeSession, openSession } from "@/lib/actions-modules";
import { listAppointments } from "@/lib/api";
import { type TelemedicineStatus, listTelemedicineSessions } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { dayPart, dayTime, stamp } from "@/lib/when";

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

  const result = await load("telemedicine", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [sessions, confirmed] = await Promise.all([
      listTelemedicineSessions(clinic.id),
      listAppointments(clinic.id, { status: "confirmed", date_from: dayPart(new Date()), limit: 50 }),
    ]);
    return { sessions, confirmed: confirmed.items };
  });
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("telemedicine.title")} locale={locale} />;
  const rows = result.data.sessions;
  const at = stamp(locale);
  const when = dayTime(locale);
  const having = new Set(rows.map((session) => session.appointment_id));
  const ready = result.data.confirmed.filter((appointment) => !having.has(appointment.id));

  return (
    <div className="max-w-5xl">
      <PageHeading title={t("telemedicine.title")} subtitle={t("telemedicine.subtitle")} />

      {/* "fake" is the name of the placeholder the API uses until a vendor is chosen. */}
      {rows.some((session) => session.provider === "fake") ? (
        <p role="status" className="status-held mb-6 rounded-lg px-4 py-3 text-sm ring-1 ring-inset">
          {t("telemedicine.testProvider")}
        </p>
      ) : null}

      <h2 className="mb-1 text-base font-semibold">{t("telemedicine.sessions")}</h2>
      <p className="text-muted-foreground mb-3 text-sm">{t("telemedicine.mailedHint")}</p>

      {rows.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<Video className="size-5" />}>{t("telemedicine.none")}</Empty>
        </Card>
      ) : (
        <Card className="overflow-hidden py-0">
          <Table stack>
            <TableHeader>
              <TableRow>
                <TableHead>{t("telemedicine.colPatient")}</TableHead>
                <TableHead>{t("telemedicine.colStatus")}</TableHead>
                <TableHead>{t("telemedicine.colWindow")}</TableHead>
                <TableHead>{t("telemedicine.colMailed")}</TableHead>
                <TableHead className="text-right">{t("modules.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((session) => (
                <TableRow key={session.id}>
                  <TableCell className="font-medium">{session.patient_name ?? "—"}</TableCell>
                  <TableCell label={t("telemedicine.colStatus")}>
                    <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[session.status]}`}>
                      {word(t, "telemedicine.status", session.status)}
                    </Badge>
                  </TableCell>
                  <TableCell label={t("telemedicine.colWindow")} className="whitespace-nowrap">
                    {at.formatRange(new Date(session.valid_from), new Date(session.valid_until))}
                  </TableCell>
                  <TableCell label={t("telemedicine.colMailed")} className="text-sm">
                    {session.status === "completed" ? "—" : ([
                      ["telemedicine.mailedPatient", session.patient_link_sent_at],
                      ["telemedicine.mailedDoctor", session.doctor_link_sent_at],
                    ] as const).map(([side, sent]) => (
                      <p key={side} className="whitespace-nowrap">
                        {t(side)}: {t(sent ? "telemedicine.mailed" : "telemedicine.notMailed")}
                      </p>
                    ))}
                  </TableCell>
                  <TableCell>
                    {session.status === "completed" ? null : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <CopyButton text={session.patient_link} label={t("telemedicine.copyPatient")} done={t("telemedicine.copied")} failed={t("telemedicine.copyFailed")} />
                        <CopyButton text={session.doctor_link} label={t("telemedicine.copyDoctor")} done={t("telemedicine.copied")} failed={t("telemedicine.copyFailed")} />
                        <FormDialog
                          action={closeSession}
                          fields={{ session_id: session.id }}
                          label={t("telemedicine.complete")}
                          title={t("telemedicine.complete")}
                          description={`${session.patient_name ?? "—"}. ${t("telemedicine.completeHint")}`}
                          submit={t("telemedicine.complete")}
                          cancel={t("common.keep")}
                          destructive
                        />
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <h2 className="mt-8 mb-3 text-base font-semibold">{t("telemedicine.ready")}</h2>
      {ready.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("telemedicine.noneReady")}</p>
      ) : (
        <Card>
          <CardContent>
            <ul className="divide-border divide-y text-sm">
              {ready.map((appointment) => {
                const what = `${appointment.patient_name} · ${when.format(new Date(appointment.start))} · ${appointment.doctor_name}`;
                return (
                  <li key={appointment.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0">{what}</span>
                    <FormDialog
                      action={openSession}
                      fields={{ appointment_id: appointment.id }}
                      label={t("telemedicine.create")}
                      title={t("telemedicine.create")}
                      description={`${what}. ${t("telemedicine.createHint")}`}
                      submit={t("telemedicine.create")}
                      cancel={t("common.keep")}
                    />
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
