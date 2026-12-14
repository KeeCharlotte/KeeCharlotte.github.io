/*
 * Scroll reveal.
 *
 * On long pages, cards and sections that start below the fold fade and rise
 * into place as they scroll into view (styles in css/effects/scroll-reveal.css).
 * Anything already on screen when a page opens is left alone, items scrolled
 * past from above simply appear, and nothing waits on the static effects tier or
 * under prefers-reduced-motion. An IntersectionObserver does the watching, so
 * no animation loop runs.
 */
const REVEAL_SELECTOR = [
  ".project-card",
  ".project-work",
  ".fiction-work",
  ".period-item",
  ".cognition-theme-card",
  ".survival-major-node",
  ".survival-reference",
  ".archive-section",
].join(",");

export function initScrollReveal() {
  "use strict";

  if (typeof window.IntersectionObserver !== "function") return;

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionAllowed = () =>
    !reducedMotion.matches && (root.dataset.effectsTier || "full") !== "static";

  const observer = new window.IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const above = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !above) return;
        observer.unobserve(entry.target);
        entry.target.classList.remove("reveal-wait");
        if (!above) entry.target.classList.add("reveal-in");
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
  );

  function prepare(view) {
    if (!motionAllowed()) return;
    let index = 0;
    view.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
      element.classList.remove("reveal-in");
      const box = element.getBoundingClientRect();
      if (box.top <= window.innerHeight || box.height === 0) return;
      element.classList.add("reveal-wait");
      element.style.setProperty("--reveal-delay", String((index++ % 4) * 70) + "ms");
      observer.observe(element);
    });
  }

  let activeId = null;

  function onViewChange() {
    const view = document.querySelector(".view.active");
    if (!view || view.id === activeId) return;
    activeId = view.id;
    // Two frames: let the router restore the scroll position before measuring.
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => prepare(view)));
  }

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
