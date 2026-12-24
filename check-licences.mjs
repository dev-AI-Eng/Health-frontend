/**
 * Fails when a package that reaches production has a licence the client could not accept.
 *
 * The scope promises code without copyleft obligations. A licence of the GPL family passes
 * only by being named here, with the reason; a package that declares nothing fails too.
 */
import { readFileSync } from "node:fs";

/** Package name, or its beginning: why it may stay. */
const ACCEPTED = {
  "@img/sharp-": "LGPL-3.0: a separate library loaded by Next.js for images, not modified",
};
const COPYLEFT = /\b(A|L)?GPL|EUPL|CC-BY-SA|SSPL|BUSL/i;

const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
const problems = Object.entries(packages)
  .filter(([path, { dev, link }]) => path && !dev && !link)
  .map(([path, { license }]) => [path.split("node_modules/").pop(), license])
  .filter(([name, license]) => {
    if (Object.keys(ACCEPTED).some((start) => name.startsWith(start))) return false;
    return !license || (COPYLEFT.test(license) && !/\bOR\b/.test(license));
  });

for (const [name, license] of problems) console.error(`${name}: ${license ?? "declares no licence"}`);
if (problems.length === 0) console.log("Every licence is acceptable.");
process.exit(problems.length === 0 ? 0 : 1);
