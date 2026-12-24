/**
 * Fetch a page's data, or get back something the page can render instead.
 *
 * Every page needs the same three things: the session, its own data, and a way
 * to fail that leaves a readable screen rather than a 500. This is that, once,
 * so a new page cannot forget the third one.
 *
 * The discriminated return is the point. A page handles `ok: false` because
 * TypeScript will not let it reach `.data` without checking, which is a
 * stronger guarantee than remembering to write a try/catch.
 */
import "server-only";

import { unstable_rethrow } from "next/navigation";

import { ApiError } from "@/lib/api";
import { spanishOf } from "@/lib/errors";
import { requireSession, type Session } from "@/lib/session";

export type Loaded<T> =
  | { ok: true; session: Session; data: T }
  | { ok: false; spanish: string; requestId?: string };

/**
 * Find out whose session it is, then load one page's data for their clinic.
 *
 * The English detail is logged here and nowhere else, so there is one place to
 * point at when asked where the technical message went.
 */
export async function load<T>(
  /** Named for the log line, so a failure says which screen it was. */
  screen: string,
  fetcher: (clinic: Session["clinic"], session: Session) => Promise<T>,
): Promise<Loaded<T>> {
  try {
    const session = await requireSession();
    return { ok: true, session, data: await fetcher(session.clinic, session) };
  } catch (error) {
    // The redirect to sign in is thrown, and is not a failure.
    unstable_rethrow(error);
    console.error(`[${screen}] ${error instanceof Error ? error.message : String(error)}`);
    return {
      ok: false,
      spanish: spanishOf(error),
      requestId: error instanceof ApiError ? error.requestId : undefined,
    };
  }
}
