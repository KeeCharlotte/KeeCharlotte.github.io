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

test("planet and orbital decoration stay non-interactive behind the two choices", async ({
  page,
}) => {
  await page.goto("/#home");

  const planet = page.locator("#portalPage .portal-celestial");
  await expect(planet).toHaveAttribute("aria-hidden", "true");
  await expect(planet).toHaveCSS("pointer-events", "none");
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
