/* Route-type registry. Feature page modules register their own renderers. */
export const PageRegistry = (() => {
  "use strict";

  const renderers = new Map();
  const templates = new Map();

  function register(routeType, renderer) {
    const type = String(routeType || "").trim();
    if (!type) throw new TypeError("Page route type must be a non-empty string");
    if (typeof renderer !== "function") {
      throw new TypeError('Page renderer for "' + type + '" must be a function');
    }
    if (renderers.has(type)) {
      throw new Error("Page renderer already registered for route type: " + type);
    }

    renderers.set(type, renderer);
  }

  function registerTemplate(routeType, path) {
    const type = String(routeType || "").trim();
    const templatePath = String(path || "").trim();
    if (!renderers.has(type)) {
      throw new Error("Cannot assign a template to an unregistered route type: " + type);
    }
    if (!templatePath || templatePath.startsWith("/") || templatePath.includes("..")) {
      throw new TypeError("Page template path must be a safe repository-relative path");
    }
    if (templates.has(type)) {
      throw new Error("Page template already registered for route type: " + type);
    }
    templates.set(type, templatePath);
  }

  function listTemplateRoutes() {
    return [...templates.entries()]
      .map(([routeType, path]) => ({ routeType, path }))
      .sort((a, b) => a.routeType.localeCompare(b.routeType));
  }

  function listTemplates() {
    return [...new Set(templates.values())].sort();
  }

  function render(route) {
    const type = typeof route?.type === "string" ? route.type : "";
    const renderer = renderers.get(type);
    if (!renderer) return false;

    renderer(route);
    return true;
  }

  function list() {
    return [...renderers.keys()].sort();
  }

  return Object.freeze({
    register,
    registerTemplate,
    render,
    list,
    listTemplates,
    listTemplateRoutes,
  });
})();
