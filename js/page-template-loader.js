/* Loads feature-owned HTML views before the router renders the initial route. */
export const PageTemplateLoader = (() => {
  "use strict";

  // onLoaded, if given, gets the share (0 to 1) of templates that have arrived.
  async function mount(templatePaths, { onLoaded } = {}) {
    const host = document.getElementById("page-root");
    if (!host) throw new Error("Missing #page-root application host");
    if (!Array.isArray(templatePaths) || templatePaths.length === 0) {
      throw new Error("No page templates have been registered");
    }

    const paths = [...new Set(templatePaths)];
    let arrived = 0;
    const sources = await Promise.all(
      paths.map(async (path) => {
        if (typeof path !== "string" || !path.startsWith("features/") || path.includes("..")) {
          throw new Error("Invalid page template path: " + path);
        }
        const response = await fetch(path, { cache: "no-cache" });
        if (!response.ok) {
          throw new Error("Unable to load " + path + " (HTTP " + response.status + ")");
        }
        const markup = await response.text();
        arrived += 1;
        onLoaded?.(arrived / paths.length);
        return { path, markup };
      }),
    );

    const fragment = document.createDocumentFragment();
    const knownIds = new Set([...document.querySelectorAll("[id]")].map((element) => element.id));
    const viewIds = new Set();

    sources.forEach(({ path, markup }) => {
      const parsed = new DOMParser().parseFromString(markup, "text/html");
      const roots = [...parsed.body.children];
      if (roots.length !== 1 || !roots[0].classList.contains("view") || !roots[0].id) {
        throw new Error(
          path + ' must contain exactly one root element with class "view" and a stable id',
        );
      }

      const view = roots[0];
      if (view.querySelector("script, iframe, object, embed, base")) {
        throw new Error(path + " contains a forbidden executable or embedded element");
      }
      const elements = [view, ...view.querySelectorAll("*")];
      for (const element of elements) {
        if (element.getAttributeNames().some((name) => /^on/i.test(name))) {
          throw new Error(path + " contains an inline event handler");
        }
        if (element.id) {
          if (knownIds.has(element.id)) throw new Error("Duplicate HTML id: " + element.id);
          knownIds.add(element.id);
        }
      }
      if (viewIds.has(view.id)) throw new Error("Duplicate page view id: " + view.id);
      viewIds.add(view.id);
      fragment.appendChild(document.importNode(view, true));
    });

    host.appendChild(fragment);
    return { count: viewIds.size, paths };
  }

  return Object.freeze({ mount });
})();
