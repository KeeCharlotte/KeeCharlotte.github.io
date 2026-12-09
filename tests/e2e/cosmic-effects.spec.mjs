import { expect, test } from "@playwright/test";

async function instrumentCanvasGradients(page) {
  await page.addInitScript(() => {
    const canvasContext = window.window.CanvasRenderingContext2D.prototype;
    const original = canvasContext.createLinearGradient;
    window.__cosmicGradientCalls = 0;
    canvasContext.createLinearGradient = function (...args) {
      window.__cosmicGradientCalls += 1;
      return original.apply(this, args);
    };
  });
}

test("cosmic overlays stay behind site content", async ({ page }) => {
  await page.goto("/#home");
  await expect(page.locator("#app-status")).toHaveCount(0);
  await expect(page.locator("#cosmicParticles")).toHaveAttribute("aria-hidden", "true");

  const layers = await page.locator("#portalPage").evaluate((view) => {
    const before = window.getComputedStyle(view, "::before");
    const after = window.getComputedStyle(view, "::after");
    const canvas = window.getComputedStyle(view.querySelector(".cosmic-particles"));
    const content = window.getComputedStyle(view.querySelector(".shell"));

    return {
      haze: before.backgroundImage,
      vignette: after.backgroundImage,
      hazePointerEvents: before.pointerEvents,
      vignettePointerEvents: after.pointerEvents,
      canvasZIndex: canvas.zIndex,
      contentZIndex: content.zIndex,
    };
  });

  expect(layers.haze).toContain("cosmic-nebula.jpg");
  expect(layers.haze).toContain("radial-gradient");
  expect(layers.vignette).toContain("radial-gradient");
  expect(layers.hazePointerEvents).toBe("none");
  expect(layers.vignettePointerEvents).toBe("none");
  expect(Number(layers.contentZIndex)).toBeGreaterThan(Number(layers.canvasZIndex));
});

test("shooting stars use the existing canvas loop", async ({ page }) => {
  await page.clock.install();
  await instrumentCanvasGradients(page);
  await page.goto("/#home");
  await expect(page.locator("#cosmicParticles")).toBeVisible();
  await page.clock.runFor(8500);

  const gradientCalls = await page.evaluate(() => window.__cosmicGradientCalls);
  expect(gradientCalls).toBeGreaterThan(0);
});

test("reduced motion suppresses shooting stars", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await instrumentCanvasGradients(page);
  await page.goto("/#home");
  await expect(page.locator("#cosmicParticles")).toBeVisible();
  await page.clock.runFor(8500);

  const gradientCalls = await page.evaluate(() => window.__cosmicGradientCalls);
  expect(gradientCalls).toBe(0);
});

test(
  "colored stars include cool and warm spectral tones in the existing canvas",
  async ({ page }) => {
    await page.addInitScript(() => {
      const originalFill = window.CanvasRenderingContext2D.prototype.fill;
      window.__cosmicFillStyles = [];
      window.CanvasRenderingContext2D.prototype.fill = function (...args) {
        window.__cosmicFillStyles.push(String(this.fillStyle));
        return originalFill.apply(this, args);
      };
    });

    await page.goto("/#home");
    await expect(page.locator("#cosmicParticles")).toBeVisible();

    const fillStyles = await page.evaluate(() => window.__cosmicFillStyles);
    expect(fillStyles.some((value) => value.includes("245, 247, 255"))).toBe(true);
    expect(fillStyles.some((value) => value.includes("177, 214, 255"))).toBe(true);
    expect(fillStyles.some((value) => value.includes("255, 194, 143"))).toBe(true);
    expect(fillStyles.some((value) => value.includes("247, 139, 142"))).toBe(true);
    expect(await page.locator("canvas.cosmic-particles").count()).toBe(1);
  },
);
test("nebula texture is a local optimized image asset", async ({ page }) => {
  const response = await page.request.get("/assets/cosmic-nebula.jpg");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/jpeg");
});
