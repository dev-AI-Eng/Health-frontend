import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";

import { SelectField, TextField } from "@/components/fields";
import { ActionButton, FormDialog, PageForm } from "@/components/forms";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { PatientForm } from "@/components/patients";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { eraseDocument } from "@/lib/actions-admin";
import { confirmPatient, readText, saveIndex } from "@/lib/actions-modules";
import { getDocument, listMatches } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: the document is read and linked from here. */
export const dynamic = "force-dynamic";

/** Why a record may be erased. The API refuses any other. */
const REASONS = ["uploaded_by_mistake", "duplicate", "retention_expired", "suppression_request"];

/** The page itself beside what was read from it, because whose it is has to be seen, not guessed. */
export default async function DocumentPage({ params }: { params: Promise<{ documentId: string }> }) {
  const [{ documentId }, locale] = await Promise.all([params, currentLocale()]);
  const t = translator(locale);
  const result = await load("documents/detail", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const document = await getDocument(clinic.id, documentId);
    const matches = document.ocr_text && !document.patient_id ? await listMatches(clinic.id, documentId) : [];
    return { document, matches };
  });
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("documents.title")} locale={locale} />;
  const { document, matches } = result.data;
  const name = document.original_filename ?? t("documents.untitled");
  const fields = { document_id: document.id };
  const file = `/api/documents/${document.id}`;

  return (
    <div className="max-w-6xl">
      <Link href="/documents" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="size-3.5" aria-hidden />
        {t("documents.back")}
      </Link>
      <PageHeading
        title={name}
        subtitle={`${word(t, "documents.kind", document.kind)} · ${word(t, "documents.status", document.status)} · ${stamp(locale).format(new Date(document.uploaded_at))}`}
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{t("documents.page")}</CardTitle>
            <Button asChild size="sm" variant="outline">
              <a href={file} download={name}>
                <Download className="size-3.5" aria-hidden />
                {t("documents.download")}
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            {document.mime_type.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element -- it must not go through an image cache
              <img src={file} alt={name} className="w-full rounded-md border" />
            ) : (
              <p className="text-muted-foreground text-sm">{t("documents.pdf")}</p>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("documents.patient")}</CardTitle>
              <p className="text-muted-foreground text-sm">{t(document.patient_id ? "documents.relink" : "documents.linkHint")}</p>
            </CardHeader>
            <CardContent className="grid gap-4">
              {document.patient_id ? (
                <Link href={`/patients/${document.patient_id}`} className="text-primary font-medium hover:underline">
                  {document.patient_name}
                </Link>
              ) : null}
              {matches.length > 0 ? (
                <div className="grid gap-2 text-sm">
                  <p>{t("documents.matches")}</p>
                  {matches.map((match) => {
                    const who = `${match.given_names} ${match.family_names} · ${match.document_number_masked}`;
                    return (
                      <div key={match.patient_id} className="bg-accent/40 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3">
                        <span className="font-medium">{who}</span>
                        <FormDialog
                          action={confirmPatient}
                          fields={{ ...fields, patient_id: match.patient_id }}
                          label={t("documents.linkShort")}
                          title={t("documents.link")}
                          description={`${name} → ${who}. ${t("documents.linkHint")}`}
                          submit={t("documents.link")}
                          cancel={t("common.keep")}
                          variant="default"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : null}
              <div>
                <PatientForm action={confirmPatient} submit={t("documents.link")} locale={locale}>
                  <input type="hidden" name="document_id" value={document.id} />
                </PatientForm>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("documents.text")}</CardTitle>
              <p className="text-muted-foreground text-sm">{t(document.kind === "typed" ? "documents.readHint" : "documents.handwritten")}</p>
            </CardHeader>
            {document.kind === "typed" ? (
              <CardContent className="grid gap-3">
                {document.ocr_text ? (
                  <p className="bg-muted/40 max-h-80 overflow-y-auto rounded-md border p-3 text-sm whitespace-pre-wrap">{document.ocr_text}</p>
                ) : (
                  <p className="text-muted-foreground text-sm">{t(document.ocr_text === null ? "documents.noText" : "documents.emptyText")}</p>
                )}
                <ActionButton action={readText} fields={fields} label={t(document.ocr_text === null ? "documents.read" : "documents.readAgain")} />
              </CardContent>
            ) : null}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("documents.index")}</CardTitle>
            </CardHeader>
            <CardContent>
              <PageForm action={saveIndex} submit={t("surgical.save")}>
                <input type="hidden" name="document_id" value={document.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label={t("documents.colDate")} name="document_date" type="date" defaultValue={document.document_date ?? ""} />
                  <TextField label={t("documents.type")} hint={t("documents.typeHint")} name="document_type" maxLength={100} defaultValue={document.document_type ?? ""} />
                </div>
              </PageForm>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <FormDialog
          action={eraseDocument}
          fields={fields}
          label={t("documents.delete")}
          title={t("documents.deleteTitle")}
          description={`${name} · ${document.patient_name ?? t("documents.unlinked")}. ${t("documents.deleteHint")}`}
          submit={t("documents.deleteConfirm")}
          cancel={t("common.keep")}
          destructive
        >
          <SelectField
            label={t("documents.deleteReason")}
            name="reason"
            options={REASONS.map((reason) => ({ value: reason, label: word(t, "documents.reason", reason) }))}
          />
        </FormDialog>
      </div>
    </div>
  );
}
