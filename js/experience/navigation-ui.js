import { applyLanguageTags } from "../../shared/dom.js";
import { createElement, routeLink, replaceButtonWithLink } from "./elements.js";

function addEntryArrow(node) {
  if (node.querySelector(":scope > .entry-arrow")) return;
  const mark = createElement("span", "entry-arrow", "→");
  mark.setAttribute("aria-hidden", "true");
  node.append(mark);
}

function prepareRouteLinks(view, info) {
  view.querySelectorAll("button[data-route], button[data-nav='parent']").forEach((button) => {
    let route = button.dataset.route || "";
    let isParentNavigation = false;

    if (button.dataset.nav === "parent") {
      if (!info.parent) return;
      route = info.parent.route;
      button.dataset.route = route;
      button.dataset.up = "true";
      button.textContent = "← " + info.parent.label;
      isParentNavigation = true;
    }

    if (route) replaceButtonWithLink(button, route, isParentNavigation);
  });

  // A shared detail view can be reused by different parent categories.
  // Keep the semantic parent link synchronized with the current route each time the view renders.
  if (info.parent) {
    view.querySelectorAll("[data-nav='parent']").forEach((link) => {
      link.href = info.parent.route;
      link.dataset.route = info.parent.route;
      link.dataset.up = "true";
      link.textContent = "← " + info.parent.label;
    });
  }

  view.querySelectorAll("[data-add-arrow='true']").forEach(addEntryArrow);
}

function renderBreadcrumbs(view, info) {
  view.querySelector(".breadcrumbs")?.remove();
  if (info.trail.length < 3) return;

  const nav = createElement("nav", "breadcrumbs");
  nav.setAttribute("aria-label", "Breadcrumb");
  const list = createElement("ol");

  info.trail.forEach((part, index) => {
    const item = createElement("li");
    if (index === info.trail.length - 1) {
      const label = createElement("span", "", part.label);
      label.setAttribute("aria-current", "page");
      item.append(label);
    } else {
      item.append(routeLink(part.label, part.route, "", true));
    }
    list.append(item);
  });

  nav.append(list);
  view.querySelector(".topbar").after(nav);
}

function stampControls(view) {
  view.querySelectorAll("a, button, summary").forEach((node, index) => {
    if (!node.id) node.id = view.id + "-control-" + index;
  });
}

export function decorateNavigation(view, info) {
  if (!view) throw new Error("Cannot decorate a missing page view");
  prepareRouteLinks(view, info);
  renderBreadcrumbs(view, info);

  const main = view.querySelector("main");
  const title = view.querySelector("h1");
  if (!main || !title) {
    throw new Error("Page view " + view.id + " must contain a main element and an h1");
  }

  main.tabIndex = -1;
  if (!main.id) main.id = view.id + "-main";
  title.tabIndex = -1;
  if (!title.id) title.id = view.id + "-title";
  main.setAttribute("aria-labelledby", title.id);

  if (!view.querySelector(".skip-link")) {
    const skip = routeLink("Skip to content · 跳至內容", info.route, "skip-link");
    skip.dataset.skip = "true";
    view.prepend(skip);
  }

  stampControls(view);
  applyLanguageTags(view);
  return { view, main, title };
}
