import { expect, test } from "@playwright/test";
import { sql } from "./db";
import { setLanguage, signIn } from "./helpers";

const TEXT = /Medbl is just beginning/;

test("the launch bar invites, closes for good, and fits a small phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 700 } });
  await setLanguage(context, "en");
  const page = await context.newPage();
  for (const path of ["/", "/home", "/poems", "/privacy"]) {
    await page.goto(path);
    await expect(page.getByText(TEXT)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  // Two lines at most on common phones; only the narrowest need three.
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto("/home");
  const bar = page.locator(".launch-bar");
  expect((await bar.boundingBox())!.height).toBeLessThan(75);
  await bar.getByRole("button", { name: "Close this invitation" }).click();
  await expect(bar).toBeHidden();
  await page.reload();
  await expect(bar).toBeHidden();
  await page.goto("/");
  await expect(bar).toBeHidden();
  await context.close();
});

test("the bar leads to the submit page and stays away where people are busy", async ({ browser }) => {
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/poems");
  await page.locator(".launch-bar").getByRole("link", { name: "Submit a poem" }).click();
  await expect(page).toHaveURL(/\/submit$/);
  await expect(page.locator(".launch-bar")).toHaveCount(0);
  await page.goto("/moderate");
  await expect(page.locator(".launch-bar")).toHaveCount(0);
  await context.close();

  const guest = await browser.newContext();
  const visitor = await guest.newPage();
  for (const path of ["/login", "/signup", "/forgot-password"]) {
    await visitor.goto(path);
    await expect(visitor.locator(".launch-bar")).toHaveCount(0);
  }
  await guest.close();
});

test("the bar is readable without JavaScript, which hides the useless X", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/home");
  await expect(page.locator(".launch-bar p")).toBeVisible();
  await expect(page.locator(".launch-bar-close")).toBeHidden();
  await context.close();
});

test("many people can join from one address, but not without end", async ({ browser }) => {
  const join = async (name: string) => {
    const context = await browser.newContext();
    await setLanguage(context, "en");
    const page = await context.newPage();
    await page.goto("/signup");
    await expect(page.locator("[data-loading-view]")).toHaveCount(0);
    await page.locator('input[name="email"]').fill(`${name}-${Date.now()}@example.test`);
    await page.locator('input[name="password"]').fill("Launch-day-1");
    await page.getByRole("checkbox").check();
    await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
    return { page, context };
  };
  sql("delete from public.rate_limits where bucket_key like 'signupIp:%'");
  const first = await join("first");
  await expect(first.page).toHaveURL(/checkInbox|\/home/, { timeout: 20_000 });
  await first.context.close();

  sql("update public.rate_limits set count = 45 where bucket_key like 'signupIp:%'");
  const later = await join("later");
  await expect(later.page).toHaveURL(/checkInbox|\/home/, { timeout: 20_000 });
  await later.context.close();

  sql("update public.rate_limits set count = 60 where bucket_key like 'signupIp:%'");
  const refused = await join("refused");
  await expect(refused.page).toHaveURL(/\/signup\?.*rate(Minutes|Seconds)/, { timeout: 20_000 });
  await refused.context.close();
  sql("delete from public.rate_limits where bucket_key like 'signupIp:%'");
});
