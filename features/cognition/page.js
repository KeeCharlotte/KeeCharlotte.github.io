import "./data.js";
import { CategoryRegistry, ContentCatalog } from "../../shared/content-registry.js";
import { PageRegistry } from "../../js/page-registry.js";
import { activateView, byId, makeText, makeCognitionMultiline } from "../../shared/dom.js";

/* Cognition page rendering. */

function renderCognitionIndex() {
  const pageData = ContentCatalog.getMeta("cognition");
  const themes = ContentCatalog.listEntries("cognition");
  byId("cognitionPageEyebrow").textContent = pageData.eyebrow;
  byId("cognitionPageTitle").textContent = pageData.title;
  byId("cognitionIntroEn").textContent = pageData.introEn;
  byId("cognitionIntroZh").textContent = pageData.introZh;
  byId("cognitionIndexTitle").textContent = pageData.archiveTitle;
  const grid = document.getElementById("cognitionThemeGrid");
  grid.replaceChildren();
  let entries = 0;
  themes.forEach((theme) => {
    const isTheory = theme.type === "theory";
    entries += isTheory ? 1 : theme.reflections.length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cognition-theme-card" + (isTheory ? " developing" : "");
    card.dataset.route = "#ability/cognition/" + encodeURIComponent(theme.slug);
    const top = document.createElement("div");
    top.className = "cognition-card-top";
    top.append(
      makeText("span", "cognition-card-type", isTheory ? "Developing theory" : "Reflection theme"),
      makeText(
        "span",
        "cognition-card-count",
        isTheory ? "Ongoing" : String(theme.reflections.length).padStart(2, "0") + " reflections",
      ),
    );
    const title = makeText("span", "cognition-card-title", theme.title);
    const subtitle = makeText("span", "cognition-card-subtitle", theme.subtitle);
    const summary = makeText("p", "cognition-card-summary", theme.summary);
    const arrow = makeText("span", "cognition-card-arrow", "→");
    card.append(top, title, subtitle, summary, arrow);
    grid.appendChild(card);
  });
  document.getElementById("cognitionIndexSummary").textContent =
    themes.length + " themes · " + entries + " entries";
}

function renderCognitionTheory(theme, target) {
  const theory = theme.theory;
  const wrap = document.createElement("section");
  wrap.className = "cognition-theory";
  const intro = document.createElement("div");
  intro.className = "cognition-theory-intro";
  intro.append(
    makeText("p", "cognition-theory-kicker", "Original reasoning · ongoing"),
    makeText("p", "cognition-theory-thesis", theory.thesis),
    makeText("p", "cognition-theory-copy", theory.copy),
  );
  const chain = document.createElement("div");
  chain.className = "cognition-chain";
  theory.chain.forEach((item) =>
    chain.appendChild(makeCognitionMultiline("div", "cognition-chain-step", item)),
  );
  const steps = document.createElement("div");
  steps.className = "cognition-theory-steps";
  theory.steps.forEach((copy, index) => {
    const row = document.createElement("div");
    row.className = "cognition-theory-step";
    row.append(
      makeText("span", "cognition-theory-step-num", String(index + 1).padStart(2, "0")),
      makeText("p", "", copy),
    );
    steps.appendChild(row);
  });
  const change = document.createElement("div");
  change.className = "cognition-theory-change";
  change.append(makeText("strong", "", theory.changeTitle), makeText("p", "", theory.change));
  wrap.append(intro, chain, steps, change);
  target.appendChild(wrap);
}

function renderCognitionTheme(theme) {
  document.getElementById("cognitionDetailTitle").textContent = theme.title;
  document.getElementById("cognitionDetailSubtitle").textContent = theme.subtitle;
  document.getElementById("cognitionDetailEyebrow").textContent = "Ability · Cognition";
  const content = document.getElementById("cognitionDetailContent");
  content.replaceChildren();
  if (theme.type === "theory") {
    document.getElementById("cognitionDetailMeta").textContent = theme.status;
    document.getElementById("cognitionDetailMeta").className = "cognition-detail-status";
    renderCognitionTheory(theme, content);
    return;
  }
  document.getElementById("cognitionDetailMeta").textContent =
    theme.reflections.length + " reflections";
  document.getElementById("cognitionDetailMeta").className = "";
  const list = document.createElement("div");
  list.className = "cognition-reflection-list";
  theme.reflections.forEach((reflection, index) => {
    const article = document.createElement("article");
    article.className = "cognition-reflection";
    article.appendChild(
      makeText("span", "cognition-reflection-index", String(index + 1).padStart(2, "0")),
    );
    const body = document.createElement("div");
    body.append(
      makeText("h2", "cognition-reflection-title", reflection.title),
      makeCognitionMultiline("div", "cognition-thought", reflection.thought),
    );
    article.appendChild(body);
    list.appendChild(article);
  });
  content.appendChild(list);
}

PageRegistry.register("cognition-index", () => {
  const category = CategoryRegistry.get("cognition");
  renderCognitionIndex();
  activateView("cognitionPage");
  document.title = category.title + " — KeeCharlotte";
});

PageRegistry.register("cognition-detail", (route) => {
  const category = CategoryRegistry.get("cognition");
  const theme = ContentCatalog.getEntry(category.slug, route.entrySlug);
  if (!theme) return PageRegistry.render({ type: "cognition-index" });
  renderCognitionTheme(theme);
  activateView("cognitionDetailPage");
  document.title = theme.title + " — " + category.title + " — KeeCharlotte";
});

PageRegistry.registerTemplate("cognition-index", "features/cognition/index.html");
PageRegistry.registerTemplate("cognition-detail", "features/cognition/detail.html");
