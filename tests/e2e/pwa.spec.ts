import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { sql } from "./db";
import { expectNoSidewaysScroll, setLanguage } from "./helpers";

// Each test opens a full browser, so they take turns.
test.describe.configure({ mode: "default", timeout: 60_000 });

const APP = "http://localhost:3105";
const poem = (n: number) => {
  const [id, title] = sql(
    `select id || '|' || title from public.poems where attribution_status <> 'disputed' and body like '%ሁለተኛ መስመር%' order by poem_number desc offset ${n} limit 1`,
  ).split("|");
  return { id, title };
};

/** Medbl as installed on a phone: an app window with a touch screen. */
async function openInstalledApp(uiLocale: "en" | "am" = "en"): Promise<{ context: BrowserContext; page: Page }> {
  const context = await chromium.launchPersistentContext("", {
    executablePath: process.env.E2E_CHROMIUM_PATH || undefined,
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    args: [
      `--app=${APP}/terms`,
      "--touch-events=enabled",
      "--blink-settings=primaryPointerType=2,availablePointerTypes=2,primaryHoverType=1,availableHoverTypes=1",
    ],
  });
  await setLanguage(context, uiLocale);
  const page = context.pages()[0];
  await page.waitForURL(/terms/);
  await page.goto(`${APP}/home`);
  expect(await page.evaluate(() => matchMedia("(display-mode: standalone)").matches)).toBe(true);
  return { context, page };
}

/** Waits until the worker controls the page and has stored the offline pages. */
async function offlineReady(page: Page) {
  await page.waitForFunction(async () => {
    await navigator.serviceWorker.ready;
    return navigator.serviceWorker.controller !== null;
  });
}

test("a poem saved in the app can be read offline, and offline pages lead to it", async () => {
  const { context, page } = await openInstalledApp();
  const { id, title } = poem(0);
  await offlineReady(page);

  await page.goto(`${APP}/poems/${id}`);
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Save for offline reading" }).click();
  await expect(page.getByText("Saved. You can read it offline.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove from saved poems" })).toHaveAttribute("aria-pressed", "true");

  await context.setOffline(true);
  // A typed or reloaded page.
  await page.goto(`${APP}/poets?sort=likes_desc`);
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await expect(page).toHaveURL(`${APP}/offline?from=${encodeURIComponent("/poets?sort=likes_desc")}`);
  await expect(page.getByText("While you wait, read the poems you saved on this phone.")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole("link", { name: "Read your saved poem" }).click();
  await expect(page.getByRole("heading", { name: "Saved poems" })).toBeVisible();
  await expect(page.getByText("You are offline. Your saved poems are still here.")).toBeVisible();
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByText("ሁለተኛ መስመር")).toBeVisible();
  await expectNoSidewaysScroll(page);

  // Restarting the app with no connection, straight to a poem.
  await page.reload();
  await expect(page.getByText("ሁለተኛ መስመር")).toBeVisible();
  await page.getByRole("link", { name: "Back to saved poems" }).click();
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // In-app navigation, then the connection returns.
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "Sign In" })).toBeHidden();
  await page.getByRole("link", { name: "Poems", exact: true }).click();
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await context.setOffline(false);
  await expect(page).toHaveURL(`${APP}/poems`);

  await page.goto(`${APP}/saved#${id}`);
  await page.getByRole("button", { name: "Remove from saved poems" }).click();
  await expect(page.getByText("No saved poems yet")).toBeVisible();
  await context.close();
});

test("the offline page follows the chosen language and works with nothing saved", async () => {
  const { context, page } = await openInstalledApp("am");
  await offlineReady(page);
  await context.setOffline(true);
  await page.goto(`${APP}/favorites`);
  await expect(page.getByRole("heading", { name: "ከኢንተርኔት ውጭ ነዎት" })).toBeVisible();
  await setLanguage(context, "en");
  await page.reload();
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await expect(page.getByText("You have no saved poems yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Read your saved/ })).toHaveCount(0);
  await context.close();
});

test("a poem that was taken down leaves the saved list", async () => {
  const { context, page } = await openInstalledApp();
  const { id } = poem(1);
  await page.evaluate(
    ([kept, gone]) => {
      const copy = (poemId: string, title: string) => ({ id: poemId, number: 1, title, body: "old text", poetNameAm: "x", attributionStatus: "community", savedAt: "2026-01-01" });
      localStorage.setItem("medbl:saved-poems:v1", JSON.stringify([copy(kept, "old title"), copy(gone, "removed poem")]));
    },
    [id, "00000000-0000-4000-8000-00000000dead"],
  );
  await page.goto(`${APP}/saved`);
  await expect(page.getByText("1 saved poem is no longer published and was removed.")).toBeVisible();
  await expect(page.getByText("removed poem")).toHaveCount(0);
  await expect(page.getByText("old title")).toHaveCount(0);
  await context.close();
});

test("only the landing page has the full footer in the app", async () => {
  const { context, page } = await openInstalledApp();
  await expect(page.locator(".site-footer-compact")).toBeVisible();
  await expect(page.locator(".site-footer-full")).toBeHidden();
  await page.goto(`${APP}/`);
  await expect(page.locator(".site-footer-full")).toBeVisible();
  await expect(page.locator(".site-footer-compact")).toBeHidden();
  await expectNoSidewaysScroll(page);
  await context.close();
});

test("nothing personal is stored for offline use", async () => {
  const { context, page } = await openInstalledApp();
  await page.goto(`${APP}/login`);
  await page.locator('input[name="email"]').fill("member@example.test");
  await page.locator('input[name="password"]').fill("e2e-password-1");
  await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await expect(page).toHaveURL(/\/home/);
  await page.goto(`${APP}/favorites`);
  await offlineReady(page);
  const stored = await page.evaluate(async () => {
    const result: { url: string; personal: boolean }[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const text = await (await cache.match(request))!.text();
        result.push({ url: new URL(request.url).pathname, personal: text.includes("member@example.test") });
      }
    }
    return result;
  });
  expect(stored.filter(({ personal }) => personal)).toEqual([]);
  expect(stored.map(({ url }) => url).filter((url) => !url.startsWith("/_next/static/") && !url.startsWith("/brand/")).sort()).toEqual(["/offline", "/saved"]);
  await context.close();
});

test("in an ordinary browser there is no save button or saved list", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await setLanguage(context, "en");
  const page = await context.newPage();
  await page.goto(`/poems/${poem(0).id}`);
  await expect(page.getByRole("button", { name: "Share poem" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save for offline reading" })).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "Saved poems" })).toBeHidden();
  await page.goto("/saved");
  await expect(page.getByText(/works in the Medbl app on your phone/)).toBeVisible();
});

test("the reading toolbar fits the narrowest phones", async () => {
  const { context, page } = await openInstalledApp("am");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`${APP}/poems/${poem(0).id}`);
  const bookmark = page.locator("button:has(.lucide-bookmark)");
  await expect(bookmark).toBeVisible();
  await expectNoSidewaysScroll(page);
  const toolbar = (await bookmark.locator("xpath=ancestor::div[contains(@class,'rounded-full')]").boundingBox())!;
  expect(toolbar.x).toBeGreaterThanOrEqual(0);
  expect(toolbar.x + toolbar.width).toBeLessThanOrEqual(320);
  await context.close();
});
