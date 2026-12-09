import { expect, test } from "@playwright/test";

test("home keeps exactly the two existing primary destinations and copy", async ({ page }) => {
  await page.goto("/#home");

  const cards = page.locator("#portalPage nav[aria-label='Portfolio sections'] .portal-card");
  await expect(cards).toHaveCount(2);

  await expect(cards.nth(0)).toHaveAttribute("data-route", "#ability");
  await expect(cards.nth(0)).toContainText("Ability");
  await expect(cards.nth(0)).toContainText(
    "Projects, craft, discipline, knowledge, and the things I can do",
  );

  await expect(cards.nth(1)).toHaveAttribute("data-route", "#about");
  await expect(cards.nth(1)).toContainText("About me");
  await expect(cards.nth(1)).toContainText(
    "Life, interests, experiences, observations, and personal records",
  );
});

test("both existing actions are visible in the first viewport", async ({ page }) => {
  const viewports = [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto("/#home");

    const cards = page.locator("#portalPage nav[aria-label='Portfolio sections'] .portal-card");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toBeInViewport();
    await expect(cards.nth(1)).toBeInViewport();

    const bounds = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom };
      }),
    );
    expect(bounds.every(({ top, bottom }) => top >= 0 && bottom <= window.innerHeight)).toBe(true);
  }
});

test("the planet is CSS decoration, not a broken external image or another navigation target", async ({
  page,
}) => {
  await page.goto("/#home");

  const planet = page.locator("#portalPage .portal-celestial");
  await expect(planet).toHaveAttribute("aria-hidden", "true");
  await expect(planet).toHaveCSS("pointer-events", "none");
  await expect(planet.locator("svg, img, a, button")).toHaveCount(0);
  await expect(planet.locator(".portal-planet")).toHaveCount(1);
  await expect(planet.locator(".portal-orbit")).toHaveCount(3);
  await expect(planet.locator(".portal-orbit-node")).toHaveCount(0);
  await expect(
    page.locator("#portalPage nav[aria-label='Portfolio sections'] .portal-dot"),
  ).toHaveCount(2);

  const stacking = await page.locator("#portalPage").evaluate((view) => ({
    planet: Number(window.getComputedStyle(view.querySelector(".portal-celestial")).zIndex),
    navigation: Number(window.getComputedStyle(view.querySelector(".portal-grid")).zIndex),
  }));
  expect(stacking.navigation).toBeGreaterThan(stacking.planet);

  await page.locator("#portalPage .portal-card[data-route='#ability']").click();
  await expect(page).toHaveURL(/#ability$/);

  await page.goto("/#home");
  await page.locator("#portalPage .portal-card[data-route='#about']").click();
  await expect(page).toHaveURL(/#about$/);
});

test("reduced motion selects a static effect budget", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#home");

  await expect(page.locator("#portalPage")).toHaveAttribute("data-effects-tier", "static");
  await expect(page.locator("#portalPage")).toHaveAttribute("data-effects-motion", "off");
  await expect(page.locator("#cosmicParticles")).toHaveAttribute("data-effect-tier", "static");
});

test("constrained hardware selects a balanced particle budget", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", {
      configurable: true,
      get: () => 4,
    });
    Object.defineProperty(navigator, "deviceMemory", {
      configurable: true,
      get: () => 4,
    });
  });
  await page.goto("/#home");

  await expect(page.locator("#portalPage")).toHaveAttribute("data-effects-tier", "balanced");
  await expect(page.locator("#cosmicParticles")).toHaveAttribute("data-effect-tier", "balanced");
});

test("ambient planet motion is limited to the visible home view", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", {
      configurable: true,
      get: () => 8,
    });
    Object.defineProperty(navigator, "deviceMemory", {
      configurable: true,
      get: () => 8,
    });
  });
  await page.goto("/#home");

  const home = page.locator("#portalPage");
  await expect(home).toHaveAttribute("data-effects-tier", "full");
  await expect(home).toHaveAttribute("data-effects-motion", "on");

  await page.locator("#portalPage .portal-card[data-route='#ability']").click();
  await expect(page.locator("#abilityPage")).toBeVisible();
  await expect(home).toHaveAttribute("data-effects-motion", "off");
});

test("adaptive profiles reduce measurable particle and canvas budgets", async ({ browser }) => {
  const profiles = [
    { tier: "full", cores: 8, memory: 8, reducedMotion: "no-preference", pixelRatio: 1.35 },
    { tier: "balanced", cores: 4, memory: 4, reducedMotion: "no-preference", pixelRatio: 1.15 },
    { tier: "static", cores: 8, memory: 8, reducedMotion: "reduce", pixelRatio: 1 },
  ];
  const metrics = [];

  for (const profile of profiles) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2,
      reducedMotion: profile.reducedMotion,
    });
    const page = await context.newPage();
    await page.addInitScript(
      ({ cores, memory }) => {
        Object.defineProperty(navigator, "hardwareConcurrency", {
          configurable: true,
          get: () => cores,
        });
        Object.defineProperty(navigator, "deviceMemory", {
          configurable: true,
          get: () => memory,
        });
      },
      { cores: profile.cores, memory: profile.memory },
    );

    await page.goto("/#home");
    const canvas = page.locator("#cosmicParticles");
    await expect(canvas).toHaveAttribute("data-effect-tier", profile.tier);
    await expect(canvas).toHaveAttribute("data-particle-count", /\d+/);
    await expect(canvas).toHaveAttribute("data-pixel-ratio", String(profile.pixelRatio));

    metrics.push(
      await canvas.evaluate((element) => ({
        particles: Number(element.dataset.particleCount),
        pixelRatio: Number(element.dataset.pixelRatio),
      })),
    );
    await context.close();
  }

  expect(metrics[0].particles).toBeGreaterThan(metrics[1].particles);
  expect(metrics[1].particles).toBeGreaterThan(metrics[2].particles);
  expect(metrics[0].pixelRatio).toBeGreaterThan(metrics[1].pixelRatio);
  expect(metrics[1].pixelRatio).toBeGreaterThan(metrics[2].pixelRatio);
});
