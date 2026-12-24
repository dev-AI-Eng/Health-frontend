"use client";

/**
 * The interactive pieces: forms and buttons that call a Server Action.
 *
 * These are the only client components. Everything else renders on the server,
 * so patient data reaches the browser only as the fields a page chose to show.
 *
 * NO BROWSER DIALOGS
 * ------------------
 * No `alert` and no `confirm`. Both block the page, cannot be styled, print
 * "localhost:3000 says" above the message, and on a reception desk two of them
 * queue behind each other with no indication of which belongs to what.
 *
 * Outcomes arrive as a toast, mounted once in the layout. A destructive action
 * asks in a dialog that names the patient, because "Cancel this appointment?"
 * with no name is a question nobody can answer safely with a queue in front of
 * them.
 */

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useRef, useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { SelectField, TextField } from "@/components/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ActionResult } from "@/lib/action-result";

export type Action = (form: FormData) => Promise<ActionResult>;

/**
 * Show an action's outcome.
 *
 * A refusal is a warning rather than an error: "that time is taken" is the
 * system working, and a red banner would teach staff to distrust the screen.
 * The request id goes in the description, where it can be read out over the
 * phone without dominating the message.
 */
export function report(result: ActionResult) {
  if (result.ok) {
    toast.success(result.message, { icon: <Check className="size-4" /> });
    return;
  }
  toast.warning(result.message, {
    description: result.requestId ? `ref: ${result.requestId}` : undefined,
  });
}

/** Submit a form to an action, keeping what was typed when the answer is no. */
export function useAction(action: Action, done?: () => void) {
  const [pending, start] = useTransition();
  return {
    pending,
    // Not the form's `action`: React empties the fields after one of those, refused or not.
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      start(async () => {
        const result = await action(form);
        report(result);
        if (result.ok) done?.();
      });
    },
  };
}

/** The button that sends a form: says it is working, and cannot be pressed twice. */
export function SubmitButton({
  pending,
  label,
  destructive = false,
  className,
}: {
  pending: boolean;
  label: string;
  destructive?: boolean;
  className?: string;
}) {
  return (
    <Button type="submit" disabled={pending} variant={destructive ? "destructive" : "default"} className={className}>
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

/** A form that stays on the page. */
export function PageForm({
  action,
  submit,
  children,
  reset = false,
}: {
  action: Action;
  submit: string;
  children: ReactNode;
  /** Empties the fields once it worked: a password, a code. */
  reset?: boolean;
}) {
  const [generation, setGeneration] = useState(0);
  const { pending, onSubmit } = useAction(action, () => reset && setGeneration((n) => n + 1));
  return (
    <form key={generation} onSubmit={onSubmit} className="grid gap-4">
      {children}
      <SubmitButton pending={pending} label={submit} className="justify-self-start" />
    </form>
  );
}

/**
 * An action that asks first, in a dialog that names what it will affect, with whatever fields
 * it needs. It can show the patient's name and the appointment time, so the person clicking
 * knows which of twelve rows they are about to change.
 */
export function FormDialog({
  action,
  fields = {},
  label,
  title,
  description,
  submit,
  cancel,
  destructive = false,
  variant = "outline",
  children,
}: {
  action: Action;
  /** What travels with the form and is not asked. */
  fields?: Record<string, string | number>;
  label: string;
  title: string;
  description: string;
  submit: string;
  cancel: string;
  destructive?: boolean;
  variant?: "outline" | "default" | "ghost";
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { pending, onSubmit } = useAction(action, () => setOpen(false));

  return (
    <>
      <Button
        type="button"
        variant={destructive ? "ghost" : variant}
        size="sm"
        onClick={() => setOpen(true)}
        className={destructive ? "text-destructive hover:text-destructive" : undefined}
      >
        {label}
      </Button>

      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4">
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            {children}
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
                {cancel}
              </Button>
              <SubmitButton pending={pending} label={submit} destructive={destructive} />
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export interface Choice {
  value: string;
  label: string;
}

/**
 * The new-appointment form, for a patient already chosen.
 *
 * Duration follows the appointment type rather than being typed: how long a
 * consultation takes is the clinic's decision, and letting a receptionist set
 * it is how a 20-minute appointment lands in a 10-minute slot.
 */
export function BookingForm({
  action,
  patientId,
  doctors,
  locations,
  types,
  defaultDate,
  labels,
  children,
}: {
  action: Action;
  patientId: string;
  doctors: Choice[];
  locations: Choice[];
  types: (Choice & { minutes: number })[];
  defaultDate: string;
  labels: Record<"doctor" | "site" | "type" | "date" | "time" | "select" | "minutes" | "submit", string>;
  /** The box for a time outside the doctor's hours. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const [typeId, setTypeId] = useState(types[0]?.value ?? "");
  // Names this form and not only its contents: sent twice it books once, and the same time
  // booked again after a cancellation is a new appointment.
  const nonce = useRef("");
  const { pending, onSubmit } = useAction(
    (form) => {
      nonce.current ||= crypto.randomUUID();
      form.set("idempotency_key", `form-${nonce.current}-${form.get("doctor_id")}-${form.get("date")}-${form.get("time")}`);
      return action(form);
    },
    () => router.push("/appointments"),
  );
  const minutes = types.find((type) => type.value === typeId)?.minutes ?? 20;

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <input type="hidden" name="patient_id" value={patientId} />
      <input type="hidden" name="duration_minutes" value={minutes} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label={labels.doctor} name="doctor_id" required defaultValue="" options={[{ value: "", label: labels.select }, ...doctors]} />
        <SelectField label={labels.site} name="location_id" required options={locations} />
        <SelectField
          label={labels.type}
          name="appointment_type_id"
          required
          value={typeId}
          onChange={(event) => setTypeId(event.target.value)}
          options={types.map((type) => ({ value: type.value, label: `${type.label} · ${type.minutes} ${labels.minutes}` }))}
        />
        <span className="hidden sm:block" />
        <TextField label={labels.date} name="date" type="date" required defaultValue={defaultDate} />
        <TextField label={labels.time} name="time" type="time" required step={300} defaultValue="09:00" />
      </div>
      {children}
      <SubmitButton pending={pending} label={labels.submit} className="justify-self-start" />
    </form>
  );
}
