import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createContext, runInContext, Script } from "node:vm";

const root = process.cwd();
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

const html = readText("index.html");
const templateFiles = walkFiles("features").filter((path) => path.endsWith(".html")).sort();
const templateMarkup = templateFiles.map(readText).join("\n");
const allMarkup = html + "\n" + templateMarkup;
const jsFiles = [...walkFiles("js"), ...walkFiles("data")].filter((path) => path.endsWith(".js"));
const syntaxErrors = [];

for (const path of jsFiles) {
  try {
    new Script(readText(path), { filename: path });
  } catch (error) {
    syntaxErrors.push(path + " — " + error.message);
  }
}
check("All JavaScript files parse", syntaxErrors.length === 0, syntaxErrors.join("; "));
check(
  "Page markup lives in feature-owned template files rather than index.html",
  templateFiles.length === 14 &&
    !/<div id="[^"]+" class="view[^"]*">/.test(html) &&
    html.includes('id="page-root"') &&
    templateFiles.every((path) => (readText(path).match(/<div id="[^"]+" class="view[^"]*">/g) || []).length === 1),
  "Expected 14 feature-owned page templates and an empty page host in index.html"
);

const navigationSource = readText("js/navigation.js");
const templateLoaderSource = readText("js/page-template-loader.js");
const bootstrapSource = readText("js/bootstrap.js");
const routerSource = readText("js/router.js");
const routeResolverSource = readText("js/route-resolver.js");
const experienceSource = readText("js/experience.js");
const domSource = readText("js/dom.js");

check(
  "Navigation controller delegates page DOM rendering to page modules",
  !/(?:getElementById|createElement|innerHTML|replaceChildren)/.test(navigationSource),
  "Move page-specific DOM generation into js/pages/"
);
check(
  "Cross-page experience layer does not own project page rendering",
  !/(?:renderProjectOverview|renderProjectTechnologies|addProjectAlias)/.test(experienceSource),
  "Keep project-specific rendering inside js/pages/project.js"
);
check(
  "Route Resolver owns URL parsing without browser-history responsibilities",
  routeResolverSource.includes("function resolve(") &&
    routeResolverSource.includes("decodeURIComponent") &&
    !/history\./.test(routeResolverSource) &&
    !/addEventListener/.test(routeResolverSource)
);
check(
  "Router owns browser history and delegates URL parsing",
  routerSource.includes("return RouteResolver.resolve(hash)") &&
    routerSource.includes("history.pushState") &&
    routerSource.includes("history.back()") &&
    routerSource.includes('addEventListener("popstate"') &&
    routerSource.includes('addEventListener("hashchange"') &&
    !routerSource.includes("decodeURIComponent") &&
    !/\b(?:projects|fictionWorks|cognitionThemes|survivalAssessmentNodes|disciplinePageData)\b/.test(routerSource)
);
check(
  "Page Controller delegates normalized route descriptors without feature-specific routing",
  navigationSource.includes("function renderRoutePage(route)") &&
    navigationSource.includes("PageRegistry.render(route)") &&
    !navigationSource.includes("switch (route.type)") &&
    !navigationSource.includes("showFiction(") &&
    !navigationSource.includes("openFictionWork(") &&
    !navigationSource.includes("showCognition(") &&
    !navigationSource.includes("openCognitionTheme(") &&
    !navigationSource.includes("showSurvival(") &&
    !navigationSource.includes("openSurvivalCategory(") &&
    !navigationSource.includes("openSurvivalDetail(") &&
    !navigationSource.includes("openProject(") &&
    !navigationSource.includes("location.hash") &&
    !navigationSource.includes("history.")
);
check(
  "Cross-page link preparation uses stable slugs instead of category labels or array indexes",
  !/dataset\.index/.test(experienceSource) &&
    !/#ability\/(?:Fiction|Cognition|Discipline|Survival%20Skills)/.test(experienceSource) &&
    experienceSource.includes("button.dataset.categorySlug")
);

const fixtureCategories = [
  { slug: "fiction", title: "Fiction", legacyNames: ["Fiction"], routes: { mode: "flat", index: "fiction-index", detail: "fiction-detail" } },
  { slug: "discipline", title: "Discipline", legacyNames: ["Discipline"], routes: { mode: "flat", index: "discipline-index", detail: "discipline-detail" } },
  { slug: "cognition", title: "Cognition", legacyNames: ["Cognition"], routes: { mode: "flat", index: "cognition-index", detail: "cognition-detail" } },
  { slug: "survival-skills", title: "Survival Skills", legacyNames: ["Survival Skills"], routes: { mode: "tree", index: "survival-index", section: "survival-category", detail: "survival-detail" } },
  { slug: "games", title: "Games", legacyNames: ["Games"], legacyIndexes: { "0": "civilization-rebuilt" }, routes: { mode: "flat", index: "category", detail: "project-detail" } }
];
const fixtureAliases = new Map(fixtureCategories.flatMap((category) =>
  [category.slug, category.title, ...category.legacyNames].map((name) => [name.toLowerCase(), category.slug])
));
const fixtureEntries = {
  fiction: { "sample-story": { title: "Sample Story" } },
  discipline: { "2022-08-2022-11": { title: "High School · Second Year" } },
  cognition: { "first-principles": { title: "First Principles" } },
  games: { "civilization-rebuilt": { name: "Civilization Rebuilt" } }
};
const fixtureSections = {
  "situation-assessment": {
    title: "Situation Assessment",
    entries: { "risk-review": { titleEn: "Risk Review" } }
  }
};
const CategoryRegistryFixture = {
  get(identifier) {
    const slug = fixtureAliases.get(String(identifier ?? "").toLowerCase());
    return fixtureCategories.find((category) => category.slug === slug) || null;
  },
  resolveSlug(identifier) {
    return fixtureAliases.get(String(identifier ?? "").toLowerCase()) || "";
  }
};
const ContentCatalogFixture = {
  listEntries(categorySlug) {
    return Object.entries(fixtureEntries[categorySlug] || {}).map(([slug, entry]) => ({ ...entry, slug }));
  },
  getEntry(categorySlug, entrySlug) {
    const entry = fixtureEntries[categorySlug]?.[entrySlug];
    return entry ? { ...entry, slug: entrySlug } : null;
  },
  getSection(_categorySlug, sectionSlug) {
    const section = fixtureSections[sectionSlug];
    return section ? { ...section, slug: sectionSlug } : null;
  },
  getSectionEntry(_categorySlug, sectionSlug, entrySlug) {
    const entry = fixtureSections[sectionSlug]?.entries?.[entrySlug];
    return entry ? { ...entry, slug: entrySlug } : null;
  }
};
const routeContext = createContext({
  CategoryRegistry: CategoryRegistryFixture,
  ContentCatalog: ContentCatalogFixture,
  URLSearchParams,
  window: { location: { hash: "#home" } }
});
runInContext(routeResolverSource, routeContext, { filename: "js/route-resolver.js" });
const routeChecks = runInContext("(() => { const cases = {" +
  "home: RouteResolver.resolve('#home')," +
  "about: RouteResolver.resolve('#about')," +
  "ability: RouteResolver.resolve('#ability')," +
  "fiction: RouteResolver.resolve('#ability/Fiction')," +
  "fictionDetail: RouteResolver.resolve('#ability/Fiction/sample-story')," +
  "fictionFallback: RouteResolver.resolve('#ability/Fiction/missing')," +
  "disciplineDetail: RouteResolver.resolve('#ability/Discipline/2022-08-2022-11')," +
  "cognitionDetail: RouteResolver.resolve('#ability/Cognition/first-principles')," +
  "survival: RouteResolver.resolve('#ability/Survival%20Skills')," +
  "survivalCategory: RouteResolver.resolve('#ability/Survival%20Skills/situation-assessment')," +
  "survivalDetail: RouteResolver.resolve('#ability/Survival%20Skills/situation-assessment/risk-review')," +
  "survivalFallback: RouteResolver.resolve('#ability/Survival%20Skills/situation-assessment/missing')," +
  "projectDetail: RouteResolver.resolve('#ability/Games/0')," +
  "projectSlug: RouteResolver.resolve('#ability/games/civilization-rebuilt')," +
  "projectFallback: RouteResolver.resolve('#ability/Games/99')," +
  "unknownCategory: RouteResolver.resolve('#ability/Missing')," +
  "unknownTopLevel: RouteResolver.resolve('#unknown')," +
  "section: RouteResolver.resolve('#ability/Cognition/first-principles?section=core-idea')," +
  "malformed: RouteResolver.resolve('#ability/%E0%A4%A')" +
  "}; return [" +
  "cases.home.type === 'home'," +
  "cases.about.type === 'about'," +
  "cases.ability.type === 'ability'," +
  "cases.fiction.type === 'fiction-index' && cases.fiction.route === '#ability/fiction'," +
  "cases.fictionDetail.type === 'fiction-detail' && cases.fictionDetail.entrySlug === 'sample-story'," +
  "cases.fictionFallback.type === 'fiction-index'," +
  "cases.disciplineDetail.type === 'discipline-detail'," +
  "cases.cognitionDetail.type === 'cognition-detail'," +
  "cases.survival.type === 'survival-index' && cases.survival.route === '#ability/survival-skills'," +
  "cases.survivalCategory.type === 'survival-category'," +
  "cases.survivalDetail.type === 'survival-detail' && cases.survivalDetail.entrySlug === 'risk-review'," +
  "cases.survivalFallback.type === 'survival-category'," +
  "cases.projectDetail.type === 'project-detail' && cases.projectDetail.route === '#ability/games/civilization-rebuilt'," +
  "cases.projectSlug.type === 'project-detail'," +
  "cases.projectFallback.type === 'category'," +
  "cases.unknownCategory.route === '#ability'," +
  "cases.unknownTopLevel.route === '#home'," +
  "cases.section.route === '#ability/cognition/first-principles' && cases.section.hash === '#ability/cognition/first-principles?section=core-idea'," +
  "cases.malformed.route === '#home'" +
  "].every(Boolean); })()", routeContext);
check("Route Resolver preserves legacy paths, resolves stable slugs, and applies safe fallbacks", routeChecks === true);

// Exercise history transitions with a deterministic browser-history double.
const historyEntries = [{ hash: "#home", state: null }];
let historyIndex = 0;
const location = { hash: "#home" };
const browserListeners = Object.create(null);
const fakeHistory = {
  scrollRestoration: "auto",
  get state() {
    return historyEntries[historyIndex]?.state ?? null;
  },
  replaceState(state, _title, url) {
    const hash = String(url || location.hash || "#home");
    historyEntries[historyIndex] = { hash, state };
    location.hash = hash;
  },
  pushState(state, _title, url) {
    const hash = String(url || location.hash || "#home");
    historyEntries.splice(historyIndex + 1);
    historyEntries.push({ hash, state });
    historyIndex = historyEntries.length - 1;
    location.hash = hash;
  },
  back() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    location.hash = historyEntries[historyIndex].hash;
    browserListeners.popstate?.({});
    browserListeners.hashchange?.({});
  }
};
const fakeWindow = {
  location,
  history: fakeHistory,
  addEventListener(type, listener) {
    browserListeners[type] = listener;
  }
};
const fakeDocument = {
  activeElement: { id: "test-control" },
  addEventListener() {}
};
const historyContext = createContext({
  window: fakeWindow,
  document: fakeDocument,
  historyEntries,
  location,
  browserListeners,
  get historyIndex() { return historyIndex; },
  CategoryRegistry: CategoryRegistryFixture,
  ContentCatalog: ContentCatalogFixture,
  URLSearchParams
});
runInContext(routeResolverSource, historyContext, { filename: "js/route-resolver.js history test" });
runInContext(routerSource, historyContext, { filename: "js/router.js history test" });
const historyChecks = runInContext("(() => {" +
  "const renders = [];" +
  "const savedById = new Map();" +
  "const lastVisit = new Map();" +
  "let sectionCalls = 0;" +
  "let sameRouteCalls = 0;" +
  "function capture(persist) {" +
    "const entry = Router.getCurrentEntry();" +
    "if (!entry) return;" +
    "const saved = { ...entry, x: 36, y: 144, focusId: 'test-control' };" +
    "savedById.set(entry.id, saved);" +
    "lastVisit.set(entry.route, saved);" +
    "if (persist) Router.updateCurrentEntry({ x: saved.x, y: saved.y, focusId: saved.focusId });" +
  "}" +
  "Router.start({" +
    "render(info, saved, initial) { renders.push({ route: info.route, savedY: saved?.y ?? null, initial }); }," +
    "remember() { capture(true); }," +
    "rememberPrevious() { capture(false); }," +
    "getSaved(route) { return lastVisit.get(route); }," +
    "getSavedById(id) { return savedById.get(id); }," +
    "onSection(id) { sectionCalls += 1; return id === 'chapter'; }," +
    "onSameRoute() { sameRouteCalls += 1; }" +
  "});" +
  "Router.navigate('#about');" +
  "Router.navigate('#ability');" +
  "const entriesBeforeSection = historyEntries.length;" +
  "Router.navigate('#ability?section=chapter');" +
  "const entriesAfterSection = historyEntries.length;" +
  "Router.navigate('#ability');" +
  "const entriesAfterRoot = historyEntries.length;" +
  "Router.navigate('#about', true);" +
  "const routeAfterBack = Router.getCurrentEntry().route;" +
  "const parentRender = renders[renders.length - 1];" +
  "location.hash = '#unknown';" +
  "browserListeners.hashchange({});" +
  "return {" +
    "sectionDoesNotPush: entriesBeforeSection === entriesAfterSection," +
    "sameRouteDoesNotPush: entriesAfterRoot === entriesBeforeSection," +
    "backReturnsToParent: routeAfterBack === '#about' && historyIndex === 1," +
    "backRestoresSavedPosition: parentRender.route === '#about' && parentRender.savedY === 144," +
    "externalInvalidHashFallsBack: Router.getCurrentEntry().route === '#home' && location.hash === '#home'," +
    "historyLengthStable: historyEntries.length === 3," +
    "sectionCalls," +
    "sameRouteCalls" +
  "};" +
"})()", historyContext);
check(
  "Section and same-route navigation replace rather than add history entries",
  historyChecks.sectionDoesNotPush && historyChecks.sameRouteDoesNotPush &&
    historyChecks.sectionCalls === 1 && historyChecks.sameRouteCalls === 1
);
check(
  "Up navigation returns through browser history and restores the parent entry",
  historyChecks.backReturnsToParent && historyChecks.backRestoresSavedPosition
);
check(
  "External invalid hashes are normalized through the Router",
  historyChecks.externalInvalidHashFallsBack && historyChecks.historyLengthStable
);


const activateViewSource = domSource.match(/function activateView\(id\)\s*\{[\s\S]*?\n\}/)?.[0] || "";
check(
  "Route rendering does not mutate browser history",
  !/\bhistory\./.test(navigationSource) && !/\bsetHash\s*\(/.test(navigationSource)
);
check(
  "Page activation updates only the outgoing and incoming views",
  activateViewSource.includes('currentView?.classList.remove("active")') &&
    activateViewSource.includes('nextView.classList.add("active")') &&
    !activateViewSource.includes("views.forEach")
);
check(
  "Page activation avoids duplicate language scans and scroll resets",
  !activateViewSource.includes("queueMicrotask") &&
    !activateViewSource.includes("applyLanguageTags") &&
    !activateViewSource.includes("window.scrollTo")
);


const accessibilityCss = readText("css/site.css") + readText("css/experience.css");
check(
  "Keyboard focus has a visible indicator",
  /:focus-visible\s*\{/.test(accessibilityCss) &&
    /outline:\s*2px\s+solid\s+var\(--rose\)\s*!important/.test(accessibilityCss)
);
check(
  "Reduced-motion preferences are respected",
  /prefers-reduced-motion\s*:\s*reduce/.test(accessibilityCss)
);
check(
  "Portfolio section navigation has a semantic landmark",
  /<nav class="portal-grid" aria-label="Portfolio sections">/.test(templateMarkup)
);

check(
  "Navigation uses data attributes instead of inline click handlers",
  !/\bonclick\s*=/.test(allMarkup) &&
    jsFiles.every((path) => !/\.onclick\s*=|getAttribute\(\s*["']onclick["']\s*\)/.test(readText(path))),
  "Remove inline handlers and direct onclick assignments"
);

const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g)]
  .map((match) => match[1].split(/[?#]/, 1)[0]);
const loadedDataFiles = scriptSources.filter((path) => path.startsWith("data/"));
const loadedPageFiles = scriptSources.filter((path) => path.startsWith("js/pages/"));
const actualPageFiles = walkFiles("js/pages").filter((path) => path.endsWith(".js")).sort();

const pageRegistrySource = readText("js/page-registry.js");
const pageRegistryContext = createContext({});
runInContext(pageRegistrySource, pageRegistryContext, { filename: "js/page-registry.js" });
for (const path of actualPageFiles) {
  runInContext(readText(path), pageRegistryContext, { filename: path + " registration test" });
}
const registeredPageTypes = runInContext("PageRegistry.list()", pageRegistryContext);
const pageTemplateRoutes = runInContext("PageRegistry.listTemplateRoutes()", pageRegistryContext);
const expectedPageTypes = [
  "ability",
  "about",
  "category",
  "cognition-detail",
  "cognition-index",
  "discipline-detail",
  "discipline-index",
  "fiction-detail",
  "fiction-index",
  "home",
  "project-detail",
  "survival-category",
  "survival-detail",
  "survival-index"
];
check(
  "Feature page modules register every supported route type exactly once",
  JSON.stringify(registeredPageTypes) === JSON.stringify(expectedPageTypes),
  "Registered route types: " + registeredPageTypes.join(", ")
);
check(
  "Feature page modules register the template files they own",
  pageTemplateRoutes.length === expectedPageTypes.length &&
    expectedPageTypes.every((type) => pageTemplateRoutes.some((entry) => entry.routeType === type)) &&
    pageTemplateRoutes.every((entry) => templateFiles.includes(entry.path)) &&
    new Set(pageTemplateRoutes.map((entry) => entry.path)).size === pageTemplateRoutes.length,
  "Every registered page type must own exactly one existing feature template"
);
check(
  "Page template loader validates and mounts isolated view fragments",
  templateLoaderSource.includes('document.getElementById("page-root")') &&
    templateLoaderSource.includes("new DOMParser()") &&
    templateLoaderSource.includes('classList.contains("view")') &&
    templateLoaderSource.includes("document.importNode(view, true)") &&
    templateLoaderSource.includes("Duplicate HTML id")
);


const registryBehavior = runInContext(`(() => {
  let received = null;
  PageRegistry.register("__registry-probe__", (route) => { received = route; });
  const route = { type: "__registry-probe__", entrySlug: "sample" };
  const handled = PageRegistry.render(route);
  let duplicateRejected = false;
  try {
    PageRegistry.register("__registry-probe__", () => {});
  } catch {
    duplicateRejected = true;
  }
  return {
    dispatchesOriginalRoute: handled && received === route,
    rejectsDuplicateRegistration: duplicateRejected,
    returnsFalseForUnknownRoute: PageRegistry.render({ type: "__unknown__" }) === false
  };
})()`, pageRegistryContext);
check(
  "Page Registry dispatches routes, rejects duplicate registration, and reports missing types",
  registryBehavior.dispatchesOriginalRoute &&
    registryBehavior.rejectsDuplicateRegistration &&
    registryBehavior.returnsFalseForUnknownRoute
);

const navigationDispatchContext = createContext({
  PageRegistry: {
    calls: [],
    render(route) {
      this.calls.push(route);
      return route.type === "known" || route.type === "home";
    }
  },
  console: { error() {} }
});
runInContext(navigationSource, navigationDispatchContext, { filename: "js/navigation.js dispatch test" });
const navigationDispatch = runInContext(`(() => {
  const known = { type: "known", entrySlug: "kept" };
  renderRoutePage(known);
  renderRoutePage({ type: "missing" });
  return {
    forwardsRoute: PageRegistry.calls[0] === known,
    fallsBackToHome: PageRegistry.calls.length === 3 &&
      PageRegistry.calls[1].type === "missing" &&
      PageRegistry.calls[2].type === "home"
  };
})()`, navigationDispatchContext);
check(
  "Navigation controller delegates to Page Registry and falls back to Home",
  navigationDispatch.forwardsRoute && navigationDispatch.fallsBackToHome
);

check(
  "Every page renderer is loaded exactly once",
  loadedPageFiles.length === actualPageFiles.length &&
    new Set(loadedPageFiles).size === loadedPageFiles.length &&
    [...loadedPageFiles].sort().join("|") === actualPageFiles.join("|"),
  "Loaded: " + loadedPageFiles.join(", ")
);
check(
  "Page Registry loads before feature page modules and the page controller",
  scriptSources.indexOf("js/page-registry.js") >= 0 &&
    loadedPageFiles.length > 0 &&
    scriptSources.indexOf("js/page-registry.js") < Math.min(...loadedPageFiles.map((path) => scriptSources.indexOf(path))) &&
    Math.max(...loadedPageFiles.map((path) => scriptSources.indexOf(path))) < scriptSources.indexOf("js/navigation.js")
);
const actualDataFiles = walkFiles("data").filter((path) => path.endsWith(".js")).sort();

check(
  "Every data file is loaded exactly once",
  loadedDataFiles.length === actualDataFiles.length &&
    new Set(loadedDataFiles).size === loadedDataFiles.length &&
    [...loadedDataFiles].sort().join("|") === actualDataFiles.join("|"),
  "Loaded: " + loadedDataFiles.join(", ")
);
check("The data registry loads before category data", loadedDataFiles[0] === "data/registry.js");
check(
  "Template loader and bootstrap are ordered after page registration",
  scriptSources.indexOf("js/page-template-loader.js") > scriptSources.indexOf("js/pages/project.js") &&
    scriptSources.indexOf("js/experience.js") > scriptSources.indexOf("js/navigation.js") &&
    scriptSources.indexOf("js/bootstrap.js") > scriptSources.indexOf("js/experience.js") &&
    bootstrapSource.includes("PageTemplateLoader.mount(PageRegistry.listTemplates())") &&
    bootstrapSource.includes("Experience.start()")
);
check(
  "Route Resolver loads after all category data and before Router",
  Math.max(...loadedDataFiles.map((path) => scriptSources.indexOf(path))) < scriptSources.indexOf("js/route-resolver.js") &&
    scriptSources.indexOf("js/route-resolver.js") < scriptSources.indexOf("js/router.js")
);

const localResources = [...allMarkup.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|\/\/|#|mailto:|tel:|data:|javascript:)/i.test(value))
  .map((value) => decodeURIComponent(value.split(/[?#]/, 1)[0]))
  .filter(Boolean);
const missingResources = localResources.filter((path) => !existsSync(resolve(root, path.replace(/^\/+/, ""))));
check("All local HTML resources exist", missingResources.length === 0, missingResources.join(", "));

const ids = [...allMarkup.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const idSet = new Set(ids);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
check("HTML IDs are unique", duplicateIds.length === 0, [...new Set(duplicateIds)].join(", "));

const generatedIds = new Set();
const domReferences = new Set();
for (const path of jsFiles) {
  const source = readText(path);
  for (const match of source.matchAll(/(?:byId|getElementById)\(\s*(['"])([^'"]+)\1\s*\)/g)) {
    domReferences.add(match[2]);
  }
  for (const match of source.matchAll(/\.id\s*=\s*(['"])([^'"]+)\1/g)) {
    generatedIds.add(match[2]);
  }
  for (const match of source.matchAll(/setAttribute\(\s*["']id["']\s*,\s*["']([^"']+)["']/g)) {
    generatedIds.add(match[1]);
  }
}
const missingDomReferences = [...domReferences].filter((id) => !idSet.has(id) && !generatedIds.has(id));
check(
  "Literal JavaScript DOM references resolve",
  missingDomReferences.length === 0,
  missingDomReferences.sort().join(", ")
);

const imageReferences = new Set();
for (const path of [...jsFiles, "index.html", ...templateFiles, "css/site.css", "css/experience.css"]) {
  const source = readText(path);
  for (const match of source.matchAll(/\bimages\/[A-Za-z0-9._/-]+/g)) {
    imageReferences.add(match[0]);
  }
}
const missingImages = [...imageReferences].filter((path) => !existsSync(resolve(root, path)));
check("Referenced local images exist", missingImages.length === 0, missingImages.join(", "));

let dataContext;
let dataLoadError = "";
try {
  dataContext = createContext({ URLSearchParams });
  for (const path of loadedDataFiles) {
    runInContext(readText(path), dataContext, { filename: path });
  }
} catch (error) {
  dataLoadError = error.message;
}
check("Category data scripts register through the shared catalog", !dataLoadError, dataLoadError);

if (!dataLoadError && dataContext) {
  const data = runInContext(
    "(() => {" +
      "const categories = CategoryRegistry.list();" +
      "const fiction = ContentCatalog.listEntries('fiction');" +
      "const cognition = ContentCatalog.listEntries('cognition');" +
      "const discipline = ContentCatalog.listEntries('discipline');" +
      "const survivalSection = ContentCatalog.getSection('survival-skills', 'situation-assessment');" +
      "const survivalEntries = ContentCatalog.listSectionEntries('survival-skills', 'situation-assessment');" +
      "const games = ContentCatalog.listEntries('games');" +
      "const software = ContentCatalog.listEntries('software');" +
      "return {" +
        "categories: categories.map((category) => category.slug)," +
        "categoryTitles: categories.map((category) => category.title)," +
        "categorySlugsUnique: new Set(categories.map((category) => category.slug)).size === categories.length," +
        "allCategoriesHaveRouteContracts: categories.every((category) => category.routes && category.routes.index)," +
        "legacyCategoryAlias: CategoryRegistry.get('Survival Skills')?.slug," +
        "fiction, cognition, discipline, survivalSection, survivalEntries, games, software," +
        "fictionMetaHasNoDuplicateWorks: !Object.prototype.hasOwnProperty.call(ContentCatalog.getMeta('fiction'), 'works')," +
        "fictionRegistered: ContentCatalog.isRegistered('fiction')," +
        "cognitionRegistered: ContentCatalog.isRegistered('cognition')," +
        "disciplineRegistered: ContentCatalog.isRegistered('discipline')," +
        "survivalRegistered: ContentCatalog.isRegistered('survival-skills')," +
        "gamesRegistered: ContentCatalog.isRegistered('games')," +
        "softwareRegistered: ContentCatalog.isRegistered('software')," +
        "survivalReferences: survivalSection?.data?.references?.map((reference) => reference.url) || []," +
        "disciplineDetail: discipline[0]?.detail," +
        "noLegacyProjectsContainer: typeof projects === 'undefined'" +
      "};" +
    "})()",
    dataContext
  );

  const expectedCategories = [
    "fiction", "survival-skills", "discipline", "cognition", "civilizational-mastery",
    "achievements", "games", "software", "music", "art"
  ];
  check(
    "All ten categories are centrally registered with unique stable slugs",
    data.categories.join("|") === expectedCategories.join("|") && data.categorySlugsUnique
  );
  check("Category registry retains legacy display-name aliases", data.legacyCategoryAlias === "survival-skills");
  check("Every category declares a route contract", data.allCategoriesHaveRouteContracts);
  check(
    "Each content-bearing category registers exactly one catalog source",
    data.fictionRegistered && data.cognitionRegistered && data.disciplineRegistered &&
      data.survivalRegistered && data.gamesRegistered && data.softwareRegistered
  );
  check(
    "Fiction list and detail data share one source",
    data.fiction.length === 3 &&
      data.fiction.every((work) => typeof work.slug === "string" && work.title) &&
      Boolean(data.fiction[0].detail) &&
      data.fictionMetaHasNoDuplicateWorks
  );
  check(
    "Cognition topics are catalogued in their declared order",
    data.cognition.length === 6 &&
      data.cognition[0].slug === "personality-destiny" &&
      data.cognition.every((theme) => theme.title)
  );
  check(
    "Every Discipline period owns its matching detail record",
    data.discipline.length === 1 &&
      data.discipline[0].slug === "2022-08-2022-11" &&
      data.disciplineDetail?.routine?.length > 0 &&
      data.disciplineDetail?.transformations?.length > 0
  );
  check(
    "Survival Skills keeps its nested section and all six topic entries",
    data.survivalSection?.slug === "situation-assessment" &&
      data.survivalEntries.length === 6 &&
      data.survivalEntries.some((entry) => entry.slug === "priority")
  );
  check(
    "Survival reference links remain HTTPS",
    data.survivalReferences.length > 0 &&
      data.survivalReferences.every((url) => typeof url === "string" && url.startsWith("https://"))
  );
  check(
    "Games and Software expose stable project slugs and valid source links",
    data.games.length === 1 && data.games[0].slug === "civilization-rebuilt" &&
      data.software.length === 1 && data.software[0].slug === "ledgertrail" &&
      [...data.games, ...data.software].every((project) =>
        project.name && project.status && typeof project.github === "string" && project.github.startsWith("https://")
      )
  );
  check("The ambiguous projects category container has been removed", data.noLegacyProjectsContainer);

  runInContext(routeResolverSource, dataContext, { filename: "js/route-resolver.js with registered data" });
  const realDataRoutes = runInContext(
    "(() => {" +
      "const fiction = RouteResolver.resolve('#ability/Fiction/unreachable-sincerity');" +
      "const cognition = RouteResolver.resolve('#ability/cognition/personality-destiny');" +
      "const discipline = RouteResolver.resolve('#ability/discipline/2022-08-2022-11');" +
      "const survival = RouteResolver.resolve('#ability/Survival%20Skills/situation-assessment/threats');" +
      "const gameLegacy = RouteResolver.resolve('#ability/Games/0');" +
      "const gameStable = RouteResolver.resolve('#ability/games/civilization-rebuilt');" +
      "const software = RouteResolver.resolve('#ability/software/ledgertrail');" +
      "const softwareLegacy = RouteResolver.resolve('#ability/Software/0');" +
      "const empty = RouteResolver.resolve('#ability/art');" +
      "return {" +
        "allValid: fiction.type === 'fiction-detail' && cognition.type === 'cognition-detail' &&" +
          "discipline.type === 'discipline-detail' && survival.type === 'survival-detail' &&" +
          "gameLegacy.route === '#ability/games/civilization-rebuilt' && gameStable.type === 'project-detail' &&" +
          "software.type === 'project-detail' && softwareLegacy.route === '#ability/software/ledgertrail' && empty.type === 'category'," +
        "allCanonical: [fiction, cognition, discipline, survival, gameLegacy, software].every((route) => route.route.startsWith('#ability/'))" +
      "};" +
    "})()",
    dataContext
  );
  check("Real category data resolves through the generic Route Resolver", realDataRoutes.allValid && realDataRoutes.allCanonical);

  // Execute the real Cognition page renderers against a minimal DOM double.
  // This catches runtime failures that syntax-only checks cannot detect.
  const cognitionElements = new Map();
  function createCognitionTestElement(tagName) {
    return {
      tagName,
      className: "",
      type: "",
      dataset: {},
      children: [],
      attributes: Object.create(null),
      textContent: "",
      append(...nodes) {
        this.children.push(...nodes);
      },
      appendChild(node) {
        this.children.push(node);
        return node;
      },
      replaceChildren(...nodes) {
        this.children = [...nodes];
      },
      setAttribute(name, value) {
        this.attributes[name] = String(value);
      }
    };
  }

  [
    "cognitionPageEyebrow",
    "cognitionPageTitle",
    "cognitionIntroEn",
    "cognitionIntroZh",
    "cognitionIndexTitle",
    "cognitionThemeGrid",
    "cognitionIndexSummary",
    "cognitionDetailTitle",
    "cognitionDetailSubtitle",
    "cognitionDetailEyebrow",
    "cognitionDetailMeta",
    "cognitionDetailContent"
  ].forEach((id) => cognitionElements.set(id, createCognitionTestElement("div")));

  dataContext.document = {
    getElementById(id) {
      return cognitionElements.get(id) || null;
    },
    createElement(tagName) {
      return createCognitionTestElement(tagName);
    },
    createTextNode(value) {
      return { nodeType: 3, nodeValue: String(value) };
    }
  };
  runInContext(readText("js/page-registry.js"), dataContext, { filename: "js/page-registry.js Cognition render test" });
  runInContext(domSource, dataContext, { filename: "js/dom.js Cognition render test" });
  runInContext(readText("js/pages/cognition.js"), dataContext, {
    filename: "js/pages/cognition.js render test"
  });

  const expectedCognitionEntries = runInContext(
    "ContentCatalog.listEntries('cognition').map((theme) => ({ slug: theme.slug, title: theme.title }))",
    dataContext
  );
  let cognitionIndexError = null;
  try {
    runInContext("renderCognitionIndex()", dataContext);
  } catch (error) {
    cognitionIndexError = error;
  }

  const renderedCognitionCards = cognitionElements.get("cognitionThemeGrid").children;
  const cognitionIndexValid = !cognitionIndexError &&
    renderedCognitionCards.length === expectedCognitionEntries.length &&
    renderedCognitionCards.every((card, index) =>
      card.className.includes("cognition-theme-card") &&
      card.dataset.slug === expectedCognitionEntries[index].slug
    );
  check(
    "Cognition index renderer creates one card with the correct stable slug per catalog entry",
    cognitionIndexValid,
    cognitionIndexError?.message || "Rendered cards do not match the registered Cognition entries"
  );

  const cognitionDetailErrors = [];
  expectedCognitionEntries.forEach((entry) => {
    try {
      runInContext(
        "renderCognitionTheme(ContentCatalog.getEntry('cognition', " + JSON.stringify(entry.slug) + "))",
        dataContext
      );
      const title = cognitionElements.get("cognitionDetailTitle").textContent;
      const content = cognitionElements.get("cognitionDetailContent");
      if (title !== entry.title || content.children.length === 0) {
        cognitionDetailErrors.push(entry.slug + ": missing title or rendered content");
      }
    } catch (error) {
      cognitionDetailErrors.push(entry.slug + ": " + error.message);
    }
  });
  check(
    "All registered Cognition detail renderers execute and produce content",
    cognitionDetailErrors.length === 0,
    cognitionDetailErrors.join("; ")
  );
}

const cosmicEffectScript = readText("js/effects/cosmic-particles.js");
const cosmicEffectStyles = readText("css/effects/cosmic-particles.css");
const portfolioViews = [...templateMarkup.matchAll(/<div id="[^"]+" class="view[^"]*">/g)];
const everyViewHasShell = portfolioViews.every((match, index) => {
  const nextView = portfolioViews[index + 1];
  const end = nextView ? nextView.index : templateMarkup.length;
  return templateMarkup.slice(match.index, end).includes('<div class="shell">');
});

check(
  "One shared particle canvas follows every active portfolio view",
  (templateMarkup.match(/id="cosmicParticles"/g) || []).length === 1 &&
    portfolioViews.length >= 10 &&
    everyViewHasShell &&
    cosmicEffectScript.includes('document.querySelector(".view.active")') &&
    cosmicEffectScript.includes("host.insertBefore(canvas, host.firstChild)") &&
    cosmicEffectStyles.includes(".view > .shell")
);
check(
  "Cursor interaction preserves the original localized orbital particle field",
  cosmicEffectScript.includes("function applyHaloField(") &&
    cosmicEffectScript.includes("const influenceRadius = pointer.overInteractive ? 154 : 142") &&
    cosmicEffectScript.includes("const targetRadius = particle.haloRadius + radialVariation") &&
    cosmicEffectScript.includes("const radialForce = clamp(radialError * 0.0085, -0.48, 0.48)") &&
    cosmicEffectScript.includes("const orbitForce = 0.026 + Math.min(pointerSpeed * 0.003, 0.045)") &&
    cosmicEffectScript.includes("const follow = 0.38 + Math.min(pointer.speed * 0.018, 0.3)")
);
check(
  "Only the cursor halo atmosphere is removed; particle aggregation visuals remain",
  !cosmicEffectScript.includes("drawHaloAtmosphere") &&
    cosmicEffectScript.includes("const ringFocus = 1 - smooth(Math.abs(distance - particle.haloRadius) / 17)") &&
    cosmicEffectScript.includes("particle.orbitDirection")
);
check(
  "Pointer movement retains the original response",
  cosmicEffectScript.includes("pointer.velocityX = clamp(dx / elapsed * 16.67, -18, 18)") &&
    cosmicEffectScript.includes("velocityX * 0.018") &&
    cosmicEffectScript.includes("const maxSpeed = 3.8 + particle.layer * 0.95")
);
check(
  "Click resonance remains available",
  cosmicEffectScript.includes("function addGravityPulse(") &&
    cosmicEffectScript.includes("A click sends an inward-moving gravitational ripple")
);
check(
  "Particles render as single points without horizontal or vertical line artifacts",
  !cosmicEffectScript.includes("context.lineTo(") &&
    !cosmicEffectScript.includes("context.stroke(") &&
    !cosmicEffectScript.includes("context.rect(")
);
check(
  "Particle rendering respects reduced motion, hidden tabs, and pointer transparency",
  cosmicEffectScript.includes('matchMedia("(prefers-reduced-motion: reduce)")') &&
    cosmicEffectScript.includes("document.hidden") &&
    cosmicEffectStyles.includes("pointer-events: none;")
);


check(
  "Particle canvas skips full field resets when its dimensions are unchanged",
  cosmicEffectScript.includes("const sizeChanged =") &&
    cosmicEffectScript.includes("if (!sizeChanged)") &&
    cosmicEffectScript.includes("positionCanvas();\n      syncAnimation();\n      return;") &&
    cosmicEffectScript.includes("resetPointerState()")
);
check(
  "Particle simulation has no added route-transition pause",
  !cosmicEffectScript.includes("pauseForViewTransition") &&
    !cosmicEffectScript.includes("viewTransitioning") &&
    !cosmicEffectScript.includes("viewTransitionPauseMs")
);

check(
  "Settled web fonts do not trigger a second page restoration on every route",
  experienceSource.includes("document.fonts?.status === 'loading'") &&
    experienceSource.includes("document.fonts.ready.then")
);

const cardCursorLightStyles = readText("css/effects/card-cursor-light.css");
const cardCursorLightScript = readText("js/effects/card-cursor-light.js");
check(
  "Added cosmic atmosphere runtime and animated background are not loaded",
  !allMarkup.includes("cosmic-atmosphere") &&
    !allMarkup.includes("cosmic-nebula-drift") &&
    !allMarkup.includes("cosmic-content-arrive")
);
check(
  "Original page switching behavior is retained",
  readText("css/site.css").includes(".view.active{display:block;animation:viewIn .42s") &&
    !allMarkup.includes("cosmic-atmosphere")
);
check(
  "Original card cursor lighting remains as an isolated lightweight effect",
  html.includes("css/effects/card-cursor-light.css?v=20261206-static-2") &&
    bootstrapSource.includes("js/effects/cosmic-particles.js") &&
    bootstrapSource.includes("js/effects/card-cursor-light.js") &&
    cardCursorLightStyles.includes("radial-gradient(") &&
    cardCursorLightScript.includes("requestAnimationFrame(updateCardLight)") &&
    cardCursorLightScript.includes("--cursor-light-x") &&
    cardCursorLightScript.includes("--cursor-light-y")
);
check(
  "Card lighting does not override survival subnode connector pseudo-elements",
  !cardCursorLightStyles.includes(".survival-subnode::before") &&
    !cardCursorLightStyles.includes(".survival-subnode::after") &&
    !cardCursorLightScript.includes(".survival-subnode")
);
check(
  "Card lighting is the only retained pointer-local atmosphere effect",
  !allMarkup.includes("cosmic-atmosphere") &&
    !cardCursorLightStyles.includes("@keyframes") &&
    !cardCursorLightScript.includes("cosmic-parallax")
);

const aboutPage = readText("features/about/index.html");
check(
  "About Me keeps its original panel and excludes Archive Constellation",
  aboutPage.includes('<section class="about-panel">') &&
    aboutPage.includes("<h1>About me</h1>") &&
    !/archive-constellation|constellation-node|Archive Constellation/i.test(aboutPage) &&
    !html.includes("css/archive-constellation.css")
);


if (failures.length) {
  console.error("\n" + failures.length + " quality check(s) failed.");
  process.exitCode = 1;
} else {
  console.log("\nAll quality checks passed.");
}
