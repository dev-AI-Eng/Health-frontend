/**
 * The Spanish sentence an error should put on screen.
 *
 * Anything carrying its own `spanish` wrote it deliberately. Anything else is
 * a bug we did not anticipate -- a null dereference, a bad JSON shape -- and
 * its message is English and about our code, so the screen gets the generic
 * line and the log gets the real thing.
 */
export function spanishOf(
  error: unknown,
  otherwise = "Ocurrió un error inesperado. Intente de nuevo en unos minutos.",
): string {
  if (
    error !== null &&
    typeof error === "object" &&
    "spanish" in error &&
    typeof error.spanish === "string"
  ) {
    return error.spanish;
  }
  return otherwise;
}
