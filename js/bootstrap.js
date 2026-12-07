/* Application entry point: dependencies are declared by ES module imports. */
import "../features/home/page.js";
import "../features/about/page.js";
import "../features/ability/page.js";
import "../features/projects/page.js";
import "../features/fiction/page.js";
import "../features/cognition/page.js";
import "../features/discipline/page.js";
import "../features/survival-skills/page.js";


import { PageRegistry } from "./page-registry.js";
import { PageTemplateLoader } from "./page-template-loader.js";
import { Experience } from "./experience.js";
import { initCosmicParticles } from "./effects/cosmic-particles.js";
import { initCardCursorLight } from "./effects/card-cursor-light.js";

async function startApplication() {
  const status = document.getElementById("app-status");
  try {
    const mounted = await PageTemplateLoader.mount(PageRegistry.listTemplates());
    Experience.start();
    status?.remove();

    // Effects attach only after their target page elements exist.
    initCosmicParticles();
    initCardCursorLight();
    document.documentElement.dataset.pagesMounted = String(mounted.count);
  } catch (error) {
    console.error("[Portfolio bootstrap]", error);
    if (status) {
      status.setAttribute("role", "alert");
      status.textContent = "The portfolio could not be loaded. Refresh the page or try again later. " + error.message;
    }
  }
}

startApplication();
