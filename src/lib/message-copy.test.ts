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
      "Se importaron 6 pacientes, 1 médico, 20 horarios y 6 citas. 2 filas con errores no se importaron. 3 registro(s) " +
        `ya existían y se reemplazaron con los datos del archivo; lo que se había corregido a mano en ellos se perdió.${saved}`,
    ),
    "Imported 6 patients, 1 doctor, 20 schedules and 6 appointments. 2 row(s) with errors were not imported. 3 record(s) " +
      "already existed and were replaced with the file's data; what had been corrected by hand in them was lost. " +
      "The columns were saved for the next file of this shape.",
  );
  assert.equal(
    englishMessage("No se importó nada: todas las filas están por revisar o se excluyeron. 1 fila con errores no se importó."),
    "Nothing was imported: every row is still to review or was excluded. 1 row(s) with errors were not imported.",
  );
  assert.equal(
    englishMessage("Se importó 1 paciente. 0 filas con errores no se importaron."),
    "Imported 1 patient. 0 row(s) with errors were not imported.",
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
