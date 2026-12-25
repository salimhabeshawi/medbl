import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSidewaysScroll, signIn, STATS_PATHS, watchErrors } from "./helpers";

const period = (page: Page) => page.getByRole("group", { name: "Period" });

test("grouping, presets, compare, and tabs live in the URL", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/stats");
  await expect(page.locator("[data-kpi]")).toHaveCount(10);
  await expect(page.getByText("What changed")).toBeVisible();

  for (const [name, g, preset] of [["Week", "week", "12w"], ["Month", "month", "12m"], ["Year", "year", "all"], ["Day", "day", "30d"]]) {
    await page.getByRole("group", { name: "Group by" }).getByRole("button", { name }).click();
    await expect(page).toHaveURL(new RegExp(`g=${g}.*preset=${preset}|preset=${preset}.*g=${g}`));
  }
  await period(page).getByRole("button", { name: "7 days" }).click();
  await expect(page).toHaveURL(/preset=7d/);
  await page.getByRole("switch").click();
  await expect(page).toHaveURL(/compare=0/);
  await expect(page.getByText("Percentages compare")).toHaveCount(0);

  await page.getByRole("link", { name: "Growth", exact: true }).click();
  await expect(page).toHaveURL(/\/growth\?.*preset=7d/);
  await page.reload();
  await expect(period(page).getByRole("button", { name: "7 days" })).toHaveAttribute("aria-pressed", "true");
});

test("the previous figures stay on screen, dimmed, while a range loads", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/stats");
  await expect(page.locator("[data-kpi]")).toHaveCount(10);
  await page.route("**/moderate/stats?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await period(page).getByRole("button", { name: "7 days" }).click();
  await expect(page.locator('[aria-busy="true"] [data-kpi]')).toHaveCount(10);
  await expect(page).toHaveURL(/preset=7d/);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
});

test("a custom range can be picked and applied", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/stats");
  await period(page).getByRole("button", { name: "Custom" }).click();
  const days = page.getByRole("gridcell").locator("button:not([disabled])");
  await days.nth(0).click();
  await days.nth(4).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/preset=custom/);
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}/);
});

test("invalid URLs fall back to the default range", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/stats?g=hour&preset=custom&from=nope&to=2020-99-99");
  await expect(period(page).getByRole("button", { name: "30 days" })).toHaveAttribute("aria-pressed", "true");
});

test("tooltip, keyboard, legend, table, and CSV", async ({ browser }) => {
  const { page } = await signIn(browser, "owner");
  await page.goto("/moderate/stats/engagement");
  const chart = page.locator('[data-chart="reading"]');
  await chart.scrollIntoViewIfNeeded();
  const plot = chart.getByRole("group", { name: /arrow keys/ });
  await plot.hover({ position: { x: 300, y: 100 } });
  const tooltip = chart.locator('[data-slot="chart-tooltip"]');
  await expect(tooltip).toContainText("Views");
  await expect(tooltip).toContainText("Favorites");
  const before = await tooltip.textContent();
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await expect(tooltip).not.toHaveText(before ?? "");

  await chart.getByRole("button", { name: "Shares", exact: true }).click();
  await plot.hover({ position: { x: 300, y: 100 } });
  await expect(tooltip).not.toContainText("Shares");

  await chart.getByRole("button", { name: "View as table" }).click();
  await expect(chart.locator("tbody tr")).toHaveCount(30);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    chart.getByRole("button", { name: "Download CSV" }).click(),
  ]);
  const csv = await readFile(await download.path(), "utf8");
  expect(csv.split("\r\n")).toHaveLength(31);
  expect(csv).toContain("Day,Views,Shares,Favorites");
});

test("every page works on a phone in both languages", async ({ browser }) => {
  test.slow(); // Twelve pages in one test.
  for (const uiLocale of ["en", "am"] as const) {
    const { page, context } = await signIn(browser, "owner", { viewport: { width: 375, height: 812 }, uiLocale });
    const errors = watchErrors(page);
    for (const path of STATS_PATHS) {
      await page.goto(path);
      await expect(page.locator("[data-chart]").first()).toBeVisible();
      await expectNoSidewaysScroll(page);
      expect(await page.locator("main").innerText()).not.toMatch(/Stats\.\w|Moderate\.\w/);
    }
    const tabs = page.locator('nav:has(a[aria-current="page"][href*="/stats/health"])');
    expect(await tabs.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    await expect(tabs.locator('[aria-current="page"]')).toBeInViewport({ ratio: 0.9 });
    expect(errors).toEqual([]);
    await context.close();
  }
});

test("phone range options open in a sheet", async ({ browser }) => {
  const { page } = await signIn(browser, "owner", { viewport: { width: 375, height: 812 } });
  await page.goto("/moderate/stats");
  await page.getByRole("button", { name: /Day · 30 days/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Week", exact: true }).click();
  await expect(page).toHaveURL(/g=week/);
});

test("overview renders in dark mode", async ({ browser }, testInfo) => {
  const { page } = await signIn(browser, "owner", { colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/moderate/stats");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.locator('[data-chart="trends"]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-chart="trends"] svg[role="img"]')).toHaveCount(3);
  await testInfo.attach("overview-dark", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
});
