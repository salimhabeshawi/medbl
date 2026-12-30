import { expect, test } from "@playwright/test";
import { sql } from "./db";
import { dropStoredPages, expectNoSidewaysScroll, setLanguage, signIn, watchErrors } from "./helpers";

const MEMBER = "00000000-0000-4000-8000-000000000003";
// Accounts and poems that no other spec counts on.
const POET = "00000000-0000-4000-9000-0000000000f1";
const uuid = (n: number) => `00000000-0000-4000-c000-${String(n).padStart(12, "0")}`;
const reader = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function publish(id: string, title: string, submitter: string) {
  sql(`insert into public.poems (id, poet_id, title, body, attribution_status, source, submitted_by, created_at)
    values ('${id}', '${POET}', '${title}', 'verse of ${title}', 'disputed', 'e2e', '${submitter}', now() - interval '210 days')`);
  sql(`insert into public.reports (poem_id, reported_by, reason, former_attribution_status)
    values ('${id}', '${reader(95)}', 'reason ${title}', 'community')`);
}
const favorite = (id: string) =>
  sql(`insert into public.favorites (user_id, poem_id) values ('${MEMBER}', '${id}')`);

test("a removed poem leaves a notice, and comes back when it is restored", async ({ browser, request }) => {
  publish(uuid(1), "Takedown one", reader(96));
  favorite(uuid(1));
  const number = sql(`select poem_number from public.poems where id = '${uuid(1)}'`);
  await dropStoredPages(request);

  const staff = await signIn(browser, "moderator");
  const errors = watchErrors(staff.page);
  await staff.page.goto("/moderate/reports");
  const report = staff.page.locator("li").filter({ hasText: "reason Takedown one" });
  await report.getByRole("button", { name: "Remove" }).click();
  const dialog = staff.page.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: "Remove" })).toBeDisabled();
  await dialog.getByRole("textbox").fill("copyright claim");
  await dialog.getByRole("button", { name: "Remove" }).click();
  await expect(staff.page.getByText("Poem removed.")).toBeVisible();
  await expect(report).toHaveCount(0);

  expect((await request.get(`/poems/${number}`)).status()).toBe(404);
  const shelf = await signIn(browser, "member");
  await shelf.page.goto("/favorites");
  const notice = shelf.page.locator('[data-slot="card"]').filter({ hasText: "Takedown one" });
  await expect(notice).toContainText("No longer available");
  await expect(notice.getByRole("link")).toHaveCount(0);
  await expect(shelf.page.locator("main")).not.toContainText("verse of Takedown one");
  await shelf.page.goto("/favorites?q=Takedown");
  await expect(notice).toHaveCount(0);

  await staff.page.goto("/moderate/removed");
  const row = staff.page.locator("li").filter({ hasText: "Takedown one" });
  await expect(row).toContainText("1 person had liked it");
  await row.getByRole("button", { name: "Restore" }).click();
  await staff.page.getByRole("alertdialog").getByRole("button", { name: "Restore" }).click();
  await expect(staff.page.getByText("Poem restored.")).toBeVisible();
  await expect(row).toHaveCount(0);

  await shelf.page.goto("/favorites");
  await expect(shelf.page.locator("main").getByRole("link", { name: /Takedown one/ })).toBeVisible();
  expect((await request.get(`/poems/${number}`)).status()).toBe(200);
  expect(errors).toEqual([]);
  await staff.context.close();
  await shelf.context.close();
});

test("a reader clears a notice, and a hidden title stays hidden", async ({ browser }) => {
  publish(uuid(2), "Offensive words", reader(96));
  favorite(uuid(2));
  const number = sql(`select poem_number from public.poems where id = '${uuid(2)}'`);
  const staff = await signIn(browser, "moderator");
  await staff.page.goto("/moderate/reports");
  await staff.page.locator("li").filter({ hasText: "reason Offensive words" }).getByRole("button", { name: "Remove" }).click();
  const dialog = staff.page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill("abuse");
  await dialog.getByRole("switch", { name: "Hide the title too" }).click();
  await dialog.getByRole("button", { name: "Remove" }).click();
  await expect(staff.page.getByText("Poem removed.")).toBeVisible();

  const shelf = await signIn(browser, "member");
  await shelf.page.goto("/favorites");
  await expect(shelf.page.locator("main")).not.toContainText("Offensive words");
  const clear = shelf.page.getByRole("button", { name: `Clear “Poem #${number}” from your favorites` });
  await clear.click();
  await expect(clear).toHaveCount(0);
  await shelf.page.reload();
  await expect(clear).toHaveCount(0);
  await staff.context.close();
  await shelf.context.close();
});

test("a ban can take the poems along, and lifting it can bring them back", async ({ browser }) => {
  publish(uuid(3), "Stolen one", reader(97));
  publish(uuid(4), "Stolen two", reader(97));
  const published = () =>
    sql(`select count(*) from public.poems where id in ('${uuid(3)}', '${uuid(4)}')`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/reports");
  await page.locator("li").filter({ hasText: "reason Stolen one" }).getByRole("button", { name: "Ban submitter" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill("stolen poems");
  const option = dialog.getByRole("switch", { name: /Also remove/ });
  await expect(option).not.toBeChecked();
  await option.click();
  await dialog.getByRole("button", { name: "Ban submitter" }).click();
  await expect(page.getByText(/Member banned\. 2 poems removed\./)).toBeVisible();
  expect(published()).toBe("0");

  await page.goto("/moderate/removed");
  const member = page.locator("li").filter({ hasText: "stolen poems" }).filter({ hasText: "Banned on" });
  await member.getByRole("button", { name: "Lift ban" }).click();
  await dialog.getByRole("switch", { name: /Also restore/ }).click();
  await dialog.getByRole("button", { name: "Lift ban" }).click();
  await expect(page.getByText(/Ban lifted\. 2 poems restored\./)).toBeVisible();
  expect(published()).toBe("2");
  await context.close();
});

test("the submitter sees that a poem was removed, and why", async ({ browser }) => {
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, status, created_at)
    select '${uuid(5)}', '${MEMBER}', '${POET}', 'Was published', 'b', id, 'e2e', 'approved', now() - interval '220 days' from public.categories limit 1`);
  publish(uuid(5), "Was published", MEMBER);
  sql(`update public.poem_submissions set published_poem_id = '${uuid(5)}' where id = '${uuid(5)}'`);
  sql(`select set_config('request.jwt.claims', '{"sub":"${reader(2)}"}', false); select public.remove_poem('${uuid(5)}', 'not your poem')`);
  const { page, context } = await signIn(browser, "member");
  await page.goto("/my-submissions");
  const card = page.locator('[data-slot="card"]').filter({ hasText: "Was published" });
  await expect(card).toContainText("Removed");
  await expect(card).toContainText("not your poem");
  await context.close();
});

test("members and guests cannot open the removed poems", async ({ browser, page }) => {
  const { page: memberPage, context } = await signIn(browser, "member");
  await memberPage.goto("/moderate/removed");
  await expect(memberPage.getByText("Removed poems")).toHaveCount(0);
  await context.close();
  await page.goto("/moderate/removed");
  await expect(page).toHaveURL(/\/login/);
});

test("the page and its dialogs fit a phone in both languages", async ({ browser }) => {
  for (const uiLocale of ["am", "en"] as const) {
    const { page, context } = await signIn(browser, "moderator", {
      uiLocale,
      viewport: { width: 320, height: 640 },
    });
    await setLanguage(context, uiLocale);
    await page.goto("/moderate/removed");
    await expect(page.locator("main h2").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.goto("/moderate/reports");
    await expect(page.locator("main li:visible").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
    await context.close();
  }
});
