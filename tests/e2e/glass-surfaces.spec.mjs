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

const subpageRoutes = [
  ["#about", "aboutPage"],
  ["#ability", "abilityPage"],
  ["#ability/fiction", "fictionPage"],
  ["#ability/fiction/unreachable-sincerity", "fictionDetailPage"],
  ["#ability/cognition", "cognitionPage"],
  ["#ability/cognition/personality-destiny", "cognitionDetailPage"],
  ["#ability/discipline", "disciplinePage"],
  ["#ability/discipline/2022-08-2022-11", "disciplinePeriodPage"],
  ["#ability/survival-skills", "survivalPage"],
  ["#ability/survival-skills/situation-assessment", "survivalCategoryPage"],
  ["#ability/survival-skills/situation-assessment/priority", "survivalDetailPage"],
  ["#ability/games", "categoryPage"],
  ["#ability/games/civilization-rebuilt", "projectPage"],
  ["#ability/software", "categoryPage"],
  ["#ability/software/ledgertrail", "projectPage"],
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
      .poll(() => card.evaluate((element) => window.getComputedStyle(element).backgroundImage))
      .toContain("linear-gradient");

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

    expect(before.background).toContain("rgba(30, 27, 46, 0.66)");
    expect(before.shadow).not.toBe("none");
    expect(before.backdropFilter).toContain("blur(14px)");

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

test("all subpage topbars have a full-width frosted surface", async ({ page }) => {
  for (const [route, viewId] of subpageRoutes) {
    await page.goto("/" + route);
    const topbar = page.locator("#" + viewId + " .topbar");
    await expect(topbar).toBeVisible();

    const metrics = await topbar.evaluate((element) => {
      const barStyle = window.getComputedStyle(element);
      const surfaceStyle = window.getComputedStyle(element, "::before");
      // Computed pseudo-element height excludes its 1px border.
      // Include padding and borders to match the topbar border-box measurement.
      const surfaceOuterHeight =
        Number.parseFloat(surfaceStyle.height) +
        Number.parseFloat(surfaceStyle.paddingTop) +
        Number.parseFloat(surfaceStyle.paddingBottom) +
        Number.parseFloat(surfaceStyle.borderTopWidth) +
        Number.parseFloat(surfaceStyle.borderBottomWidth);
      return {
        position: barStyle.position,
        boxShadow: barStyle.boxShadow,
        transform: window.getComputedStyle(element.closest(".view")).transform,
        surfacePosition: surfaceStyle.position,
        surfaceWidth: Number.parseFloat(surfaceStyle.width),
        expectedWidth: window.innerWidth - 40,
        surfaceOuterHeight,
        barHeight: element.getBoundingClientRect().height,
        surfaceTop: surfaceStyle.top,
        surfaceBottom: surfaceStyle.bottom,
        backdropFilter: surfaceStyle.backdropFilter,
      };
    });

    expect(metrics.position).toBe("sticky");
    expect(metrics.boxShadow).toBe("none");
    expect(metrics.transform).toBe("none");
    expect(metrics.surfacePosition).toBe("absolute");
    expect(metrics.surfaceWidth).toBeCloseTo(metrics.expectedWidth, 1);
    expect(metrics.surfaceOuterHeight).toBeCloseTo(metrics.barHeight, 1);
    expect(metrics.surfaceTop).toBe("0px");
    expect(metrics.surfaceBottom).toBe("0px");
    expect(metrics.backdropFilter).toContain("blur(14px)");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#ability");
  const mobileTopbar = page.locator("#abilityPage .topbar");
  await expect(mobileTopbar).toBeVisible();

  const mobileMetrics = await mobileTopbar.evaluate((element) => {
    const surfaceStyle = window.getComputedStyle(element, "::before");
    return {
      surfaceWidth: Number.parseFloat(surfaceStyle.width),
      expectedWidth: window.innerWidth - 20,
      surfaceOuterHeight:
        Number.parseFloat(surfaceStyle.height) +
        Number.parseFloat(surfaceStyle.paddingTop) +
        Number.parseFloat(surfaceStyle.paddingBottom) +
        Number.parseFloat(surfaceStyle.borderTopWidth) +
        Number.parseFloat(surfaceStyle.borderBottomWidth),
      barHeight: element.getBoundingClientRect().height,
    };
  });

  expect(mobileMetrics.surfaceWidth).toBeCloseTo(mobileMetrics.expectedWidth, 1);
  expect(mobileMetrics.surfaceOuterHeight).toBeCloseTo(mobileMetrics.barHeight, 1);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/#ability");
  const topbar = page.locator("#abilityPage .topbar");
  // The router restores scroll to the top again once web fonts finish loading,
  // so wait for that pass before scrolling and re-apply the scroll on each poll.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  });
  await expect
    .poll(() =>
      topbar.evaluate((element) => {
        window.scrollTo({ top: 320, behavior: "instant" });
        return Math.round(element.getBoundingClientRect().top);
      }),
    )
    .toBe(0);
});
