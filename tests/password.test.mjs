import assert from "node:assert/strict";
import test from "node:test";
import { PASSWORD_RULES, isPasswordAccepted, passwordStrength } from "../lib/password.ts";

const met = (password) => PASSWORD_RULES.filter((rule) => rule.met(password)).map(({ id }) => id);

test("each rule is ticked by its own characters", () => {
  assert.deepEqual(met(""), []);
  assert.deepEqual(met("a"), ["lower"]);
  assert.deepEqual(met("A1"), ["upper", "number"]);
  assert.deepEqual(met("abcdefgh"), ["length", "lower"]);
  // Supabase knows only these letters, digits, and symbols.
  assert.deepEqual(met("ሰላምሰላምሰላም"), ["length"]);
  assert.deepEqual(met("é € ፩"), []);
  for (const symbol of "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~") assert.deepEqual(met(symbol), ["symbol"], symbol);
});

test("only a password that meets every rule is good", () => {
  assert.equal(passwordStrength("abc"), "weak");
  assert.equal(passwordStrength("abcdefg1"), "fair");
  assert.equal(passwordStrength("Abcdef1"), "fair");
  assert.equal(passwordStrength("Abcdef1!"), "good");
  assert.equal(passwordStrength("Abcdefghij1!"), "strong");
  assert.equal(isPasswordAccepted("Abcdef1!"), true);
  assert.equal(isPasswordAccepted("abcdefghijklmnop1!"), false);
});
