import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import { ActionButton, FormDialog } from "@/components/forms";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { ScheduleDialog, SurgeryBadge } from "@/components/surgery";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { approveSurgery, checkSupply, moveSurgery } from "@/lib/actions-modules";
import { type ApprovalRole, getSurgery, listAnesthesiologists, listOperatingRooms } from "@/lib/api-panel";
import { word } from "@/lib/change";
import type { CopyKey } from "@/lib/i18n";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: approvals and the checklist change under it. */
export const dynamic = "force-dynamic";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

export default async function SurgeryPage({ params }: { params: Promise<{ surgeryId: string }> }) {
  const [{ surgeryId }, locale] = await Promise.all([params, currentLocale()]);
  const t = translator(locale);
  const result = await load("surgical/detail", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [surgery, rooms, team] = await Promise.all([
      getSurgery(clinic.id, surgeryId),
      listOperatingRooms(clinic.id),
      listAnesthesiologists(clinic.id),
    ]);
    return { surgery, rooms, team };
  });
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("surgical.title")} locale={locale} />;
  const { surgery, rooms, team } = result.data;
  const at = stamp(locale);
  const fields = { surgery_id: surgery.id };
  const what = `${surgery.patient_name} · ${surgery.specialty}`;

  const waiting = surgery.status === "requested";
  const scheduled = surgery.status === "scheduled";
  const listOpen = waiting || scheduled;
  const ready = rooms.some((room) => room.active) && team.some((doctor) => doctor.active);
  const signers: { role: ApprovalRole; id: string | null; name: string | null }[] = [
    { role: "surgeon", id: surgery.surgeon_id, name: surgery.surgeon_name },
    { role: "anesthesiologist", id: surgery.anesthesiologist_id, name: surgery.anesthesiologist_name },
  ];
  const step = (name: "confirm" | "complete" | "cancel") => (
    <FormDialog
      action={moveSurgery}
      fields={{ ...fields, step: name }}
      label={t(`surgical.${name}` as CopyKey)}
      title={t(`surgical.${name}` as CopyKey)}
      description={`${what}. ${t(`surgical.${name}Hint` as CopyKey)}`}
      submit={t(`surgical.${name}` as CopyKey)}
      cancel={t("common.keep")}
      variant="default"
      destructive={name === "cancel"}
    />
  );

  return (
    <div className="max-w-4xl">
      <Link href="/surgical" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-3.5" aria-hidden />
        {t("surgical.back")}
      </Link>
      <PageHeading title={surgery.patient_name} subtitle={surgery.specialty} />

      <Card>
        <CardContent className="grid gap-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <Fact label={t("surgical.colStatus")}>
              <SurgeryBadge surgery={surgery} show="status" locale={locale} />
            </Fact>
            <Fact label={t("surgical.colPriority")}>
              <SurgeryBadge surgery={surgery} show="priority" locale={locale} />
            </Fact>
            <Fact label={t("surgical.colWhen")}>
              {surgery.starts_at && surgery.ends_at
                ? at.formatRange(new Date(surgery.starts_at), new Date(surgery.ends_at))
                : "—"}
            </Fact>
            <Fact label={t("surgical.colSurgeon")}>{surgery.surgeon_name}</Fact>
            <Fact label={t("surgical.anesthesiologist")}>{surgery.anesthesiologist_name ?? "—"}</Fact>
            <Fact label={t("surgical.colRoom")}>{surgery.room_name ?? "—"}</Fact>
          </dl>
          {listOpen || surgery.status === "confirmed" ? (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              {waiting && ready ? <ScheduleDialog surgery={surgery} rooms={rooms} team={team} locale={locale} /> : null}
              {waiting && !ready ? <p className="text-muted-foreground text-sm">{t("surgical.needsRoom")}</p> : null}
              {scheduled ? step("confirm") : null}
              {surgery.status === "confirmed" ? step("complete") : null}
              {step("cancel")}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="mt-6 grid items-start gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("surgical.approvals")}</CardTitle>
            <p className="text-muted-foreground text-sm">{t(waiting ? "surgical.notScheduledYet" : "surgical.approvalsHint")}</p>
          </CardHeader>
          <CardContent>
            <ul className="divide-border divide-y text-sm">
              {signers.map(({ role, id, name }) => {
                const signed = surgery.approvals.find((approval) => approval.role === role);
                return (
                  <li key={role} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-medium">{word(t, "surgical.role", role)}</p>
                      <p className="text-muted-foreground text-xs">
                        {signed
                          ? `${signed.approver_name} · ${at.format(new Date(signed.approved_at))}`
                          : `${name ?? "—"} · ${t("surgical.pendingApproval")}`}
                      </p>
                    </div>
                    {scheduled && !signed && id ? (
                      <FormDialog
                        action={approveSurgery}
                        fields={{ ...fields, role, approver_doctor_id: id }}
                        label={t("surgical.approve")}
                        title={t("surgical.approveTitle")}
                        description={`${name} · ${what}. ${t("surgical.approveHint")}`}
                        submit={t("surgical.approve")}
                        cancel={t("common.keep")}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("surgical.supplies")}</CardTitle>
            {surgery.supplies.length > 0 && !listOpen ? (
              <p className="text-muted-foreground text-sm">{t("surgical.listClosed")}</p>
            ) : null}
          </CardHeader>
          <CardContent>
            {surgery.supplies.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("surgical.noSupplies")}</p>
            ) : (
              <ul className="flex flex-wrap gap-2 text-sm">
                {surgery.supplies.map(({ item, checked }) => (
                  <li key={item}>
                    {listOpen ? (
                      <ActionButton action={checkSupply} fields={{ ...fields, item, checked: String(!checked) }} label={item} pressed={checked} />
                    ) : (
                      `${checked ? "✓" : "–"} ${item}`
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
