import type { Change } from "./api.ts";
import type { CopyKey, T } from "./i18n.ts";

/** The words for a code, or the code itself when this file has not learned it. */
export function word(t: T, group: string, code: string): string {
  const key = `${group}.${code}`;
  const text = t(key as CopyKey);
  return text === key ? code : text;
}

/**
 * "Confirmada por el paciente · WhatsApp": what happened, who did it and through which door.
 * A cancellation also says whose side it came from (the client's point 16): "Cancelado por
 * paciente", "Cancelado por la clínica" or "Cambio de médico", before who pressed the button.
 */
export function inWords(change: Change, t: T): string {
  // What the system does over WhatsApp is the agent at work, which is what a clinic calls it.
  const actor =
    change.actor === "system" && change.channel === "whatsapp"
      ? t("change.actor.agent")
      : change.actor_name ?? word(t, "change.actor", change.actor);
  const side =
    change.kind === "cancelled" && change.cancelled_by ? `${word(t, "change.side", change.cancelled_by)} · ` : "";
  const what = `${side}${word(t, "change", change.kind)} ${t("change.by")} ${actor}`;
  return change.channel ? `${what} · ${word(t, "change.channel", change.channel)}` : what;
}
