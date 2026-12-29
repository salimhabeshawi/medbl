import { expect, test } from "@playwright/test";
import { resetDatabase } from "./db";
import { expectNoSidewaysScroll, setLanguage, signInThroughForm, STATS_PATHS, watchErrors } from "./helpers";

test.beforeAll(resetDatabase);

test("every stats page renders with an empty database", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await signInThroughForm(page, "owner");
  await setLanguage(context, "en");
  const errors = watchErrors(page);
  for (const path of STATS_PATHS) {
    await page.goto(path);
    // The loading outline shows the same words until the page replaces it.
    await expect(page.locator("[data-loading-view]")).toHaveCount(0);
    await expect(page.getByText("Figures as of")).toBeVisible();
    await expect(page.getByText("could not be loaded")).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  }
  await page.goto("/moderate/stats/engagement");
  await expect(page.locator("main").getByText("now being counted")).toBeVisible();
  expect(errors).toEqual([]);
});
