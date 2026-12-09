import { expect, test } from "@playwright/test";

const cardRoutes = [
  ["#home", "#portalPage .portal-card"],
  ["#ability", "#abilityPage .category"],
  ["#ability/fiction", "#fictionPage .fiction-work"],
  ["#ability/cognition", "#cognitionPage .cognition-theme-card"],
  ["#ability/discipline", "#disciplinePage .period-item"],
  ["#ability/survival-skills", "#survivalPage .survival-major-node"],
  ["#ability/survival-skills/situation-assessment", "#survivalCategoryPage .survival-subnode"],
  ["#ability/games", "#categoryPage .project-work"],
];

test("cosmic haze combines nebula texture with static emission layers", async ({ page }) => {
  await page.goto("/#home");
  await expect(page.locator("#app-status")).toHaveCount(0);

  const nebula = await page.locator("#portalPage").evaluate((view) => ({
    background: window.getComputedStyle(view, "::before").backgroundImage,
    opacity: window.getComputedStyle(view, "::before").opacity,
    pointerEvents: window.getComputedStyle(view, "::before").pointerEvents,
  }));

  expect(nebula.background).toContain("cosmic-nebula.jpg");
  expect(nebula.background).toContain("rgba(135, 108, 184, 0.12)");
  expect(nebula.background).toContain("rgba(71, 118, 167, 0.11)");
  expect(nebula.opacity).toBe("0.42");
  expect(nebula.pointerEvents).toBe("none");
});

test("interactive content cards use glass surfaces without layout shifts", async ({ page }) => {
  for (const [route, selector] of cardRoutes) {
    await page.goto("/" + route);
    await expect(page.locator("#app-status")).toHaveCount(0);

    const card = page.locator(selector).first();
    await expect(card).toBeVisible();

    await page.mouse.move(0, 0);
    await expect
      .poll(() => card.evaluate((element) => window.getComputedStyle(element).backgroundColor))
      .toBe("rgba(26, 20, 32, 0.95)");

    const before = await card.evaluate((element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return {
        background: style.backgroundColor,
        shadow: style.boxShadow,
        backdropFilter: style.backdropFilter,
        width: rect.width,
        height: rect.height,
        padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
        display: style.display,
        gap: style.gap,
        gridTemplateColumns: style.gridTemplateColumns,
      };
    });

    expect(before.background).toContain("26, 20, 32");
    expect(before.shadow).not.toBe("none");
    expect(before.backdropFilter).toContain("blur(7px)");

    const rimBefore = await card.evaluate((element) => {
      const style = window.getComputedStyle(element, "::before");
      return { background: style.backgroundImage, opacity: style.opacity };
    });
    expect(rimBefore.background).toContain("conic-gradient");
    expect(rimBefore.opacity).toBe("0");

    await card.hover();

    const after = await card.evaluate((element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return {
        width: rect.width,
        height: rect.height,
        padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
        display: style.display,
        gap: style.gap,
        gridTemplateColumns: style.gridTemplateColumns,
      };
    });

    expect(after.width).toBeCloseTo(before.width, 2);
    expect(after.height).toBeCloseTo(before.height, 2);
    expect(after.padding).toEqual(before.padding);
    expect(after.display).toBe(before.display);
    expect(after.gap).toBe(before.gap);
    expect(after.gridTemplateColumns).toBe(before.gridTemplateColumns);

    const rimAfter = await card.evaluate((element) => {
      const style = window.getComputedStyle(element, "::before");
      return { opacity: style.opacity, animationName: style.animationName };
    });
    expect(rimAfter.opacity).toBe("1");
    expect(rimAfter.animationName).toBe("glass-border-orbit");
  }
});

test("Survival Skills branch connectors stay outside content flow", async ({ page }) => {
  await page.goto("/#ability/survival-skills/situation-assessment");
  const node = page.locator("#survivalCategoryPage .survival-subnode").first();
  await expect(node).toBeVisible();

  const connector = node.locator(".survival-subnode-connectors");
  await expect(connector).toHaveCount(1);
  const state = await connector.evaluate((element) => ({
    position: window.getComputedStyle(element).position,
    pointerEvents: window.getComputedStyle(element).pointerEvents,
    width: element.getBoundingClientRect().width,
  }));
  expect(state.position).toBe("absolute");
  expect(state.pointerEvents).toBe("none");
  expect(state.width).toBe(1);
});

test("inner-page topbar stays clean after route changes and scroll", async ({ page }) => {
  await page.goto("/#ability");
  const view = page.locator("#abilityPage");
  const topbar = view.locator(".topbar");
  await expect(view.locator("h1")).toBeVisible();
  await expect(topbar).toBeVisible();

  const initial = await topbar.evaluate((element) => ({
    position: window.getComputedStyle(element).position,
    boxShadow: window.getComputedStyle(element).boxShadow,
    transform: window.getComputedStyle(element.closest(".view")).transform,
  }));

  expect(initial.position).toBe("sticky");
  expect(initial.boxShadow).toBe("none");
  expect(initial.transform).toBe("none");

  await page.evaluate(() => window.scrollTo({ top: 320, behavior: "instant" }));
  await expect
    .poll(() => topbar.evaluate((element) => Math.round(element.getBoundingClientRect().top)))
    .toBe(0);
});
