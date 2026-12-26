import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";

import { ApiError } from "@/lib/api";
import { spanishOf } from "@/lib/errors";
import { currentLocale } from "@/lib/locale";
import { englishMessage } from "@/lib/message-copy";
import { requireSession, type Session } from "@/lib/session";

/** What a form gets back. `ok: false` always carries something to display. */
export type ActionResult =
  | { ok: true; message: string; /** Where to go, when the page it was done on is gone. */ to?: string }
  | { ok: false; message: string; requestId?: string };

/** A field the form was sent without. Says which one. */
export class MissingField extends Error {
  readonly spanish: string;
  constructor(label: string) {
    super(`missing: ${label}`);
    this.spanish = `Falta ${label}.`;
  }
}

/** Read one required field from a form, or explain which one is missing. */
export function required(form: FormData, name: string, label: string): string {
  const value = optional(form, name);
  if (value === undefined) throw new MissingField(label);
  return value;
}

/** A field that may be left empty, trimmed. */
export function optional(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

/** The same answer, with its sentence in the language the panel is being read in. */
export async function worded<T extends object>(answer: T): Promise<T> {
  if (!("message" in answer) || typeof answer.message !== "string") return answer;
  return (await currentLocale()) === "en" ? { ...answer, message: englishMessage(answer.message) } : answer;
}

/**
 * Do one thing for the signed-in person, and turn whatever goes wrong into a sentence.
 *
 * An action returns rather than throws: an exception that crosses to the browser arrives
 * as a digest with the message stripped, and "ese horario ya está ocupado" is what the
 * receptionist needs. 409 is not a fault here: somebody else took that time first.
 */
export async function attempt<T extends { ok: boolean }>(
  otherwise: string,
  act: (session: Session) => Promise<T>,
): Promise<T | { ok: false; message: string; requestId?: string }> {
  try {
    return await worded(await act(await requireSession()));
  } catch (error) {
    unstable_rethrow(error); // the redirect to sign in
    console.error(`[action] ${error instanceof Error ? error.message : String(error)}`);
    return worded({
      ok: false as const,
      message: spanishOf(error, otherwise),
      requestId: error instanceof ApiError ? error.requestId : undefined,
    });
  }
}

/** It worked, and the change shows on every screen: the list, the badge, the overview. */
export function done(message: string): { ok: true; message: string } {
  revalidatePath("/", "layout");
  return { ok: true, message };
}

/**
 * The date and the time of a form as an instant with Colombia's offset.
 *
 * The form collects what a receptionist reads off the wall clock, and the offset is added
 * here rather than in the browser, because a laptop set to another zone would otherwise book
 * the wrong hour. Colombia is UTC-5 all year.
 */
export const instant = (form: FormData): string =>
  `${required(form, "date", "la fecha")}T${required(form, "time", "la hora")}:00-05:00`;
