/* Application entry point: feature composition is driven by features/manifest.json. */
import { PageRegistry } from "./page-registry.js";
import { PageTemplateLoader } from "./page-template-loader.js";
import { Experience } from "./experience.js";
import { initCosmicParticles } from "./effects/cosmic-particles-enhanced.js";
import { initCardCursorLight } from "./effects/card-cursor-light.js";
import { createVisualEffectsManager } from "./effects/visual-effects-manager.js";
import { initCardTilt } from "./effects/card-tilt.js";
import { initScrollProgress } from "./effects/scroll-progress.js";
import { initTextRise } from "./effects/text-rise.js";
import { initPointerAura } from "./effects/pointer-aura.js";
import { initScrollReveal } from "./effects/scroll-reveal.js";
import { initSiteIntro } from "./effects/site-intro.js";
import {
  finishSiteLoader,
  failSiteLoader,
  setSiteLoaderProgress,
  startSiteLoader,
} from "./effects/site-loader.js";
import { initPlanetDive } from "./effects/planet-dive.js";
import { initPlanetGlobe } from "./effects/planet-globe.js";
import { initPlanetCamera } from "./effects/planet-camera.js";

const FEATURE_MANIFEST_URL = new URL("../features/manifest.json", import.meta.url);
const FEATURE_STYLE_VERSION = "20261217-toc-panel-v7";

// onProgress gets a fraction between 0 and 1 of the feature files that have arrived.
async function loadFeatures(onProgress = () => {}) {
  const response = await fetch(FEATURE_MANIFEST_URL, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error("Unable to load feature manifest (HTTP " + response.status + ")");
  }

  const manifest = await response.json();
  if (!Array.isArray(manifest.features) || manifest.features.length === 0) {
    throw new Error("Feature manifest must contain at least one feature");
  }

  const styleAnchor = document.querySelector('link[href^="css/experience/"]');
  if (!styleAnchor) {
    throw new Error("Missing the experience stylesheet insertion point");
  }

  const featureIds = new Set();
  const stylesheetLoads = [];
  const moduleLoads = [];

  for (const feature of manifest.features) {
    if (
      !feature ||
      typeof feature.id !== "string" ||
      !/^[a-z0-9-]+$/.test(feature.id) ||
      featureIds.has(feature.id) ||
      typeof feature.entry !== "string" ||
      !feature.entry.startsWith("./") ||
      feature.entry.includes("..") ||
      !Array.isArray(feature.styles) ||
      !Array.isArray(feature.routeTypes)
    ) {
      throw new Error("Invalid or duplicate feature manifest entry");
    }
    featureIds.add(feature.id);
    const moduleUrl = new URL(feature.entry, FEATURE_MANIFEST_URL);
    moduleUrl.searchParams.set("v", FEATURE_STYLE_VERSION);
    moduleLoads.push(import(moduleUrl));

    for (const stylesheet of feature.styles) {
      if (
        typeof stylesheet !== "string" ||
        !stylesheet.startsWith("./") ||
        stylesheet.includes("..")
      ) {
        throw new Error("Invalid stylesheet path for feature " + feature.id);
      }

      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.dataset.featureStyle = feature.id;
      const stylesheetUrl = new URL(stylesheet, FEATURE_MANIFEST_URL);
      stylesheetUrl.searchParams.set("v", FEATURE_STYLE_VERSION);
      link.href = stylesheetUrl.href;

      stylesheetLoads.push(
        new Promise((resolve, reject) => {
          link.addEventListener("load", resolve, { once: true });
          link.addEventListener(
            "error",
            () => reject(new Error("Unable to load stylesheet: " + stylesheet)),
            { once: true },
          );
        }),
      );
      styleAnchor.before(link);
    }
  }

  const loads = [...moduleLoads, ...stylesheetLoads];
  let settled = 0;
  onProgress(0);
  loads.forEach((load) =>
    load.then(
      () => onProgress(++settled / loads.length),
      () => {},
    ),
  );
  await Promise.all(loads);
}

async function startApplication() {
  const status = document.getElementById("app-status");
  startSiteLoader();
  try {
    // The constellation shows real steps: the page shell, the feature files, then the page templates.
    setSiteLoaderProgress(0.08);
    await loadFeatures((share) => setSiteLoaderProgress(0.15 + share * 0.45));

    const mounted = await PageTemplateLoader.mount(PageRegistry.listTemplates(), {
      onLoaded: (share) => setSiteLoaderProgress(0.6 + share * 0.35),
    });
    setSiteLoaderProgress(0.95);
    Experience.start();
    status?.remove();

    // Effects attach only after their target page elements exist.
    const particles = initCosmicParticles();
    const effectsManager = createVisualEffectsManager();
    const planetGlobe = initPlanetGlobe();
    const planetCamera = initPlanetCamera();
    effectsManager.register((state) => {
      particles?.setPerformanceTier(state.tier);
      particles?.setMotionAllowed(state.motionAllowed);
      planetGlobe?.update(state);
      planetCamera?.update(state);
    });
    effectsManager.start();
    // The intro must start in the same task as the first page so the page never flashes first.
    initSiteIntro();
    finishSiteLoader();
    initPlanetDive();
    initCardCursorLight();
    initCardTilt();
    initScrollProgress();
    initTextRise();
    initPointerAura();
    initScrollReveal();
    document.documentElement.dataset.pagesMounted = String(mounted.count);
  } catch (error) {
    console.error("[Portfolio bootstrap]", error);
    failSiteLoader();
    if (status) {
      status.setAttribute("role", "alert");
      status.textContent =
        "The portfolio could not be loaded. Refresh the page or try again later. " + error.message;
    }
  }
}

startApplication();
