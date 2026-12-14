import { test, expect } from "@playwright/test";

const routes = [
  ["#home", "portalPage"],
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

async function expectRoute(page, hash, viewId) {
  await page.goto("/" + hash);
  await expect(page.locator("#app-status")).toHaveCount(0);
  await expect(page.locator(".view.active")).toHaveCount(1);
  await expect(page.locator("#" + viewId)).toBeVisible();
}

test("all public routes mount and render their owning feature", async ({ page }) => {
  const pageErrors = [];
  const failedLocalResponses = [];
  const origin = "http://127.0.0.1:4173";
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400) {
      failedLocalResponses.push(response.status() + " " + response.url());
    }
  });

  for (const [hash, viewId] of routes) {
    await expectRoute(page, hash, viewId);
    await expect(page.locator("#" + viewId + " main")).toHaveCount(1);
    await expect(page.locator("#" + viewId + " h1")).toHaveCount(1);
  }

  expect(pageErrors, "browser runtime errors").toEqual([]);
  expect(failedLocalResponses, "failed same-origin resources").toEqual([]);
});

test("semantic navigation, parent navigation and browser history work", async ({ page }) => {
  await page.goto("/#home");
  await page.getByRole("link", { name: /Ability/ }).click();
  await expect(page).toHaveURL(/#ability$/);
  await expect(page.locator("#abilityPage")).toBeVisible();

  await page.locator('#abilityPage a[data-route="#ability/fiction"]').click();
  await expect(page).toHaveURL(/#ability\/fiction$/);
  await expect(page.locator("#fictionPage")).toBeVisible();

  const work = page.locator('#fictionPage a[href="#ability/fiction/unreachable-sincerity"]');
  await expect(work).toBeVisible();
  await work.click();
  await expect(page).toHaveURL(/#ability\/fiction\/unreachable-sincerity$/);
  await expect(page.locator("#fictionDetailPage")).toBeVisible();
  await expect(page.locator("#fictionDetailBody")).toContainText("簡介");

  await page.locator("#fictionDetailPage a.back-link").click();
  await expect(page).toHaveURL(/#ability\/fiction$/);
  await expect(page.locator("#fictionPage")).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/#ability\/fiction\/unreachable-sincerity$/);
  await expect(page.locator("#fictionDetailPage")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#ability\/fiction$/);
});

test("every feature-owned index link opens its detail page and returns to its parent", async ({
  page,
}) => {
  // This journey opens more than twenty pages, each with its own entrance and scroll
  // reveal animation that clicks wait out, so it gets more than the default time.
  test.setTimeout(60_000);
  const journeys = [
    [
      "#ability/fiction",
      "#fictionPage",
      "#ability/fiction/unreachable-sincerity",
      "#fictionDetailPage",
    ],
    [
      "#ability/cognition",
      "#cognitionPage",
      "#ability/cognition/personality-destiny",
      "#cognitionDetailPage",
    ],
    [
      "#ability/discipline",
      "#disciplinePage",
      "#ability/discipline/2022-08-2022-11",
      "#disciplinePeriodPage",
    ],
    ["#ability/games", "#categoryPage", "#ability/games/civilization-rebuilt", "#projectPage"],
    ["#ability/software", "#categoryPage", "#ability/software/ledgertrail", "#projectPage"],
  ];

  for (const [categoryRoute, indexView, detailRoute, detailView] of journeys) {
    await page.goto("/#ability");
    await page.locator("#abilityPage a[href='" + categoryRoute + "']").click();
    await expect(page).toHaveURL("http://127.0.0.1:4173/" + categoryRoute);
    await expect(page.locator(indexView)).toBeVisible();
    await page.locator(indexView + " a[href='" + detailRoute + "']").click();
    await expect(page).toHaveURL("http://127.0.0.1:4173/" + detailRoute);
    await expect(page.locator(detailView)).toBeVisible();
    await expect(page.locator(detailView + " a.back-link")).toHaveAttribute("href", categoryRoute);
    await page.locator(detailView + " a.back-link").click();
    await expect(page).toHaveURL("http://127.0.0.1:4173/" + categoryRoute);
    await expect(page.locator(indexView)).toBeVisible();
  }

  await page.goto("/#ability");
  await page.locator("#abilityPage a[href='#ability/survival-skills']").click();
  await expect(page.locator("#survivalPage")).toBeVisible();
  await page
    .locator("#survivalPage a[href='#ability/survival-skills/situation-assessment']")
    .click();
  await expect(page.locator("#survivalCategoryPage")).toBeVisible();
  await page
    .locator(
      "#survivalCategoryPage a[href='#ability/survival-skills/situation-assessment/priority']",
    )
    .click();
  await expect(page).toHaveURL(/#ability\/survival-skills\/situation-assessment\/priority$/);
  await expect(page.locator("#survivalDetailPage")).toBeVisible();
  await page.locator("#survivalDetailPage a.back-link").click();
  await expect(page.locator("#survivalCategoryPage")).toBeVisible();
  await page.locator("#survivalCategoryPage a.back-link").click();
  await expect(page.locator("#survivalPage")).toBeVisible();
});

test("deep reading pages expose chapter navigation without breaking anchors", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  const deepReadingRoutes = [
    ["#ability/fiction/unreachable-sincerity", "fictionDetailPage"],
    ["#ability/discipline/2022-08-2022-11", "disciplinePeriodPage"],
    ["#ability/cognition/worldview", "cognitionDetailPage"],
    ["#ability/games/civilization-rebuilt", "projectPage"],
    ["#ability/software/ledgertrail", "projectPage"],
  ];

  for (const [hash, viewId] of deepReadingRoutes) {
    await expectRoute(page, hash, viewId);
    const readingMain = page.locator("#" + viewId + " main[data-reading-page]");
    await expect(readingMain).toBeVisible();
    const chapterCount = await readingMain.locator("[data-chapter]").count();
    expect(chapterCount, hash + " chapter headings").toBeGreaterThan(0);
    const visibleChapterLinks = readingMain.locator(".toc-list a:visible");
    if (await visibleChapterLinks.count()) {
      await visibleChapterLinks.first().click();
      await expect(page).toHaveURL(/\?section=/);
    } else {
      const firstChapterId = await readingMain.locator("[data-chapter]").first().getAttribute("id");
      await page.goto("/" + hash + "?section=" + encodeURIComponent(firstChapterId));
      await expect(page).toHaveURL(/\?section=/);
    }
    await expect(readingMain.locator("[data-chapter]").first()).toBeAttached();
  }
});

test("keyboard navigation retains visible focus and semantic links", async ({ page }) => {
  await expectRoute(page, "#ability", "abilityPage");

  const skipLink = page.locator("#abilityPage .skip-link");
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveAttribute("href", "#ability");
  await expect(skipLink).toHaveCSS("transform", "none");
  await expect(skipLink).toHaveCSS("border-top-style", "solid");
  await expect(skipLink).toHaveCSS("border-top-width", "2px");

  const firstCategory = page.locator("#abilityPage a[href^='#ability/']").first();
  await expect(firstCategory).toHaveAttribute("href", /^#ability\//);
  await firstCategory.focus();
  await expect(firstCategory).toBeFocused();
  await expect(firstCategory).toHaveCSS("outline-style", "solid");
});

test("mobile layouts do not create horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileRoutes = [
    ["#home", "portalPage"],
    ["#ability", "abilityPage"],
    ["#ability/fiction", "fictionPage"],
    ["#ability/fiction/unreachable-sincerity", "fictionDetailPage"],
    ["#ability/cognition", "cognitionPage"],
    ["#ability/cognition/worldview", "cognitionDetailPage"],
    ["#ability/discipline", "disciplinePage"],
    ["#ability/discipline/2022-08-2022-11", "disciplinePeriodPage"],
    ["#ability/survival-skills", "survivalPage"],
    ["#ability/survival-skills/situation-assessment", "survivalCategoryPage"],
    ["#ability/survival-skills/situation-assessment/priority", "survivalDetailPage"],
    ["#ability/games", "categoryPage"],
    ["#ability/games/civilization-rebuilt", "projectPage"],
    ["#ability/software/ledgertrail", "projectPage"],
  ];

  for (const [hash, viewId] of mobileRoutes) {
    await expectRoute(page, hash, viewId);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, hash + " horizontal overflow").toBeLessThanOrEqual(
      dimensions.viewport + 1,
    );
  }
});
