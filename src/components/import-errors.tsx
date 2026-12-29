/**
 * Every row that will not import, on the same page as "Review all rows" (the client's point
 * 12a, 29 December): sheet, row, column, the value found and the reason, a "Fix" on each row,
 * and the list as an Excel file. An error that has to be looked for is an error left unfixed,
 * and a patient whose row is left out is a patient the agent never writes to.
 */

import { AlertTriangle, CheckCircle2, Download } from "lucide-react";

import { Empty } from "@/components/page";
import { RowCorrection, RowStatus } from "@/components/row-review";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { correctImportRow } from "@/lib/actions";
import type { ImportErrorLine, ImportRow } from "@/lib/api-import";
import type { T } from "@/lib/i18n";

export function ImportErrors({
  sessionId,
  lines,
  rows,
  t,
}: {
  sessionId: string;
  lines: ImportErrorLine[];
  rows: ImportRow[];
  t: T;
}) {
  const key = (sheet: string, row: number) => `${sheet}\u0000${row}`;
  const byRow = new Map(rows.map((row) => [key(row.sheet ?? "", row.row_number), row]));
  const failing = new Set(lines.map((line) => key(line.sheet, line.row_number)));
  const review = rows.filter((row) => row.status === "review").length;
  const invalid = rows.filter((row) => row.status === "invalid").length;
  /** The "Fix" button goes on the first line of each row, not on every problem in it. */
  const seen = new Set<string>();

  return (
    <Card id="errores" className="mt-6 scroll-mt-6">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="size-4 text-amber-600" />
            {t("import.errorsTitle")}
            {failing.size > 0 ? (
              <span className="text-muted-foreground text-sm font-normal">
                · {t("import.errorCount").replace("{n}", String(failing.size))}:{" "}
                {t("import.errorSplit")
                  .replace("{review}", String(review))
                  .replace("{invalid}", String(invalid))}
              </span>
            ) : null}
          </CardTitle>
          {failing.size > 0 ? (
            <p className="text-muted-foreground mt-1 text-sm">
              {t("import.errorsNotImported")} {t("import.errorsHint")}
            </p>
          ) : null}
        </div>
        {failing.size > 0 ? (
          <a
            href={`/api/import/${sessionId}/errors`}
            className="border-input hover:bg-accent inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium"
          >
            <Download className="size-4" />
            {t("import.downloadErrors")}
          </a>
        ) : null}
      </CardHeader>
      <CardContent className="px-0">
        {lines.length === 0 ? (
          <Empty icon={<CheckCircle2 className="size-5" />}>{t("import.noErrors")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("import.col.sheet")}</TableHead>
                  <TableHead className="text-right">{t("import.rowNumber")}</TableHead>
                  <TableHead>{t("import.col.column")}</TableHead>
                  <TableHead>{t("import.col.value")}</TableHead>
                  <TableHead>{t("import.rowStatus")}</TableHead>
                  <TableHead>{t("import.col.reason")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => {
                  const id = key(line.sheet, line.row_number);
                  const row = byRow.get(id);
                  const first = !seen.has(id);
                  seen.add(id);
                  return (
                    <TableRow key={`${id}-${index}`}>
                      <TableCell className="text-xs">{line.sheet}</TableCell>
                      <TableCell className="text-right tabular-nums">{line.row_number}</TableCell>
                      <TableCell className="text-xs">{line.column ?? t("import.wholeRow")}</TableCell>
                      <TableCell className="max-w-40 truncate font-mono text-xs">{line.value || "—"}</TableCell>
                      <TableCell>
                        <RowStatus
                          status={line.status}
                          label={line.status === "review" ? t("import.review") : t("import.invalid")}
                        />
                      </TableCell>
                      <TableCell className="max-w-sm text-xs whitespace-normal">{line.reason}</TableCell>
                      <TableCell className="text-right">
                        {first && row ? (
                          <RowCorrection
                            action={correctImportRow}
                            sessionId={sessionId}
                            sheet={line.sheet}
                            row={row}
                            labels={{
                              correct: t("rows.correct"),
                              correcting: t("rows.correcting"),
                              title: t("import.rowNumber"),
                              hint: t("rows.correctHint"),
                              cancel: t("common.keep"),
                            }}
                          />
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** The four steps, and that nothing is saved until the last one (point 10). */
export function ImportSteps({ t }: { t: T }) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {t("import.stepsTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>{t("import.step1")}</li>
          <li>{t("import.step2")}</li>
          <li>{t("import.step3")}</li>
          <li>{t("import.step4")}</li>
        </ol>
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {t("import.onHold")}
        </p>
      </CardContent>
    </Card>
  );
}
