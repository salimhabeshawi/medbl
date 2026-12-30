import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, signIn, watchErrors } from "./helpers";

const STAFF = ["", "/submissions", "/reports", "/repeats", "/poets", "/categories", "/removed", "/audit"];
const OWNER = ["/admins", "/stats"];

test("the menu leads to every page, marks the open one, and counts what waits", async ({ browser }) => {
  const { page, context } = await signIn(browser, "owner");
  const errors = watchErrors(page);
  await page.goto("/moderate");
  const menu = page.getByRole("navigation", { name: "Moderation" });
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.locator(".site-footer")).toBeHidden();
  await expect(menu.getByRole("link")).toHaveCount(STAFF.length + OWNER.length);
  for (const path of [...STAFF, ...OWNER]) {
    const link = menu.locator(`a[href="/moderate${path}"]`);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/moderate${path}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(menu.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    // The counts stay on the owner's pages too.
    await expect(menu.getByRole("link", { name: /^Submissions \d+$/ })).toBeVisible();
  }
  expect(errors).toEqual([]);
  await context.close();
});

test("moderators see no owner pages, and refusals keep the site's own header", async ({ browser }) => {
  const staff = await signIn(browser, "moderator");
  await staff.page.goto("/moderate");
  await expect(staff.page.getByRole("navigation", { name: "Moderation" }).getByRole("link")).toHaveCount(STAFF.length);
  expect((await staff.page.goto("/moderate/stats"))?.status()).toBe(404);
  await expect(staff.page.locator(".site-header")).toBeVisible();
  await staff.context.close();

  const member = await signIn(browser, "member");
  for (const path of STAFF) {
    await member.page.goto(`/moderate${path}`);
    await expect(member.page.getByText("Not authorized")).toBeVisible();
    await expect(member.page.locator(".site-header")).toBeVisible();
    await expect(member.page.locator("[data-dashboard]")).toHaveCount(0);
  }
  await member.context.close();
});

test("on a phone the menu opens from a button, works by keyboard, and nothing is cut off", async ({ browser }) => {
  for (const uiLocale of ["am", "en"] as const) {
    const { page, context } = await signIn(browser, "owner", { uiLocale, viewport: { width: 320, height: 640 } });
    for (const path of [...STAFF, ...OWNER]) {
      await page.goto(`/moderate${path}`);
      await expect(page.locator("[data-loading-view]")).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    }
    await page.goto("/moderate");
    const open = page.locator(".dashboard-menu button[aria-haspopup]:visible");
    await open.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(open).toBeFocused();
    await open.click();
    await drawer.locator('a[href="/moderate/reports"]').click();
    await expect(page).toHaveURL(/\/moderate\/reports$/);
    await expect(drawer).toHaveCount(0);
    await context.close();
  }
});
