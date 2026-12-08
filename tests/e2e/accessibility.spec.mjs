import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  ["#home", "portalPage"],
  ["#about", "aboutPage"],
  ["#ability", "abilityPage"],
  ["#ability/fiction", "fictionPage"],
  ["#ability/fiction/unreachable-sincerity", "fictionDetailPage"],
  ["#ability/cognition", "cognitionPage"],
  ["#ability/discipline", "disciplinePage"],
  ["#ability/survival-skills", "survivalPage"],
  ["#ability/survival-skills/situation-assessment", "survivalCategoryPage"],
  ["#ability/games", "categoryPage"],
  ["#ability/games/civilization-rebuilt", "projectPage"],
  ["#ability/software/ledgertrail", "projectPage"],
];

test("representative routes pass automated WCAG A/AA semantic checks", async ({ page }) => {
  for (const [hash, viewId] of routes) {
    await page.goto("/" + hash);
    await expect(page.locator("#" + viewId)).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .disableRules(["color-contrast"])
      .analyze();

    const seriousViolations = results.violations
      .filter((violation) => ["critical", "serious"].includes(violation.impact))
      .map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        description: violation.description,
        nodes: violation.nodes.map((node) => node.target),
      }));

    expect(seriousViolations, "Accessibility violations on " + hash).toEqual([]);
  }
});
