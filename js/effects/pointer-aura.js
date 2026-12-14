/*
 * Pointer aura.
 *
 * A soft light trails the mouse across every page (drawn by
 * css/effects/pointer-aura.css). Mouse or pen only, full effects tier only, and
 * never under prefers-reduced-motion. The light eases toward the pointer and its
 * animation frame stops as soon as it has caught up, so no loop runs while the
 * pointer rests.
 */
export function initPointerAura() {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const auraAllowed = () =>
    !reducedMotion.matches &&
    finePointer.matches &&
    (root.dataset.effectsTier || "full") === "full";

  const aura = document.createElement("div");
  aura.className = "pointer-aura";
  aura.setAttribute("aria-hidden", "true");
  document.body.appendChild(aura);

  const state = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    tx: window.innerWidth / 2,
    ty: window.innerHeight / 2,
  };
  let frame = 0;

  function step() {
    state.x += (state.tx - state.x) * 0.12;
    state.y += (state.ty - state.y) * 0.12;
    aura.style.transform = `translate3d(${state.x.toFixed(1)}px, ${state.y.toFixed(1)}px, 0)`;
    const settled = Math.abs(state.tx - state.x) < 0.4 && Math.abs(state.ty - state.y) < 0.4;
    frame = settled ? 0 : window.requestAnimationFrame(step);
  }

  function hide() {
    aura.classList.remove("is-live");
  }

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (!auraAllowed()) {
        hide();
        return;
      }
      if (!aura.classList.contains("is-live")) {
        // Start from the pointer itself instead of gliding in from the last spot.
        state.x = event.clientX;
        state.y = event.clientY;
      }
      state.tx = event.clientX;
      state.ty = event.clientY;
      aura.classList.add("is-live");
      if (!frame) frame = window.requestAnimationFrame(step);
    },
    { passive: true },
  );

  root.addEventListener("pointerleave", hide, { passive: true });
  window.addEventListener("blur", hide);
}
