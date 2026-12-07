/* Route-type registry. Feature page modules register their own renderers. */
const PageRegistry = (() => {
  "use strict";

  const renderers = new Map();

  function register(routeType, renderer) {
    const type = String(routeType || "").trim();
    if (!type) throw new TypeError("Page route type must be a non-empty string");
    if (typeof renderer !== "function") {
      throw new TypeError("Page renderer for \"" + type + "\" must be a function");
    }
    if (renderers.has(type)) {
      throw new Error("Page renderer already registered for route type: " + type);
    }

    renderers.set(type, renderer);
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

  return Object.freeze({ register, render, list });
})();
