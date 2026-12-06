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
const domSource = readText("js/dom.js");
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
  "Particle simulation yields during page entry and resumes afterward",
  cosmicEffectScript.includes("const viewTransitionPauseMs = 460;") &&
    cosmicEffectScript.includes("function pauseForViewTransition()") &&
    cosmicEffectScript.includes("viewTransitioning = true;") &&
    cosmicEffectScript.includes("viewTransitioning = false;") &&
    cosmicEffectScript.includes("!viewTransitioning &&") &&
    cosmicEffectScript.includes("if (!viewTransitioning) renderStatic();") &&
    cosmicEffectScript.includes("if (nextHost && nextHost !== host) pauseForViewTransition();")
);
check(
  "Particle transition pause remains aligned with the original view animation",
  /\.view\.active\{display:block;animation:viewIn \.42s/.test(readText("css/site.css")) &&
    cosmicEffectScript.includes("viewTransitionPauseMs = 460")
);

const experienceSource = readText("js/experience.js");
check(
  "Settled web fonts do not trigger a second page restoration on every route",
  experienceSource.includes("document.fonts?.status === 'loading'") &&
    experienceSource.includes("document.fonts.ready.then")
);

const cosmicAtmosphereScript = readText("js/effects/cosmic-atmosphere.js");
const cosmicAtmosphereStyles = readText("css/effects/cosmic-atmosphere.css");

check(
  "Cosmic atmosphere assets are loaded by the portfolio",
  html.includes("css/effects/cosmic-atmosphere.css?v=20261206-performance-2") &&
    html.includes("js/effects/cosmic-atmosphere.js?v=20261206-performance-2") &&
    html.includes("js/dom.js?v=20261206-navigation-perf-3") &&
    html.includes("js/experience.js?v=20261206-navigation-perf-3") &&
    html.includes("js/effects/cosmic-particles.js?v=20261206-transition-perf-4")
);
const nebulaDriftStart = cosmicAtmosphereStyles.indexOf("@keyframes cosmic-nebula-drift");
const nebulaDriftEnd = cosmicAtmosphereStyles.indexOf("/* Keep the depth layers", nebulaDriftStart);
const nebulaDriftFrames = nebulaDriftStart >= 0 && nebulaDriftEnd > nebulaDriftStart
  ? cosmicAtmosphereStyles.slice(nebulaDriftStart, nebulaDriftEnd)
  : "";
check(
  "Layered nebula depth and restrained star field are present",
  cosmicAtmosphereStyles.includes(".view::before") &&
    cosmicAtmosphereStyles.includes(".view::after") &&
    cosmicAtmosphereStyles.includes("radial-gradient(ellipse")
);
check(
  "Nebula drift animates transforms instead of repainting gradient positions",
  nebulaDriftFrames.includes("transform:") &&
    !nebulaDriftFrames.includes("background-position:") &&
    cosmicAtmosphereStyles.includes("will-change: transform")
);
check(
  "Pointer parallax is isolated from the particle simulation",
  cosmicAtmosphereScript.includes("--cosmic-parallax-x") &&
    cosmicAtmosphereScript.includes("--cosmic-parallax-y") &&
    cosmicAtmosphereScript.includes("requestAnimationFrame(updateAtmosphere)") &&
    !cosmicAtmosphereScript.includes("cosmicParticles") &&
    !cosmicAtmosphereScript.includes("particle.vx") &&
    !cosmicAtmosphereScript.includes("particle.vy") &&
    !cosmicAtmosphereScript.includes("gravityPulses")
);
check(
  "Existing interactive surfaces receive localized ambient lighting",
  cosmicAtmosphereStyles.includes("--cosmic-card-x") &&
    cosmicAtmosphereStyles.includes("--cosmic-card-y") &&
    cosmicAtmosphereStyles.includes(".portal-card:hover::before") &&
    cosmicAtmosphereScript.includes("surface.style.setProperty(\"--cosmic-card-x\"")
);
check(
  "Page switching keeps its original immediate behavior",
  !cosmicAtmosphereStyles.includes(".view.cosmic-enter") &&
    !cosmicAtmosphereStyles.includes("@keyframes cosmic-content-arrive") &&
    !cosmicAtmosphereScript.includes("function animateView(") &&
    cosmicAtmosphereScript.includes("new MutationObserver") &&
    cosmicAtmosphereScript.includes("resetParallax(nextView)")
);
check(
  "Cosmic atmosphere respects reduced-motion and touch input",
  cosmicAtmosphereStyles.includes("@media (prefers-reduced-motion: reduce)") &&
    cosmicAtmosphereStyles.includes("@media (hover: none), (pointer: coarse)") &&
    cosmicAtmosphereScript.includes('matchMedia("(prefers-reduced-motion: reduce)")') &&
    cosmicAtmosphereScript.includes('matchMedia("(hover: hover) and (pointer: fine)")')
);


const constellationRoutes = [
  "#ability/Fiction",
  "#ability/Survival%20Skills",
  "#ability/Discipline",
  "#ability/Cognition",
  "#ability/Civilizational%20Mastery",
  "#ability/Achievements",
  "#ability/Games",
  "#ability/Software",
  "#ability/Music",
  "#ability/Art"
];
const constellationNodeCount = (html.match(/class="constellation-node"/g) || []).length;
check(
  "Archive constellation contains all ten existing ability destinations",
  constellationNodeCount === constellationRoutes.length &&
    constellationRoutes.every((route) => html.includes('href="' + route + '"')) &&
    html.includes('aria-label="Ability archive constellation"')
);
check(
  "Archive constellation remains responsive and keyboard navigable",
  cosmicAtmosphereStyles.includes(".constellation-map") &&
    cosmicAtmosphereStyles.includes("@media (max-width: 900px)") &&
    cosmicAtmosphereStyles.includes("@media (max-width: 640px)") &&
    cosmicAtmosphereStyles.includes(".constellation-node:focus-visible")
);

if (failures.length) {
  console.error("\n" + failures.length + " quality check(s) failed.");
  process.exitCode = 1;
} else {
  console.log("\nAll quality checks passed.");
}
