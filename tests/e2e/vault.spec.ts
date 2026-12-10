// A family's own tree, end to end (1.0): setup with a passphrase, nothing readable in storage, a relative's reply
// encrypted to the tree, a practice link that opens only with its access code, lock and unlock, and a backup restore.
import type { Browser, Page } from "@playwright/test";
import { HONESTY } from "../../src/content/site";
import { expect, gotoApp, instrumentContext, RELATIVE_PHONE, test, waitForApp } from "./fixtures";

test.use({ demoMode: false });

const PASS = "maple river lantern seven";
const h1 = (p: Page) => p.getByRole("heading", { level: 1 });

async function createTree(page: Page) {
  await gotoApp(page, "/tree");
  await expect(h1(page)).toHaveText("Your family’s health history, kept on this device");
  await page.getByRole("button", { name: "Create my tree" }).click();
  await page.getByLabel("Your first name").fill("Sam");
  await page
    .getByRole("radio", { name: /Cardiology/ })
    .first()
    .check();
  await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await page.getByLabel("Type it again").fill(PASS);
  await page.getByRole("checkbox", { name: /written my passphrase down/ }).check();
  await page.getByRole("button", { name: "Create my encrypted tree" }).click();
  await expect(page.getByRole("button", { name: "Lock your tree" })).toBeVisible({ timeout: 15_000 });
}

async function storedValues(page: Page) {
  return page.evaluate(() =>
    Object.keys(localStorage)
      .map((k) => `${k}=${localStorage.getItem(k)}`)
      .join("\n"),
  );
}

async function relativeDevice(browser: Browser, baseURL: string | undefined) {
  const ctx = await browser.newContext(RELATIVE_PHONE);
  await instrumentContext(ctx, baseURL, { demoMode: false });
  return ctx;
}

test("a fresh browser opens on the welcome screen, not the demo", async ({ page }) => {
  await gotoApp(page, "/tree");
  await expect(h1(page)).toHaveText("Your family’s health history, kept on this device");
  await page.getByRole("button", { name: "Explore the demo family" }).click();
  await expect(page.getByRole("note")).toContainText(HONESTY.ribbon);
});

test("setup encrypts the tree: storage holds no names or answers", async ({ page }) => {
  await createTree(page);
  await expect(page.getByRole("note").first()).toContainText("encrypted in this browser");
  const stored = await storedValues(page);
  expect(stored).toContain("fht:vault:v1=");
  expect(stored).not.toContain("Sam (you)");
  expect(stored).not.toContain("fht:tree:v1");
});

test("lock, then only the right passphrase unlocks", async ({ page }) => {
  await createTree(page);
  await page.getByRole("button", { name: "Lock your tree" }).click();
  await expect(h1(page)).toHaveText("Unlock your tree");
  await page.getByLabel("Passphrase", { exact: true }).fill("not the passphrase");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("That passphrase doesn’t open this tree.")).toBeVisible();
  await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("button", { name: "Lock your tree" })).toBeVisible({ timeout: 15_000 });
  // a reload forgets the key
  await page.reload();
  await waitForApp(page);
  await expect(h1(page)).toHaveText("Unlock your tree");
});

test("a relative's reply is encrypted to the tree and imports after unlocking", async ({ page, browser, baseURL }) => {
  await createTree(page);
  await page.getByRole("button", { name: /^Mother:/ }).click();
  await page.getByRole("button", { name: "Ask Mother directly" }).click();
  const msg = await page.getByLabel("Invite message").inputValue();
  const url = msg.match(/https?:\/\/\S+/)?.[0];
  expect(url).toMatch(/\/invite#/);
  await page.getByRole("button", { name: "Copy message" }).click(); // sending the message is what records the invite

  const ctx = await relativeDevice(browser, baseURL);
  const m = await ctx.newPage();
  await gotoApp(m, url!);
  await expect(h1(m)).toHaveText("Sam asked for your help.");
  await expect(m.getByRole("note")).toContainText("encrypted so only the person who asked can read them");
  await m.getByRole("checkbox", { name: /18 or older/ }).check();
  await m.getByRole("button", { name: "Start", exact: true }).click();
  await expect(m.getByRole("button", { name: "Connect MyChart" })).toHaveCount(0); // the portal sandbox is demo-only
  await m.getByRole("radio", { name: "None of these" }).click();
  await m.getByRole("button", { name: "Next", exact: true }).click();
  await m.getByRole("button", { name: "Review and send" }).click();
  await m.getByRole("checkbox", { name: /Share these answers with Sam/ }).check();
  await m.getByRole("button", { name: /Send to Sam/ }).click();
  await expect(h1(m)).toHaveText(/Sent\. Thank you/);
  const reply = await m.evaluate(() => {
    const key = Object.keys(sessionStorage).find((k) => k.startsWith("fht:invite:"));
    return key ? (JSON.parse(sessionStorage.getItem(key) ?? "{}").link as string) : "";
  });
  expect(reply).toMatch(/\/reply#e1\./);
  expect(reply).not.toMatch(/heart/i);
  await ctx.close();

  await page.getByRole("button", { name: "Lock your tree" }).click();
  await gotoApp(page, reply);
  await expect(h1(page)).toHaveText("Unlock your tree");
  await page.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(h1(page)).toHaveText(/1 answer from Mother/, { timeout: 15_000 });
  await page.getByRole("button", { name: /Add to my tree/ }).click();
  await expect(page.getByText(/Added 1 answer/)).toBeVisible();
});

test("the practice link opens only with its access code", async ({ page, browser, baseURL }) => {
  await createTree(page);
  // in-app navigation: a full page load would lock the tree (the key lives only in this tab's memory)
  await page.getByRole("link", { name: "Pre-visit summary" }).first().click();
  await page
    .getByRole("checkbox", { name: /checked this/ })
    .first()
    .check();
  await page.getByRole("button", { name: "Make a link for the practice" }).first().click();
  const link = await page.getByLabel("Read-only summary link").first().inputValue();
  expect(link).toMatch(/\/view#c1\./);
  const code = (
    await page
      .getByLabel(/^Access code /)
      .first()
      .innerText()
  ).trim();
  expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);

  const ctx = await browser.newContext();
  await instrumentContext(ctx, baseURL, { demoMode: false });
  const v = await ctx.newPage();
  await gotoApp(v, link);
  await expect(h1(v)).toHaveText("Enter the access code");
  await v.getByLabel("Access code").fill("AAAA-AAAA");
  await v.getByRole("button", { name: "Open summary" }).click();
  await expect(v.getByText("That code doesn’t open this summary.", { exact: false })).toBeVisible({ timeout: 15_000 });
  await v.getByLabel("Access code").fill(code.toLowerCase());
  await v.getByRole("button", { name: "Open summary" }).click();
  await expect(v.getByText("Sam", { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  await expect(v.getByRole("heading", { level: 1, name: "Enter the access code" })).toHaveCount(0);
  await ctx.close();
});

test("a backup restores into a fresh browser with its passphrase", async ({ page, browser, baseURL }) => {
  await createTree(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const file = await (await download).path();
  expect(file).toBeTruthy();

  const ctx = await browser.newContext();
  await instrumentContext(ctx, baseURL, { demoMode: false });
  const fresh = await ctx.newPage();
  await gotoApp(fresh, "/tree");
  await fresh.getByRole("button", { name: "Restore from a backup file" }).click();
  await fresh.getByLabel("Backup file").setInputFiles(file!);
  await fresh.getByLabel("Passphrase", { exact: true }).fill("wrong passphrase here");
  await fresh.getByRole("button", { name: "Restore" }).click();
  await expect(fresh.getByText("That passphrase doesn’t open this backup.")).toBeVisible({ timeout: 15_000 });
  await fresh.getByLabel("Passphrase", { exact: true }).fill(PASS);
  await fresh.getByRole("button", { name: "Restore" }).click();
  await expect(fresh.getByRole("button", { name: "Lock your tree" })).toBeVisible({ timeout: 15_000 });
  await ctx.close();
});
