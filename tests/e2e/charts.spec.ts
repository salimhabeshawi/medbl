import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("charts render with no data, one point, and many points", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/dev/charts");
  for (const [size, rows] of [["empty", 0], ["one", 1], ["many", 90]] as const) {
    for (const kind of ["line", "area", "stacked", "bars", "donut", "funnel", "heatmap", "gauge"]) {
      const frame = page.locator(`[data-chart="${kind}-${size}"]`);
      await frame.scrollIntoViewIfNeeded();
      if (!rows) {
        await expect(frame.locator("svg[role=img]")).toHaveCount(0);
        continue;
      }
      await expect(frame.locator('[role="img"], ol, [role="meter"]').first()).toBeVisible();
      expect(await frame.innerHTML()).not.toContain("NaN");
      await frame.locator('button[aria-label*="able"], button[aria-label*="ሰንጠረዥ"]').first().click();
      await expect(frame.locator("tbody tr")).toHaveCount(["line", "area", "stacked"].includes(kind) ? rows : Math.min(rows, 8));
    }
  }
  expect(errors).toEqual([]);
});
