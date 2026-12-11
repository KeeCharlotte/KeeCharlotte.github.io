/*
 * Reading progress hairline.
 *
 * Shows how far the reader has scrolled on long subpages. It is hidden on the
 * home page and on pages too short to need it, and only updates on scroll,
 * resize or a page change, so no animation loop runs while nothing moves.
 */
export function initScrollProgress() {
  "use strict";

  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  let frame = 0;
  let activeId = null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function update() {
    frame = 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const activeView = document.querySelector(".view.active");
    const show = scrollable > window.innerHeight * 0.6 && activeView?.id !== "portalPage";
    bar.classList.toggle("is-visible", show);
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
