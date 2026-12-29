import assert from "node:assert/strict";
import { test } from "node:test";

import { inWords, word } from "./change.ts";
import { translator } from "./i18n.ts";

const t = translator("es");
const change = { at: "", kind: "confirmed", actor: "patient", actor_name: null, channel: "whatsapp", reason: null, cancelled_by: null };

test("says who changed an appointment and through which channel", () => {
  assert.equal(inWords(change, t), "Confirmada por el paciente · WhatsApp");
  assert.equal(inWords({ ...change, actor: "system", kind: "offered" }, t), "Horario ofrecido por el agente · WhatsApp");
  assert.equal(
    inWords({ ...change, actor: "staff", actor_name: "Ana Ruiz", channel: "staff_web", kind: "cancelled" }, t),
    "Cancelada por Ana Ruiz · panel",
  );
});

test("a cancellation says whose side it came from, then who and through which channel", () => {
  const cancelled = { ...change, kind: "cancelled", actor: "staff", actor_name: "Ana Ruiz", channel: "staff_web" };
  assert.equal(inWords({ ...cancelled, cancelled_by: "doctor" }, t), "Cambio de médico · Cancelada por Ana Ruiz · panel");
  assert.equal(
    inWords({ ...cancelled, actor: "patient", actor_name: null, channel: "whatsapp", cancelled_by: "patient" }, t),
    "Cancelado por paciente · Cancelada por el paciente · WhatsApp",
  );
  assert.equal(inWords({ ...cancelled, cancelled_by: "clinic" }, t), "Cancelado por la clínica · Cancelada por Ana Ruiz · panel");
});

test("a code it does not know is shown as it is", () => {
  assert.equal(word(t, "change", "teleported"), "teleported");
});
