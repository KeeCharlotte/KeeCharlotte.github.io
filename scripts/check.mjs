import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { CategoryRegistry, ContentCatalog } from "../shared/content-registry.js";
import { RouteResolver } from "../js/route-resolver.js";
import { PageRegistry } from "../js/page-registry.js";
import { Router } from "../js/router.js";
import { PageTemplateLoader } from "../js/page-template-loader.js";
import { Experience } from "../js/experience.js";
import { initCosmicParticles } from "../js/effects/cosmic-particles.js";
import { initCardCursorLight } from "../js/effects/card-cursor-light.js";
import "../features/home/page.js";
import "../features/about/page.js";
import "../features/ability/page.js";
import "../features/projects/page.js";
import "../features/fiction/page.js";
import "../features/cognition/page.js";
import "../features/discipline/page.js";
import "../features/survival-skills/page.js";



const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function check(label, condition, detail = "") {
  if (condition) {
    console.log("[PASS] " + label);
  } else {
    const message = detail ? label + ": " + detail : label;
    failures.push(message);
    console.error("[FAIL] " + message);
  }
}

function readText(path) {
  return readFileSync(resolve(root, path), "utf8");
}

function walkFiles(directory) {
  return readdirSync(resolve(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name).replaceAll("\\", "/");
    return entry.isDirectory() ? walkFiles(path) : [path];
  });
}

function localImports(source) {
  return [...source.matchAll(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?["']([^"']+)["'];?\s*$/gm)]
    .map((match) => match[1]);
}

const html = readText("index.html");
const templateFiles = walkFiles("features").filter((path) => path.endsWith(".html")).sort();
const cssFiles = [...walkFiles("css"), ...walkFiles("features").filter((path) => path.endsWith(".css"))].sort();
const templateMarkup = templateFiles.map(readText).join("\n");
const allMarkup = html + "\n" + templateMarkup;
const appJsFiles = [...walkFiles("js"), ...walkFiles("shared"), ...walkFiles("features")].filter((path) => path.endsWith(".js")).sort();

const stylesheetPaths = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)]
  .map((match) => match[1].split("?")[0]);
const expectedStylesheets = [
  "css/base.css",
  "features/home/styles.css",
  "features/about/styles.css",
  "features/ability/styles.css",
  "features/projects/styles.css",
  "features/discipline/styles.css",
  "features/fiction/styles.css",
  "features/cognition/styles.css",
  "features/survival-skills/styles.css",
  "css/experience/navigation.css",
  "css/experience/reading.css",
  "css/experience/responsive.css",
  "css/effects/cosmic-particles.css",
  "css/effects/card-cursor-light.css"
];
check(
  "Stylesheets follow the documented base → feature → experience → effects order",
  JSON.stringify(stylesheetPaths) === JSON.stringify(expectedStylesheets),
  stylesheetPaths.join(" → ")
);
const missingStylesheets = stylesheetPaths.filter((path) => !existsSync(resolve(root,path)));
check("Every stylesheet declared by index.html exists", missingStylesheets.length === 0, missingStylesheets.join(", "));
check(
  "Feature styles are owned by their page modules rather than the old monoliths",
  !cssFiles.includes("css/site.css") && !cssFiles.includes("css/experience.css") &&
    readText("features/fiction/styles.css").includes("#fictionPage .fiction-work") &&
    !readText("features/projects/styles.css").includes("#fictionPage") &&
    readText("features/projects/styles.css").includes("#projectPage .project-overview") &&
    !readText("features/fiction/styles.css").includes("#projectPage") &&
    !readText("features/fiction/styles.css").includes(".project-work") &&
    !readText("features/projects/styles.css").includes(".fiction-work")
);

check(
  "index.html has one ES module entry point and no classic script dependency chain",
  (html.match(/<script\b/g) || []).length === 1 &&
    /<script\s+type="module"\s+src="js\/bootstrap\.js/.test(html) &&
    !/<script(?![^>]*type="module")[^>]*src=/.test(html)
);

const visited = new Set();
const unresolvedImports = [];
const externalImports = [];
function visitModule(path) {
  if (visited.has(path)) return;
  visited.add(path);
  const source = readText(path);
  for (const specifier of localImports(source)) {
    if (!specifier.startsWith(".")) {
      externalImports.push(path + " -> " + specifier);
      continue;
    }
    const target = resolve(dirname(resolve(root,path)),specifier);
    const relative = target.slice(root.length + 1).replaceAll("\\","/");
    if (!existsSync(target)) {
      unresolvedImports.push(path + " -> " + specifier);
      continue;
    }
    visitModule(relative);
  }
}
visitModule("js/bootstrap.js");
check(
  "Every ES module import resolves to an existing local file",
  unresolvedImports.length === 0,
  unresolvedImports.join("; ")
);
check(
  "The application entry point imports every runtime module explicitly",
  appJsFiles.every((path) => visited.has(path)),
  "Unreachable modules: " + appJsFiles.filter((path) => !visited.has(path)).join(", ")
);
check(
  "Application modules do not depend on undeclared external packages",
  externalImports.length === 0,
  externalImports.join("; ")
);

const dependencyViolations = [];
for (const path of appJsFiles) {
  const source = readText(path);
  for (const specifier of localImports(source)) {
    if (!specifier.startsWith('.')) continue;
    const targetPath = resolve(dirname(resolve(root,path)),specifier).slice(root.length + 1).replaceAll('\\\\','/');
    if (path.startsWith('features/') && targetPath.startsWith('features/') && path.split('/')[1] !== targetPath.split('/')[1]) dependencyViolations.push(path + ' -> ' + targetPath);
    if (path.startsWith('shared/') && !targetPath.startsWith('shared/')) dependencyViolations.push(path + ' -> ' + targetPath + ' (shared must remain independent)');
    if (path.startsWith('js/') && targetPath.startsWith('features/') && path !== 'js/bootstrap.js') dependencyViolations.push(path + ' -> ' + targetPath + ' (only bootstrap composes features)');
  }
}
check('Feature modules do not import another feature\'s private files', dependencyViolations.length === 0, dependencyViolations.join('; '));
check('Shared modules remain independent from application and feature implementations',
  walkFiles('shared').filter((path) => path.endsWith('.js')).every((path) =>
    localImports(readText(path)).every((specifier) => {
      if (!specifier.startsWith('.')) return false;
      const targetPath = resolve(dirname(resolve(root,path)),specifier).slice(root.length + 1).replaceAll('\\\\','/');
      return targetPath.startsWith('shared/');
    })
  )
);

const syntaxErrors = [];
for (const path of appJsFiles) {
  const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
    input: readText(path),
    encoding: "utf8"
  });
  if (result.status !== 0) {
    syntaxErrors.push(path + " — " + (result.stderr || result.stdout).trim());
  }
}
check("All application JavaScript parses as ES modules", syntaxErrors.length === 0, syntaxErrors.join("; "));

check(
  "All 14 feature-owned page templates remain outside index.html",
  templateFiles.length === 14 &&
    !/<div id="[^"]+" class="view[^"]*">/.test(html) &&
    html.includes('id="page-root"') &&
    templateFiles.every((path) =>
      (readText(path).match(/<div id="[^"]+" class="view[^"]*">/g) || []).length === 1
    )
);

const registeredPageTypes = PageRegistry.list();
const expectedPageTypes = [
  "ability","about","category","cognition-detail","cognition-index",
  "discipline-detail","discipline-index","fiction-detail","fiction-index",
  "home","project-detail","survival-category","survival-detail","survival-index"
];
const templateRoutes = PageRegistry.listTemplateRoutes();
check(
  "Feature modules register every supported route type exactly once",
  JSON.stringify(registeredPageTypes) === JSON.stringify(expectedPageTypes),
  registeredPageTypes.join(", ")
);
check(
  "Each page type owns one existing feature template",
  templateRoutes.length === expectedPageTypes.length &&
    expectedPageTypes.every((type) => templateRoutes.some((entry) => entry.routeType === type)) &&
    templateRoutes.every((entry) => templateFiles.includes(entry.path)) &&
    new Set(templateRoutes.map((entry) => entry.path)).size === templateRoutes.length
);
check(
  "Page template loader and application lifecycle are exposed as explicit modules",
  typeof PageTemplateLoader.mount === "function" &&
    typeof Experience.start === "function" &&
    typeof initCosmicParticles === "function" &&
    typeof initCardCursorLight === "function"
);

const registryProbe = "__registry-probe__";
let receivedRoute = null;
PageRegistry.register(registryProbe,(route) => { receivedRoute = route; });
const probeRoute = { type: registryProbe, entrySlug: "sample" };
check(
  "PageRegistry dispatches a route to its registered renderer",
  PageRegistry.render(probeRoute) && receivedRoute === probeRoute
);
let duplicateRejected = false;
try {
  PageRegistry.register(registryProbe,() => {});
} catch {
  duplicateRejected = true;
}
check("PageRegistry rejects duplicate route registrations",duplicateRejected);
check("PageRegistry reports unknown route types",PageRegistry.render({ type: "__unknown__" }) === false);

const categories = CategoryRegistry.list();
const expectedCategories = [
  "fiction","survival-skills","discipline","cognition","civilizational-mastery",
  "achievements","games","software","music","art"
];
check(
  "All ten categories are centrally registered with unique stable slugs",
  categories.map((item) => item.slug).join("|") === expectedCategories.join("|") &&
    new Set(categories.map((item) => item.slug)).size === categories.length
);
check(
  "Category registry retains display-name aliases and route contracts",
  CategoryRegistry.get("Survival Skills")?.slug === "survival-skills" &&
    categories.every((item) => item.routes && item.routes.index)
);

const fiction = ContentCatalog.listEntries("fiction");
const cognition = ContentCatalog.listEntries("cognition");
const discipline = ContentCatalog.listEntries("discipline");
const survivalSection = ContentCatalog.getSection("survival-skills","situation-assessment");
const survivalEntries = ContentCatalog.listSectionEntries("survival-skills","situation-assessment");
const games = ContentCatalog.listEntries("games");
const software = ContentCatalog.listEntries("software");
check(
  "Fiction content uses stable slugs and one shared list/detail source",
  fiction.length === 3 &&
    fiction.every((item) => item.slug && item.title) &&
    Boolean(ContentCatalog.getEntry("fiction",fiction[0]?.slug)?.detail)
);
check(
  "Cognition themes register in their declared order",
  cognition.length === 6 &&
    cognition[0]?.slug === "personality-destiny" &&
    cognition.every((item) => item.title)
);
check(
  "Discipline periods own their detail records",
  discipline.length === 1 &&
    discipline[0]?.slug === "2022-08-2022-11" &&
    discipline[0]?.detail?.routine?.length > 0
);
check(
  "Survival Skills retains its nested section and six assessment entries",
  survivalSection?.slug === "situation-assessment" &&
    survivalEntries.length === 6 &&
    survivalEntries.some((item) => item.slug === "priority")
);
check(
  "Games and Software register stable project slugs and HTTPS source links",
  games.length === 1 && games[0]?.slug === "civilization-rebuilt" &&
    software.length === 1 && software[0]?.slug === "ledgertrail" &&
    [...games,...software].every((item) => item.name && item.github?.startsWith("https://"))
);
check(
  "Survival reference links remain HTTPS",
  (survivalSection?.data?.references || []).length > 0 &&
    survivalSection.data.references.every((item) => item.url.startsWith("https://"))
);

const routeCases = [
  ["home",RouteResolver.resolve("#home"),"home","#home"],
  ["about",RouteResolver.resolve("#about"),"about","#about"],
  ["ability",RouteResolver.resolve("#ability"),"ability","#ability"],
  ["fiction",RouteResolver.resolve("#ability/Fiction"),"fiction-index","#ability/fiction"],
  ["fiction detail",RouteResolver.resolve("#ability/Fiction/unreachable-sincerity"),"fiction-detail","#ability/fiction/unreachable-sincerity"],
  ["cognition detail",RouteResolver.resolve("#ability/cognition/personality-destiny"),"cognition-detail","#ability/cognition/personality-destiny"],
  ["discipline detail",RouteResolver.resolve("#ability/discipline/2022-08-2022-11"),"discipline-detail","#ability/discipline/2022-08-2022-11"],
  ["survival detail",RouteResolver.resolve("#ability/Survival%20Skills/situation-assessment/threats"),"survival-detail","#ability/survival-skills/situation-assessment/threats"],
  ["survival priority",RouteResolver.resolve("#ability/survival-skills/situation-assessment/priority"),"survival-detail","#ability/survival-skills/situation-assessment/priority"],
  ["legacy game index",RouteResolver.resolve("#ability/Games/0"),"project-detail","#ability/games/civilization-rebuilt"],
  ["stable game slug",RouteResolver.resolve("#ability/games/civilization-rebuilt"),"project-detail","#ability/games/civilization-rebuilt"],
  ["software project",RouteResolver.resolve("#ability/software/ledgertrail"),"project-detail","#ability/software/ledgertrail"],
  ["unknown category fallback",RouteResolver.resolve("#ability/missing"),"ability","#ability"]
];
check(
  "RouteResolver preserves known routes, stable slugs, and safe fallbacks",
  routeCases.every(([,result,type,route]) => result.type === type && result.route === route),
  routeCases.filter(([,result,type,route]) => result.type !== type || result.route !== route)
    .map(([label,result]) => label + ": " + result.type + " " + result.route).join("; ")
);
const sectionRoute = RouteResolver.resolve("#ability/cognition/personality-destiny?section=core-idea");
check(
  "RouteResolver preserves valid reading-section anchors",
  sectionRoute.route === "#ability/cognition/personality-destiny" &&
    sectionRoute.hash === "#ability/cognition/personality-destiny?section=core-idea"
);

check(
  "DOM helper functions are exported through an explicit shared module",
  html.includes('type="module"') &&
    readText("shared/dom.js").includes("export function activateView") &&
    readText("shared/dom.js").includes("export const byId")
);
check(
  "Unused duplicate page-selection state has been removed",
  !existsSync(resolve(root, "js/state.js")) &&
    appJsFiles.every((path) => !/\bAppState\b|from ["'][^"']*state\.js["']/.test(readText(path)))
);

check(
  "Feature templates contain no executable script blocks",
  templateFiles.every((path) => !/<script\b/i.test(readText(path)))
);

const localResources = [...allMarkup.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|\/\/|#|mailto:|tel:|data:|javascript:)/i.test(value))
  .map((value) => decodeURIComponent(value.split(/[?#]/,1)[0]))
  .filter(Boolean);
const missingResources = localResources.filter((path) => !existsSync(resolve(root,path.replace(/^\/+/, ""))));
check("All local HTML resources exist",missingResources.length === 0,missingResources.join(", "));

const ids = [...allMarkup.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id,index) => ids.indexOf(id) !== index);
check("HTML IDs are unique across the document and all page templates",duplicateIds.length === 0,[...new Set(duplicateIds)].join(", "));

const generatedIds = new Set();
const domReferences = new Set();
for (const path of appJsFiles) {
  const source = readText(path);
  for (const match of source.matchAll(/(?:byId|getElementById)\(\s*(['"])([^'"]+)\1\s*\)/g)) {
    domReferences.add(match[2]);
  }
  for (const match of source.matchAll(/\.id\s*=\s*(['"])([^'"]+)\1/g)) {
    generatedIds.add(match[2]);
  }
}
const missingDomReferences = [...domReferences].filter((id) => !ids.includes(id) && !generatedIds.has(id));
check("Literal JavaScript DOM references resolve to a template or generated ID",
  missingDomReferences.length === 0,missingDomReferences.sort().join(", "));

const imageReferences = new Set();
for (const path of [...appJsFiles,"index.html",...templateFiles,...cssFiles]) {
  const source = readText(path);
  for (const match of source.matchAll(/\bimages\/[A-Za-z0-9._/-]+/g)) imageReferences.add(match[0]);
}
const missingImages = [...imageReferences].filter((path) => !existsSync(resolve(root,path)));
check("Referenced local images exist",missingImages.length === 0,missingImages.join(", "));

const cardCursorLightStyles = readText("css/effects/card-cursor-light.css");
const cardCursorLightScript = readText("js/effects/card-cursor-light.js");
const cosmicEffectScript = readText("js/effects/cosmic-particles.js");
check(
  "Cosmic particles initialize only through an explicit function",
  cosmicEffectScript.includes("export function initCosmicParticles()") &&
    !cosmicEffectScript.includes("})();") &&
    typeof initCosmicParticles === "function"
);
check(
  "Card cursor lighting initializes only through an explicit function",
  cardCursorLightScript.includes("export function initCardCursorLight()") &&
    !cardCursorLightScript.includes("})();") &&
    typeof initCardCursorLight === "function"
);
check(
  "Visual effects remain separately scoped and preserve their CSS hooks",
  cardCursorLightStyles.includes("radial-gradient(") &&
    cardCursorLightScript.includes("requestAnimationFrame(updateCardLight)") &&
    cardCursorLightScript.includes("--cursor-light-x") &&
    cardCursorLightScript.includes("--cursor-light-y") &&
    !cardCursorLightStyles.includes(".survival-subnode::before") &&
    !cardCursorLightStyles.includes(".survival-subnode::after")
);
check(
  "Original page transitions and reduced-motion styles remain available",
  /\.view\.active\s*\{\s*display:\s*block/.test(readText("css/base.css")) &&
    cssFiles.some((path) => /prefers-reduced-motion\s*:\s*reduce/.test(readText(path)))
);
const aboutPage = readText("features/about/index.html");
check(
  "About Me retains its existing panel and excludes the removed constellation design",
  aboutPage.includes('<section class="about-panel">') &&
    aboutPage.includes("<h1>About me</h1>") &&
    !/archive-constellation|constellation-node|Archive Constellation/i.test(aboutPage) &&
    !html.includes("css/archive-constellation.css")
);

// Execute the actual Cognition page renderers against a minimal DOM double.
class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName;
    this.className = "";
    this.type = "";
    this.dataset = {};
    this.children = [];
    this.attributes = Object.create(null);
    this.style = { setProperty() {}, getPropertyValue() { return ""; } };
    this.classList = {
      add: (...names) => { const values = new Set(this.className.split(/\s+/).filter(Boolean)); names.forEach((name)=>values.add(name)); this.className=[...values].join(" "); },
      remove: (...names) => { const removed = new Set(names); this.className=this.className.split(/\s+/).filter((name)=>name&&!removed.has(name)).join(" "); },
      toggle: (name,force) => { const exists=this.className.split(/\s+/).includes(name); const add=force===undefined?!exists:Boolean(force); if(add)this.classList.add(name);else this.classList.remove(name); return add; },
      contains: (name) => this.className.split(/\s+/).includes(name)
    };
    this._textContent = "";
    this._innerHTML = "";
  }
  set textContent(value) { this._textContent = String(value ?? ""); this._innerHTML = ""; this.children = []; }
  get textContent() { return this._textContent + this.children.map((child)=>child.nodeType===3?child.nodeValue:(child.textContent||"")).join(""); }
  set innerHTML(value) { this._innerHTML = String(value ?? ""); this._textContent = ""; this.children = []; }
  get innerHTML() { return this._innerHTML || ""; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children=[...nodes]; }
  setAttribute(name,value) { this.attributes[name]=String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  querySelectorAll() { return []; }
}
const rendererIds = [
  "cognitionPageEyebrow","cognitionPageTitle","cognitionIntroEn","cognitionIntroZh",
  "cognitionIndexTitle","cognitionThemeGrid","cognitionIndexSummary",
  "cognitionDetailTitle","cognitionDetailSubtitle","cognitionDetailEyebrow",
  "cognitionDetailMeta","cognitionDetailContent","cognitionPage",
  "survivalPageEyebrow","survivalPageTitle","survivalIntroEn","survivalIntroZh",
  "survivalMajorTitle","survivalMajorSubtitle","survivalMajorTree",
  "survivalCategoryKicker","survivalCategoryTitle","survivalCategoryZh","survivalCategoryIntro",
  "survivalSubtreeTitle","survivalSubtreeSubtitle","survivalReferencesTitle","survivalDisclaimer",
  "survivalSubtree","survivalReferenceList",
  "survivalDetailKicker","survivalTopicTitle","survivalTopicZh","survivalTopicIntro","survivalTopicBody",
  "survivalPage","survivalCategoryPage","survivalDetailPage"
];
const fakeElements = new Map(rendererIds.map((id)=>[id,new FakeElement()]));
globalThis.document = {
  title: "",
  getElementById(id) { return fakeElements.get(id) || null; },
  createElement(tagName) { return new FakeElement(tagName); },
  createTextNode(value) { return { nodeType: 3, nodeValue: String(value) }; },
  querySelector() { return null; }
};
let cognitionRenderErrors = [];
try {
  PageRegistry.render({ type: "cognition-index" });
  const cards = fakeElements.get("cognitionThemeGrid").children;
  const cognition = ContentCatalog.listEntries("cognition");
  if (cards.length !== cognition.length ||
      cards.some((card,index)=>card.dataset.slug!==cognition[index].slug)) {
    cognitionRenderErrors.push("Index cards do not match catalog order and slugs");
  }
  cognition.forEach((theme) => {
    PageRegistry.render({ type: "cognition-detail", entrySlug: theme.slug });
    if (fakeElements.get("cognitionDetailTitle").textContent !== theme.title ||
        fakeElements.get("cognitionDetailContent").children.length === 0) {
      cognitionRenderErrors.push(theme.slug + ": missing title or detail content");
    }
  });
} catch (error) {
  cognitionRenderErrors.push(error.stack || error.message);
}
check(
  "Cognition index and all detail renderers execute from their imported feature module",
  cognitionRenderErrors.length === 0,
  cognitionRenderErrors.join("; ")
);

// Exercise the actual Survival Skills page renderers against the same DOM double.
const survivalCategory = CategoryRegistry.get("survival-skills");
const survivalSectionSlug = "situation-assessment";
const survivalNodes = ContentCatalog.listSectionEntries(survivalCategory.slug, survivalSectionSlug);
const survivalRenderErrors = [];
try {
  PageRegistry.render({ type: "survival-index" });
  const majorMarkup = fakeElements.get("survivalMajorTree").innerHTML;
  if (!majorMarkup.includes('data-slug="situation-assessment"')) {
    survivalRenderErrors.push("Major category is missing the registered situation-assessment slug");
  }

  PageRegistry.render({ type: "survival-category", sectionSlug: survivalSectionSlug });
  const subtreeMarkup = fakeElements.get("survivalSubtree").innerHTML;
  const renderedNodeSlugs = [...subtreeMarkup.matchAll(/data-slug="([^"]+)"/g)].map((match) => match[1]);
  const expectedNodeSlugs = survivalNodes
    .filter((entry) => entry.slug !== "priority")
    .map((entry) => entry.slug)
    .concat("priority");
  const priorityNode = survivalNodes.find((entry) => entry.slug === "priority");
  if (JSON.stringify(renderedNodeSlugs) !== JSON.stringify(expectedNodeSlugs)) {
    survivalRenderErrors.push("Subtopic nodes do not match registered order or the priority node is missing");
  }
  if (!priorityNode ||
      !subtreeMarkup.includes(priorityNode.titleEn) ||
      !subtreeMarkup.includes(priorityNode.titleZh) ||
      subtreeMarkup.includes("undefined")) {
    survivalRenderErrors.push("Priority Assessment renders incomplete or undefined node data");
  }

  survivalNodes.forEach((entry) => {
    PageRegistry.render({
      type: "survival-detail",
      sectionSlug: survivalSectionSlug,
      entrySlug: entry.slug
    });
    const body = fakeElements.get("survivalTopicBody");
    if (fakeElements.get("survivalTopicTitle").textContent !== entry.titleEn ||
        body.children.length !== entry.sections.length + 1 ||
        !body.children.at(-1)?.textContent.includes(entry.principle)) {
      survivalRenderErrors.push(entry.slug + ": detail renderer did not produce the expected sections and principle");
    }
  });
} catch (error) {
  survivalRenderErrors.push(error.stack || error.message);
}
check(
  "Survival Skills index, category tree, Priority Assessment and all six detail renderers execute",
  survivalRenderErrors.length === 0,
  survivalRenderErrors.join("; ")
);

// Exercise the actual Router history coordinator with a deterministic browser double.
const historyEntries = [{ hash: "#home", state: null }];
let historyIndex = 0;
const location = { hash: "#home" };
const browserListeners = Object.create(null);
const fakeHistory = {
  scrollRestoration: "auto",
  get state() { return historyEntries[historyIndex]?.state ?? null; },
  replaceState(state,_title,url) {
    const hash=String(url||location.hash||"#home");
    historyEntries[historyIndex]={hash,state}; location.hash=hash;
  },
  pushState(state,_title,url) {
    const hash=String(url||location.hash||"#home");
    historyEntries.splice(historyIndex+1);
    historyEntries.push({hash,state}); historyIndex=historyEntries.length-1; location.hash=hash;
  },
  back() {
    if(historyIndex<=0)return;
    historyIndex-=1; location.hash=historyEntries[historyIndex].hash;
    browserListeners.popstate?.({}); browserListeners.hashchange?.({});
  }
};
globalThis.window = {
  location,
  history: fakeHistory,
  addEventListener(type,listener) { browserListeners[type]=listener; }
};
globalThis.document = {
  activeElement: { id: "test-control" },
  addEventListener() {}
};
const renders=[];
const savedById=new Map();
const lastVisit=new Map();
let sectionCalls=0, sameRouteCalls=0;
function capture(persist) {
  const entry=Router.getCurrentEntry();
  if(!entry)return;
  const saved={...entry,x:36,y:144,focusId:"test-control"};
  savedById.set(entry.id,saved); lastVisit.set(entry.route,saved);
  if(persist)Router.updateCurrentEntry({x:saved.x,y:saved.y,focusId:saved.focusId});
}
Router.start({
  render(info,saved,initial){renders.push({route:info.route,savedY:saved?.y??null,initial});},
  remember(){capture(true);},
  rememberPrevious(){capture(false);},
  getSaved(route){return lastVisit.get(route);},
  getSavedById(id){return savedById.get(id);},
  onSection(){sectionCalls+=1;return true;},
  onSameRoute(){sameRouteCalls+=1;}
});
Router.navigate("#about");
Router.navigate("#ability");
const entriesBeforeSection=historyEntries.length;
Router.navigate("#ability?section=chapter");
const entriesAfterSection=historyEntries.length;
Router.navigate("#ability");
const entriesAfterRoot=historyEntries.length;
Router.navigate("#about",true);
const routeAfterBack=Router.getCurrentEntry().route;
const parentRender=renders[renders.length-1];
location.hash="#unknown";
browserListeners.hashchange?.({});
const historyChecks={
  sectionDoesNotPush:entriesBeforeSection===entriesAfterSection,
  sameRouteDoesNotPush:entriesAfterRoot===entriesBeforeSection,
  backReturnsToParent:routeAfterBack==="#about"&&historyIndex===1,
  backRestoresSavedPosition:parentRender.route==="#about"&&parentRender.savedY===144,
  externalInvalidHashFallsBack:Router.getCurrentEntry().route==="#home"&&location.hash==="#home",
  historyLengthStable:historyEntries.length===3,
  sectionCalls,sameRouteCalls
};
check(
  "Router replaces history for section and same-route navigation",
  historyChecks.sectionDoesNotPush&&historyChecks.sameRouteDoesNotPush&&historyChecks.sectionCalls===1&&historyChecks.sameRouteCalls===1
);
check(
  "Router restores parent history and previous scroll state",
  historyChecks.backReturnsToParent&&historyChecks.backRestoresSavedPosition
);
check(
  "Router normalizes externally changed invalid hashes",
  historyChecks.externalInvalidHashFallsBack&&historyChecks.historyLengthStable
);

if (failures.length) {
  console.error("\n" + failures.length + " quality check(s) failed.");
  process.exitCode = 1;
} else {
  console.log("\nAll quality checks passed.");
}
