/*
 * Reading progress hairline.
 *
 * Shows how far the reader has scrolled on long subpages, as a line along the
 * bottom edge of the active page's navigation bar (drawn by
 * css/effects/scroll-progress.css). It is hidden on the home page and on pages
 * too short to need it, and only updates on scroll, resize or a page change,
 * so no animation loop runs while nothing moves.
 */
export function initScrollProgress() {
  "use strict";

  let frame = 0;
  let activeId = null;
  let activeBar = null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function update() {
    frame = 0;
    const view = document.querySelector(".view.active");
    const bar = view?.classList.contains("subpage") ? view.querySelector(".topbar") : null;
    if (activeBar && activeBar !== bar) {
      activeBar.classList.remove("has-scroll-progress");
      activeBar.style.removeProperty("--scroll-progress");
    }
    activeBar = bar;
    if (!bar) return;

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const show = scrollable > window.innerHeight * 0.6;
    bar.classList.toggle("has-scroll-progress", show);
    bar.style.setProperty(
      "--scroll-progress",
      show ? clamp(window.scrollY / scrollable, 0, 1).toFixed(4) : "0",
    );
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  function onViewChange() {
    const view = document.querySelector(".view.active");
    if (!view || view.id === activeId) return;
    activeId = view.id;
    // Two frames: let the router restore the scroll position before measuring.
    window.requestAnimationFrame(() => window.requestAnimationFrame(update));
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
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
