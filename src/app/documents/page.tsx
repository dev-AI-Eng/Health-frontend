import { ScanLine } from "lucide-react";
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
import { listDocuments } from "@/lib/api";
import { intlLocale, translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: documents are uploaded, read and linked over time. */
export const dynamic = "force-dynamic";

const KINDS = ["typed", "handwritten"];
const STATUSES = ["uploaded", "extracted", "linked"];

function statusTone(status: string): string {
  if (status === "linked") return "status-confirmed";
  if (status === "extracted") return "status-rescheduled";
  return "status-scheduled";
}

export default async function DocumentsPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("documents.title")} locale={locale} />;
  }

  const result = await load("documents", (clinic) => listDocuments(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const documents = result.data;
  const when = stamp(locale);
  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
  });
  const kindLabel = (k: string) => (KINDS.includes(k) ? t(`documents.kind.${k}` as CopyKey) : k);
  const statusLabel = (s: string) =>
    STATUSES.includes(s) ? t(`documents.status.${s}` as CopyKey) : s;

  return (
    <>
      <PageHeading title={t("documents.title")} subtitle={t("documents.subtitle")} />

      <Card className="overflow-hidden py-0">
        {documents.length === 0 ? (
          <Empty icon={<ScanLine className="size-5" />}>{t("documents.empty")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("documents.col.file")}</TableHead>
                  <TableHead>{t("documents.col.kind")}</TableHead>
                  <TableHead>{t("documents.col.status")}</TableHead>
                  <TableHead>{t("documents.col.patient")}</TableHead>
                  <TableHead>{t("documents.col.date")}</TableHead>
                  <TableHead>{t("documents.col.uploaded")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="max-w-[16rem] truncate font-medium">
                      {doc.original_filename ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {kindLabel(doc.kind)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn("ring-1 ring-inset", statusTone(doc.status))}
                      >
                        {statusLabel(doc.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {doc.patient_name ?? (
                        <span className="text-muted-foreground italic">
                          {t("documents.unlinked")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {doc.document_date ? day.format(new Date(doc.document_date)) : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {when.format(new Date(doc.uploaded_at))}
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
