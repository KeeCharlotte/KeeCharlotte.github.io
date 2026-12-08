import { expect, test } from "@playwright/test";

async function instrumentCanvasGradients(page) {
  await page.addInitScript(() => {
    const canvasContext = window.CanvasRenderingContext2D.prototype;
    const original = canvasContext.createLinearGradient;
    window.__cosmicGradientCalls = 0;
    canvasContext.createLinearGradient = function (...args) {
      window.__cosmicGradientCalls += 1;
      return original.apply(this, args);
    };
  });
}

test(
  "cosmic atmosphere stays behind content and never intercepts interaction",
  async ({ page }) => {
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

    expect(layers.haze).toContain("radial-gradient");
    expect(layers.vignette).toContain("radial-gradient");
    expect(layers.hazePointerEvents).toBe("none");
    expect(layers.vignettePointerEvents).toBe("none");
    expect(Number(layers.contentZIndex)).toBeGreaterThan(Number(layers.canvasZIndex));
  },
);

test(
  "rare shooting stars render inside the existing canvas animation loop",
  async ({ page }) => {
    await page.clock.install();
    await instrumentCanvasGradients(page);
    await page.goto("/#home");
    await expect(page.locator("#cosmicParticles")).toBeVisible();

    await page.clock.runFor(8500);

    const gradientCalls = await page.evaluate(() => window.__cosmicGradientCalls);
    expect(gradientCalls).toBeGreaterThan(0);
  },
);

test(
  "shooting stars remain disabled when reduced motion is requested",
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.install();
    await instrumentCanvasGradients(page);
    await page.goto("/#home");
    await expect(page.locator("#cosmicParticles")).toBeVisible();

    await page.clock.runFor(8500);

    const gradientCalls = await page.evaluate(() => window.__cosmicGradientCalls);
    expect(gradientCalls).toBe(0);
  },
);
