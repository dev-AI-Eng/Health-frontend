import assert from "node:assert/strict";
import { test } from "node:test";

import { exportHref, resolveRange, withRange } from "./report-range.ts";

// 03:00 UTC on 17 Dec is still 16 Dec in Bogotá: the default must follow the clinic's day.
const NOW = new Date("2026-12-17T03:00:00Z");

test("no range in the URL means the last 30 days to today, in Bogotá", () => {
  assert.deepEqual(resolveRange({}, NOW), {
    start_date: "2026-11-16",
    end_date: "2026-12-16",
    specialty: undefined,
  });
});

test("a malformed date falls back rather than reaching the API", () => {
  const range = resolveRange({ from: "16/12/2026", to: "2026-12-10" }, NOW);
  assert.equal(range.start_date, "2026-11-16");
  assert.equal(range.end_date, "2026-12-10");
});

test("links carry the same narrowing as the figures", () => {
  const range = resolveRange({ from: "2026-12-01", to: "2026-12-15", specialty: " Pediatría " });
  assert.equal(
    withRange(range, { figure: "no_show", page: undefined }),
    "from=2026-12-01&to=2026-12-15&specialty=Pediatr%C3%ADa&figure=no_show",
  );
  assert.equal(
    exportHref("appointments", "csv", range, "no_show"),
    "/api/reports/export?kind=appointments&format=csv&start_date=2026-12-01&end_date=2026-12-15&specialty=Pediatr%C3%ADa&figure=no_show",
  );
});
