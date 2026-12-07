import { survivalAssessmentNodes, survivalPageData } from "../../data/survival-skills.js";
import { CategoryRegistry, ContentCatalog } from "../../data/registry.js";
import { PageRegistry } from "../page-registry.js";
import { AppState } from "../state.js";
import { activateView, byId, makeText, escapeHtml } from "../dom.js";

/* Survival Skills page rendering. */

function renderSurvivalDetail(slug){
  const node=survivalAssessmentNodes[slug];
  if(!node)return false;
  document.getElementById("survivalDetailKicker").textContent="Survival Skills · "+node.num;
  document.getElementById("survivalTopicTitle").textContent=node.titleEn;
  document.getElementById("survivalTopicZh").textContent=node.titleZh;
  document.getElementById("survivalTopicIntro").textContent=node.introEn;
  const body=document.getElementById("survivalTopicBody");
  body.replaceChildren();
  node.sections.forEach(section=>{
    const article=document.createElement("section");
    article.className="survival-content-section";
    article.appendChild(makeText("h2","",section.title));
    if(section.text)article.appendChild(makeText("p","",section.text));
    if(section.items){
      const list=document.createElement("ul");
      section.items.forEach(item=>list.appendChild(makeText("li","",item)));
      article.appendChild(list)
    }
    body.appendChild(article)
  });
  const principle=document.createElement("section");
  principle.className="survival-content-section survival-key-principle";
  principle.append(makeText("h2","","核心判斷原則"),makeText("p","",node.principle));
  body.appendChild(principle);
  return true
}

function renderSurvivalIndex() {
  const data = survivalPageData;
  byId("survivalPageEyebrow").textContent = data.eyebrow;
  byId("survivalPageTitle").textContent = data.title;
  byId("survivalIntroEn").textContent = data.introEn;
  byId("survivalIntroZh").textContent = data.introZh;
  byId("survivalMajorTitle").textContent = data.treeTitle;
  byId("survivalMajorSubtitle").textContent = data.treeSubtitle;
  byId("survivalMajorTree").innerHTML = data.majorCategories.map(function (node) {
    return '<button class="survival-major-node" type="button" data-slug=\"' +
      escapeHtml(node.slug) + '\"><span class="survival-major-index">' +
      escapeHtml(node.num) + '</span><span><span class="survival-major-title">' +
      escapeHtml(node.titleEn) + '</span><span class="survival-major-zh">' +
      escapeHtml(node.titleZh) + '</span></span><span class="survival-major-arrow" aria-hidden="true">→</span></button>';

  }).join("");

}

function renderSurvivalCategory(slug) {
  const data = survivalPageData.category;
  if (!data || data.slug !== slug) return false;
  byId("survivalCategoryKicker").textContent = data.kicker;
  byId("survivalCategoryTitle").textContent = data.titleEn;
  byId("survivalCategoryZh").textContent = data.titleZh;
  byId("survivalCategoryIntro").textContent = data.intro;
  byId("survivalSubtreeTitle").textContent = data.subtopicTitle;
  byId("survivalSubtreeSubtitle").textContent = data.subtopicSubtitle;
  byId("survivalReferencesTitle").textContent = data.referencesTitle;
  byId("survivalDisclaimer").textContent = data.disclaimer;
  const entries = Object.entries(survivalAssessmentNodes);
  const priority = entries.find(function (entry) {
    return entry[0] === data.priorityNodeSlug;

  });
  const normal = entries.filter(function (entry) {
    return entry[0] !== data.priorityNodeSlug;

  });
  const root = data.rootNode;
  const rootHtml = '<div class="survival-subtree-root"><span class="survival-node-num">' +
    escapeHtml(root.num) + '</span><span class="survival-node-en">' +
    escapeHtml(root.titleEn) + '</span><span class="survival-node-zh">' +
    escapeHtml(root.titleZh) + '</span></div>';
  const branchHtml = normal.map(function (entry) {
    const key = entry[0], node = entry[1];
    return '<button class="survival-subnode" type="button" data-slug=\"' +
      escapeHtml(key) + '\"><span class="survival-node-num">' +
      escapeHtml(node.num) + '</span><span class="survival-node-en">' +
      escapeHtml(node.titleEn) + '</span><span class="survival-node-zh">' +
      escapeHtml(node.titleZh) + '</span></button>';

  }).join("");
  const priorityHtml = priority
    ? '<button class="survival-priority-node" type="button" data-slug=\"' +
      escapeHtml(priority.slug) + '\"><span class="survival-node-num">' +
      escapeHtml(priority.num) + '</span><span class="survival-node-en">' +
      escapeHtml(priority.titleEn) + '</span><span class="survival-node-zh">' +
      escapeHtml(priority.titleZh) + '</span></button>'
    : "";
  byId("survivalSubtree").innerHTML = rootHtml +
    '<div class="survival-tree-line" aria-hidden="true"></div>' +
    '<div class="survival-subbranches">' + branchHtml + '</div>' +
    '<div class="survival-tree-line" aria-hidden="true"></div>' + priorityHtml;
  byId("survivalReferenceList").innerHTML = data.references.map(function (ref) {
    return '<a class="survival-reference" href="' + escapeHtml(ref.url) +
      '" target="_blank" rel="noopener noreferrer"><span class="survival-reference-id">' +
      escapeHtml(ref.id) + '</span><span class="survival-reference-title">' +
      escapeHtml(ref.title) + '<span class="survival-reference-meta">' +
      escapeHtml(ref.meta) + '</span></span><span class="survival-reference-arrow">↗</span></a>';

  }).join("");
  return true;

}

PageRegistry.register("survival-index", () => {
  const category = CategoryRegistry.get("survival-skills");
  AppState.currentCategory = category.title;
  renderSurvivalIndex();
  activateView("survivalPage");
  document.title = category.title + " — KeeCharlotte";
});

PageRegistry.register("survival-category", (route) => {
  const category = CategoryRegistry.get("survival-skills");
  const section = ContentCatalog.getSection(category.slug, route.sectionSlug);
  if (!section || !renderSurvivalCategory(route.sectionSlug)) {
    return PageRegistry.render({ type: "survival-index" });
  }

  AppState.currentCategory = category.title;
  activateView("survivalCategoryPage");
  document.title = (section.title || section.titleEn) + " — " + category.title + " — KeeCharlotte";
});

PageRegistry.register("survival-detail", (route) => {
  const category = CategoryRegistry.get("survival-skills");
  const entry = ContentCatalog.getSectionEntry(category.slug, route.sectionSlug, route.entrySlug);
  if (!entry || !renderSurvivalDetail(route.entrySlug)) {
    return PageRegistry.render({ type: "survival-category", sectionSlug: route.sectionSlug });
  }

  AppState.currentCategory = category.title;
  activateView("survivalDetailPage");
  document.title = entry.titleEn + " — " + category.title + " — KeeCharlotte";
});

PageRegistry.registerTemplate("survival-index", "features/survival-skills/index.html");
PageRegistry.registerTemplate("survival-category", "features/survival-skills/category.html");
PageRegistry.registerTemplate("survival-detail", "features/survival-skills/detail.html");
