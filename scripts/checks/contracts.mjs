import { CategoryRegistry, ContentCatalog } from "../../shared/content-registry.js";
import { RouteResolver } from "../../js/route-resolver.js";
import { PageRegistry } from "../../js/page-registry.js";
import "../../features/home/page.js";
import "../../features/about/page.js";
import "../../features/ability/page.js";
import "../../features/projects/page.js";
import "../../features/fiction/page.js";
import "../../features/cognition/page.js";
import "../../features/discipline/page.js";
import "../../features/survival-skills/page.js";
import { validateProjectEntry } from "../../features/projects/data/validation.js";
import { check } from "./shared.mjs";

const expectedCategories = [
  "fiction", "survival-skills", "discipline", "cognition", "civilizational-mastery",
  "achievements", "games", "software", "music", "art"
];
const categories = CategoryRegistry.list();
check("十個分類均具有唯一且穩定的 slug",
  categories.map((item) => item.slug).join("|") === expectedCategories.join("|") &&
  new Set(categories.map((item) => item.slug)).size === categories.length);
check("CategoryRegistry 的巢狀路由資料不可變更",
  Object.isFrozen(CategoryRegistry.get("games")) &&
  Object.isFrozen(CategoryRegistry.get("games").routes) &&
  Object.isFrozen(CategoryRegistry.get("games").legacyIndexes));

const registeredSlugs = ["fiction", "cognition", "discipline", "survival-skills", "games", "software"];
check("所有已啟用內容分類均完成註冊", registeredSlugs.every((slug) => ContentCatalog.isRegistered(slug)));

for (const categorySlug of ["fiction", "cognition", "discipline", "games", "software"]) {
  const entries = ContentCatalog.listEntries(categorySlug);
  check(categorySlug + " 每筆內容都有明確路由標題", entries.length > 0 && entries.every((entry) => entry.routeLabel && entry.slug));
}
const survivalEntries = ContentCatalog.listSectionEntries("survival-skills", "situation-assessment");
const survivalSection = ContentCatalog.getSection("survival-skills", "situation-assessment");
check("Survival Skills 的分類與六個節點都有明確路由標題",
  survivalSection?.routeLabel === "Situation Assessment" && Object.isFrozen(survivalSection) && Object.isFrozen(survivalSection.data) &&
  survivalEntries.length === 6 && survivalEntries.every((entry) => entry.routeLabel));

const metadataContracts = [
  ["fiction", ["eyebrow", "title", "introEn", "introZh", "worksTitle", "detailPurpose"]],
  ["cognition", ["eyebrow", "title", "introEn", "introZh", "archiveTitle"]],
  ["discipline", ["eyebrow", "title", "introEn", "introZh", "periodsTitle"]],
  ["games", ["introEn", "introZh"]],
  ["software", ["introEn", "introZh"]],
  ["survival-skills", ["eyebrow", "title", "introEn", "introZh", "treeTitle", "treeSubtitle", "majorCategories"]]
];
check("所有已啟用 Feature metadata 都符合頁面必要欄位",
  metadataContracts.every(([slug, fields]) => {
    const meta = ContentCatalog.getMeta(slug);
    return meta && fields.every((field) => meta[field] !== undefined && meta[field] !== null &&
      (typeof meta[field] !== "string" || meta[field].trim().length > 0));
  }));

let invalidProjectRejected = false;
try {
  validateProjectEntry({
    name: "Invalid project",
    descriptionEn: "Description",
    descriptionZh: "說明",
    status: "Draft",
    start: "2026",
    technology: "HTML",
    github: "http://example.com"
  }, "invalid-project", "Software project");
} catch { invalidProjectRejected = true; }
check("Projects 資料驗證會拒絕非 HTTPS 原始資料連結", invalidProjectRejected);

const pageTypes = [
  "ability", "about", "category", "cognition-detail", "cognition-index",
  "discipline-detail", "discipline-index", "fiction-detail", "fiction-index",
  "home", "project-detail", "survival-category", "survival-detail", "survival-index"
];
check("所有頁面 renderer 都已註冊", JSON.stringify(PageRegistry.list()) === JSON.stringify(pageTypes));
check("每個頁面 renderer 都有對應模板",
  PageRegistry.listTemplateRoutes().length === pageTypes.length &&
  new Set(PageRegistry.listTemplateRoutes().map((item) => item.path)).size === pageTypes.length);

const routeCases = [
  ["#home", "home", "Home"],
  ["#about", "about", "About me"],
  ["#ability", "ability", "Ability"],
  ["#ability/fiction", "fiction-index", "Fiction"],
  ["#ability/fiction/unreachable-sincerity", "fiction-detail", "無法觸及的真心"],
  ["#ability/cognition/personality-destiny", "cognition-detail", "個性即命運"],
  ["#ability/discipline/2022-08-2022-11", "discipline-detail", "High School · Second Year"],
  ["#ability/survival-skills/situation-assessment", "survival-category", "Situation Assessment"],
  ["#ability/survival-skills/situation-assessment/priority", "survival-detail", "Priority Assessment"],
  ["#ability/games/civilization-rebuilt", "project-detail", "Civilization Rebuilt"],
  ["#ability/software/ledgertrail", "project-detail", "LedgerTrail"]
];
for (const [hash, type, label] of routeCases) {
  const result = RouteResolver.resolve(hash);
  check("路由 " + hash, result.type === type && result.trail.at(-1)?.label === label,
    result.type + " / " + result.trail.at(-1)?.label);
}
const sectionAnchor = RouteResolver.resolve("#ability/cognition/personality-destiny?section=core-idea");
check("路由保留合法閱讀章節錨點",
  sectionAnchor.route === "#ability/cognition/personality-destiny" && sectionAnchor.section === "core-idea");

const source = { "catalog-probe": { routeLabel: "原始標籤", nested: { values: ["未修改"] } } };
const sourceMeta = { nested: { state: "原始" } };
let invalidMetaRejected = false;
try {
  ContentCatalog.register("music", {
    meta: { introZh: "缺少英文摘要" },
    entries: { "meta-probe": { routeLabel: "Meta probe" } },
    order: ["meta-probe"],
    validateMeta(meta) {
      if (!meta.introEn) throw new TypeError("introEn is required");
    }
  });
} catch { invalidMetaRejected = true; }
check("ContentCatalog 會在註冊時執行 Feature metadata 驗證", invalidMetaRejected && !ContentCatalog.isRegistered("music"));
ContentCatalog.register("music", { meta: sourceMeta, entries: source, order: ["catalog-probe"] });
source["catalog-probe"].nested.values[0] = "來源已修改";
sourceMeta.nested.state = "來源已修改";
const stored = ContentCatalog.getEntry("music", "catalog-probe");
check("ContentCatalog 會複製來源資料而非保留可變參考",
  stored.nested.values[0] === "未修改" && ContentCatalog.getMeta("music").nested.state === "原始");
check("ContentCatalog 回傳的巢狀資料與清單均為唯讀",
  Object.isFrozen(stored) && Object.isFrozen(stored.nested) &&
  Object.isFrozen(stored.nested.values) && Object.isFrozen(ContentCatalog.listEntries("music")));
let mutationRejected = false;
try { stored.nested.values[0] = "禁止修改"; } catch { mutationRejected = true; }
check("嘗試修改已註冊資料會被阻止", mutationRejected && stored.nested.values[0] === "未修改");

let missingRouteLabelRejected = false;
try {
  ContentCatalog.register("art", { entries: { "bad-entry": { title: "No route label" } }, order: ["bad-entry"] });
} catch { missingRouteLabelRejected = true; }
check("缺少 routeLabel 的資料會在註冊時被拒絕", missingRouteLabelRejected);
ContentCatalog.register("art", { entries: { "valid-entry": { routeLabel: "Valid entry" } }, order: ["valid-entry"] });
let duplicateRejected = false;
try { ContentCatalog.register("art", { entries: {}, order: [] }); } catch { duplicateRejected = true; }
check("同一分類不能重複註冊", duplicateRejected);
