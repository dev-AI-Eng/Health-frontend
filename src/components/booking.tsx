"use client";

/** The new-appointment form: who it is for, then when and with whom, on one page. */

import Link from "next/link";
import { type FormEvent, type ReactNode, useRef, useState, useTransition } from "react";
import { CalendarCheck } from "lucide-react";

import { SelectField, TextField } from "@/components/fields";
import { report, SubmitButton } from "@/components/forms";
import { type ChosenPatient, PatientChosen, PatientSearch } from "@/components/patients";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/lib/api";
import type { ActionResult } from "@/lib/action-result";
import { type CopyKey, type Locale, translator } from "@/lib/i18n";
import { dayHref, stamp } from "@/lib/when";

export interface Choice {
  value: string;
  label: string;
}

/** 10 to 60 minutes in steps of 5: the lengths the API accepts beside the type's own. */
const DURATIONS = Array.from({ length: 11 }, (_, index) => 10 + index * 5);

const FIELDS: readonly (readonly [string, CopyKey])[] = [
  ["patient_id", "book.patient"],
  ["doctor_id", "book.doctor"],
  ["location_id", "book.site"],
  ["appointment_type_id", "book.type"],
  ["duration_minutes", "book.duration"],
  ["date", "book.date"],
  ["time", "book.time"],
];

/** A time chosen elsewhere, such as a free slot on a doctor's page (the client's point 21). */
export interface Preset {
  doctor_id?: string;
  appointment_type_id?: string;
  date?: string;
  time?: string;
}

export function BookingForm({
  action,
  initialPatient,
  preset = {},
  doctors,
  locations,
  types,
  locale,
  children,
}: {
  action: (form: FormData) => Promise<ActionResult & { booked?: Appointment }>;
  initialPatient: ChosenPatient | null;
  preset?: Preset;
  doctors: Choice[];
  locations: Choice[];
  types: (Choice & { minutes: number })[];
  locale: Locale;
  /** The box for a time outside the doctor's hours. */
  children?: ReactNode;
}) {
  const t = translator(locale);
  const [patient, setPatient] = useState(initialPatient);
  const [minutes, setMinutes] = useState(
    String(types.find((type) => type.value === preset.appointment_type_id)?.minutes ?? ""),
  );
  const [time, setTime] = useState(preset.time ?? "");
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState("");
  const [booked, setBooked] = useState<Appointment | null>(null);
  // A new one empties every field that keeps its own value.
  const [generation, setGeneration] = useState(0);
  const [pending, start] = useTransition();
  // Names this form and not only its contents: sent twice it books once, and the same time
  // booked again after a cancellation is a new appointment.
  const nonce = useRef("");

  const typeOf = (id: string) => types.find((type) => type.value === id);
  const error = (name: string) => {
    const label = FIELDS.find(([field]) => field === name)?.[1];
    return label && missing.has(name) ? `${t("book.complete")}: ${t(label)}` : undefined;
  };
  const lengths = [...new Set([...DURATIONS, ...types.map((type) => type.minutes)])].sort((a, b) => a - b);
  const empty = { value: "", label: t("book.select") };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (patient) form.set("patient_id", patient.id);
    const without = FIELDS.map(([name]) => name).filter((name) => !form.get(name));
    setMissing(new Set(without));
    setProblem("");
    setBooked(null);
    if (without.length > 0) return;
    const reason = String(form.get("override_reason") ?? "").trim();
    if (reason && reason.length < 10) {
      setProblem(t("book.overrideShort"));
      return;
    }
    nonce.current ||= crypto.randomUUID();
    form.set("idempotency_key", `form-${nonce.current}-${form.get("doctor_id")}-${form.get("date")}-${form.get("time")}`);
    start(async () => {
      const result = await action(form);
      report(result);
      if (!result.ok) {
        // What was typed stays: only the date or the time usually has to change.
        setProblem(result.message);
        return;
      }
      nonce.current = "";
      setBooked(result.booked ?? null);
    });
  }

  function forAnother() {
    setPatient(null);
    setTime("");
    setBooked(null);
    setProblem("");
    setMissing(new Set());
  }

  function clear() {
    forAnother();
    setMinutes("");
    setGeneration((n) => n + 1);
  }

  return (
    <div className="grid gap-5">
      {booked ? (
        <div role="status" className="grid gap-3 rounded-lg border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900 dark:bg-teal-950/30">
          <p className="flex items-center gap-2 font-semibold">
            <CalendarCheck className="size-4 text-teal-700 dark:text-teal-300" aria-hidden />
            {t("book.done")}
          </p>
          <p className="text-sm">
            {booked.patient_name} · {stamp(locale).format(new Date(booked.start))} · {booked.duration_minutes} {t("book.minutes")}
            <br />
            {booked.doctor_name} · {booked.location_name} · {booked.appointment_type}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link href={`${dayHref(booked.start)}&patient=${booked.patient_id}`}>{t("book.see")}</Link>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={forAnother}>
              {t("book.another")}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={clear}>
              {t("patients.search.clear")}
            </Button>
          </div>
        </div>
      ) : null}

      <section aria-label={t("book.patient")}>
        {patient ? (
          <PatientChosen patient={patient}>
            <Button type="button" variant="link" size="sm" onClick={() => setPatient(null)}>
              {t("book.changePatient")}
            </Button>
          </PatientChosen>
        ) : (
          <>
            <h2 className="mb-3 text-sm font-semibold">{t("book.patient")}</h2>
            <PatientSearch
              locale={locale}
              onPick={(found) => {
                setPatient(found);
                setMissing((before) => new Set([...before].filter((name) => name !== "patient_id")));
              }}
            />
            {error("patient_id") ? (
              <p role="alert" className="text-destructive text-sm font-medium">
                {error("patient_id")}
              </p>
            ) : null}
          </>
        )}
      </section>

      {/* `noValidate`: the messages are ours, in Spanish whatever the browser's language. */}
      <form key={generation} noValidate onSubmit={onSubmit} className="grid gap-5 border-t pt-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label={t("book.doctor")} name="doctor_id" required defaultValue={preset.doctor_id ?? ""} options={[empty, ...doctors]} error={error("doctor_id")} />
          <SelectField label={t("book.site")} name="location_id" required defaultValue="" options={[empty, ...locations]} error={error("location_id")} />
          <SelectField
            label={t("book.type")}
            name="appointment_type_id"
            required
            defaultValue={preset.appointment_type_id ?? ""}
            onChange={(event) => setMinutes(String(typeOf(event.target.value)?.minutes ?? ""))}
            options={[empty, ...types]}
            error={error("appointment_type_id")}
          />
          <SelectField
            label={t("book.duration")}
            name="duration_minutes"
            required
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            options={[empty, ...lengths.map((length) => ({ value: String(length), label: `${length} ${t("book.minutes")}` }))]}
            hint={t("book.durationHint")}
            error={error("duration_minutes")}
          />
          <TextField label={t("book.date")} name="date" type="date" required defaultValue={preset.date} error={error("date")} />
          <TextField label={t("book.time")} name="time" type="time" required step={300} value={time} onChange={(event) => setTime(event.target.value)} error={error("time")} />
        </div>
        {children}
        {problem ? (
          <p role="alert" className="text-destructive text-sm font-medium">
            {problem}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <SubmitButton pending={pending} label={t("action.book")} />
          <Button type="button" variant="outline" disabled={pending} onClick={clear}>
            {t("patients.search.clear")}
          </Button>
        </div>
      </form>
    </div>
  );
}
