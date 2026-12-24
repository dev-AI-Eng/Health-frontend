import "server-only";

import { unstable_rethrow } from "next/navigation";

import { ApiError } from "@/lib/api";
import { spanishOf } from "@/lib/errors";
import { requireSession, type Session } from "@/lib/session";

/** What a form gets back. `ok: false` always carries something to display. */
export type ActionResult =
  | { ok: true; message: string }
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
    return await act(await requireSession());
  } catch (error) {
    unstable_rethrow(error); // the redirect to sign in
    console.error(`[action] ${error instanceof Error ? error.message : String(error)}`);
    return {
      ok: false,
      message: spanishOf(error, otherwise),
      requestId: error instanceof ApiError ? error.requestId : undefined,
    };
  }
}
