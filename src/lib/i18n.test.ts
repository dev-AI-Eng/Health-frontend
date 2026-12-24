/**
 * The copy table stays complete and stays two languages.
 *
 * What rots here is one half of a pair: somebody adds a Spanish string and
 * leaves the English as a copy of it, or the other way round, and nothing
 * notices because both render. These catch that.
 *
 * Run with `npm test` (Node's own runner, no framework).
 */

import assert from "node:assert/strict";
import test from "node:test";

import { COPY, DEFAULT_LOCALE, LOCALES, isLocale, translator } from "./i18n.ts";

const keys = (): string[] => Object.keys(COPY);

test("Spanish is the default", () => {
  // The product language. English exists for a developer, not for a clinic.
  assert.equal(DEFAULT_LOCALE, "es");
});

test("every key has a Spanish and an English string", () => {
  const es = translator("es");
  const en = translator("en");

  for (const key of keys()) {
    const spanish = es(key as Parameters<typeof es>[0]);
    const english = en(key as Parameters<typeof en>[0]);
    // A missing key returns the key itself, which is what this catches.
    assert.notEqual(spanish, key, `${key} has no Spanish`);
    assert.notEqual(english, key, `${key} has no English`);
    assert.ok(spanish.length > 0, `${key}: empty Spanish`);
    assert.ok(english.length > 0, `${key}: empty English`);
  }
});

test("the English is not just the Spanish copied across", () => {
  const es = translator("es");
  const en = translator("en");

  // A handful where the two genuinely differ, chosen because they are the
  // strings a developer reading English actually needs.
  const mustDiffer = [
    "nav.pending",
    "status.no_show",
    "status.hold",
    "reason.attendance_unrecorded",
    "action.resolve",
    "pending.explainer",
    "error.title",
    "chat.messagePlaceholder",
    "chat.messageHint",
  ];

  for (const key of mustDiffer) {
    const spanish = es(key as Parameters<typeof es>[0]);
    const english = en(key as Parameters<typeof en>[0]);
    assert.notEqual(
      english,
      spanish,
      `${key} is identical in both languages, so the English was never written`,
    );
  }
});

test("the Spanish reads as Spanish and the English does not", () => {
  const es = translator("es");
  const en = translator("en");

  // Accents and Spanish function words appear in the Spanish side.
  const spanishBody = keys()
    .map((k) => es(k as Parameters<typeof es>[0]))
    .join(" ");
  assert.match(spanishBody, /[áéíóúñ¿]/);

  // The English side carries none of the Spanish-only characters, except in the names of
  // cities. A stray "ó" there means a pair was left half-translated.
  const untranslated = keys().filter((key) =>
    /[áéíóúñ¿¡]/i.test(en(key as Parameters<typeof en>[0]).replace(/Medellín|Bogotá/g, "")),
  );
  assert.deepEqual(untranslated, []);
});

test("only the two known locales are accepted", () => {
  assert.deepEqual([...LOCALES], ["es", "en"]);
  assert.ok(isLocale("es"));
  assert.ok(isLocale("en"));
  // Anything else falls back to the default rather than rendering blank.
  assert.ok(!isLocale("fr"));
  assert.ok(!isLocale(undefined));
  assert.ok(!isLocale("EN"));
});

test("an unknown key renders itself rather than nothing", () => {
  const es = translator("es");
  // Visible on screen beats a blank label: a missing string should be obvious.
  assert.equal(es("not.a.real.key" as Parameters<typeof es>[0]), "not.a.real.key");
});
