import { PageRegistry } from "./page-registry.js";

/**
 * Page Controller: dispatches normalized route descriptors to feature-owned renderers.
 * URL parsing and browser-history management stay in RouteResolver and Router.
 */
export function renderRoutePage(route) {
  if (PageRegistry.render(route)) return;

  console.error("[PageRegistry] No renderer registered for route type:", route?.type);
  PageRegistry.render({ type: "home" });
}
