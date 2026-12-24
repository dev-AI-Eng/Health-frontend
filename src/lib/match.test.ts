import assert from "node:assert/strict";
import { test } from "node:test";

import { matches, optionsOf } from "./match.ts";

const ROW = ["Dr(a). María Sierra Rojas", "Cardiología", "+57 323 083 2180", null];

test("a row is found by words in any order without accents, and by a phone however it is typed", () => {
  for (const typed of ["", "maria", "rojas maria", "CARDIOLOGIA", "3230832180", "323 083-21"]) assert.ok(matches(typed, ROW), typed);
  for (const typed of ["pediatria", "maria ocampo", "3110000000"]) assert.ok(!matches(typed, ROW), typed);
});

test("the options are read in both ways the messages number them, and nothing else is one", () => {
  assert.deepEqual(optionsOf("Hola.\n\n1 - Confirmo mi asistencia\n2 - Cancelo mi cita\n\nGracias"), [
    { number: "1", label: "Confirmo mi asistencia" },
    { number: "2", label: "Cancelo mi cita" },
  ]);
  assert.deepEqual(optionsOf("6. Cancelar la cita"), [{ number: "6", label: "Cancelar la cita" }]);
  assert.deepEqual(optionsOf("Asista 30 minutos antes.\n15-20 es la dirección"), []);
  assert.deepEqual(optionsOf(null), []);
});
