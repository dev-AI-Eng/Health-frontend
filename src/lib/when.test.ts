import assert from "node:assert/strict";
import { test } from "node:test";

import { clock, dayPart, plainDate, shiftMonth, timePart } from "./when.ts";

test("an evening appointment keeps its own day and hour on a server in UTC", () => {
  const moment = new Date("2027-01-09T00:30:00Z"); // 7:30 p. m. the day before, in Bogotá
  assert.equal(dayPart(moment), "2027-01-08");
  assert.equal(timePart(moment), "19:30");
  assert.match(clock("es").format(moment), /^7:30/);
});

test("a birth date is not moved to the day before", () => {
  assert.match(plainDate("es", "1990-05-01"), /^0?1 /);
});

test("months turn over the year", () => {
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
});
