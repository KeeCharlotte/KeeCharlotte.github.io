(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const cardSelector = [
    ".portal-card",
    ".category",
    ".project-card",
    ".fiction-work",
    ".period-item",
    ".cognition-theme-card",
    ".survival-major-node",
    ".survival-subnode",
    ".survival-reference",
    ".github-button"
  ].join(",");

  let activeView = document.querySelector(".view.active");

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function resetParallax() {
    const view = document.querySelector(".view.active");
    if (!view) return;
    view.style.setProperty("--cosmic-parallax-x", "0px");
    view.style.setProperty("--cosmic-parallax-y", "0px");
  }

  function updateAtmosphere(event) {
    if (reducedMotion.matches || !finePointer.matches) return;

    const view = document.querySelector(".view.active");
    if (view) {
      const bounds = view.getBoundingClientRect();
      const normalizedX = clamp((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5, -0.5, 0.5);
      const normalizedY = clamp((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5, -0.5, 0.5);
      view.style.setProperty("--cosmic-parallax-x", (normalizedX * 22).toFixed(2) + "px");
      view.style.setProperty("--cosmic-parallax-y", (normalizedY * 18).toFixed(2) + "px");
    }

    const surface = event.target && event.target.closest
      ? event.target.closest(cardSelector)
      : null;

    if (!surface) return;

    const bounds = surface.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / Math.max(1, bounds.width), 0, 1);
    const y = clamp((event.clientY - bounds.top) / Math.max(1, bounds.height), 0, 1);
    surface.style.setProperty("--cosmic-card-x", (x * 100).toFixed(1) + "%");
    surface.style.setProperty("--cosmic-card-y", (y * 100).toFixed(1) + "%");
  }

  function animateView(view) {
    if (!view || reducedMotion.matches) return;
    const shell = view.querySelector(".shell");
    if (!shell) return;
    view.classList.remove("cosmic-enter");
    // Force a style boundary so revisiting a page replays the short arrival sequence.
    void view.offsetWidth;
    view.classList.add("cosmic-enter");
    shell.addEventListener("animationend", (event) => {
      if (event.animationName === "cosmic-content-arrive") {
        view.classList.remove("cosmic-enter");
      }
    }, { once: true });
  }

  const viewObserver = new MutationObserver(() => {
    const nextView = document.querySelector(".view.active");
    if (!nextView || nextView === activeView) return;
    activeView = nextView;
    resetParallax();
    animateView(nextView);
  });

  viewObserver.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"]
  });

  document.addEventListener("pointermove", updateAtmosphere, { passive: true });
  document.addEventListener("pointerleave", resetParallax, { passive: true });
  window.addEventListener("blur", resetParallax);

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) resetParallax();
    });
  }
})();
