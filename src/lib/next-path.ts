/** The first page after signing in, when no other was asked for. */
export const HOME = "/overview";

const HERE = "http://here.invalid";

/**
 * Where `next` may send somebody who has just signed in: a page of this site, or home.
 *
 * Parsed and not only looked at. A browser reads "/\t/evil.com", "/\evil.com" and
 * "/.//evil.com" as another site, and each of them starts with a single slash.
 */
export function nextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return HOME;
  try {
    const url = new URL(value, HERE);
    const path = url.pathname + url.search;
    return url.origin === HERE && !path.startsWith("//") ? path : HOME;
  } catch {
    return HOME;
  }
}
