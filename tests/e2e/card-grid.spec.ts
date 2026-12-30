import { expect, test, type Page } from "@playwright/test";

/** Position and height of every visible card, in reading order. */
const boxes = (page: Page) =>
  page.locator("[data-card-grid]").first().evaluate((grid) =>
    [...grid.children]
      .filter((card) => !card.classList.contains("sr-only"))
      .map((card) => {
        const { left, top, height } = card.getBoundingClientRect();
        return { left: Math.round(left), top, bottom: top + height };
      }),
  );

test("cards are as tall as their text, close up in each column, and keep their order", async ({ page }) => {
  await page.goto("/poets");
  await page.getByRole("searchbox").fill("ሐይሉ ሙከራ");
  await page.locator("main form").getByRole("link", { name: /ሐይሉ ሙከራ/ }).click();
  await expect(page.locator("main h1")).toContainText("ሐይሉ ሙከራ");
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);

  for (const [width, columns] of [[1280, 3], [700, 2], [375, 1]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect(async () => {
      const cards = await boxes(page);
      expect(cards.length).toBeGreaterThan(3);
      expect(new Set(cards.map(({ left }) => left)).size).toBe(columns);
      cards.slice(columns).forEach((card, index) => {
        expect(card.left).toBe(cards[index].left);
        expect(card.top - cards[index].bottom).toBeCloseTo(16, 0);
      });
    }).toPass({ timeout: 5000 });
  }
  // What follows the cards never lies under them.
  await page.setViewportSize({ width: 1280, height: 900 });
  const last = Math.max(...(await boxes(page)).map(({ bottom }) => bottom));
  const footer = await page.locator(".site-footer").evaluate((element) => element.getBoundingClientRect().top);
  expect(footer).toBeGreaterThanOrEqual(last);
});

test("poet cards are not stretched to the height of their row", async ({ page }) => {
  await page.goto("/poets");
  await expect(page.locator("[data-loading-view]")).toHaveCount(0);
  const stretched = await page.locator("[data-card-grid] > [data-slot=card]").evaluateAll((cards) =>
    cards.filter((card) => {
      const { height } = card.getBoundingClientRect();
      const inside = [...card.children].reduce((sum, child) => sum + (child as HTMLElement).offsetHeight, 0);
      const last = card.querySelector("a")!.lastElementChild!.getBoundingClientRect();
      return height - inside > 3 || card.getBoundingClientRect().bottom - last.bottom > 20;
    }).length,
  );
  expect(stretched).toBe(0);
});
