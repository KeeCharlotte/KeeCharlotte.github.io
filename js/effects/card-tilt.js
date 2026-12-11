/**
 * Card tilt: home and Ability cards lean gently toward the mouse and ease back on leave.
 * Mouse or pen only, full effects tier only, and never under prefers-reduced-motion.
 * The springy feel comes from the card's own transform transition in CSS.
 */
const CARD_SELECTOR = ".portal-card, .category";

export function initCardTilt() {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const tiltAllowed = () =>
    !reducedMotion.matches &&
    finePointer.matches &&
    (root.dataset.effectsTier || "full") === "full";
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  let target = null;
  let lastPointer = null;
  let frame = 0;

  function release(card) {
    if (!card) return;
    card.style.removeProperty("--tilt-x");
    card.style.removeProperty("--tilt-y");
  }

  function apply() {
    frame = 0;
    if (!target || !lastPointer) return;
    if (!tiltAllowed()) {
      release(target);
      return;
    }
    const box = target.getBoundingClientRect();
    const rx = clamp((lastPointer.x - box.left) / Math.max(1, box.width), 0, 1);
    const ry = clamp((lastPointer.y - box.top) / Math.max(1, box.height), 0, 1);
    const strength = box.width > 520 ? 3.5 : 6;
    // A small resting zone at the centre keeps a centred pointer perfectly flat.
    const lean = (offset) => (Math.abs(offset) < 0.04 ? 0 : offset);
    target.style.setProperty("--tilt-x", (lean(0.5 - ry) * strength).toFixed(1) + "deg");
    target.style.setProperty("--tilt-y", (lean(rx - 0.5) * strength * 1.3).toFixed(1) + "deg");
  }

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      lastPointer = { x: event.clientX, y: event.clientY };
      const card =
        typeof event.target?.closest === "function" ? event.target.closest(CARD_SELECTOR) : null;
      if (card !== target) {
        release(target);
        target = card;
      }
      if (target && !frame) frame = window.requestAnimationFrame(apply);
    },
    { passive: true },
  );

  function reset() {
    release(target);
    target = null;
  }

  root.addEventListener("pointerleave", reset, { passive: true });
  window.addEventListener("blur", reset);
  window.addEventListener("hashchange", reset);
}
