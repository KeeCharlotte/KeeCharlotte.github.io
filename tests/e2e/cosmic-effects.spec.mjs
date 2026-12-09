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

test("colored stars include vivid white, blue, red and orange tones in the existing canvas", async ({
  page,
}) => {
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
  expect(fillStyles.some((value) => value.includes("246, 249, 255"))).toBe(true);
  expect(fillStyles.some((value) => value.includes("102, 176, 255"))).toBe(true);
  expect(fillStyles.some((value) => value.includes("255, 174, 92"))).toBe(true);
  expect(fillStyles.some((value) => value.includes("255, 112, 116"))).toBe(true);
  expect(await page.locator("canvas.cosmic-particles").count()).toBe(1);
});
test("nebula texture is a local optimized image asset", async ({ page }) => {
  const response = await page.request.get("/assets/cosmic-nebula.jpg");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/jpeg");
});

test("stellar particle radii subtly twinkle inside the existing canvas loop", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const prototype = window.CanvasRenderingContext2D.prototype;
    const originalBeginPath = prototype.beginPath;
    const originalArc = prototype.arc;
    const originalFill = prototype.fill;
    window.__whiteStarRadiusSamples = [];

    prototype.beginPath = function (...args) {
      if (this.canvas?.id === "cosmicParticles") this.__cosmicArcs = [];
      return originalBeginPath.apply(this, args);
    };

    prototype.arc = function (...args) {
      if (this.canvas?.id === "cosmicParticles") {
        (this.__cosmicArcs ||= []).push([args[0], args[1], args[2]]);
      }
      return originalArc.apply(this, args);
    };

    prototype.fill = function (...args) {
      if (
        this.canvas?.id === "cosmicParticles" &&
        this.fillStyle === "rgba(246, 249, 255, 1)" &&
        this.globalAlpha < 0.5 &&
        this.__cosmicArcs?.length
      ) {
        window.__whiteStarRadiusSamples.push(this.__cosmicArcs.slice(0, 16));
      }
      return originalFill.apply(this, args);
    };
  });

  await page.goto("/#home");
  await expect(page.locator("#cosmicParticles")).toBeVisible();
  await page.clock.runFor(1600);

  const samples = await page.evaluate(() => window.__whiteStarRadiusSamples);
  expect(samples.length).toBeGreaterThan(20);
  expect(samples[0].length).toBe(samples[samples.length - 1].length);
  expect(
    samples[0].some(
      (star, index) => Math.abs(star[2] - samples[samples.length - 1][index][2]) > 0.001,
    ),
  ).toBe(true);
  expect(await page.locator("canvas.cosmic-particles").count()).toBe(1);
});
