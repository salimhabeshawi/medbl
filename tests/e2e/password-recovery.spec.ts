import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { expectNoSidewaysScroll, setLanguage, signIn } from "./helpers";

// The test mailbox of the local Supabase stack.
const MAILBOX = process.env.E2E_MAILBOX_URL || "http://127.0.0.1:54324";

async function resetLink(request: APIRequestContext, email: string): Promise<string> {
  let id = "";
  await expect.poll(async () => {
    const { messages } = await (await request.get(`${MAILBOX}/api/v1/search?query=to:${email}`)).json();
    id = messages[0]?.ID ?? "";
    return id;
  }).not.toBe("");
  const { HTML } = await (await request.get(`${MAILBOX}/api/v1/message/${id}`)).json();
  return HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
}

const loaded = (page: Page) => expect(page.locator("[data-loading-view]")).toHaveCount(0);

test("a member changes the password, forgets it, and gets back in", async ({ browser, request }) => {
  const hasMailbox = await request.get(`${MAILBOX}/api/v1/messages`).then((r) => r.ok(), () => false);
  test.skip(!hasMailbox, "the local stack has no mailbox");
  const email = `forgetful-${Date.now()}@example.test`;
  let context = await browser.newContext();
  await setLanguage(context, "en");
  let page = await context.newPage();

  await page.goto("/signup");
  await loaded(page);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill("First-pass-1");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\/home/);

  // Change it. A refusal keeps what was typed.
  await page.goto("/profile");
  await loaded(page);
  const current = page.locator('input[name="current_password"]');
  let next = page.locator('input[name="password"]');
  let again = page.locator('input[name="confirm_password"]');
  const update = page.getByRole("button", { name: "Update Password" });
  await current.fill("First-pass-1");
  await next.fill("First-pass-1");
  await again.fill("First-pass-1");
  await update.click();
  await expect(page.getByText("The new password must be different from the old one.")).toBeVisible();
  await expect(next).toHaveValue("First-pass-1");
  await next.fill("Second-pass-2");
  await again.fill("Second");
  await expect(page.getByText("The passwords do not match yet")).toBeVisible();
  await update.click();
  expect(await again.evaluate((input: HTMLInputElement) => input.validationMessage)).toContain("do not match");
  await again.fill("Second-pass-2");
  await expect(page.getByText("The passwords match", { exact: true })).toBeVisible();
  // The first one changes afterwards.
  await next.fill("Second-pass-22");
  await expect(page.getByText("The passwords do not match yet")).toBeVisible();
  await next.fill("Second-pass-2");
  await update.click();
  await expect(page.getByText("Your password has been changed.")).toBeVisible();
  await expect(next).toHaveValue("");

  // Forget it.
  await context.clearCookies();
  await setLanguage(context, "en");
  await page.goto("/login");
  await loaded(page);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await loaded(page);
  await page.locator('input[name="email"]').fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/a password reset link has been sent/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  await expect(page.getByText("Back to sign in")).toHaveCount(1);
  await page.getByRole("button", { name: "Use another email address" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reset your password");
  // Asking again at once sends nothing, and says so.
  await page.locator('input[name="email"]').fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/Too many requests/).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reset your password");

  // The mail is read in another browser, and the link is opened twice.
  const link = await resetLink(request, email);
  await context.close();
  context = await browser.newContext();
  await setLanguage(context, "en");
  page = await context.newPage();
  next = page.locator('input[name="password"]');
  again = page.locator('input[name="confirm_password"]');
  for (let i = 0; i < 2; i += 1) {
    await page.goto(link);
    await expect(page).toHaveURL(/\/reset-password$/);
  }
  await loaded(page);
  await next.fill("Third-pass-3");
  await again.fill("Third-pass-3");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page).toHaveURL(/\/profile/);
  await expect(page.getByText("Your password has been changed.")).toBeVisible();

  // The link works once, and the new password is the one that counts.
  await context.clearCookies();
  await setLanguage(context, "en");
  await page.goto(link);
  await expect(page.getByText(/link has expired or was already used/)).toBeVisible();
  await page.goto("/login");
  await loaded(page);
  await page.locator('input[name="email"]').fill(email);
  await next.fill("Third-pass-3");
  await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await expect(page).toHaveURL(/\/home/);
  await context.close();
});

test("the eye shows and hides every password", async ({ browser }) => {
  const guest = await browser.newContext({ viewport: { width: 320, height: 640 } });
  await setLanguage(guest, "en");
  const member = await signIn(browser, "member", { viewport: { width: 320, height: 640 } });
  for (const [page, path, fields] of [
    [await guest.newPage(), "/login", 1],
    [await guest.newPage(), "/signup", 1],
    [member.page, "/profile", 3],
  ] as const) {
    await page.goto(path);
    await loaded(page);
    await expect(page.locator('input[type="password"]')).toHaveCount(fields);
    for (let i = 0; i < fields; i += 1) {
      await page.locator('input[type="password"]').first().fill("Secret-1");
      await page.getByRole("button", { name: "Show password" }).first().click();
    }
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expectNoSidewaysScroll(page);
    await page.getByRole("button", { name: "Hide password" }).first().click();
    await expect(page.locator('input[type="password"]').first()).toHaveValue("Secret-1");
  }
  await guest.close();
  await member.context.close();
});
