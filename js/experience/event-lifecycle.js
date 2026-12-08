export function attachExperienceListeners({
  remember,
  onUserInput,
  updateChapterPosition,
  updateTocVisibility,
}) {
  let attached = false;
  let scrollFrame = 0;
  let saveTimer = 0;
  let resizeTimer = 0;

  return function attach() {
    if (attached) return;
    attached = true;

    document.addEventListener("click", (event) => {
      const anchor = event.target.closest("a");
      if (!anchor || !anchor.dataset.skip || event.defaultPrevented) return;
      event.preventDefault();
      const main = anchor.closest(".view")?.querySelector("main");
      if (!main) return;
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: "start", behavior: "instant" });
    });

    ["pointerdown", "wheel", "touchstart", "keydown"].forEach((type) => {
      window.addEventListener(type, onUserInput, { passive: true, capture: true });
    });

    window.addEventListener(
      "scroll",
      () => {
        if (!scrollFrame) {
          scrollFrame = requestAnimationFrame(() => {
            scrollFrame = 0;
            updateChapterPosition();
          });
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => remember(), 180);
      },
      { passive: true },
    );

    window.addEventListener("pagehide", () => remember());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") remember();
    });

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(updateTocVisibility, 120);
    });
  };
}
