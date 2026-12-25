import { execFileSync } from "node:child_process";
import path from "node:path";

// Defaults are the fixed, public values of every local Supabase stack.
export const LOCAL_URL = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const LOCAL_KEY =
  process.env.E2E_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgresql://supabase_admin:postgres@127.0.0.1:54322/postgres";

for (const url of [LOCAL_URL, DATABASE_URL]) {
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("E2E tests wipe tables and may only run against a local Supabase stack.");
  }
}

function psql(args: string[]): string {
  return execFileSync("psql", [DATABASE_URL, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", ...args], {
    encoding: "utf8",
  }).trim();
}

export const sql = (query: string) => psql(["-c", query]);

/** Wipes the local app data and creates the test accounts. */
export function resetDatabase() {
  psql(["-f", path.join(__dirname, "reset.sql")]);
}

/** Adds about four months of activity on top of a reset. */
export function seedDatabase() {
  resetDatabase();
  psql(["-f", path.join(__dirname, "seed.sql")]);
}
