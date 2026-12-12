/*
 * Text rise.
 *
 * Page content fades in and rises on arrival (pure CSS in
 * css/effects/text-rise.css). This module adds the home title's letter-by-letter
 * rise: each time the home page opens, the title is split into letters that rise
 * in one by one, and once they have landed the title goes back to plain text.
 * Nothing runs on the static effects tier or under prefers-reduced-motion, and no
 * animation loop runs while nothing moves.
 */
export function initTextRise() {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionAllowed = () =>
    !reducedMotion.matches && (root.dataset.effectsTier || "full") !== "static";

  const title = document.querySelector("#portalPage .portal-title");
  const text = title?.textContent.trim() ?? "";
  let glyphs = [];
  let activeId = null;

  function restore() {
    if (!title || !glyphs.length) return;
    glyphs = [];
    title.classList.remove("is-rising");
    title.style.removeProperty("--title-width");
    title.removeAttribute("aria-label");
    title.textContent = text;
  }

  // Each letter paints its own slice of the title's gradient, so the colours
  // stay continuous across the word while the letters move independently.
  function measure() {
    if (!glyphs.length) return;
    title.style.setProperty("--title-width", title.scrollWidth + "px");
    glyphs.forEach((glyph) => glyph.style.setProperty("--glyph-x", glyph.offsetLeft + "px"));
  }

  function rise() {
    restore();
    if (!title || !text || !motionAllowed()) return;
    title.setAttribute("aria-label", text);
    title.textContent = "";
    glyphs = [...text].map((character, index) => {
      const glyph = document.createElement("span");
      glyph.className = "text-rise-glyph";
      glyph.setAttribute("aria-hidden", "true");
      glyph.style.setProperty("--i", String(index));
      glyph.textContent = character;
      title.appendChild(glyph);
      return glyph;
    });
    title.classList.add("is-rising");
    measure();
    glyphs[glyphs.length - 1].addEventListener("animationend", restore, { once: true });
  }

  function onViewChange() {
    const view = document.querySelector(".view.active");
    if (!view || view.id === activeId) return;
    activeId = view.id;
    if (view.id === "portalPage") rise();
    else restore();
  }

  window.addEventListener("resize", measure);
  document.fonts?.ready.then(measure);
  new MutationObserver(onViewChange).observe(
    document.getElementById("page-root") || document.body,
    {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    },
  );
  onViewChange();
}
