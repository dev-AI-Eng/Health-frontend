import "server-only";

import { ApiError, type Call, requestLocale, send } from "@/lib/api";
import { genericMessage } from "@/lib/error-copy";
import { currentSession } from "@/lib/session";

/**
 * Pass a file from the API to the browser, for whoever is signed in.
 *
 * The clinic comes from the session and never from the address. The API records the download.
 */
export async function download(path: string, params: Call["params"]): Promise<Response> {
  const say = (text: string, status: number) =>
    new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  try {
    const session = await currentSession();
    if (!session) return say(genericMessage(401, await requestLocale()), 401);
    // The file is built in the dashboard's language; the API labels it accordingly.
    const file = await send(path, {
      clinicId: session.clinic.id,
      params: { ...params, locale: await requestLocale() },
      timeoutMs: 120_000,
    });
    const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    for (const name of ["content-type", "content-disposition", "content-length"]) {
      const value = file.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(file.body, { headers });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(`[download] ${error.message}`);
    return say(error.spanish, error.status || 503);
  }
}

/** The named filters of an address, and nothing else it may carry. */
export function pick(query: URLSearchParams, names: readonly string[]): Record<string, string> {
  return Object.fromEntries(names.flatMap((name) => (query.get(name) ? [[name, query.get(name) as string]] : [])));
}
