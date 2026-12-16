import { RouteResolver } from "./route-resolver.js";

/*
 * Central route resolver and browser-history coordinator.
 * Page rendering stays in navigation.js; reading and scroll UX stays in experience.js.
 */
export const Router = (() => {
  "use strict";

  let currentEntry = null;
  let renderedHash = "";
  let busy = false;
  let lifecycle = {};
  let started = false;

  function resolve(hash = window.location.hash) {
    return RouteResolver.resolve(hash);
  }

  function makeEntry(route, from = null, saved = null) {
    return {
      id:
        globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2),
      route,
      from,
      x: saved?.x || 0,
      y: saved?.y || 0,
      focusId: saved?.focusId || "",
    };
  }

  function writeState(hash = window.location.hash || "#home") {
    window.history.replaceState({ ...window.history.state, portfolio: currentEntry }, "", hash);
  }

  function updateCurrentEntry(snapshot) {
    if (!currentEntry || resolve(window.location.hash || "#home").route !== currentEntry.route)
      return false;
    currentEntry = { ...currentEntry, ...snapshot };
    writeState();
    return true;
  }

  function render(info, saved = null, initial = false) {
    renderedHash = window.location.hash;
    busy = false;
    lifecycle.render?.(info, saved, initial, { ...currentEntry });
  }

  function navigate(hash, up = false, source = null) {
    const info = resolve(hash);
    const current = resolve(window.location.hash || "#home");
    if (busy) return false;

    /* The rendered entry is authoritative for "where we are": hosted
       preview shells can reset or rewrite location.hash, and trusting the
       hash alone turned same-page chapter clicks into full re-renders with
       an instant jump instead of the smooth section travel. */
    const currentRoute = currentEntry?.route || current.route;
    if (info.route === currentRoute && info.section) {
      lifecycle.remember?.(source || document.activeElement);
      if (lifecycle.onSection?.(info.section)) {
        writeState(info.hash);
        renderedHash = info.hash;
      }
      return true;
    }

    if (info.route === currentRoute) {
      writeState(info.route);
      renderedHash = info.route;
      lifecycle.onSameRoute?.();
      return true;
    }

    lifecycle.remember?.(source || document.activeElement);
    if (up && currentEntry?.from?.route === info.route) {
      busy = true;
      window.history.back();
      return true;
    }

    const from = currentEntry ? { id: currentEntry.id, route: currentEntry.route } : null;
    const saved = up ? lifecycle.getSaved?.(info.route) || null : null;
    currentEntry = makeEntry(info.route, from, saved);
    window.history.pushState({ portfolio: currentEntry }, "", info.hash);
    render(info, saved);
    return true;
  }

  function locationChanged() {
    if (
      window.location.hash === renderedHash &&
      window.history.state?.portfolio?.id === currentEntry?.id
    ) {
      busy = false;
      return;
    }

    const info = resolve(window.location.hash || "#home");

    /* Section-only hash change on the page already rendered (anchor
       default navigation, or a hosted shell syncing the hash back into
       the iframe): travel smoothly to the chapter instead of re-rendering
       the page and jumping instantly. */
    if (currentEntry && renderedHash && info.route === currentEntry.route && info.section) {
      busy = false;
      if (lifecycle.onSection?.(info.section)) {
        writeState(info.hash);
        renderedHash = info.hash;
        return;
      }
    }

    lifecycle.rememberPrevious?.();
    const state = window.history.state?.portfolio;
    const saved = state?.route === info.route ? lifecycle.getSavedById?.(state.id) || state : null;
    currentEntry = saved ? { ...saved } : makeEntry(info.route);
    writeState(info.hash);
    render(info, saved);
  }

  function onLinkClick(event) {
    const anchor = event.target.closest("a");
    if (
      !anchor ||
      !anchor.dataset.route ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      anchor.target === "_blank" ||
      anchor.hasAttribute("download")
    )
      return;
    event.preventDefault();
    navigate(anchor.dataset.route, anchor.dataset.up === "true", anchor);
  }

  function start(handlers = {}) {
    if (started) return;
    started = true;
    lifecycle = handlers;
    document.addEventListener("click", onLinkClick);
    window.addEventListener("popstate", locationChanged);
    window.addEventListener("hashchange", locationChanged);
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

    const initial = resolve(window.location.hash || "#home");
    const previous = window.history.state?.portfolio;
    currentEntry = previous?.route === initial.route ? { ...previous } : makeEntry(initial.route);
    writeState(initial.hash);
    render(initial, previous?.route === initial.route ? previous : null, true);
  }

  return {
    resolve,
    start,
    navigate,
    getCurrentEntry: () => (currentEntry ? { ...currentEntry } : null),
    updateCurrentEntry,
  };
})();
