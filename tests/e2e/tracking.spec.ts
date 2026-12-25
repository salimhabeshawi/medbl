import { expect, test } from "@playwright/test";
import { sql } from "./db";
import { setLanguage, watchErrors } from "./helpers";

// Specs run in parallel on one database, so each test has its own poem.
const poem = (n: number) => sql(`select id from public.poems order by poem_number offset ${n} limit 1`);
const count = (column: "views" | "shares", poemId: string) =>
  Number(
    sql(`select coalesce(sum(${column}), 0) from public.poem_${column === "views" ? "view" : "share"}_daily
      where poem_id = '${poemId}' and day = (now() at time zone 'Africa/Addis_Ababa')::date`),
  );

test("opening a poem counts one view for today", async ({ page }) => {
  const poemId = poem(0);
  const before = count("views", poemId);
  await page.goto(`/poems/${poemId}`);
  await expect.poll(() => count("views", poemId)).toBe(before + 1);
});

test("a copy counts as a share only after it succeeds", async ({ browser }) => {
  const poemId = poem(1);
  const before = count("shares", poemId);
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  await setLanguage(context, "en");
  const page = await context.newPage();
  await page.goto(`/poems/${poemId}`);

  await page.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard);
    let fail = true;
    navigator.clipboard.writeText = (text) => {
      if (!fail) return original(text);
      fail = false;
      return Promise.reject(new Error("denied"));
    };
  });
  const copy = page.getByRole("button", { name: "Copy poem" }).first();
  await copy.click();
  await page.waitForTimeout(500);
  expect(count("shares", poemId)).toBe(before);
  await copy.click();
  await expect.poll(() => count("shares", poemId)).toBe(before + 1);
});

test("a failing share counter is invisible to the reader", async ({ browser }) => {
  const poemId = poem(2);
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  await setLanguage(context, "en");
  const page = await context.newPage();
  await page.route("**/api/poems/*/share", (route) => route.abort());
  await page.goto(`/poems/${poemId}`);
  const errors = watchErrors(page).filter((text) => !text.includes("ERR_FAILED"));
  await page.getByRole("button", { name: "Copy poem" }).first().click();
  await expect(page.getByText(/copied/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("the share endpoint refuses other sites", async ({ request }) => {
  const poemId = poem(3);
  const response = await request.post(`/api/poems/${poemId}/share`, {
    headers: { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" },
  });
  expect(response.status()).toBe(403);
});
