import { expect, test } from "@playwright/test";
import { sql } from "./db";
import { dropStoredPages, setLanguage, signIn } from "./helpers";

const MODERATOR = "00000000-0000-4000-8000-000000000002";
const MEMBER = "00000000-0000-4000-8000-000000000003";

test("poet cards show highlights instead of an average", async ({ page, context }) => {
  sql(`update public.poems set view_count = poem_number + 1 where view_count = 0`);
  await dropStoredPages(page.request);
  await setLanguage(context, "en");
  for (const path of ["/home", "/poets?sort=views_desc"]) {
    await page.goto(path);
    await expect(page.getByText("Most loved poem").first()).toBeVisible();
    await expect(page.getByText(/\d+ reads/).first()).toBeVisible();
    await expect(page.getByText(/likes\/poem/)).toHaveCount(0);
    await expect(page.getByText(/^0 (likes|reads)$/)).toHaveCount(0);
  }
});

test("signing in returns to the page that asked for it, even after a wrong password", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/submit?type=other");
  await expect(page).toHaveURL(/\/login\?next=/);
  const submit = page.locator('form:has(input[name="password"]) button[type="submit"]');
  // The loading outline has the same fields.
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  await page.locator('input[name="email"]').fill("member@example.test");
  await page.locator('input[name="password"]').fill("wrong-password-1");
  await submit.click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  await page.locator('input[name="email"]').fill("member@example.test");
  await page.locator('input[name="password"]').fill("e2e-password-1");
  await submit.click();
  await expect(page).toHaveURL(/\/submit\?type=other$/);
});

test("favorites search and filters share one line, with only icons on a phone", async ({ browser }) => {
  for (const width of [1280, 320]) {
    const { page, context } = await signIn(browser, "member", { viewport: { width, height: 800 } });
    await page.goto("/favorites");
    await expect(page.locator("[data-loading-view]")).toHaveCount(0);
    const search = page.locator("main").getByRole("searchbox");
    const button = page.getByRole("button", { name: "Filters & sort" });
    if (width === 320) {
      const icon = page.locator("main").getByRole("button", { name: /search/i });
      await expect(search).toBeHidden();
      // The button is mounted anew once the browser knows that this is a phone.
      await expect(async () => {
        const [first, second] = [await icon.boundingBox(), await button.boundingBox()];
        expect([first?.width, first?.y]).toEqual([44, second?.y]);
      }).toPass({ timeout: 10_000 });
      await icon.click();
      await expect(search).toBeFocused();
      await expect(icon).toHaveCount(0);
    }
    const [field, control] = [await search.boundingBox(), await button.boundingBox()];
    expect(Math.abs(field!.y - control!.y)).toBeLessThan(1);
    expect(field!.height).toBe(control!.height);
    expect(control!.x).toBeGreaterThan(field!.x + field!.width);
    if (width === 320) {
      expect(control!.width).toBe(44);
      await expect(button.getByText("Filters & sort")).toBeHidden();
    }
    await button.click();
    const panel = page.getByRole("dialog");
    await expect(panel).toBeVisible();
    // Beside or below the list, never over the whole screen.
    await expect.poll(async () => (await panel.boundingBox())!.height).toBeLessThan(500);
    const titles = page.locator("main [data-slot=card-title]");
    const newest = await titles.allInnerTexts();
    await panel.getByRole("combobox", { name: "Sort by" }).click();
    await page.getByRole("option", { name: "Oldest first" }).click();
    await expect(page).toHaveURL(/sort=date_asc/, { timeout: 20_000 });
    await expect(titles.first()).toHaveText(newest.at(-1)!);
    await expect(panel).toBeVisible();
    await panel.getByRole("combobox", { name: "Filter by category" }).click();
    await page.getByRole("option").nth(1).click();
    await expect(page).toHaveURL(/category=.*/, { timeout: 20_000 });
    await expect(page).toHaveURL(/sort=date_asc/);
    await panel.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).not.toHaveURL(/category=/, { timeout: 20_000 });
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
    await context.close();
  }
});

test("favorites search narrows the shelf", async ({ browser }) => {
  sql(`insert into public.favorites (user_id, poem_id)
    select '${MEMBER}', id from public.poems order by poem_number limit 3 on conflict do nothing`);
  const { page, context } = await signIn(browser, "member");
  const title = sql(`select title from public.poems order by poem_number limit 1`);
  await page.goto("/favorites");
  const cards = page.locator("main .content-card");
  await expect.poll(() => cards.count()).toBeGreaterThan(2);
  await expect(cards.filter({ hasText: title }).first()).toBeVisible();
  await page.getByRole("searchbox").fill("no such poem");
  await expect(page.getByText("No favorites match your search")).toBeVisible();
  await page.getByRole("searchbox").fill(title);
  await expect(page).toHaveURL(/q=/);
  await expect(cards.first()).toBeVisible();
  await context.close();
});

test("a list page past the end goes back to the first page", async ({ page }) => {
  await page.goto("/poems?page=999&sort=likes_desc");
  await expect(page).toHaveURL(/\/poems\?sort=likes_desc$/);
  await page.goto("/poets?page=999");
  await expect(page).toHaveURL(/\/poets$/);
});

test("the heart recovers when the connection drops", async ({ browser }) => {
  const { page, context } = await signIn(browser, "moderator");
  const poemId = sql(`select id from public.poems p where not exists
    (select 1 from public.favorites f where f.poem_id = p.id and f.user_id = '${MODERATOR}') order by poem_number limit 1`);
  await page.goto(`/poems/${poemId}`);
  const heart = page.locator("article button:has(.lucide-heart)").first();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await context.setOffline(true);
  await heart.click();
  await expect(page.getByText("Could not reach Medbl.").first()).toBeVisible();
  await expect(heart).toBeEnabled();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await context.close();
});

test("a submission reviewed elsewhere cannot be rejected from an old tab", async ({ browser }) => {
  const id = "00000000-0000-4000-a000-00000000aaaa";
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source)
    select '${id}', '${MEMBER}', p.id, 'old tab poem', 'x', c.id, 's' from public.poets p, public.categories c limit 1
    on conflict (id) do update set status = 'pending', rejection_reason = null`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions");
  const card = page.locator("main li").filter({ hasText: "old tab poem" });
  await expect(card).toBeVisible();
  sql(`update public.poem_submissions set status = 'approved' where id = '${id}'`);
  await card.locator('[name="rejection_reason"]').fill("late");
  await card.getByRole("button", { name: /reject/i }).click();
  await expect(card.getByText(/already reviewed/)).toBeVisible();
  expect(sql(`select status from public.poem_submissions where id = '${id}'`)).toBe("approved");
  sql(`delete from public.poem_submissions where id = '${id}'`);
  await context.close();
});

test("categories appear and disappear at once, and a refused delete says why", async ({ browser }) => {
  sql(`delete from public.categories where name_en = 'Zz e2e'`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/categories");
  await page.locator('main input[name="name_am"]').first().fill("ሙከራ e2e");
  await page.locator('main input[name="name_en"]').first().fill("Zz e2e");
  await page.locator('main form:has(input[name="name_am"]) button[type="submit"]').first().click();
  const remove = page.getByRole("button", { name: "Delete ሙከራ e2e" });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(remove).toHaveCount(0);
  await page.getByRole("button", { name: "Delete ፍቅር" }).click();
  await expect(page.getByText(/still use this category/)).toBeVisible();
  await context.close();
});
