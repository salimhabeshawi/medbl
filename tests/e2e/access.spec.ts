import { expect, test, type APIResponse } from "@playwright/test";
import { sql } from "./db";
import { signIn, STATS_PATHS } from "./helpers";

const OWNER_PATHS = ["/moderate/admins", ...STATS_PATHS];

for (const account of ["moderator", "member"] as const) {
  test(`${account} gets 404 on every owner page`, async ({ browser }) => {
    const { page } = await signIn(browser, account);
    for (const path of OWNER_PATHS) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
  });
}

test("signed-out visitors never see an owner page", async ({ request }) => {
  for (const path of OWNER_PATHS) {
    const response: APIResponse = await request.get(path, { maxRedirects: 0 });
    expect([307, 404], path).toContain(response.status());
  }
});

test("a moderator's workspace has no trace of the new sections", async ({ browser }) => {
  const { page } = await signIn(browser, "moderator");
  await page.goto("/moderate");
  const nav = page.locator('a[href="/moderate/submissions"]').first();
  await expect(nav).toBeVisible();
  await expect(page.locator('a[href^="/moderate/admins"], a[href^="/moderate/stats"]')).toHaveCount(0);
  await expect(page.getByText("Today at a glance")).toHaveCount(0);
  for (const path of ["submissions", "reports", "audit"]) {
    expect((await page.goto(`/moderate/${path}`))?.status()).toBe(200);
  }
});

test("stats responses are private and carry no email or user id", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  const userIds = sql("select id from auth.users where email <> 'owner@example.test'").split("\n");
  for (const path of STATS_PATHS) {
    for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
      const response = await page.request.get(path, { headers });
      expect(response.status(), path).toBe(200);
      expect(response.headers()["cache-control"], path).toMatch(/private.*no-store|no-store.*private/);
      const body = await response.text();
      expect(body.match(/(reader\d+|moderator|member)@example\.test/), path).toBeNull();
      expect(userIds.filter((id) => body.includes(id)), path).toEqual([]);
    }
  }
});
