import { test } from "@playwright/test";
import { seedDatabase } from "./db";
import { ACCOUNTS, authFile, signInThroughForm } from "./helpers";

test("seed the database and sign every account in", async ({ browser }) => {
  seedDatabase();
  for (const account of ACCOUNTS) {
    const context = await browser.newContext();
    await signInThroughForm(await context.newPage(), account);
    await context.storageState({ path: authFile(account) });
    await context.close();
  }
});
