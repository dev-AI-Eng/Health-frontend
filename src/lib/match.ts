/** What a person typed against what is on the row: any order, no accents, a phone with or without spaces. */

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function matches(typed: string, values: readonly (string | null | undefined)[]): boolean {
  const row = plain(values.filter(Boolean).join(" "));
  const digits = typed.replace(/[\s().+-]/g, "");
  if (/^\d{4,}$/.test(digits)) return row.replace(/\D/g, "").includes(digits);
  return plain(typed).split(/\s+/).every((word) => row.includes(word));
}

/** The numbered options of a message to a patient: "1 - Confirmo", "6. Cancelar la cita". */
export function optionsOf(message: string | null): { number: string; label: string }[] {
  return [...(message ?? "").matchAll(/^(\d{1,2})(?:\.| -) (.+)$/gm)].map(([, number = "", label = ""]) => ({ number, label }));
}
