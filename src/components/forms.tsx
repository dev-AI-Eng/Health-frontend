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
import { type FormEvent, type ReactNode, useState, useTransition } from "react";
import { Check, Loader2, Square } from "lucide-react";
import { toast } from "sonner";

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
  const router = useRouter();
  return {
    pending,
    // Not the form's `action`: React empties the fields after one of those, refused or not.
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      start(async () => {
        const result = await action(form);
        report(result);
        if (!result.ok) return;
        done?.();
        if (result.to) router.push(result.to);
      });
    },
  };
}

/** The button that sends a form: says it is working, and cannot be pressed twice. */
export function SubmitButton({
  pending,
  label,
  destructive = false,
  size,
  className,
}: {
  pending: boolean;
  label: string;
  destructive?: boolean;
  size?: "lg";
  className?: string;
}) {
  return (
    <Button type="submit" disabled={pending} variant={destructive ? "destructive" : "default"} size={size} className={className}>
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

/** One click, one action, for what is undone by clicking again. `pressed` makes it a switch. */
export function ActionButton({
  action,
  fields,
  label,
  pressed,
}: {
  action: Action;
  fields: Record<string, string>;
  label: string;
  pressed?: boolean;
}) {
  const { pending, onSubmit } = useAction(action);
  return (
    <form onSubmit={onSubmit}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" size="sm" variant={pressed ? "default" : "outline"} disabled={pending} aria-pressed={pressed}>
        {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
        {pending || pressed === undefined ? null : pressed ? (
          <Check className="size-3.5" aria-hidden />
        ) : (
          <Square className="size-3.5" aria-hidden />
        )}
        {label}
      </Button>
    </form>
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
