import assert from "node:assert/strict";
import { test } from "node:test";

import { HOME, nextPath } from "./next-path.ts";

test("a page of this site is followed, with its filters", () => {
  assert.equal(nextPath("/audit?action=disclose"), "/audit?action=disclose");
  assert.equal(nextPath("/patients/3f1c"), "/patients/3f1c");
});

test("another site is never followed, however it is written", () => {
  for (const value of [
    undefined,
    null,
    ["/audit"],
    "",
    "audit",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
  ]) {
    assert.equal(nextPath(value), HOME, String(value));
  }
});
