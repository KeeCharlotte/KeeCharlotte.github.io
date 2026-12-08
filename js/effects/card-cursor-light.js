export function initCardCursorLight() {
  "use strict";
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!finePointer.matches) return;

  const cardSelector = [
    ".portal-card",
    ".category",
    ".project-card",
    ".fiction-work",
    ".period-item",
    ".cognition-theme-card",
    ".survival-major-node",
    ".survival-reference",
    ".github-button",
  ].join(",");

  let activeSurface = null;
  let pendingPointer = null;
  let animationFrame = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function clearActiveSurface() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    pendingPointer = null;
    activeSurface?.classList.remove("cursor-light-active");
    activeSurface = null;
  }

  function updateCardLight() {
    animationFrame = 0;
    const pointer = pendingPointer;
    pendingPointer = null;
    if (!pointer) return;

    const surface =
      pointer.target && typeof pointer.target.closest === "function"
        ? pointer.target.closest(cardSelector)
        : null;

    if (!surface) {
      clearActiveSurface();
      return;
    }

    if (surface !== activeSurface) {
      activeSurface?.classList.remove("cursor-light-active");
      activeSurface = surface;
      activeSurface.classList.add("cursor-light-active");
    }

    const bounds = surface.getBoundingClientRect();
    const x = clamp((pointer.clientX - bounds.left) / Math.max(1, bounds.width), 0, 1);
    const y = clamp((pointer.clientY - bounds.top) / Math.max(1, bounds.height), 0, 1);
    const lightX = (x * 100).toFixed(1) + "%";
    const lightY = (y * 100).toFixed(1) + "%";

    if (surface.style.getPropertyValue("--cursor-light-x") !== lightX) {
      surface.style.setProperty("--cursor-light-x", lightX);
    }
    if (surface.style.getPropertyValue("--cursor-light-y") !== lightY) {
      surface.style.setProperty("--cursor-light-y", lightY);
    }
  }

  function onPointerMove(event) {
    const target = event.target;
    const surface =
      target && typeof target.closest === "function" ? target.closest(cardSelector) : null;

    if (!surface && !activeSurface) return;

    pendingPointer = {
      clientX: event.clientX,
      clientY: event.clientY,
      target,
    };

    if (!animationFrame) {
      animationFrame = window.requestAnimationFrame(updateCardLight);
    }
  }

  document.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("blur", clearActiveSurface);
  window.addEventListener("hashchange", clearActiveSurface);
  window.addEventListener("pointerleave", clearActiveSurface, { passive: true });
}
