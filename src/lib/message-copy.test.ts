import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { englishMessage } from "./message-copy.ts";

const source = ["actions.ts", "actions-admin.ts", "actions-modules.ts", "auth-actions.ts", "errors.ts"]
  .map((name) => readFileSync(new URL(name, import.meta.url), "utf8"))
  .join("\n")
  // Not comments, whose quotes are not sentences.
  .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");

test("every sentence an action can show has its English", () => {
  // A sentence starts with a capital and ends with a full stop; `${...}` stands for a name.
  const sentences = [...source.matchAll(/"([A-ZÁÉÍÓÚÑ¿][^"\n]*\.)"|`([A-Z][^`\n]*\.)`/g)].map(
    (found) => found[1] ?? found[2].replace(/\$\{[^}]+\}/g, "Ana Ruiz"),
  );
  assert.ok(sentences.length > 80, `only ${sentences.length} sentences were found`);
  const missing = sentences.filter((sentence) => englishMessage(sentence) === sentence);
  assert.deepEqual(missing, []);
});

test("every field that can be missing has its English", () => {
  const labels = [...source.matchAll(/required\(\s*form,\s*"[^"]+",\s*"([^"]+)",?\s*\)/g)].map((found) => found[1]);
  // `instant` reads these two in action-result.ts.
  const all = [...labels, "la fecha", "la hora"];
  assert.equal(labels.length, source.split("required(form").length - 1, "a label was not read");
  assert.deepEqual(all.filter((label) => englishMessage(`Falta ${label}.`).startsWith("Falta")), []);
});

test("what an import did is said whole in English", () => {
  const saved = " Las columnas quedaron guardadas para el próximo archivo con esta forma.";
  assert.equal(
    englishMessage(
      "Se crearon 3 registro(s) y se reemplazaron 2 que ya existían. Lo que se había cambiado a mano en ellos desde " +
        `la última importación se perdió. Las filas por revisar no se guardaron.${saved}`,
    ),
    "3 record(s) created and 2 existing one(s) replaced. What had been changed by hand in them since the last import " +
      "was lost. The rows still to review were not saved. The columns were saved for the next file of this shape.",
  );
  assert.equal(
    englishMessage(`No se guardó nada: todas las filas están por revisar o se excluyeron.${saved}`),
    "Nothing was saved: every row is still to review or was excluded. The columns were saved for the next file of this shape.",
  );
});

test("a name is kept, and what is already English is left alone", () => {
  assert.equal(
    englishMessage("Cita agendada para Ana Ruiz con Dr(a). Luis Peña."),
    "Appointment booked for Ana Ruiz with Dr(a). Luis Peña.",
  );
  assert.equal(englishMessage("Falta la cita."), "The appointment is missing.");
  assert.equal(englishMessage("That time has passed."), "That time has passed.");
});
