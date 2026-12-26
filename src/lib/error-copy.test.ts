import test from "node:test";

import { demo } from "./error-copy.ts";

test("error-copy maps knowns, prefixes and generics, and leaves unknowns to the generic line", () => {
  demo();
});
