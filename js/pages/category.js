import { CategoryRegistry, ContentCatalog } from "../../data/registry.js";
import "../../data/games.js";
import "../../data/software.js";
import { PageRegistry } from "../page-registry.js";
import { AppState } from "../state.js";
import { activateView, byId, makeText } from "../dom.js";

/* Generic project-collection page rendering. */
function renderCategoryPage(categorySlug) {
  const category = CategoryRegistry.get(categorySlug);
  if (!category) return false;

  byId("categoryEyebrow").textContent = "Ability · " + category.title;
  byId("categoryTitle").textContent = category.title;
  const meta = ContentCatalog.getMeta(category.slug) || {};
  byId("categoryIntroEn").textContent = meta.introEn || "A record of projects in this category.";
  byId("categoryIntroZh").textContent = meta.introZh || "這裡紀錄此分類目前的專案。";

  const list = byId("projectList");
  const entries = ContentCatalog.listEntries(category.slug);
  list.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement("section");
    empty.className = "empty-card";
    empty.append(
      makeText("h3", "", "No projects yet"),
      makeText("p", "", "This section is currently empty. More works will be added in the future")
    );
    list.appendChild(empty);
    return true;
  }

  entries.forEach((project) => {
    const card = document.createElement("button");
    card.className = "fiction-work project-work" + (project.status === "Completed" ? " completed" : "");
    card.type = "button";
    card.dataset.slug = project.slug;

    const heading = document.createElement("span");
    heading.className = "project-work-heading";
    const title = makeText("span", "project-work-title", project.name);
    const aliasText = project.engineeringName || project.nameZh || "";
    if (aliasText) {
      const alias = makeText("span", "project-work-zh", aliasText);
      alias.dataset.projectAlias = "true";
      alias.style.display = "block";
      alias.style.marginTop = "6px";
      alias.style.fontFamily = "var(--sans)";
      title.append(document.createTextNode(" "), alias);
    }
    heading.appendChild(title);

    const description = document.createElement("span");
    description.className = "project-work-description";
    description.append(
      makeText("span", "project-work-description-en", project.summaryEn || project.descriptionEn || ""),
      makeText("span", "project-work-description-zh", project.summaryZh || project.descriptionZh || "")
    );

    const start = document.createElement("span");
    start.className = "project-work-start";
    start.append(
      makeText("span", "fiction-meta-label", "Start"),
      makeText("span", "fiction-meta-value", project.start || "—")
    );
    const status = makeText("span", "fiction-status", project.status || "");
    const metaGroup = document.createElement("span");
    metaGroup.className = "project-meta";
    metaGroup.append(start, status);
    card.append(heading, description, metaGroup);
    list.appendChild(card);
  });
  return true;
}

PageRegistry.register("category", (route) => {
  const category = CategoryRegistry.get(route.categorySlug);
  if (!category || !renderCategoryPage(category.slug)) {
    return PageRegistry.render({ type: "ability" });
  }

  AppState.currentCategory = category.title;
  activateView("categoryPage");
  document.title = category.title + " — KeeCharlotte";
});

PageRegistry.registerTemplate("category", "features/projects/category.html");
