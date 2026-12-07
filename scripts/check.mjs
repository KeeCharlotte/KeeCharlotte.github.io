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

const navigationSource = readText("js/navigation.js");
const routerSource = readText("js/router.js");
const experienceSource = readText("js/experience.js");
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
const domSource = readText("js/dom.js");

check(
  "Router is the only owner of URL parsing and browser history",
  routerSource.includes("function resolve(") &&
    routerSource.includes("history.pushState") &&
    routerSource.includes("history.back()") &&
    routerSource.includes('addEventListener("popstate"') &&
    routerSource.includes('addEventListener("hashchange"') &&
    !navigationSource.includes("location.hash") &&
    !navigationSource.includes("history.") &&
    !experienceSource.includes("location.hash") &&
    !experienceSource.includes("history.")
);
check(
  "Page Controller renders route descriptors without parsing URLs",
  navigationSource.includes("function renderRoutePage(route)") &&
    !navigationSource.includes("function routeFromHash") &&
    !navigationSource.includes("function currentHash")
);

const routerContext = createContext({
  projects: {
    "Fiction": [],
    "Discipline": [],
    "Cognition": [],
    "Survival Skills": [],
    "Games": [{ name: "Sample Project" }]
  },
  fictionWorks: { "sample-story": { title: "Sample Story" } },
  cognitionThemes: { "first-principles": { title: "First Principles" } },
  survivalAssessmentNodes: { "risk-review": { titleEn: "Risk Review" } },
  URLSearchParams
});
runInContext(routerSource, routerContext, { filename: "js/router.js" });
const routeChecks = runInContext("(() => { const cases = {" +
  "home: Router.resolve('#home')," +
  "about: Router.resolve('#about')," +
  "ability: Router.resolve('#ability')," +
  "fiction: Router.resolve('#ability/Fiction')," +
  "fictionDetail: Router.resolve('#ability/Fiction/sample-story')," +
  "fictionFallback: Router.resolve('#ability/Fiction/missing')," +
  "disciplineDetail: Router.resolve('#ability/Discipline/2022-08-2022-11')," +
  "disciplineFallback: Router.resolve('#ability/Discipline/missing')," +
  "cognitionDetail: Router.resolve('#ability/Cognition/first-principles')," +
  "cognitionFallback: Router.resolve('#ability/Cognition/missing')," +
  "survival: Router.resolve('#ability/Survival%20Skills')," +
  "survivalCategory: Router.resolve('#ability/Survival%20Skills/situation-assessment')," +
  "survivalDetail: Router.resolve('#ability/Survival%20Skills/situation-assessment/risk-review')," +
  "survivalFallback: Router.resolve('#ability/Survival%20Skills/situation-assessment/missing')," +
  "projectDetail: Router.resolve('#ability/Games/0')," +
  "projectFallback: Router.resolve('#ability/Games/99')," +
  "unknownCategory: Router.resolve('#ability/Missing')," +
  "unknownTopLevel: Router.resolve('#unknown')," +
  "section: Router.resolve('#ability/Cognition/first-principles?section=core-idea')," +
  "malformed: Router.resolve('#ability/%E0%A4%A')" +
  "}; return [" +
  "cases.home.type === 'home'," +
  "cases.about.type === 'about'," +
  "cases.ability.type === 'ability'," +
  "cases.fiction.type === 'fiction-index'," +
  "cases.fictionDetail.type === 'fiction-detail'," +
  "cases.fictionFallback.type === 'fiction-index'," +
  "cases.disciplineDetail.type === 'discipline-detail'," +
  "cases.disciplineFallback.type === 'discipline-index'," +
  "cases.cognitionDetail.type === 'cognition-detail'," +
  "cases.cognitionFallback.type === 'cognition-index'," +
  "cases.survival.type === 'survival-index'," +
  "cases.survivalCategory.type === 'survival-category'," +
  "cases.survivalDetail.type === 'survival-detail'," +
  "cases.survivalFallback.type === 'survival-category'," +
  "cases.projectDetail.type === 'project-detail'," +
  "cases.projectFallback.type === 'category'," +
  "cases.unknownCategory.route === '#ability'," +
  "cases.unknownTopLevel.route === '#home'," +
  "cases.section.route === '#ability/Cognition/first-principles' && cases.section.hash === '#ability/Cognition/first-principles?section=core-idea'," +
  "cases.survival.route === '#ability/Survival%20Skills'," +
  "cases.malformed.route === '#home'" +
  "].every(Boolean); })()", routerContext);
check("Router preserves legacy routes and invalid-route fallbacks", routeChecks === true);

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
  projects: {},
  fictionWorks: {},
  cognitionThemes: {},
  survivalAssessmentNodes: {},
  URLSearchParams
});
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
  /<nav class="portal-grid" aria-label="Portfolio sections">/.test(html)
);

check(
  "Navigation uses data attributes instead of inline click handlers",
  !/\bonclick\s*=/.test(html) &&
    jsFiles.every((path) => !/\.onclick\s*=|getAttribute\(\s*["']onclick["']\s*\)/.test(readText(path))),
  "Remove inline handlers and direct onclick assignments"
);

const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g)]
  .map((match) => match[1].split(/[?#]/, 1)[0]);
const loadedDataFiles = scriptSources.filter((path) => path.startsWith("data/"));
const loadedPageFiles = scriptSources.filter((path) => path.startsWith("js/pages/"));
const actualPageFiles = walkFiles("js/pages").filter((path) => path.endsWith(".js")).sort();
check(
  "Every page renderer is loaded exactly once",
  loadedPageFiles.length === actualPageFiles.length &&
    new Set(loadedPageFiles).size === loadedPageFiles.length &&
    [...loadedPageFiles].sort().join("|") === actualPageFiles.join("|"),
  "Loaded: " + loadedPageFiles.join(", ")
);
check(
  "Page renderer modules load before the page controller",
  loadedPageFiles.length > 0 &&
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

const localResources = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|\/\/|#|mailto:|tel:|data:|javascript:)/i.test(value))
  .map((value) => decodeURIComponent(value.split(/[?#]/, 1)[0]))
  .filter(Boolean);
const missingResources = localResources.filter((path) => !existsSync(resolve(root, path.replace(/^\/+/, ""))));
check("All local HTML resources exist", missingResources.length === 0, missingResources.join(", "));

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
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
for (const path of [...jsFiles, "index.html", "css/site.css", "css/experience.css"]) {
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
  dataContext = createContext({});
  for (const path of loadedDataFiles) {
    runInContext(readText(path), dataContext, { filename: path });
  }
} catch (error) {
  dataLoadError = error.message;
}
check("Category data scripts execute in page order", !dataLoadError, dataLoadError);

if (!dataLoadError && dataContext) {
  const data = runInContext(
    "(() => ({ " +
      "categories: Object.keys(projects), " +
      "categoryValuesAreArrays: Object.values(projects).every(Array.isArray), " +
      "fictionPageSlugs: fictionPageData.works.map((work) => work.slug), " +
      "fictionKeys: Object.keys(fictionWorks), " +
      "cognitionOrder: [...cognitionThemeOrder], " +
      "cognitionKeys: Object.keys(cognitionThemes), " +
      "survivalPriority: survivalPageData.category.priorityNodeSlug, " +
      "survivalNodeKeys: Object.keys(survivalAssessmentNodes), " +
      "survivalReferences: survivalPageData.category.references.map((reference) => reference.url), " +
      "disciplinePeriods: disciplinePageData.periods, " +
      "disciplineRoutine: disciplinePageData.detail.routine, " +
      "disciplineTransformations: disciplinePageData.detail.transformations, " +
      "projects: Object.values(projects).flat().map((project) => ({ name: project.name, status: project.status, github: project.github })) " +
    "}))()",
    dataContext
  );

  const expectedCategories = [
    "Achievements", "Art", "Civilizational Mastery", "Cognition", "Discipline",
    "Fiction", "Games", "Music", "Software", "Survival Skills",
  ];
  check(
    "All ten portfolio categories are registered",
    data.categories.sort().join("|") === expectedCategories.join("|")
  );
  check("Every category has an array data source", data.categoryValuesAreArrays);
  check(
    "Fiction index entries map to detail records",
    data.fictionPageSlugs.length > 0 &&
      new Set(data.fictionPageSlugs).size === data.fictionPageSlugs.length &&
      data.fictionPageSlugs.slice().sort().join("|") === data.fictionKeys.slice().sort().join("|")
  );
  check(
    "Cognition index entries map to theme records",
    data.cognitionOrder.length > 0 &&
      new Set(data.cognitionOrder).size === data.cognitionOrder.length &&
      data.cognitionOrder.slice().sort().join("|") === data.cognitionKeys.slice().sort().join("|")
  );
  check(
    "Survival priority node exists",
    Boolean(data.survivalPriority) && data.survivalNodeKeys.includes(data.survivalPriority)
  );
  check(
    "Survival reference links are HTTPS",
    data.survivalReferences.length > 0 &&
      data.survivalReferences.every((url) => typeof url === "string" && url.startsWith("https://"))
  );
  check(
    "Discipline periods have matching detail data",
    data.disciplinePeriods.length > 0 &&
      data.disciplinePeriods.every((period) => typeof period.slug === "string" && period.slug.length > 0) &&
      data.disciplineRoutine.length > 0 &&
      data.disciplineTransformations.length > 0
  );
  check(
    "Project records have basic identifying fields and source links",
    data.projects.length > 0 &&
      data.projects.every((project) =>
        typeof project.name === "string" && project.name.length > 0 &&
        typeof project.status === "string" && project.status.length > 0 &&
        typeof project.github === "string" && project.github.startsWith("https://")
      )
  );
}


const cosmicEffectScript = readText("js/effects/cosmic-particles.js");
const cosmicEffectStyles = readText("css/effects/cosmic-particles.css");
const portfolioViews = [...html.matchAll(/<div id="[^"]+" class="view[^"]*">/g)];
const everyViewHasShell = portfolioViews.every((match, index) => {
  const nextView = portfolioViews[index + 1];
  const end = nextView ? nextView.index : html.length;
  return html.slice(match.index, end).includes('<div class="shell">');
});

check(
  "One shared particle canvas follows every active portfolio view",
  (html.match(/id="cosmicParticles"/g) || []).length === 1 &&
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
  !html.includes("cosmic-atmosphere") &&
    !html.includes("cosmic-nebula-drift") &&
    !html.includes("cosmic-content-arrive")
);
check(
  "Original page switching behavior is retained",
  readText("css/site.css").includes(".view.active{display:block;animation:viewIn .42s") &&
    !html.includes("cosmic-atmosphere")
);
check(
  "Original card cursor lighting remains as an isolated lightweight effect",
  html.includes("css/effects/card-cursor-light.css?v=20261206-static-2") &&
    html.includes("js/effects/card-cursor-light.js?v=20261206-static-2") &&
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
  !html.includes("cosmic-atmosphere") &&
    !cardCursorLightStyles.includes("@keyframes") &&
    !cardCursorLightScript.includes("cosmic-parallax")
);

const aboutPage = html.match(/<div id="aboutPage"[\s\S]*?(?=<div id="fictionPage")/)?.[0] || "";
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
