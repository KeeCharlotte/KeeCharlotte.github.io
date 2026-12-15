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

test("the loading constellation shows real progress, then folds into the intro", async ({
  page,
}) => {
  // Hold the feature manifest back so the loading sky is on screen long enough to see.
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/features/manifest.json*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/#home");
  const loader = page.locator("#site-loader");
  await expect(loader).toBeVisible();
  await expect(loader).toHaveAttribute("aria-hidden", "true");
  // The star appears after a short pause, then breathes, so its opacity keeps moving.
  await expect
    .poll(
      () =>
        page
          .locator("#site-loader .site-loader-star")
          .evaluate((star) => Number.parseFloat(window.getComputedStyle(star).opacity)),
      { timeout: 3_000 },
    )
    .toBeGreaterThan(0.3);
  // The constellation shows real steps: only the page shell has arrived while the
  // manifest waits, so just the first of its 24 stars is lit.
  await expect(page.locator("#site-loader .site-loader-nodes circle")).toHaveCount(24);
  await expect(page.locator("#site-loader .site-loader-nodes circle.is-lit")).toHaveCount(1);
  await expect(page.locator("#site-loader .site-loader-lit")).toHaveText("01");
  await expect(page.locator("#site-loader .site-loader-count")).toBeVisible();

  release();
  await waitForMount(page);
  await expect(loader).toHaveCount(0);
  await expect(page.locator(`${intro} > .site-loader-flare`)).toHaveCount(1);
  await expect(page.locator(`${intro} .site-loader-nodes circle.is-lit`)).toHaveCount(24);
  await expect(page.locator(intro)).toHaveCount(0, { timeout: 4_000 });
});

test("without the intro, the loading sky fades into the page", async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem("keecharlotte:site-intro-seen", "1");
  });
  await page.goto("/#home");
  await waitForMount(page);
  await expect(page.locator(intro)).toHaveCount(0);
  await expect(page.locator("#site-loader")).toHaveCount(0, { timeout: 1_000 });
  await expect(page.locator("#portalPage .portal-title")).toBeVisible();
});
