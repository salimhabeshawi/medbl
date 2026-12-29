import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { rateLimitError, splitError } from "../lib/action-errors.ts";

const load = (locale) =>
  JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
const en = load("en");
const am = load("am");
// Keys that start with _ are notes for translators.
const keysOf = (section) => Object.keys(section).filter((key) => !key.startsWith("_")).sort();
const placeholders = (text) => [...new Set([...text.matchAll(/\{(\w+)/g)].map(([, name]) => name))].sort();

test("both languages have the same messages", () => {
  assert.deepEqual(keysOf(am), keysOf(en));
  for (const section of keysOf(en)) assert.deepEqual(keysOf(am[section]), keysOf(en[section]), section);
});

test("every error uses the same number in both languages, and none is left in English", () => {
  for (const code of keysOf(en.ActionErrors)) {
    assert.deepEqual(placeholders(am.ActionErrors[code]), placeholders(en.ActionErrors[code]), code);
    assert.match(am.ActionErrors[code], /\p{Script=Ethiopic}/u, code);
  }
});

test("a link cannot put words on the sign-in page", () => {
  for (const text of ["Your account is locked. Call 0911", "call-me", "Hello", "<b>x</b>", "", null, "a:1"]) {
    assert.equal(splitError(text), null, String(text));
  }
  assert.deepEqual(splitError("titleLong:200"), { code: "titleLong", count: 200 });
});

test("waiting times are given in the larger unit", () => {
  assert.equal(rateLimitError(42), "rateSeconds:42");
  assert.equal(rateLimitError(61), "rateMinutes:2");
});
