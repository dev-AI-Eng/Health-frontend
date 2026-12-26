import Link from "next/link";
import { ScanLine } from "lucide-react";

import { CheckField, SelectField, TextField } from "@/components/fields";
import { PageForm } from "@/components/forms";
import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { sendDocument } from "@/lib/actions-modules";
import { type DocumentStatus, listDocuments } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { plainDate, stamp } from "@/lib/when";

/** Rendered per request: documents are uploaded, read and linked over time. */
export const dynamic = "force-dynamic";

const TONE: Record<DocumentStatus, string> = {
  uploaded: "status-held",
  extracted: "status-scheduled",
  linked: "status-completed",
};

export default async function DocumentsPage() {
  const locale = await currentLocale();
  const t = translator(locale);

  const result = await load("documents", async (clinic, session) =>
    isAdmin(session) ? await listDocuments(clinic.id) : null,
  );
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  if (!result.data) return <AdminOnly title={t("documents.title")} locale={locale} />;
  const rows = result.data;
  const at = stamp(locale);

  return (
    <div className="max-w-5xl">
      <PageHeading title={t("documents.title")} subtitle={t("documents.subtitle")} />

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-base">{t("documents.upload")}</CardTitle>
          <p className="text-muted-foreground text-sm">{t("documents.uploadHint")}</p>
        </CardHeader>
        <CardContent>
          <PageForm action={sendDocument} submit={t("documents.submit")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t("documents.colFile")} name="file" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" />
              <SelectField
                label={t("documents.colKind")}
                hint={t("documents.kindHint")}
                name="kind"
                options={["typed", "handwritten"].map((kind) => ({ value: kind, label: word(t, "documents.kind", kind) }))}
              />
            </div>
            <CheckField label={t("documents.authorized")} name="authorization_confirmed" required />
          </PageForm>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <Card className="py-0">
          <Empty icon={<ScanLine className="size-5" />}>{t("documents.none")}</Empty>
        </Card>
      ) : (
        <Card className="overflow-hidden py-0">
          <Table stack>
            <TableHeader>
              <TableRow>
                <TableHead>{t("documents.colFile")}</TableHead>
                <TableHead>{t("documents.colKind")}</TableHead>
                <TableHead>{t("documents.colStatus")}</TableHead>
                <TableHead>{t("documents.colPatient")}</TableHead>
                <TableHead>{t("documents.colDate")}</TableHead>
                <TableHead>{t("documents.colUploaded")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((document) => (
                <TableRow key={document.id}>
                  <TableCell className="max-w-[16rem] truncate font-medium">
                    <Link href={`/documents/${document.id}`} className="hover:text-primary underline-offset-4 hover:underline">
                      {document.original_filename ?? t("documents.untitled")}
                    </Link>
                  </TableCell>
                  <TableCell label={t("documents.colKind")}>{word(t, "documents.kind", document.kind)}</TableCell>
                  <TableCell label={t("documents.colStatus")}>
                    <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[document.status]}`}>
                      {word(t, "documents.status", document.status)}
                    </Badge>
                  </TableCell>
                  <TableCell label={t("documents.colPatient")}>
                    {document.patient_name ?? (
                      <span className="text-muted-foreground">{t("documents.unlinked")}</span>
                    )}
                  </TableCell>
                  <TableCell label={t("documents.colDate")} className="whitespace-nowrap">
                    {document.document_date ? plainDate(locale, document.document_date) : "—"}
                  </TableCell>
                  <TableCell label={t("documents.colUploaded")} className="whitespace-nowrap">
                    {at.format(new Date(document.uploaded_at))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
