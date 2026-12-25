import { expect, test } from "@playwright/test";
import { sql } from "./db";
import { signIn } from "./helpers";

const roleOf = (email: string) =>
  sql(`select p.role from public.profiles p join auth.users u using (id) where u.email = '${email}'`);

test("find a member by email, promote, then remove", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  const member = await signIn(browser, "member");
  await page.goto("/moderate/admins");

  const search = page.getByRole("combobox").first();
  await search.click();
  const input = page.getByPlaceholder("Email or poet name");
  await input.fill("m");
  await expect(page.getByText("Type at least 2 characters.")).toBeVisible();
  await input.fill("member@");
  await page.getByRole("option", { name: /member@example\.test/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Add as moderator" }).click();
  await expect(page.getByText("member@example.test is now a moderator.")).toBeVisible();
  expect(roleOf("member@example.test")).toBe("moderator");
  // Access changes at once, without signing in again.
  expect((await member.page.goto("/moderate"))?.status()).toBe(200);

  await page.getByRole("button", { name: "Remove member@example.test as moderator" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("member@example.test is no longer a moderator.")).toBeVisible();
  expect(roleOf("member@example.test")).toBe("member");
  await member.page.goto("/moderate/submissions");
  await expect(member.page.getByRole("heading", { name: /Pending submissions/ })).toHaveCount(0);
  const changes = "select count(*) from public.audit_log where table_name = 'profiles' and row_id = (select id::text from auth.users where email = 'member@example.test')";
  expect(Number(sql(changes))).toBe(2);
});

test("poet names are searchable and staff cannot be picked again", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/admins");
  await page.getByRole("combobox").first().click();
  await page.getByPlaceholder("Email or poet name").fill("ገጣሚ 1");
  const option = page.getByRole("option", { name: /moderator@example\.test/ });
  await expect(option).toHaveAttribute("aria-disabled", "true");
  await page.getByPlaceholder("Email or poet name").fill("owner@");
  await expect(page.getByRole("option", { name: /owner@example\.test/ })).toHaveAttribute("aria-disabled", "true");
  await page.getByPlaceholder("Email or poet name").fill("nobody-here");
  await expect(page.getByText("No matching users.")).toBeVisible();
});
