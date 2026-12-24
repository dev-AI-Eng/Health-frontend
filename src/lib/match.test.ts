import assert from "node:assert/strict";
import { test } from "node:test";

import { matches } from "./match.ts";

const ROW = ["Dr(a). María Sierra Rojas", "Cardiología", "+57 323 083 2180", null];

test("a row is found by words in any order without accents, and by a phone however it is typed", () => {
  for (const typed of ["", "maria", "rojas maria", "CARDIOLOGIA", "3230832180", "323 083-21"]) assert.ok(matches(typed, ROW), typed);
  for (const typed of ["pediatria", "maria ocampo", "3110000000"]) assert.ok(!matches(typed, ROW), typed);
});
