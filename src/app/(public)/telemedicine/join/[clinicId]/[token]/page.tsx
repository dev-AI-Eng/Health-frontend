import type { Metadata } from "next";
import { Video } from "lucide-react";

import { PageForm } from "@/components/forms";
import { Card, CardContent } from "@/components/ui/card";
import { joinSession } from "@/lib/actions-modules";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Consulta por video | SOTA", robots: { index: false, follow: false } };

/**
 * Where a join link opens. Going in takes a click: WhatsApp and mail open every link to
 * preview it, and that would be recorded as the patient having arrived.
 */
export default async function JoinPage({ params }: { params: Promise<{ clinicId: string; token: string }> }) {
  const [{ clinicId, token }, locale] = await Promise.all([params, currentLocale()]);
  const t = translator(locale);
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <Card>
        <CardContent className="grid gap-4">
          <span className="bg-accent text-accent-foreground grid size-12 place-items-center rounded-xl">
            <Video className="size-5" aria-hidden />
          </span>
          <h1 className="text-xl font-semibold">{t("telemedicine.joinTitle")}</h1>
          <p className="text-muted-foreground text-sm">{t("telemedicine.joinHint")}</p>
          <PageForm action={joinSession} submit={t("telemedicine.join")}>
            <input type="hidden" name="clinic_id" value={clinicId} />
            <input type="hidden" name="token" value={token} />
          </PageForm>
        </CardContent>
      </Card>
    </div>
  );
}
