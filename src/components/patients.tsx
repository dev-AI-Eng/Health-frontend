"use client";

/** Finding a patient, and seeing how to reach one. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, Users, X } from "lucide-react";
import { toast } from "sonner";

import { FilterPanel } from "@/components/filter-panel";
import { type Action, SubmitButton, useAction } from "@/components/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { searchPatients, showContact } from "@/lib/actions";
import type { Patient } from "@/lib/api";
import type { PatientContact } from "@/lib/api-panel";
import { type Locale, translator } from "@/lib/i18n";

/**
 * One box for the name, the document or the phone, with the matches shown while staff type
 * (the client's points 13 and 15): part of any of them, without the "+57". What is typed goes
 * in the body of a request and is never part of the page's address. `children` is what shows
 * before anybody searches.
 *
 * With `onPick` the search is for choosing one patient. `autoPick` chooses the only match as
 * soon as there is one, for a list that is only being narrowed (point 14); a form that acts on
 * the patient leaves the choice to a click.
 */
export function PatientSearch({
  locale,
  onPick,
  autoPick = false,
  children,
}: {
  locale: Locale;
  onPick?: (patient: Patient) => void;
  autoPick?: boolean;
  children?: ReactNode;
}) {
  const t = translator(locale);
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ items: Patient[]; total: number } | null>(null);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  /** Answers can come back out of order; only the one for the latest text is shown. */
  const latest = useRef(0);
  /** The parent's handler, kept out of the effect so a re-render does not search again. */
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  const typed = text.trim();
  /** Two letters or digits at least, as the API asks; less is no search, not an empty one. */
  const searchable = (typed.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2;

  useEffect(() => {
    if (!searchable) return;
    const ticket = ++latest.current;
    const timer = setTimeout(() => {
      start(async () => {
        const form = new FormData();
        form.set("q", typed);
        const answer = await searchPatients(form);
        if (ticket !== latest.current) return;
        setProblem(answer.ok ? "" : answer.message);
        const [only] = answer.ok ? answer.items : [];
        if (autoPick && pick.current && only && answer.ok && answer.total === 1) {
          setFound(null);
          pick.current(only);
          return;
        }
        setFound(answer.ok ? answer : null);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [typed, searchable, autoPick]);

  return (
    <>
      <div role="search" className="mb-2 max-w-xl">
        <Label htmlFor="patient-search">{t("patients.search.any")}</Label>
        <div className="relative mt-1.5">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
          <Input
            id="patient-search"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("patients.search.anyPh")}
            autoComplete="off"
            maxLength={80}
            aria-describedby="patient-search-hint"
            className="pr-9 pl-9"
          />
          {pending ? (
            <Loader2 className="text-muted-foreground absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin" aria-label={t("patients.search.typing")} />
          ) : text ? (
            <button
              type="button"
              onClick={() => setText("")}
              aria-label={t("patients.search.clear")}
              className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded p-1"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
      <p id="patient-search-hint" className="text-muted-foreground mb-6 text-xs">
        {t("patients.search.anyHint")}
      </p>
      {searchable && problem ? (
        <p role="alert" className="text-destructive mb-6 text-sm">
          {problem}
        </p>
      ) : null}
      {searchable && found ? (
        <>
          <p role="status" className="text-muted-foreground mb-3 text-sm">
            {found.total} {t("patients.search.found")}
            {found.total > found.items.length ? `. ${t("patients.search.first").replace("{n}", String(found.items.length))}` : ""}
          </p>
          <PatientTable patients={found.items} locale={locale} onPick={onPick} />
        </>
      ) : (
        children
      )}
    </>
  );
}

export type ChosenPatient = Pick<Patient, "id" | "given_names" | "family_names" | "document_type" | "document_number_masked">;

/** Who was chosen, and the way to choose somebody else. */
export function PatientChosen({ patient, children }: { patient: ChosenPatient; children: ReactNode }) {
  return (
    <div className="bg-accent/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
      <div>
        <p className="font-medium">
          {patient.given_names} {patient.family_names}
        </p>
        <p className="text-muted-foreground font-mono text-xs">
          {patient.document_type} {patient.document_number_masked}
        </p>
      </div>
      {children}
    </div>
  );
}

/** A form about one patient: who, by searching, and then the rest of it. */
export function PatientForm({
  action,
  submit,
  locale,
  children,
}: {
  action: Action;
  submit: string;
  locale: Locale;
  children?: ReactNode;
}) {
  const t = translator(locale);
  const [patient, setPatient] = useState<Patient | null>(null);
  const { pending, onSubmit } = useAction(action, () => setPatient(null));
  if (!patient) return <PatientSearch locale={locale} onPick={setPatient} />;
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <PatientChosen patient={patient}>
        <span className="flex flex-wrap items-center gap-3">
          <Link href={`/patients/${patient.id}`} target="_blank" className="text-primary text-sm hover:underline">
            {t("modules.openRecord")}
          </Link>
          <Button type="button" variant="link" size="sm" disabled={pending} onClick={() => setPatient(null)}>
            {t("book.changePatient")}
          </Button>
        </span>
      </PatientChosen>
      <input type="hidden" name="patient_id" value={patient.id} />
      {children}
      <SubmitButton pending={pending} label={submit} className="justify-self-start" />
    </form>
  );
}

/**
 * Narrows a list to one patient, found by name, document or phone. The address carries the
 * patient's internal id and never what was typed.
 */
export function PatientFilter({
  locale,
  path,
  query,
  patient,
  param = "patient",
  active,
  children,
}: {
  locale: Locale;
  path: string;
  /** The other filters of the page, which stay. */
  query: Record<string, string | undefined>;
  patient: ChosenPatient | null;
  param?: string;
  /** How many of the page's own filters are on. */
  active?: number;
  /** The page's own filters, which sit with the search. */
  children?: ReactNode;
}) {
  const t = translator(locale);
  const router = useRouter();
  const href = (id?: string) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...query, [param]: id })) if (value) params.set(key, value);
    return `${path}?${params}`;
  };
  return (
    <>
      {patient ? (
        <div className="mb-5">
          <PatientChosen patient={patient}>
            <Link href={href()} className="text-primary text-sm hover:underline">
              {t("patients.search.everyone")}
            </Link>
          </PatientChosen>
        </div>
      ) : null}
      {!patient || children ? (
        <FilterPanel label={t(patient ? "common.filters" : "common.searchFilters")} active={active}>
          {patient ? null : <PatientSearch locale={locale} autoPick onPick={(found) => router.push(href(found.id))} />}
          {children}
        </FilterPanel>
      ) : null}
    </>
  );
}

export function PatientTable({
  patients,
  locale,
  onPick,
}: {
  patients: Patient[];
  locale: Locale;
  onPick?: (patient: Patient) => void;
}) {
  const t = translator(locale);
  if (patients.length === 0) {
    return (
      <Card className="py-0">
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Users className="text-muted-foreground size-6" aria-hidden />
          <p className="text-muted-foreground max-w-sm text-sm">{t("patients.noMatch")}</p>
        </div>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden py-0">
      <Table stack>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t("patients.col.patient")}</TableHead>
            <TableHead>{t("patients.col.document")}</TableHead>
            <TableHead className="text-right">{t("patients.col.age")}</TableHead>
            <TableHead>{t("patients.col.mobile")}</TableHead>
            {onPick ? (
              <TableHead className="text-right">{t("appointments.col.actions")}</TableHead>
            ) : (
              <>
                <TableHead>{t("patients.col.email")}</TableHead>
                <TableHead>{t("patients.col.eps")}</TableHead>
                <TableHead>{t("patients.col.secondary")}</TableHead>
              </>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => (
            <TableRow key={patient.id}>
              <TableCell className="font-medium">
                <Link href={`/patients/${patient.id}`} className="hover:text-primary underline-offset-4 hover:underline">
                  {patient.given_names} {patient.family_names}
                </Link>
                {/* A minor's appointments are arranged with a guardian. */}
                {patient.is_minor ? (
                  <Badge variant="secondary" className="ml-2 text-[11px]">
                    {t("patients.minor")}
                  </Badge>
                ) : null}
              </TableCell>
              <TableCell label={t("patients.col.document")} className="text-muted-foreground font-mono text-xs">
                {patient.document_type} {patient.document_number_masked}
              </TableCell>
              <TableCell label={t("patients.col.age")} className="text-muted-foreground text-right tabular-nums">{patient.age ?? "—"}</TableCell>
              <TableCell label={t("patients.col.mobile")} className="text-muted-foreground font-mono text-xs">{patient.phone_masked ?? "—"}</TableCell>
              {onPick ? (
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onPick(patient)}
                    aria-label={`${t("patients.choose")} ${patient.given_names} ${patient.family_names}`}
                  >
                    {t("patients.choose")}
                  </Button>
                </TableCell>
              ) : (
                <>
                  <TableCell label={t("patients.col.email")} className="text-muted-foreground max-w-[14rem] truncate">{patient.email_masked ?? "—"}</TableCell>
                  <TableCell label={t("patients.col.eps")} className="text-muted-foreground">{patient.eps ?? "—"}</TableCell>
                  <TableCell label={t("patients.col.secondary")}>
                    {patient.secondary_contact_name ?? "—"}{" "}
                    <span className="text-muted-foreground font-mono text-xs">{patient.secondary_contact_phone_masked ?? ""}</span>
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

/** One patient's contact in full, asked for with a click so that it can be recorded. */
export function ShowContact({ patientId, escalationId, locale }: { patientId: string; escalationId?: string; locale: Locale }) {
  const t = translator(locale);
  const [contact, setContact] = useState<PatientContact | null>(null);
  const [pending, start] = useTransition();

  if (!contact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const answer = await showContact(patientId, escalationId);
              if (answer.ok) setContact(answer.contact);
              else toast.error(answer.message);
            })
          }
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
          {t("contact.show")}
        </Button>
        <span className="text-muted-foreground text-xs">{t("contact.hint")}</span>
      </div>
    );
  }
  const none = <span className="text-muted-foreground">{t("contact.none")}</span>;
  return (
    <dl aria-live="polite" className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr] sm:justify-start">
      <dt className="text-muted-foreground">{t("contact.phone")}</dt>
      <dd>
        {contact.phone_e164 ? (
          <>
            <a href={`tel:${contact.phone_e164}`} className="text-primary font-medium hover:underline">
              {contact.phone_e164}
            </a>
            {" · "}
            <a href={`https://wa.me/${contact.phone_e164.slice(1)}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              {t("contact.whatsapp")}
            </a>
          </>
        ) : (
          none
        )}
      </dd>
      <dt className="text-muted-foreground">{t("contact.document")}</dt>
      <dd>
        {contact.document_type} {contact.document_number}
      </dd>
      <dt className="text-muted-foreground">{t("contact.email")}</dt>
      <dd className="break-all">
        {contact.email ? (
          <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
            {contact.email}
          </a>
        ) : (
          none
        )}
      </dd>
      <dt className="text-muted-foreground">{t("contact.secondary")}</dt>
      <dd>
        {contact.secondary_contact_name || contact.secondary_contact_phone
          ? [contact.secondary_contact_name, contact.secondary_contact_phone].filter(Boolean).join(" · ")
          : none}
      </dd>
    </dl>
  );
}
