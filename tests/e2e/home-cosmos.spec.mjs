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

test("portal destination titles use the same aurora gradient as inner-page headings", async ({
  page,
}) => {
  await page.goto("/#home");

  const portalTitles = page.locator("#portalPage .portal-card .card-title");
  const abilityHeading = page.locator("#abilityPage .subpage-title");
  const aboutHeading = page.locator("#aboutPage .about-panel h1");
  await expect(portalTitles).toHaveCount(2);

  const auroraGradient = await abilityHeading.evaluate((element) =>
    window.getComputedStyle(element).backgroundImage,
  );
  await expect(aboutHeading).toHaveCSS("background-image", auroraGradient);

  for (const title of await portalTitles.all()) {
    await expect(title).toHaveCSS("background-image", auroraGradient);
    await expect(title).toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
  }
});

test("Ability heading leaves enough line-box space for descenders", async ({ page }) => {
  await page.goto("/#ability");

  const heading = page.locator("#abilityPage .subpage-title");
  const metrics = await heading.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
    };
  });

  expect(metrics.lineHeight).toBeGreaterThan(metrics.fontSize);
});

test("both existing actions remain visible across desktop, tablet and short mobile viewports", async ({
  page,
}) => {
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 1024, height: 600 },
    { width: 768, height: 640 },
    { width: 390, height: 844 },
    { width: 390, height: 640 },
    { width: 360, height: 568 },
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
    expect(bounds.every(({ top, bottom }) => top >= 0 && bottom <= viewport.height)).toBe(true);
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

  const visualState = await planet.locator(".portal-planet").evaluate((element) => {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      backgroundImage: style.backgroundImage,
      width: rect.width,
      height: rect.height,
    };
  });
  expect(visualState.backgroundImage).toContain("radial-gradient");
  expect(visualState.width).toBeGreaterThan(80);
  expect(visualState.height).toBeGreaterThan(80);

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

test("homepage loads all same-origin resources without missing assets", async ({ page }) => {
  const failures = [];

  page.on("response", (response) => {
    if (response.url().startsWith("http://127.0.0.1:4173/") && response.status() >= 400) {
      failures.push({ url: response.url(), status: response.status() });
    }
  });
  page.on("requestfailed", (request) => {
    if (request.url().startsWith("http://127.0.0.1:4173/")) {
      failures.push({
        url: request.url(),
        error: request.failure()?.errorText || "request failed",
      });
    }
  });

  await page.goto("/#home");
  await expect(page.locator("#app-status")).toHaveCount(0);
  await expect(page.locator("#portalPage")).toBeVisible();
  await expect(page.locator("#portalPage .portal-planet")).toBeVisible();
  expect(failures).toEqual([]);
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
