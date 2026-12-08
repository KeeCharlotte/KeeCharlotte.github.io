import "./data.js";
import { CategoryRegistry, ContentCatalog } from "../../shared/content-registry.js";
import { PageRegistry } from "../../js/page-registry.js";
import { activateView, byId, escapeHtml } from "../../shared/dom.js";

/* Discipline page rendering. */

function renderDisciplineIndex() {
  const data = ContentCatalog.getMeta("discipline");
  const periods = ContentCatalog.listEntries("discipline");
  byId("disciplinePageEyebrow").textContent = data.eyebrow;
  byId("disciplinePageTitle").textContent = data.title;
  byId("disciplineIntroEn").textContent = data.introEn;
  byId("disciplineIntroZh").textContent = data.introZh;
  byId("practicePeriodsTitle").textContent = data.periodsTitle;
  byId("disciplinePeriodList").innerHTML = periods
    .map(function (item) {
      return (
        '<button class="period-item" type="button" data-route="#ability/discipline/' +
        escapeHtml(item.slug) +
        '"><span class="period-date">' +
        escapeHtml(item.date) +
        '</span><span class="period-context">' +
        escapeHtml(item.context) +
        '</span><span class="period-arrow" aria-hidden="true">→</span></button>'
      );
    })
    .join("");
  const periodCount = periods.length + (periods.length === 1 ? " period" : " periods");
  byId("disciplineArchiveSummary").innerHTML =
    "<span>" +
    escapeHtml(periodCount) +
    "</span><span>" +
    escapeHtml(data.summary.updated) +
    "</span>";
}

function renderDisciplinePeriod(slug) {
  const period = ContentCatalog.getEntry("discipline", slug);
  const data = period?.detail || null;
  if (!data) return false;
  const routine = data.routine
    .map(function (item) {
      return (
        '<div class="routine-row"><div class="routine-time">' +
        escapeHtml(item.time) +
        '</div><div class="routine-marker" aria-hidden="true"></div>' +
        '<div class="routine-copy"><h3>' +
        escapeHtml(item.title) +
        '</h3><p class="secondary-zh">' +
        escapeHtml(item.titleZh) +
        "</p></div></div>"
      );
    })
    .join("");
  const transformations = data.transformations
    .map(function (item) {
      return (
        '<article class="transformation-item"><h3>' +
        escapeHtml(item.title) +
        '</h3><p class="title-zh">' +
        escapeHtml(item.titleZh) +
        '</p><p class="primary-en">' +
        escapeHtml(item.primaryEn) +
        '</p><p class="secondary-zh">' +
        escapeHtml(item.secondaryZh) +
        "</p></article>"
      );
    })
    .join("");
  byId("disciplinePeriodContent").innerHTML =
    '<div class="period-meta-bar"><span class="period-purpose">' +
    escapeHtml(data.purpose) +
    '</span><span class="period-meta-period">' +
    escapeHtml(data.period) +
    '</span></div><header class="period-heading"><h1>' +
    escapeHtml(data.title) +
    "</h1><p>" +
    escapeHtml(data.subtitle) +
    '</p></header><section class="routine-block"><h2 class="period-section-title">' +
    escapeHtml(data.routineTitle) +
    ' <span lang="zh-Hant">' +
    escapeHtml(data.routineTitleZh) +
    '</span></h2><div class="routine-list">' +
    routine +
    '</div></section><section class="transformation-block">' +
    '<h2 class="period-section-title">' +
    escapeHtml(data.transformationTitle) +
    ' <span lang="zh-Hant">' +
    escapeHtml(data.transformationTitleZh) +
    '</span></h2><div class="transformation-grid">' +
    transformations +
    '</div><div class="period-outcome" aria-label="' +
    escapeHtml(data.outcome.ariaLabel) +
    '">' +
    data.outcome.items
      .map(function (item) {
        return "<span>" + escapeHtml(item) + "</span>";
      })
      .join("") +
    "</div></section>";
  return true;
}

PageRegistry.register("discipline-index", () => {
  const category = CategoryRegistry.get("discipline");
  renderDisciplineIndex();
  activateView("disciplinePage");
  document.title = category.title + " — KeeCharlotte";
});

PageRegistry.register("discipline-detail", (route) => {
  const category = CategoryRegistry.get("discipline");
  const period = ContentCatalog.getEntry(category.slug, route.entrySlug);
  if (!period || !renderDisciplinePeriod(route.entrySlug)) {
    return PageRegistry.render({ type: "discipline-index" });
  }
  activateView("disciplinePeriodPage");
  document.title = period.detail.title + " — KeeCharlotte";
});

PageRegistry.registerTemplate("discipline-index", "features/discipline/index.html");
PageRegistry.registerTemplate("discipline-detail", "features/discipline/detail.html");
