import { expect, skipSiteIntro, test } from "./fixtures.mjs";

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
    // Measure the settled layout, after the page content has finished rising into place.
    await page
      .locator("#portalPage .shell")
      .evaluate((shell) =>
        Promise.all(
          [...shell.children].flatMap((child) => child.getAnimations()).map((a) => a.finished),
        ).then(() => true),
      );

    const bounds = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom };
      }),
    );
    expect(bounds.every(({ top, bottom }) => top >= 0 && bottom <= viewport.height)).toBe(true);
  }
});

test("the planet is a labelled button that leads to Ability, with only light decoration around it", async ({
  page,
}) => {
  await page.goto("/#home");

  const celestial = page.locator("#portalPage .portal-celestial");
  const planet = page.getByRole("button", { name: /Explore Ability: Methuselah, PSR B1620-26 b/ });
  await expect(planet).toHaveCount(1);
  await expect(planet).toHaveClass(/portal-planet/);
  await expect(planet).toBeVisible();
  await expect(planet).toHaveAttribute("type", "button");
  await expect(planet).not.toHaveAttribute("data-route", /.*/);

  await expect(celestial.locator(".portal-orbit")).toHaveCount(2);
  await expect(celestial.locator(".portal-star")).toHaveCount(3);
  await expect(celestial.locator(".portal-moon-path")).toHaveCount(1);
  await expect(celestial.locator("svg, img, a")).toHaveCount(0);
  await expect(celestial.locator(".portal-moon")).toHaveCount(1);
  const decorations = celestial.locator(
    ".portal-halo, .portal-orbit, .portal-moon-path, .portal-star, .portal-reticle, .portal-hud",
  );
  await expect(decorations).toHaveCount(9);
  expect(
    await decorations.evaluateAll((elements) =>
      elements.every((element) => element.getAttribute("aria-hidden") === "true"),
    ),
  ).toBe(true);
  await expect(page.locator("#portalPage .portal-stardust")).toHaveAttribute("aria-hidden", "true");
  await expect(
    page.locator("#portalPage nav[aria-label='Portfolio sections'] .portal-dot"),
  ).toHaveCount(2);

  const visualState = await planet.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      backgroundImage: style.backgroundImage,
      globe: element.classList.contains("has-globe"),
      width: rect.width,
      height: rect.height,
    };
  });
  // Either the still render or the rotating globe drawn from the same surface.
  if (visualState.globe) {
    await expect(planet.locator("canvas.portal-planet-globe")).toBeVisible();
  } else {
    expect(visualState.backgroundImage).toContain("methuselah.webp");
  }
  expect(visualState.width).toBeGreaterThan(80);
  expect(visualState.height).toBeGreaterThan(80);

  const stacking = await page.locator("#portalPage").evaluate((view) => ({
    planet: Number(window.getComputedStyle(view.querySelector(".portal-celestial")).zIndex),
    navigation: Number(window.getComputedStyle(view.querySelector(".portal-grid")).zIndex),
  }));
  expect(stacking.navigation).toBeGreaterThan(stacking.planet);

  await planet.focus();
  await expect(planet).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#ability$/);
  await expect(page.locator("#abilityPage")).toBeVisible();

  await page.goto("/#home");
  await page.locator("#portalPage .portal-planet").click();
  await expect(page).toHaveURL(/#ability$/);

  await page.goto("/#home");
  await page.locator("#portalPage .portal-card[data-route='#ability']").click();
  await expect(page).toHaveURL(/#ability$/);

  await page.goto("/#home");
  await page.locator("#portalPage .portal-card[data-route='#about']").click();
  await expect(page).toHaveURL(/#about$/);
});

test("choosing the planet flies in before Ability opens, and reduced motion goes straight there", async ({
  browser,
}) => {
  const fullContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await skipSiteIntro(fullContext);
  const page = await fullContext.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { configurable: true, get: () => 8 });
    Object.defineProperty(navigator, "deviceMemory", { configurable: true, get: () => 8 });
  });
  await page.goto("/#home");
  const home = page.locator("#portalPage");
  await expect(home).toHaveAttribute("data-effects-tier", "full");

  await page.locator("#portalPage .portal-planet").click();
  await expect(home).toHaveAttribute("data-planet-dive", "true");
  await expect(page.locator("#portalPage .portal-intro")).toHaveCSS("opacity", "0");
  await expect(page).toHaveURL(/#ability$/);
  await expect(page.locator("#abilityPage")).toBeVisible();
  await expect(home).not.toHaveAttribute("data-planet-dive", /.*/);
  await fullContext.close();

  const calmContext = await browser.newContext({ reducedMotion: "reduce" });
  await skipSiteIntro(calmContext);
  const calmPage = await calmContext.newPage();
  await calmPage.goto("/#home");
  await calmPage.locator("#portalPage .portal-planet").click();
  await expect(calmPage).toHaveURL(/#ability$/);
  await expect(calmPage.locator("#portalPage")).not.toHaveAttribute("data-planet-dive", /.*/);
  await calmContext.close();
});

test("the planet turns as a lit globe on the full tier and keeps the still render elsewhere", async ({
  browser,
}) => {
  const fullContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await skipSiteIntro(fullContext);
  const page = await fullContext.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { configurable: true, get: () => 8 });
    Object.defineProperty(navigator, "deviceMemory", { configurable: true, get: () => 8 });
  });
  await page.goto("/#home");
  await expect(page.locator("#portalPage")).toHaveAttribute("data-effects-tier", "full");
  const hasWebGL = await page.evaluate(() =>
    Boolean(document.createElement("canvas").getContext("webgl")),
  );
  const planet = page.locator("#portalPage .portal-planet");
  if (hasWebGL) {
    await expect(planet).toHaveClass(/has-globe/);
    const globe = planet.locator("canvas.portal-planet-globe");
    await expect(globe).toHaveAttribute("aria-hidden", "true");
    expect(await globe.evaluate((canvas) => canvas.width)).toBeGreaterThan(80);
  } else {
    await expect(planet).not.toHaveClass(/has-globe/);
  }
  await fullContext.close();

  const calmContext = await browser.newContext({ reducedMotion: "reduce" });
  await skipSiteIntro(calmContext);
  const calmPage = await calmContext.newPage();
  await calmPage.goto("/#home");
  const calmPlanet = calmPage.locator("#portalPage .portal-planet");
  await expect(calmPlanet).toBeVisible();
  await expect(calmPlanet).not.toHaveClass(/has-globe/);
  await expect(calmPlanet).toHaveCSS("background-image", /methuselah\.webp/);
  await calmContext.close();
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

  // The camera stays still: no lean toward the pointer and no arrival push.
  await page.mouse.move(1270, 360);
  await page.waitForTimeout(300);
  const camera = await page.locator("#portalPage").evaluate((view) => ({
    lean: Number(view.style.getPropertyValue("--sky-x") || 0),
    arriving: view.hasAttribute("data-planet-arrive"),
  }));
  expect(camera).toEqual({ lean: 0, arriving: false });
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

  // The pointer leans the camera toward it, and it settles back when the pointer leaves.
  const lean = () => home.evaluate((view) => Number(view.style.getPropertyValue("--sky-x") || 0));
  await page.mouse.move(1270, 360);
  await expect.poll(lean).toBeGreaterThan(0.5);
  await page.mouse.move(10, 360);
  await expect.poll(lean).toBeLessThan(-0.5);

  await page.locator("#portalPage .portal-card[data-route='#ability']").click();
  await expect(page.locator("#abilityPage")).toBeVisible();
  await expect(home).toHaveAttribute("data-effects-motion", "off");
  await expect.poll(lean).toBe(0);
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
    await skipSiteIntro(context);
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
