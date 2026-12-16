import { test, expect } from "./fixtures.mjs";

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

test("toc panel shows counter, numbered rows and tracks current chapter", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectRoute(page, "#ability/software/ledgertrail", "projectPage");
  const rail = page.locator("#projectPage .toc-rail");
  await expect(rail).toBeVisible();
  await expect(rail.locator(".toc-heading")).toHaveText("ON THIS PAGE");
  await expect(rail.locator(".toc-progress")).toHaveText(/01 \/ \d{2}/);
  const rows = rail.locator(".toc-list a");
  expect(await rows.count()).toBeGreaterThan(1);
  await expect(rows.first().locator(".toc-num")).toHaveText("01");
  await rows.nth(1).click();
  await expect(page).toHaveURL(/\?section=/);
  await expect(rail.locator(".toc-list a.is-current")).toHaveCount(1);
  await expect(rail.locator(".toc-progress")).not.toHaveText(/01 \//);
});

test("toc click travels smoothly and the trail arrives with the page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectRoute(page, "#ability/software/ledgertrail", "projectPage");
  const rail = page.locator("#projectPage .toc-rail");
  const rows = rail.locator(".toc-list a");
  const target = rows.nth(3);
  const targetId = await target.getAttribute("data-chapter-link");

  /* Movement must be visible almost immediately after the click: the
     old cubic ease-in took ~200ms+ to show any motion, which felt like
     a delay. Sample scroll position from the click moment. */
  const firstMovementMs = await page.evaluate(async () => {
    const link = document.querySelectorAll("#projectPage .toc-rail .toc-list a")[3];
    const startY = window.scrollY;
    const t0 = performance.now();
    link.click();
    return await new Promise((resolve) => {
      const tick = () => {
        if (Math.abs(window.scrollY - startY) > 10) resolve(performance.now() - t0);
        else if (performance.now() - t0 > 3000) resolve(-1);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  expect(firstMovementMs).toBeGreaterThanOrEqual(0);
  expect(firstMovementMs).toBeLessThan(200);
  /* The travel is animated, not an instant jump. */
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(1);
  /* Arrival: counter, current row and heading position all land together. */
  await expect(rail.locator(".toc-progress")).toHaveText(/04 \//, { timeout: 5000 });
  await expect(target).toHaveClass(/is-current/);
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(
        (id) => Math.abs(document.getElementById(id).getBoundingClientRect().top),
        targetId,
      ),
    )
    .toBeLessThan(160);
});

test("toc travel still animates in the static effects tier (Save-Data)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectRoute(page, "#ability/software/ledgertrail", "projectPage");
  /* The static tier also triggers on Save-Data, which is not a motion
     preference; it must not turn the chapter travel into an instant jump. */
  await page.evaluate(() => {
    document.documentElement.dataset.effectsTier = "static";
  });
  const rail = page.locator("#projectPage .toc-rail");
  await rail.locator(".toc-list a").nth(4).click();
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(1);
  await expect(rail.locator(".toc-progress")).toHaveText(/05 \//, { timeout: 5000 });
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(0);
});

test("toc travel animates when the inner window cannot scroll (full-height iframe)", async ({
  page,
}) => {
  /* Hosted preview shells may size the iframe to the full content height:
     innerHeight === scrollHeight, the inner window has no scroll range and
     the outer page scrolls. A viewport taller than the article reproduces
     that here; the trail must still animate instead of jumping. */
  await page.setViewportSize({ width: 1280, height: 4000 });
  await expectRoute(page, "#ability/software/ledgertrail", "projectPage");
  const range = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(range).toBeLessThanOrEqual(4);
  const rail = page.locator("#projectPage .toc-rail");
  await expect(rail).toBeVisible();
  await expect(rail.locator(".toc-progress")).toHaveText(/01 \//);
  await rail.locator(".toc-list a").nth(4).click();
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(1);
  await expect(rail.locator(".toc-progress")).toHaveText(/05 \//, { timeout: 5000 });
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(0);
  await expect(rail.locator(".toc-list a.is-current")).toHaveCount(1);
});

test("toc travel animates when the shell rewrites the hash (section hashchange)", async ({
  page,
}) => {
  /* Kee's hosted preview: inner window scrolls, reduced-motion off, tier
     full, yet chapter clicks jumped instantly with path
     instant(not-smooth). The click reached the page as a section-only
     hash change (anchor default / shell hash sync), so it re-rendered
     and moveToSection ran without smooth. Simulate both shell shapes:
     setting the section hash directly, and a reset hash before clicking. */
  await page.setViewportSize({ width: 1464, height: 635 });
  await expectRoute(page, "#ability/software/ledgertrail", "projectPage");
  const rail = page.locator("#projectPage .toc-rail");
  await expect(rail.locator(".toc-progress")).toHaveText(/01 \//);

  await page.evaluate(() => {
    location.hash = "#ability/software/ledgertrail?section=project-role";
  });
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(1);
  await expect(rail.locator(".toc-progress")).toHaveText(/06 \//, { timeout: 5000 });
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(0);

  await page.evaluate(() => {
    window.scrollTo(0, 100);
    history.replaceState(null, "", "#home");
  });
  await page.waitForTimeout(300);
  await rail.locator(".toc-list a").nth(5).click();
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(1);
  await expect(rail.locator(".toc-progress")).toHaveText(/06 \//, { timeout: 5000 });
  await expect(rail.locator(".toc-list.is-traveling")).toHaveCount(0);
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
