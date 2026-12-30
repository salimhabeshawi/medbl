import { expect, test, type Page } from "@playwright/test";
import { LOCAL_KEY, LOCAL_URL, sql } from "./db";
import { dropStoredPages, expectNoSidewaysScroll, setLanguage, signIn } from "./helpers";

const MEMBER = "00000000-0000-4000-8000-000000000003";
const OWNER = "00000000-0000-4000-8000-000000000001";
// Poets, accounts, and poems that no other spec counts on.
const uuid = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const reader = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function poet(n: number, name: string, nameEn: string) {
  sql(`insert into public.poets (id, name_am, name_en, created_by) values ('${uuid(n)}', '${name}', '${nameEn}', '${reader(90)}')`);
}
function poem(n: number, poetN: number, title: string, status = "community") {
  sql(`insert into public.poems (id, poet_id, title, body, category_id, attribution_status, source, submitted_by, created_at)
    select '${uuid(n)}', '${uuid(poetN)}', '${title}', 'verse of ${title}', id, '${status}', 'e2e', '${reader(90)}', now() - interval '230 days'
    from public.categories where name_en = 'History'`);
}
const report = (n: number, by: number, reason: string) =>
  sql(`insert into public.reports (poem_id, reported_by, reason) values ('${uuid(n)}', '${reader(by)}', '${reason}')`);
const field = (query: string) => sql(`select ${query}`);
const card = (page: Page, text: string) => page.locator("main li").filter({ hasText: text });

test("the sign-in page shows known messages in the reader's language, and nothing else", async ({ page, context }) => {
  await page.goto("/login?error=Your+account+is+locked.+Call+0911");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("locked");
  await page.goto("/login?error=credentials");
  await expect(page.getByText("ኢሜይሉ ወይም የይለፍ ቃሉ ትክክል አይደለም።")).toBeVisible();
  await setLanguage(context, "en");
  await page.goto("/auth/callback?code=opened-in-another-browser");
  await expect(page.getByText("If you just confirmed your email, sign in here now.")).toBeVisible();
  await page.goto("/auth/callback?code=opened-in-another-browser&next=/reset-password");
  await expect(page).toHaveURL(/\/forgot-password/);
  await expect(page.getByText(/Open the reset link in the browser/)).toBeVisible();
});

test("a false report is dismissed without touching the poem", async ({ browser }) => {
  poet(201, "ሀሰተኛ ቅሬታ", "Dismiss Poet");
  poem(301, 201, "Dismiss me");
  report(301, 91, "false alarm");
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/reports");
  await card(page, "false alarm").getByRole("button", { name: "Dismiss report" }).click();
  await expect(card(page, "false alarm")).toHaveCount(0);
  expect(field(`attribution_status from public.poems where id = '${uuid(301)}'`)).toBe("community");
  await context.close();
});

test("republishing closes every report of the poem", async ({ browser }) => {
  poet(202, "ሁለት ቅሬታ", "Republish Poet");
  poem(302, 202, "Reported twice");
  report(302, 91, "first of two");
  report(302, 92, "second of two");
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/reports");
  await card(page, "first of two").getByRole("button", { name: "Set as Disputed" }).click();
  await card(page, "second of two").getByRole("button", { name: /Republish/ }).click();
  await expect(card(page, "of two")).toHaveCount(0);
  expect(field(`attribution_status from public.poems where id = '${uuid(302)}'`)).toBe("community");
  await context.close();
});

test("a moderator corrects and removes a poem from its page; members see no such buttons", async ({ browser, request }) => {
  poet(203, "የሚታረም ገጣሚ", "Edit Poet");
  poem(303, 203, "Tpyo here");
  const number = field(`poem_number from public.poems where id = '${uuid(303)}'`);
  await dropStoredPages(request);
  const reading = await signIn(browser, "member");
  await reading.page.goto(`/poems/${number}`);
  await expect(reading.page.getByRole("button", { name: /favorite/i }).first()).toBeVisible();
  await expect(reading.page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);

  const { page, context } = await signIn(browser, "moderator");
  await page.goto(`/poems/${number}`);
  const address = page.url();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Title").fill("Typo here");
  await sheet.getByRole("textbox", { name: "Add tag" }).fill("#ፍቅር");
  await sheet.getByRole("button", { name: "Save edits" }).click();
  await expect(page.getByText("Poem saved.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Typo here");
  expect(page.url()).toBe(address);
  expect(field(`tags::text from public.poems where id = '${uuid(303)}'`)).toBe("{ፍቅር}");

  // The member still has the page open when the poem goes.
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill("asked by email");
  await dialog.getByRole("button", { name: "Remove" }).click();
  await expect(page).toHaveURL(/\/moderate\/removed/);
  await reading.page.getByRole("button", { name: /favorite/i }).first().click();
  await expect(reading.page.getByText("This poem is no longer available.").first()).toBeVisible();
  await reading.context.close();
  await context.close();
});

test("a verified poet who changes their name loses the star until it is verified again", async ({ browser }) => {
  sql(`insert into public.poets (id, name_am, name_en, verified, created_by) values ('${uuid(204)}', 'ኮከብ ያለው', 'Star Poet', true, '${OWNER}')`);
  sql(`update public.profiles set poet_id = '${uuid(204)}' where id = '${OWNER}'`);
  const owner = await signIn(browser, "owner");
  await owner.page.goto("/profile");
  await owner.page.locator('input[name="name_am"]').fill("ታዋቂው ገጣሚ");
  await owner.page.getByRole("button", { name: /Save/ }).first().click();
  await expect(owner.page).toHaveURL(/\/home/);
  expect(field(`verified from public.poets where id = '${uuid(204)}'`)).toBe("f");
  await owner.context.close();

  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/poets?show=paused");
  const row = card(page, "ታዋቂው ገጣሚ");
  await expect(row).toContainText("Changed name on");
  await row.getByRole("button", { name: "Verify" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText("Poet verified.")).toBeVisible();
  await expect(row).toHaveCount(0);
  sql(`update public.profiles set poet_id = null where id = '${OWNER}'`);
  await context.close();
});

test("two records of a poet are joined, and the old address leads to the kept one", async ({ browser, request }) => {
  poet(205, "መንታ ገጣሚ", "Twin Kept");
  poet(206, "መንታ ገጣሚ ቅጂ", "Twin Copy");
  poem(306, 206, "Poem of the copy");
  const [kept, copy] = [205, 206].map((n) => field(`slug from public.poets where id = '${uuid(n)}'`));
  await dropStoredPages(request);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/poets?q=Twin+Kept");
  await card(page, "Twin Kept").getByRole("button", { name: "Join" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("Twin Copy");
  await dialog.getByRole("button", { name: /Twin Copy/ }).click();
  await expect(dialog.getByText("1 poem")).toBeVisible();
  await dialog.getByRole("button", { name: "Join" }).click();
  await expect(page.getByText("Joined.")).toBeVisible();
  const old = await request.get(`/poets/${copy}`, { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toContain(`/poets/${kept}`);
  await page.goto(`/poets/${kept}`);
  await expect(page.getByText("Poem of the copy").first()).toBeVisible();
  await context.close();
});

test("a rejected poem can be read, corrected, and sent again", async ({ browser }) => {
  poet(207, "ውድቅ ገጣሚ", "Rejected Poet");
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, status, rejection_reason, created_at)
    select '${uuid(307)}', '${MEMBER}', '${uuid(207)}', 'Sent back', 'the rejected verse', id, 'e2e', 'rejected', 'no source', now() - interval '240 days' from public.categories limit 1`);
  const { page, context } = await signIn(browser, "member");
  await page.goto("/my-submissions?status=rejected");
  const rejected = page.locator('[data-slot="card"]').filter({ hasText: "Sent back" });
  await rejected.getByRole("button", { name: "Edit and send again" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.locator('textarea[name="body"]')).toHaveValue("the rejected verse");
  await sheet.locator('input[name="source"]').fill("a real book");
  await sheet.getByRole("button", { name: /^Submit/ }).click();
  await expect(page.getByText("Sent. A moderator will review it.")).toBeVisible();
  expect(sql(`select string_agg(status::text, ',' order by created_at) from public.poem_submissions where title = 'Sent back'`)).toBe("rejected,pending");
  sql(`delete from public.poem_submissions where title = 'Sent back' and status = 'pending'`);
  await context.close();
});

test("a lost connection keeps the poem in the form", async ({ browser }) => {
  const { page, context } = await signIn(browser, "member");
  await page.goto("/submit?type=other");
  await page.locator('input[name="title"]').fill("Offline");
  await page.locator('textarea[name="body"]').fill("hours of work");
  await page.locator('input[name="source"]').fill("s");
  await page.getByRole("combobox").last().click();
  await page.getByRole("option").first().click();
  await context.setOffline(true);
  await page.getByRole("button", { name: /^Submit/ }).last().click();
  await expect(page.getByText(/Could not reach Medbl/)).toBeVisible();
  await expect(page.locator('textarea[name="body"]')).toHaveValue("hours of work");
  await context.close();
});

test("a moderator cannot overwrite what the submitter changed meanwhile", async ({ browser }) => {
  poet(208, "የተቀየረ ገጣሚ", "Changed Poet");
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source, created_at)
    select '${uuid(308)}', '${reader(93)}', '${uuid(208)}', 'Changed meanwhile', 'old', id, 'e2e', now() - interval '250 days' from public.categories limit 1`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions");
  const review = card(page, "Changed Poet").or(card(page, "የተቀየረ ገጣሚ")).first();
  await expect(review).toBeVisible();
  sql(`update public.poem_submissions set body = 'new' where id = '${uuid(308)}'`);
  await review.getByRole("button", { name: "Approve" }).click();
  await expect(review.getByText(/The submitter changed this poem/)).toBeVisible();
  expect(field(`status || body from public.poem_submissions where id = '${uuid(308)}'`)).toBe("pendingnew");
  // After a reload, saving and then approving still works.
  await page.reload();
  await review.locator('input[name="title"]').fill("Changed and corrected");
  await review.getByRole("button", { name: "Save edits" }).click();
  await expect(review.getByText(/saved/i).first()).toBeVisible();
  await review.getByRole("button", { name: "Approve" }).click();
  await expect.poll(() => field(`count(*) from public.poems where title = 'Changed and corrected' and body = 'new'`)).toBe("1");
  await context.close();
});

test("a new password needs a reset link or the current password", async ({ browser, page }) => {
  const { page: memberPage, context } = await signIn(browser, "member");
  await memberPage.goto("/reset-password");
  await expect(memberPage).toHaveURL(/\/profile/);
  await context.close();
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/forgot-password/);
});

test("a reset link sets one new password, only in the browser that asked for it", async ({ browser, page, context, request }) => {
  const RESETTER = reader(94);
  sql(`update auth.users set email_confirmed_at = now(), encrypted_password = extensions.crypt('old-password-1', extensions.gen_salt('bf', 6)),
    confirmation_token = '', recovery_token = '', email_change = '', email_change_token_new = '' where id = '${RESETTER}'`);
  sql(`insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
    select id::text, id, jsonb_build_object('sub', id, 'email', email), 'email', now(), now() from auth.users where id = '${RESETTER}' on conflict do nothing`);
  await setLanguage(context, "en");
  await page.goto("/forgot-password");
  await page.locator('input[name="email"]').fill("reader94@example.test");
  await page.locator('main form button[type="submit"]').click();
  await expect.poll(() => field(`recovery_token <> '' from auth.users where id = '${RESETTER}'`)).toBe("t");

  // What clicking the link in the email does.
  const token = field(`recovery_token from auth.users where id = '${RESETTER}'`);
  const verified = await request.get(`${LOCAL_URL}/auth/v1/verify?token=${token}&type=recovery`, {
    maxRedirects: 0,
    headers: { apikey: LOCAL_KEY },
  });
  const code = new URL(verified.headers().location).searchParams.get("code");
  const link = `/auth/callback?code=${code}&next=/reset-password`;
  const elsewhere = await browser.newContext();
  const other = await elsewhere.newPage();
  await other.goto(link);
  await expect(other).toHaveURL(/\/forgot-password\?error=resetElsewhere/);
  await elsewhere.close();

  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password$/);
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await page.locator('input[name="password"]').fill("Brand-new-1");
  await page.locator('input[name="confirm_password"]').fill("Brand-new-1");
  await page.locator('main form button[type="submit"]').click();
  await expect(page.getByText("Your password has been changed.")).toBeVisible();
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/profile/);
});

test("the audit log names people and poems, never emails", async ({ browser }) => {
  sql(`select set_config('request.jwt.claims', '{"sub":"${reader(2)}"}', false); update public.categories set description_am = clock_timestamp()::text where name_en = 'Nature'`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/audit");
  await expect(page.locator("main li").filter({ hasText: "Category: ተፈጥሮ" }).first()).toContainText("ገጣሚ 1 · changed");
  await expect(page.locator("main")).not.toContainText("@");
  await context.close();
});

test("the new screens fit a small phone in both languages", async ({ browser }) => {
  for (const uiLocale of ["am", "en"] as const) {
    const { page, context } = await signIn(browser, "moderator", { uiLocale, viewport: { width: 320, height: 640 } });
    for (const path of ["/moderate/poets", "/moderate/audit", "/moderate/reports", "/moderate/submissions"]) {
      await page.goto(path);
      await expect(page.locator("main li:visible").first()).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
    await context.close();
  }
});
