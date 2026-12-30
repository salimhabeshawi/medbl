import { expect, type APIRequestContext, type Browser, type BrowserContext, type Page } from "@playwright/test";

export const ACCOUNTS = ["owner", "moderator", "member"] as const;
export type Account = (typeof ACCOUNTS)[number];

export const authFile = (account: Account) => `test-results/.auth/${account}.json`;

export async function signInThroughForm(page: Page, account: Account) {
  await page.goto("/login");
  // The loading outline holds the same fields until the page replaces it.
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await page.locator('input[name="email"]').fill(`${account}@example.test`);
  await page.locator('input[name="password"]').fill("e2e-password-1");
  await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await expect(page).toHaveURL(/\/home/);
}

/** A page for an account signed in by seed.setup.ts, in English by default. */
export async function signIn(
  browser: Browser,
  account: Account,
  { uiLocale = "en", ...options }: Parameters<Browser["newContext"]>[0] & { uiLocale?: "en" | "am" } = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ storageState: authFile(account), ...options });
  await setLanguage(context, uiLocale);
  return { context, page: await context.newPage() };
}

export async function setLanguage(context: BrowserContext, uiLocale: "en" | "am") {
  await context.addCookies([{ name: "NEXT_LOCALE", value: uiLocale, domain: "localhost", path: "/" }]);
}

/** Public pages are stored. Call this after a test writes to the database directly. */
export async function dropStoredPages(request: APIRequestContext) {
  expect((await request.post("/api/dev-revalidate")).ok()).toBe(true);
}

export const STATS_PATHS = ["", "/growth", "/content", "/engagement", "/moderation", "/health"].map(
  (path) => `/moderate/stats${path}`,
);

/** Fails on uncaught page errors and on errors logged by React. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // The upgrade-insecure-requests header turns redirects into https, which localhost lacks.
    if (message.text().includes("ERR_SSL_PROTOCOL_ERROR")) return;
    if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
  });
  return errors;
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, page.url()).toBeLessThanOrEqual(0);
}
