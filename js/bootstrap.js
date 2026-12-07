/* Bootstrap the static portfolio after all feature templates are mounted. */
(() => {
  "use strict";

  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = path + "?v=20261207-feature-templates-1";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Unable to load optional effect: " + path));
      document.body.appendChild(script);
    });
  }

  async function start() {
    const status = document.getElementById("app-status");
    try {
      const result = await PageTemplateLoader.mount(PageRegistry.listTemplates());
      Experience.start();
      status?.remove();

      for (const effect of [
        "js/effects/cosmic-particles.js",
        "js/effects/card-cursor-light.js"
      ]) {
        try {
          await loadScript(effect);
        } catch (error) {
          console.warn(error);
        }
      }
      document.documentElement.dataset.pagesMounted = String(result.count);
    } catch (error) {
      console.error("[Portfolio bootstrap]", error);
      if (status) {
        status.setAttribute("role", "alert");
        status.textContent = "The portfolio could not be loaded. Refresh the page or try again later. " + error.message;
      }
    }
  }

  start();
})();
