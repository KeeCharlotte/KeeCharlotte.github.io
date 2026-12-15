import { Router } from "../router.js";

/*
 * Planet dive: choosing the home planet (a click, Enter or Space on its button)
 * fades the page's words and grows the planet toward the visitor until it fills
 * the frame, then opens Ability, like a camera flying in to explore it.
 *
 * Only transform and opacity change, through one CSS transition in
 * features/home/styles.css. The static effects tier and reduced motion go to
 * Ability at once. Nothing runs until the planet is chosen.
 */
const TARGET_ROUTE = "#ability";
const DIVE_MS = 700;
const RESET_MS = 900;

export function initPlanetDive() {
  const view = document.getElementById("portalPage");
  const planet = view?.querySelector(".portal-planet");
  const art = view?.querySelector(".portal-celestial-art");
  if (!view || !planet || !art) return null;

  let diveTimer = 0;
  let resetTimer = 0;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  function canAnimate() {
    return (
      !reducedMotion?.matches &&
      document.documentElement.dataset.effectsTier !== "static" &&
      document.visibilityState === "visible"
    );
  }

  function aim() {
    const rect = planet.getBoundingClientRect();
    const frame = view.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    // Fly toward the middle of the visible part of the page frame.
    const targetX = (Math.max(frame.left, 0) + Math.min(frame.right, viewportWidth)) / 2;
    const targetY = (Math.max(frame.top, 0) + Math.min(frame.bottom, viewportHeight)) / 2;
    const dx = targetX - (rect.left + rect.width / 2);
    const dy = targetY - (rect.top + rect.height / 2);
    const scale = Math.min(
      12,
      Math.max(2, (1.2 * Math.hypot(viewportWidth, viewportHeight)) / Math.max(rect.width, 1)),
    );
    art.style.setProperty("--dive-x", Math.round(dx) + "px");
    art.style.setProperty("--dive-y", Math.round(dy) + "px");
    art.style.setProperty("--dive-scale", scale.toFixed(2));
  }

  function reset() {
    window.clearTimeout(resetTimer);
    resetTimer = 0;
    delete view.dataset.planetDive;
    art.style.removeProperty("--dive-x");
    art.style.removeProperty("--dive-y");
    art.style.removeProperty("--dive-scale");
  }

  function arrive() {
    diveTimer = 0;
    Router.navigate(TARGET_ROUTE, false, planet);
    // Let Ability replace the home page before the planet is put back.
    resetTimer = window.setTimeout(reset, RESET_MS);
  }

  function onChoose(event) {
    event.preventDefault();
    if (diveTimer) return;
    // A visitor can come back before the last dive was put away: put it away now.
    if (view.dataset.planetDive) reset();

    if (!canAnimate()) {
      Router.navigate(TARGET_ROUTE, false, planet);
      return;
    }

    aim();
    view.dataset.planetDive = "true";
    diveTimer = window.setTimeout(arrive, DIVE_MS);
  }

  // Coming back home soon after a dive shows the planet in place at once.
  function onRouteChange() {
    if (!diveTimer && view.dataset.planetDive && !window.location.hash.startsWith(TARGET_ROUTE)) {
      reset();
    }
  }

  planet.addEventListener("click", onChoose);
  window.addEventListener("hashchange", onRouteChange);
  window.addEventListener("popstate", onRouteChange);

  return {
    destroy() {
      planet.removeEventListener("click", onChoose);
      window.removeEventListener("hashchange", onRouteChange);
      window.removeEventListener("popstate", onRouteChange);
      window.clearTimeout(diveTimer);
      diveTimer = 0;
      reset();
    },
  };
}
