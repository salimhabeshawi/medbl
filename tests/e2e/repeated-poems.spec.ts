import { expect, test, type Page } from "@playwright/test";
import { sql } from "./db";
import { dropStoredPages, expectNoSidewaysScroll, signIn } from "./helpers";

const MEMBER = "00000000-0000-4000-8000-000000000003";
const uuid = (n: number) => `00000000-0000-4000-9100-${String(n).padStart(12, "0")}`;
const reader = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const field = (query: string) => sql(`select ${query}`);
const quote = (text: string) => `E'${text.replaceAll("\n", "\\n")}'`;
const card = (page: Page, text: string) => page.locator("main li").filter({ hasText: text });

// Words that no other poem of the seed has.
const verse = (word: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${word}${from + i} ${word}ሀ${from + i} ${word}ለ${from + i} ${word}መ${from + i}`).join("\n");

function publish(n: number, title: string, body: string) {
  sql(`insert into public.poets (id, name_am, name_en, created_by) values ('${uuid(1)}', 'የተደጋጋሚ ገጣሚ', 'Repeat Poet', '${reader(89)}') on conflict do nothing`);
  sql(`insert into public.poems (id, poet_id, title, body, category_id, attribution_status, source, created_at)
    select '${uuid(n)}', '${uuid(1)}', '${title}', ${quote(body)}, id, 'community', 'e2e', now() - interval '260 days' from public.categories where name_en = 'History'`);
  return field(`poem_number from public.poems where id = '${uuid(n)}'`);
}
const send = (n: number, title: string, body: string, by = reader(88)) =>
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, created_at)
    select '${uuid(n)}', '${by}', (select id from public.poets where name_en = 'Folk poetry'), '${title}', ${quote(body)}, id, 'e2e', now() - interval '270 days' from public.categories limit 1`);

test("a submitter is told about a repeat, and can go back or send anyway", async ({ browser }) => {
  const number = publish(11, "Known poem", verse("ቀለ", 1, 8));
  const { page, context } = await signIn(browser, "member");
  await page.goto("/submit?type=other");
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await page.locator('input[name="title"]').fill("My find");
  await page.locator('textarea[name="body"]').fill(verse("ቀለ", 3, 5));
  await page.locator('input[name="source"]').fill("s");
  await page.getByRole("combobox").last().click();
  await page.getByRole("option").first().click();
  await page.getByRole("button", { name: /^Submit/ }).last().click();
  const notice = page.getByRole("alert").filter({ hasText: "already on Medbl" });
  await expect(notice).toContainText("Part of (100%):");
  await expect(notice.getByRole("link")).toHaveAttribute("href", new RegExp(`/poems/${number}/`));
  expect(field(`count(*) from public.poem_submissions where title = 'My find'`)).toBe("0");

  // Enter in a field checks again; it must not mean "Send anyway".
  await page.locator('input[name="title"]').press("Enter");
  await expect(notice).toBeVisible();
  expect(field(`count(*) from public.poem_submissions where title = 'My find'`)).toBe("0");
  await notice.getByRole("button", { name: "Go back" }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.locator('input[name="title"]')).toHaveValue("My find");
  await page.getByRole("button", { name: /^Submit/ }).last().click();
  await notice.getByRole("button", { name: "Send anyway" }).click();
  await expect.poll(() => field(`count(*) from public.poem_submissions where title = 'My find'`)).toBe("1");
  sql(`delete from public.poem_submissions where title = 'My find'`);
  await context.close();
});

test("a moderator compares and rejects a repeat, and the submitter gets a link", async ({ browser }) => {
  const number = publish(12, "Original twelve", verse("ደመ", 1, 6));
  send(22, "Copy of twelve", verse("ደመ", 1, 6), MEMBER);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions");
  await page.getByRole("link", { name: /Look like repeats/ }).click();
  await expect(page).toHaveURL(/show=repeats/);
  const review = card(page, "Original twelve").first();
  await expect(review).toContainText("Same poem (100%):");
  await review.getByRole("button", { name: "Compare" }).first().click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveCount(12);
  await page.keyboard.press("Escape");
  await review.getByRole("button", { name: "Reject as repeat" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Reject as repeat" }).click();
  await expect(page.getByText("Rejected as a repeat.")).toBeVisible();
  await context.close();

  const member = await signIn(browser, "member");
  await member.page.goto("/my-submissions?status=rejected");
  const mine = member.page.locator('[data-slot="card"]').filter({ hasText: "Copy of twelve" });
  await expect(mine).toContainText("This poem is already on Medbl.");
  await mine.getByRole("link", { name: "Open the poem" }).click();
  await expect(member.page).toHaveURL(new RegExp(`/poems/${number}/`));
  await member.context.close();
});

test("a longer text completes the published poem, which keeps its address", async ({ browser, request }) => {
  const number = publish(13, "Half a poem", verse("ገመ", 1, 3));
  const slug = field(`slug from public.poems where id = '${uuid(13)}'`);
  send(23, "The whole poem", verse("ገመ", 1, 9));
  await dropStoredPages(request);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions?show=repeats");
  const review = card(page, "Half a poem").first();
  await expect(review).toContainText("Longer version of (100%):");
  await review.getByRole("button", { name: `Use to complete #${number}` }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("ገመመ9");
  await dialog.getByRole("button", { name: "Use this text" }).click();
  await expect(page.getByText("The poem now has the longer text.")).toBeVisible();
  const html = await (await request.get(`/poems/${number}/${encodeURIComponent(slug)}`)).text();
  expect(html).toContain("ገመመ9");
  expect(field(`status from public.poem_submissions where id = '${uuid(23)}'`)).toBe("approved");
  await context.close();
});

test("a removed poem is recognised when it is sent again", async ({ browser }) => {
  publish(14, "Taken down", verse("ጠመ", 1, 5));
  sql(`select set_config('request.jwt.claims', '{"sub":"${reader(2)}"}', false); select public.remove_poem('${uuid(14)}', 'copyright claim')`);
  send(24, "Back again", verse("ጠመ", 1, 5));
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions?show=repeats");
  const review = card(page, "Removed from Medbl on").filter({ hasText: "copyright claim" }).first();
  await expect(review).toContainText("Taken down");
  await expect(review.getByRole("button", { name: "Reject as repeat" })).toHaveCount(0);
  await context.close();
});

test("approving a poem that looks like another settles the pair", async ({ browser }) => {
  publish(15, "Folk version one", verse("ጸመ", 1, 5));
  send(25, "Folk version two", verse("ጸመ", 1, 5));
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions?show=repeats");
  await card(page, "Folk version one").first().getByRole("button", { name: "Approve" }).click();
  await expect.poll(() => field(`count(*) from public.poems where title = 'Folk version two'`)).toBe("1");
  await expect.poll(() => field(`dismissed_at is not null from public.repeat_pairs where '${uuid(15)}' in (poem_a, poem_b)`)).toBe("t");
  await context.close();
});

test("a refused approval keeps what the moderator chose", async ({ browser }) => {
  send(26, "Edited meanwhile", verse("ኘመ", 1, 5));
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions");
  const review = page.locator("main li").filter({ has: page.locator('input[value="Edited meanwhile"]') }).first();
  const attribution = review.locator('select[name="attribution_status"]');
  const category = review.locator('select[name="category_id"]');
  const before = await category.inputValue();
  await review.getByRole("combobox").filter({ hasText: /community/i }).click();
  await page.getByRole("option", { name: /^verified/i }).click();
  await review.getByRole("combobox").first().click();
  await page.getByRole("option").last().click();
  const chosen = await category.inputValue();
  expect(chosen).not.toBe(before);
  sql(`update public.poem_submissions set body = body || ' ተጨማሪ' where id = '${uuid(26)}'`);
  await review.getByRole("button", { name: "Approve" }).click();
  await expect(review.getByRole("alert").first()).toBeVisible();
  await expect(attribution).toHaveValue("verified");
  await expect(category).toHaveValue(chosen);
  await context.close();
});

test("published repeats are listed, marked, and dismissed", async ({ browser }) => {
  const older = publish(16, "Published once", verse("ፈመ", 1, 6));
  const newer = publish(17, "Published twice", verse("ፈመ", 2, 4));
  publish(18, "Refrain one", verse("ረመ", 1, 6));
  publish(19, "Refrain two", `${verse("ረመ", 1, 3)}\n${verse("ሸመ", 1, 3)}`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate");
  await page.getByRole("link", { name: /published poems look alike/ }).click();
  await expect(page).toHaveURL(/\/moderate\/repeats/);
  const pair = card(page, "Published twice");
  await expect(pair).toContainText(`#${newer} is a part of #${older} (100%).`);
  await pair.getByRole("button", { name: "Mark as copy" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Mark as copy" }).click();
  await expect(pair).toHaveCount(0);
  expect(field(`canonical_poem_id from public.poems where id = '${uuid(17)}'`)).toBe(uuid(16));

  const versions = card(page, "Refrain two");
  await expect(versions).toContainText("share lines");
  await versions.getByRole("button", { name: "Different poems" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Different poems" }).click();
  await expect(versions).toHaveCount(0);
  await page.reload();
  await expect(versions).toHaveCount(0);
  await context.close();
});

test("the new screens fit a small phone in both languages", async ({ browser }) => {
  publish(31, "ረጅም ርዕስ ያለው የታተመ ግጥም ለስልክ ሙከራ የተዘጋጀ", verse("በመ", 1, 5));
  publish(32, "Phone copy", verse("በመ", 1, 5));
  send(33, "Phone submission", verse("በመ", 1, 8));
  for (const uiLocale of ["am", "en"] as const) {
    const { page, context } = await signIn(browser, "moderator", { uiLocale, viewport: { width: 320, height: 640 } });
    for (const path of ["/moderate", "/moderate/repeats", "/moderate/submissions?show=repeats"]) {
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await expect(page.locator("[data-loading-view]")).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    }
    await context.close();
  }
});
