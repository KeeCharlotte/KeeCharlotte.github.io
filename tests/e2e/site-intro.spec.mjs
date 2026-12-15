import { expect, test } from "@playwright/test";

const intro = ".site-intro";

async function waitForMount(page) {
  await page.locator("html[data-pages-mounted]").waitFor({ state: "attached" });
}

test("the intro plays once on the first home visit, then leaves the page usable", async ({
  page,
}) => {
  await page.goto("/#home");
  await waitForMount(page);
  await expect(page.locator(intro)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-site-intro", "playing");
  await expect(page.locator(intro)).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".site-intro-glyph")).toHaveText([..."KeeCharlotte"]);

  await expect(page.locator(intro)).toHaveCount(0, { timeout: 4_000 });
  await expect(page.locator("html")).toHaveAttribute("data-site-intro", "done");
  await page.locator("#portalPage .portal-card[data-route='#ability']").click();
  await expect(page.locator("#abilityPage")).toBeVisible();

  await page.goto("/#home");
  await page.reload();
  await waitForMount(page);
  await expect(page.locator(intro)).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-site-intro", /.*/);
});

test("a click skips the intro at once", async ({ page }) => {
  await page.goto("/#home");
  await waitForMount(page);
  await expect(page.locator(intro)).toBeVisible();
  const box = await page.locator(intro).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator(intro)).toHaveCount(0, { timeout: 1_000 });
  await expect(page.locator("#portalPage .portal-title")).toBeVisible();
});

test("a key press skips the intro at once", async ({ page }) => {
  await page.goto("/#home");
  await waitForMount(page);
  await expect(page.locator(intro)).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator(intro)).toHaveCount(0, { timeout: 1_000 });
});

test("reduced motion and deep links open without the intro", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#home");
  await waitForMount(page);
  await expect(page.locator(intro)).toHaveCount(0);

  const other = await page.context().newPage();
  await other.goto("/#about");
  await waitForMount(other);
  await expect(other.locator(intro)).toHaveCount(0);
  await other.close();
});
