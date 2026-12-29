import { expect, test, type APIRequestContext } from "@playwright/test";
import { sql } from "./db";
import { dropStoredPages, expectNoSidewaysScroll, setLanguage, signIn, watchErrors } from "./helpers";

// Written by seed.sql.
const POEM = "00000000-0000-4000-b000-000000000001";
const LONG_TITLE = "00000000-0000-4000-b000-000000000003";
const COPY = "00000000-0000-4000-b000-000000000004";
const MEMBER = "00000000-0000-4000-8000-000000000003";

const address = (id: string) =>
  encodeURI(sql(`select '/poems/' || poem_number || '/' || slug from public.poems where id = '${id}'`));
const status = async (request: APIRequestContext, path: string) =>
  (await request.get(path, { maxRedirects: 0 })).status();

test("the full poem is in the first response, in Amharic, whatever the interface language", async ({ request }) => {
  const url = address(POEM);
  for (const headers of [{}, { Cookie: "NEXT_LOCALE=en" }] as Record<string, string>[]) {
    const response = await request.get(url, { headers });
    const html = await response.text();
    for (const line of sql(`select body from public.poems where id = '${POEM}'`).split("\n").filter(Boolean)) {
      expect(html).toContain(line);
    }
    expect(html).toContain('id="stanza-2"');
    expect(html).toContain(`rel="canonical" href="http://localhost:3105${url}"`);
    expect(html).toContain("<title>የጸሐይ መውጫ — ሐይሉ ሙከራ | መድብል</title>");
    expect(html).toContain('"inLanguage":"am"');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toMatch(headers.Cookie ? /<html[^>]* lang="en"/ : /<html[^>]* lang="am"/);
  }
});

test("old and wrong addresses reach the one right address in a single step", async ({ request }) => {
  const [number, slug] = sql(`select poem_number || '|' || slug from public.poems where id = '${POEM}'`).split("|");
  const right = address(POEM);
  for (const path of [`/poems/${POEM}`, `/poems/${number}`, `/poems/${number}/wrong`, `/am${right}`, `/POEMS/${number}/${encodeURIComponent(slug)}`, `${right}/`]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(308);
    expect(new URL(response.headers().location, "http://localhost:3105").pathname, path).toBe(right);
  }
  const categories = await request.get("/categories", { maxRedirects: 0 });
  expect(categories.status()).toBe(308);
  expect(categories.headers().location).toContain("/home#categories");
  const poet = await request.get("/poets/00000000-0000-4000-9000-0000000000f1", { maxRedirects: 0 });
  expect(poet.status()).toBe(308);
  expect(poet.headers().location).toContain("/poets/hailu-mukera");
});

test("a poem that is not published answers 404 and reveals nothing", async ({ request }) => {
  const id = "00000000-0000-4000-a000-00000000bbbb";
  sql(`insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source)
    select '${id}', '${MEMBER}', p.id, 'ያልታተመ ምስጢር', 'ያልታተመ ስንኝ', c.id, 's' from public.poets p, public.categories c limit 1
    on conflict do nothing`);
  for (const path of [`/poems/${id}`, "/poems/999999", "/poems/999999/x", "/poets/nobody-here", "/categories/nothing", "/browse/poems/zz", "/browse/endings/zz", "/learn/none", "/nothing-here"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).not.toContain("ያልታተመ");
  }
  for (const path of ["/feed.xml", "/sitemaps/poems-1.xml", "/search?q=" + encodeURIComponent("ያልታተመ ስንኝ")]) {
    expect(await (await request.get(path)).text(), path).not.toContain("ምስጢር");
  }
  sql(`delete from public.poem_submissions where id = '${id}'`);
});

test("unknown pages show the site's own 404 page", async ({ page }) => {
  await page.goto("/nothing-here");
  await expect(page.getByText("404")).toBeVisible();
  await expect(page.locator("header.site-header")).toBeVisible();
});

test("a pasted line finds its poem, whatever the spelling, and shows the line", async ({ page }) => {
  await page.goto(`/search?q=${encodeURIComponent("ሰላም ለምድራችን ይሁን ዝናብም ይዝነብላት!")}`);
  const first = page.locator("main ol li").first();
  await expect(first).toContainText("የጸሐይ መውጫ");
  await expect(first.locator("mark, .search-hit").first()).toContainText("ሠላም");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await page.goto("/search?q=hailu");
  await expect(page.getByRole("link", { name: /ሐይሉ ሙከራ/ }).first()).toBeVisible();
  await page.goto("/search?q=qqqqzzzz");
  await expect(page.getByText("0 ውጤቶች")).toHaveCount(0);
  await expect(page.locator("main ol li")).toHaveCount(0);
});

test("search pages do not repeat poems, and a page past the end goes back to the first", async ({ page }) => {
  const q = encodeURIComponent("ግጥም");
  await page.goto(`/search?q=${q}`);
  await expect(page.locator("main ol li").first()).toBeVisible();
  const total = await page.locator("main ol li").count();
  expect(total).toBeGreaterThan(0);
  await page.goto(`/search?q=${q}&page=50`);
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.locator("main ol li")).toHaveCount(total);
});

test("home leads to poems by letter and to lines by their last letter", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/home");
  const index = page.getByRole("region", { name: "Discover by alphabet" });
  await expect(index.locator('a[href^="/browse/poems/"]').first()).toBeVisible();
  await index.getByRole("tab", { name: "Last letter" }).click();
  await index.getByRole("button").first().click();
  const form = index.locator('a[href^="/browse/endings/"]').first();
  const letter = (await form.locator("span").first().textContent())!;
  await form.click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(letter);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.locator("main ol").last().locator("li").first()).toContainText(letter);
});

test("a poet is found with the names swapped or misspelled", async ({ page }) => {
  await page.goto("/poets");
  for (const name of ["ሙከራ ሐይሉ", "hailu mukra"]) {
    await page.getByRole("searchbox").fill(name);
    await expect(page.locator("main form").getByRole("link", { name: /ሐይሉ ሙከራ/ })).toBeVisible();
  }
});

test("the search box in the header works from the keyboard", async ({ page, context }) => {
  await setLanguage(context, "en");
  await page.goto("/terms");
  await page.getByRole("button", { name: /search/i }).first().click();
  await page.getByRole("combobox").fill("አበባዋ ይፍካ ወንዟም");
  await expect(page.getByRole("option", { name: /የጸሐይ መውጫ/ })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/poems\/\d+\//);
});

test("private pages are never indexed, and guests' pages are never personal", async ({ request, browser }) => {
  for (const path of ["/favorites", "/profile", "/my-submissions", "/submit", "/login", "/signup", "/moderate", "/search?q=x", "/poems?sort=likes_desc"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    const text = `${await response.text()} ${response.headers()["x-robots-tag"] ?? ""}`;
    expect(text, path).toContain("noindex");
  }
  const { page, context } = await signIn(browser, "member", { uiLocale: "am" });
  const response = await page.goto(address(POEM));
  expect(await response!.text()).not.toContain("member@example.test");
  await expect(page.locator('header a[href="/login"]').first()).toBeHidden();
  expect((await page.request.get("/api/me")).headers()["cache-control"]).toContain("no-store");
  await context.close();
});

test("a copy points to the original and stays out of the sitemap", async ({ request }) => {
  const html = await (await request.get(address(COPY))).text();
  expect(html).toContain(`rel="canonical" href="http://localhost:3105${address(POEM)}"`);
  const sitemap = await (await request.get("/sitemaps/poems-1.xml")).text();
  expect(sitemap).toContain(address(POEM));
  expect(sitemap).not.toContain(address(COPY));
});

test("share images work, even for a very long title", async ({ request }) => {
  for (const path of [`/og/poems/${address(LONG_TITLE).split("/")[2]}`, "/og/poets/hailu-mukera", "/og/categories/nature"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const image = await response.body();
    // Width and height from the PNG header.
    expect([image.readUInt32BE(16), image.readUInt32BE(20)], path).toEqual([1200, 630]);
  }
  expect(await status(request, "/og/poems/999999")).toBe(404);
});

test("public pages fit a small phone and log no errors", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = watchErrors(page);
  for (const path of ["/", "/home", "/poems", address(LONG_TITLE), address(POEM), "/poets/hailu-mukera", "/categories/nature", "/browse", encodeURI("/browse/poems/የ"), "/browse/most-loved", "/search?q=" + encodeURIComponent("ግጥም"), "/learn/qine"]) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expectNoSidewaysScroll(page);
  }
  expect(errors).toEqual([]);
  await context.close();
});

test("every poem is within three links of the landing page", async ({ request }) => {
  const seen = new Set(["/"]);
  let level = ["/"];
  const poems = new Set<string>();
  for (let depth = 0; depth < 3; depth += 1) {
    const next = new Set<string>();
    for (const path of level) {
      const html = await (await request.get(path)).text();
      for (const [, raw] of html.matchAll(/<a [^>]*href="(\/[^"#]*)"/g)) {
        const href = raw.replaceAll("&amp;", "&");
        if (/^\/poems\/\d+\//.test(href)) poems.add(href);
        else if (!seen.has(href) && !/[?&](?!page=)\w+=/.test(href)) next.add(href);
        seen.add(href);
      }
    }
    level = [...next];
  }
  const sitemap = await (await request.get("/sitemaps/poems-1.xml")).text();
  const missing = [...sitemap.matchAll(/<loc>([^<]*)/g)].map(([, url]) => new URL(url).pathname).filter((path) => !poems.has(path));
  expect(missing).toEqual([]);
});

test("a moderator is warned about a copy, and marking it keeps one address for search engines", async ({ browser }) => {
  const id = "00000000-0000-4000-a000-00000000cccc";
  sql(`delete from public.poem_submissions where id = '${id}';
    insert into public.poem_submissions (id, submitted_by, poet_id, title, body, category_id, source)
    select '${id}', '${MEMBER}', '00000000-0000-4000-9000-0000000000f1', 'copied e2e poem', body, category_id, 's' from public.poems where id = '${POEM}'`);
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate/submissions");
  const card = page.locator("main li").filter({ hasText: "copied e2e poem" });
  await card.getByRole("radio", { name: /የጸሐይ መውጫ/ }).first().click();
  await card.getByRole("button", { name: /approve/i }).click();
  await expect
    .poll(() => sql(`select p.canonical_poem_id from public.poem_submissions s join public.poems p on p.id = s.published_poem_id where s.id = '${id}'`))
    .toBe(POEM);
  sql(`delete from public.poems where id = (select published_poem_id from public.poem_submissions where id = '${id}');
    delete from public.poem_submissions where id = '${id}'`);
  await dropStoredPages(page.request);
  await context.close();
});

test("a moderator can change a category's address, and the old one still works", async ({ browser, request }) => {
  const { page, context } = await signIn(browser, "moderator");
  await page.goto("/moderate");
  await page.locator("main div.rounded-lg").filter({ hasText: "ታሪክ" }).getByRole("button", { name: "Edit" }).click();
  const form = page.locator("form").filter({ has: page.locator('input[name="slug"][value="history"]') });
  await form.locator('input[name="slug"]').fill("tarik");
  await form.locator('textarea[name="description_am"]').fill("ስለ ታሪክ የተጻፉ ግጥሞች መግቢያ።");
  await form.getByRole("button").first().click();
  await expect.poll(() => status(request, "/categories/tarik")).toBe(200);
  expect(await (await request.get("/categories/tarik")).text()).toContain("ስለ ታሪክ የተጻፉ ግጥሞች መግቢያ።");
  const old = await request.get("/categories/history", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toContain("/categories/tarik");
  await context.close();
});
