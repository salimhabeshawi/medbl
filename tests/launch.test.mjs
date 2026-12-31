import assert from "node:assert/strict";
import { test } from "node:test";
import { justJoined } from "../lib/new-account.ts";

const NOW = Date.parse("2026-12-31T12:00:00Z");
const ago = (minutes) => new Date(NOW - minutes * 60_000).toISOString();

test("only someone who joined minutes ago counts as new", () => {
  // Confirmed the address now, a day after signing up.
  assert.equal(justJoined({ created_at: ago(1440), email_confirmed_at: ago(1) }, NOW), true);
  assert.equal(justJoined({ created_at: ago(1), email_confirmed_at: ago(1) }, NOW), true);
  assert.equal(justJoined({ created_at: ago(2) }, NOW), true);
  assert.equal(justJoined({ created_at: ago(1440), email_confirmed_at: ago(11) }, NOW), false);
});

test("an account without dates still gets its email", () => {
  assert.equal(justJoined({}, NOW), false);
  assert.equal(justJoined({ created_at: "nonsense" }, NOW), false);
});
