import Link from "next/link";
import { Check, CircleAlert, FileSpreadsheet } from "lucide-react";
import { cn } from "cn";

import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getSetup } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: worked out from what the clinic has now. */
export const dynamic = "force-dynamic";

/** Where each missing thing is fixed. WhatsApp is connected by whoever runs the platform. */
const FIX: Record<string, string> = {
  phone: "/settings",
  addresses: "/settings",
  doctors: "/import",
  hours: "/import",
  appointment_types: "/import",
  patients: "/import",
  appointments: "/import",
  authorizations: "/patients",
  team: "/users",
};

export default async function SetupPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("setup", async (clinic, session) => (isAdmin(session) ? await getSetup(clinic.id) : null));
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("setup.title")} locale={locale} />;
  const { steps, imports } = result.data;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading title={t("setup.title")} subtitle={t("setup.subtitle")} />
      <Card className="mb-8 py-2">
        <CardContent>
          <ul className="divide-border divide-y">
            {steps.map((step) => (
              <li key={step.key} className="flex flex-wrap items-center gap-3 py-3">
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full ring-1 ring-inset", step.done ? "status-confirmed" : "status-held")}>
                  {step.done ? <Check className="size-4" aria-hidden /> : <CircleAlert className="size-4" aria-hidden />}
                  <span className="sr-only">{step.done ? t("setup.done") : t("setup.missing")}</span>
                </span>
                <div className="min-w-0 flex-1 basis-56 text-sm">
                  <p className="font-medium">{word(t, "setup", step.key)}</p>
                  <p className="text-muted-foreground">{step.detail_es}</p>
                </div>
                {!step.done && FIX[step.key] ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={FIX[step.key] as string} aria-label={`${t("setup.go")}: ${word(t, "setup", step.key)}`}>
                      {t("setup.go")}
                    </Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <h2 className="mb-3 text-lg font-semibold tracking-tight">{t("setup.imports")}</h2>
      <Card className="overflow-hidden py-0">
        {imports.length === 0 ? (
          <Empty icon={<FileSpreadsheet className="size-5" />}>{t("setup.noImports")}</Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t("setup.file")}</TableHead>
                <TableHead>{t("appointments.col.status")}</TableHead>
                <TableHead>{t("setup.rows")}</TableHead>
                <TableHead>{t("setup.by")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {imports.map((file) => (
                <TableRow key={file.id}>
                  <TableCell className="font-medium">{file.filename}</TableCell>
                  <TableCell className="whitespace-normal">{word(t, "setup.import", file.status)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {/* Counted per sheet and kind, so together they may be more than the file's rows. */}
                    {!(file.rows_valid || file.rows_review || file.rows_invalid)
                      ? (file.rows_total ?? "—")
                      : `${file.rows_valid ?? 0} ${t("setup.rowsOk")}, ${file.rows_review ?? 0} ${t("setup.rowsReview")}, ${file.rows_invalid ?? 0} ${t("setup.rowsBad")}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground whitespace-normal">
                    {file.started_by_name ?? "—"} · {stamp(locale).format(new Date(file.started_at))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
