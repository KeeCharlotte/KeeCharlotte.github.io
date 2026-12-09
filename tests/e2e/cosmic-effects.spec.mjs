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

test("particles render vivid white, blue, red and orange pixels", async ({ page }) => {
  await page.goto("/#home");
  const canvas = page.locator("#cosmicParticles");
  await expect(canvas).toBeVisible();

  const readColorCounts = () =>
    canvas.evaluate((element) => {
      const context = element.getContext("2d");
      const pixels = context.getImageData(0, 0, element.width, element.height).data;
      const counts = { white: 0, blue: 0, red: 0, orange: 0 };

      for (let index = 0; index < pixels.length; index += 4) {
        const red = pixels[index];
        const green = pixels[index + 1];
        const blue = pixels[index + 2];
        const alpha = pixels[index + 3];
        if (alpha < 32) continue;

        if (red > 230 && green > 230 && blue > 235) counts.white += 1;
        if (blue > 220 && green > 130 && red < 170 && blue - red > 80) counts.blue += 1;
        if (red > 220 && green < 155 && blue < 165) counts.red += 1;
        if (red > 220 && green > 145 && green < 205 && blue < 135) counts.orange += 1;
      }

      return counts;
    });

  await expect
    .poll(async () => {
      const counts = await readColorCounts();
      return Object.values(counts).every((count) => count > 0);
    })
    .toBe(true);

  const counts = await readColorCounts();
  expect(counts.white).toBeGreaterThan(0);
  expect(counts.blue).toBeGreaterThan(0);
  expect(counts.red).toBeGreaterThan(0);
  expect(counts.orange).toBeGreaterThan(0);
  expect(await page.locator("canvas.cosmic-particles").count()).toBe(1);
});

test("nebula texture is a local optimized image asset", async ({ page }) => {
  const response = await page.request.get("/assets/cosmic-nebula.jpg");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/jpeg");
});

test("stellar particle radii subtly twinkle", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const prototype = window.CanvasRenderingContext2D.prototype;
    const originalBeginPath = prototype.beginPath;
    const originalArc = prototype.arc;
    const originalFill = prototype.fill;
    window.__cosmicRadiusSamples = {};

    prototype.beginPath = function (...args) {
      if (this.canvas?.id === "cosmicParticles") this.__cosmicArcs = [];
      return originalBeginPath.apply(this, args);
    };

    prototype.arc = function (...args) {
      if (this.canvas?.id === "cosmicParticles" && this.globalAlpha < 0.5) {
        (this.__cosmicArcs ||= []).push(args[2]);
      }
      return originalArc.apply(this, args);
    };

    prototype.fill = function (...args) {
      if (
        this.canvas?.id === "cosmicParticles" &&
        this.globalAlpha < 0.5 &&
        this.__cosmicArcs?.length > 16
      ) {
        const key = String(this.__cosmicArcs.length);
        (window.__cosmicRadiusSamples[key] ||= []).push(this.__cosmicArcs.slice(0, 16));
      }
      return originalFill.apply(this, args);
    };
  });

  await page.goto("/#home");
  await expect(page.locator("#cosmicParticles")).toBeVisible();
  await page.clock.runFor(1600);

  const groups = await page.evaluate(() => Object.values(window.__cosmicRadiusSamples));
  const twinkles = groups.some(
    (samples) =>
      samples.length > 20 &&
      samples[0].some(
        (radius, index) =>
          Math.abs(radius - samples[samples.length - 1][index]) > 0.001,
      ),
  );

  expect(twinkles).toBe(true);
  expect(await page.locator("canvas.cosmic-particles").count()).toBe(1);
});
