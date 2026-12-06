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
  let pointerFrame = 0;
  let pendingPointer = null;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function resetParallax(view = activeView) {
    if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    pendingPointer = null;

    if (!view) return;
    view.style.setProperty("--cosmic-parallax-x", "0px");
    view.style.setProperty("--cosmic-parallax-y", "0px");
  }

  function updateAtmosphere() {
    pointerFrame = 0;
    const pointer = pendingPointer;
    pendingPointer = null;

    if (!pointer || reducedMotion.matches || !finePointer.matches) return;

    const view = activeView;
    if (view) {
      const bounds = view.getBoundingClientRect();
      const normalizedX = clamp((pointer.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5, -0.5, 0.5);
      const normalizedY = clamp((pointer.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5, -0.5, 0.5);
      const parallaxX = (normalizedX * 22).toFixed(2) + "px";
      const parallaxY = (normalizedY * 18).toFixed(2) + "px";

      if (view.style.getPropertyValue("--cosmic-parallax-x") !== parallaxX) {
        view.style.setProperty("--cosmic-parallax-x", parallaxX);
      }
      if (view.style.getPropertyValue("--cosmic-parallax-y") !== parallaxY) {
        view.style.setProperty("--cosmic-parallax-y", parallaxY);
      }
    }

    const surface = pointer.target && typeof pointer.target.closest === "function"
      ? pointer.target.closest(cardSelector)
      : null;

    if (!surface) return;

    const bounds = surface.getBoundingClientRect();
    const x = clamp((pointer.clientX - bounds.left) / Math.max(1, bounds.width), 0, 1);
    const y = clamp((pointer.clientY - bounds.top) / Math.max(1, bounds.height), 0, 1);
    const cardX = (x * 100).toFixed(1) + "%";
    const cardY = (y * 100).toFixed(1) + "%";

    if (surface.style.getPropertyValue("--cosmic-card-x") !== cardX) {
      surface.style.setProperty("--cosmic-card-x", cardX);
    }
    if (surface.style.getPropertyValue("--cosmic-card-y") !== cardY) {
      surface.style.setProperty("--cosmic-card-y", cardY);
    }
  }

  function scheduleAtmosphereUpdate(event) {
    if (reducedMotion.matches || !finePointer.matches) return;

    pendingPointer = {
      clientX: event.clientX,
      clientY: event.clientY,
      target: event.target
    };

    if (pointerFrame) return;
    pointerFrame = window.requestAnimationFrame(updateAtmosphere);
  }

  const viewObserver = new MutationObserver(() => {
    const nextView = document.querySelector(".view.active");
    if (!nextView || nextView === activeView) return;
    resetParallax(activeView);
    activeView = nextView;
    resetParallax(nextView);
  });

  viewObserver.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"]
  });

  document.addEventListener("pointermove", scheduleAtmosphereUpdate, { passive: true });
  document.addEventListener("pointerleave", () => resetParallax(), { passive: true });
  window.addEventListener("blur", () => resetParallax());

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) resetParallax();
    });
  }
})();
