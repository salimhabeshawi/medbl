import { defineConfig, devices } from "@playwright/test";
import { LOCAL_KEY, LOCAL_URL } from "./tests/e2e/db";

const PORT = 3105;

/**
 * Runs against a production build and a LOCAL Supabase stack only. The seed
 * wipes tables, so tests/e2e/db.ts refuses any other host.
 */
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  workers: 4,
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.E2E_CHROMIUM_PATH || undefined },
  },
  // The empty-database checks come first, then one seed for all other specs.
  projects: [
    { name: "empty", testMatch: "empty.spec.ts" },
    { name: "seed", testMatch: "seed.setup.ts", dependencies: ["empty"] },
    { name: "app", testIgnore: ["empty.spec.ts", "seed.setup.ts"], dependencies: ["seed"] },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/terms`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: {
      MEDBL_E2E_BUILD: "1",
      NEXT_PUBLIC_SUPABASE_URL: LOCAL_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: LOCAL_KEY,
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
      NEXT_PUBLIC_SENTRY_DSN: "",
      RESEND_API_KEY: "",
    },
  },
});
