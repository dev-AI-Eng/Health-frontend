/**
 * Names shared with the API, or between the server and the browser.
 *
 * Importable from both server and client code, unlike the modules marked `server-only`.
 */

/** Must match `SESSION_COOKIE` in the API's `src/api/dependencies.py`. */
export const SESSION_COOKIE_NAME = "clinic_session";

/** Light or dark. The toggle writes it; the server reads it, so the first paint is right. */
export const THEME_COOKIE_NAME = "dashboard_theme";

/** The page being rendered, which a server component cannot otherwise know. Set in `proxy.ts`. */
export const PATH_HEADER = "x-page-path";

/** What the audit log can be narrowed by, on the screen and in its file. */
export const AUDIT_FILTERS = [
  "date_from",
  "date_to",
  "action",
  "actor_kind",
  "user_id",
  "patient_id",
  "resource",
] as const;
