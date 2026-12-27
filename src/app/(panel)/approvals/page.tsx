import { Signature } from "lucide-react";

import { FormDialog } from "@/components/forms";
import { ApiFailure, Empty, PageHeading } from "@/components/page";
import { SurgeryBadge } from "@/components/surgery";
import { Card, CardContent } from "@/components/ui/card";
import { approveSurgery } from "@/lib/actions-modules";
import { listMyApprovals } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { stamp } from "@/lib/when";

/** Rendered per request: a surgery leaves the list when it is signed or cancelled. */
export const dynamic = "force-dynamic";

/**
 * A doctor's own approvals, for an account of either role that is linked to a doctor. The only
 * place where one is given: it is signed by whoever is signed in, and nobody signs for another.
 */
export default async function ApprovalsPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("surgical/approvals", (clinic) => listMyApprovals(clinic.id));
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  const at = stamp(locale);
  const me = result.session.user.doctor_id;

  return (
    <div className="max-w-4xl">
      <PageHeading title={t("surgical.mine")} subtitle={t("surgical.mineHint")} />
      {result.data.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<Signature className="size-5" />}>{t(me ? "surgical.mineNone" : "surgical.mineNotDoctor")}</Empty>
        </Card>
      ) : (
        <ul className="grid gap-4">
          {result.data.map((surgery) => {
            const when =
              surgery.starts_at && surgery.ends_at
                ? at.formatRange(new Date(surgery.starts_at), new Date(surgery.ends_at))
                : "—";
            return (
              <li key={surgery.id}>
                <Card>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <div className="grid min-w-0 gap-1 text-sm">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        {`${surgery.patient_name} · ${surgery.specialty}`}
                        <SurgeryBadge surgery={surgery} show="priority" locale={locale} />
                      </p>
                      <p>{`${when} · ${surgery.room_name ?? "—"}`}</p>
                      <p className="text-muted-foreground">
                        {`${word(t, "surgical.role", "surgeon")}: ${surgery.surgeon_name} · ${word(t, "surgical.role", "anesthesiologist")}: ${surgery.anesthesiologist_name ?? "—"}`}
                      </p>
                    </div>
                    <FormDialog
                      action={approveSurgery}
                      fields={{ surgery_id: surgery.id }}
                      label={t("surgical.approve")}
                      title={t("surgical.approveTitle")}
                      description={`${surgery.patient_name} · ${surgery.specialty} · ${when}. ${t("surgical.approveHint")}`}
                      submit={t("surgical.approve")}
                      cancel={t("common.keep")}
                      variant="default"
                    />
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
