/**
 * A calendar date is shown as the day the clinic wrote (the client's point 12, 29 December:
 * an Excel birth date of 14/03/1988 was shown as 13 March).
 *
 * Run with `npm test` (Node's own runner, no framework).
 */

import assert from "node:assert/strict";
import test from "node:test";

import { calendarDay } from "./when.ts";

test("a birth date is shown on its own day, not the evening before in Bogotá", () => {
  const shown = calendarDay("es").format(new Date("1988-03-14"));
  assert.match(shown, /\b14\b/);
  assert.match(shown, /1988/);
});

test("the first and last day of a year stay in their year", () => {
  assert.match(calendarDay("es").format(new Date("2000-01-01")), /\b01\b.*2000/);
  assert.match(calendarDay("es").format(new Date("1999-12-31")), /\b31\b.*1999/);
});
