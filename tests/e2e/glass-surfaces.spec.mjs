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

test("cosmic haze is more visible while remaining a static background layer", async ({ page }) => {
  await page.goto("/#home");
  await expect(page.locator("#app-status")).toHaveCount(0);

  const nebula = await page.locator("#portalPage").evaluate((view) => ({
    background: window.getComputedStyle(view, "::before").backgroundImage,
    opacity: window.getComputedStyle(view, "::before").opacity,
    pointerEvents: window.getComputedStyle(view, "::before").pointerEvents,
  }));

  expect(nebula.background).toContain("rgba(153, 127, 223, 0.29)");
  expect(nebula.background).toContain("rgba(74, 139, 207, 0.25)");
  expect(nebula.opacity).toBe("1");
  expect(nebula.pointerEvents).toBe("none");
});

test("interactive content cards use glass surfaces without backdrop filtering or layout shifts", async ({
  page,
}) => {
  for (const [route, selector] of cardRoutes) {
    await page.goto("/" + route);
    await expect(page.locator("#app-status")).toHaveCount(0);

    const card = page.locator(selector).first();
    await expect(card).toBeVisible();

    const before = await card.evaluate((element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return {
        background: style.backgroundImage,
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

    expect(before.background).toContain("linear-gradient");
    expect(before.shadow).not.toBe("none");
    expect(before.backdropFilter).toBe("none");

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
  }
});
