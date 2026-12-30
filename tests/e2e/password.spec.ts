import { expect, test, type Page } from "@playwright/test";
import { expectNoSidewaysScroll, setLanguage } from "./helpers";

const met = (page: Page) => page.locator('li[data-met="true"]');

test("sign-up ticks the rules while typing and waits for all of them", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/signup");
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await expect(page.getByRole("meter")).toHaveCount(0);
  const password = page.getByLabel("Password", { exact: true });
  const meter = page.getByRole("meter", { name: "Password strength" });
  await password.focus();
  await expect(meter).toHaveAttribute("aria-valuetext", "No password yet");
  await expect(met(page)).toHaveCount(0);
  await password.pressSequentially("abc");
  await expect(met(page)).toHaveText(/lowercase/);
  await expect(meter).toHaveAttribute("aria-valuetext", "Weak");
  await password.fill("Abcdefg1");
  await expect(met(page)).toHaveCount(4);
  await expect(meter).toHaveAttribute("aria-valuetext", "Fair");
  // The bar itself has to be seen, not only announced.
  await expect(meter.locator("div")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.locator('input[name="email"]').fill("new@example.test");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create Account" }).click();
  expect(await password.evaluate((input: HTMLInputElement) => input.validationMessage)).toContain("too weak");
  await expect(password).toHaveValue("Abcdefg1");
  await expect(page).toHaveURL(/\/signup$/);

  await password.fill("Abcdefg1!");
  await expect(met(page)).toHaveCount(5);
  await expect(meter).toHaveAttribute("aria-valuetext", "Good");
  expect(await password.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(true);
  await password.fill("Abcdefghijk1!");
  await expect(meter).toHaveAttribute("aria-valuetext", "Strong");
});

test("signing in shows no strength or rules", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/login");
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await page.locator('input[name="email"]').fill("nobody@example.test");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await expect(page.getByRole("button", { name: "Show password" })).toBeVisible();
  await expect(page.getByRole("meter")).toHaveCount(0);
  await expect(page.locator("li[data-met]")).toHaveCount(0);
  await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
});

for (const uiLocale of ["am", "en"] as const) {
  test(`the rules fit a small phone (${uiLocale})`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
    await setLanguage(context, uiLocale);
    const page = await context.newPage();
    await page.goto("/signup");
    await expect(page.locator("[data-loading-view]")).toHaveCount(0);
    await page.locator('input[name="password"]').fill("Abc1");
    await expect(met(page)).toHaveCount(3);
    await expectNoSidewaysScroll(page);
    await context.close();
  });
}
