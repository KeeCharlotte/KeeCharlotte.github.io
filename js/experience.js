import { Router } from "./router.js";
import { renderRoutePage } from "./navigation.js";
import { decorateNavigation } from "./experience/navigation-ui.js";
import { createReadingExperience } from "./experience/reading.js";
import { attachExperienceListeners } from "./experience/event-lifecycle.js";

const byId = (id) => document.getElementById(id);

/* Coordinates page rendering, browser history and the focused experience modules. */
export const Experience = (() => {
  "use strict";

  const memory = new Map();
  const lastVisit = new Map();
  const reading = createReadingExperience();
  const attachListeners = attachExperienceListeners({
    remember: () => remember(),
    onUserInput: () => {
      inputVersion += 1;
    },
    updateChapterPosition: reading.updatePosition,
    updateTocVisibility: reading.updateVisibility,
  });

  let generation = 0;
  let inputVersion = 0;

  function remember(write = true, focus = document.activeElement) {
    const entry = Router.getCurrentEntry();
    if (!entry) return;

    const view = document.querySelector(".view.active");
    const snapshot = {
      x: window.scrollX,
      y: window.scrollY,
      focusId: view?.contains(focus) && focus.id ? focus.id : entry.focusId,
    };
    const saved = { ...entry, ...snapshot };
    memory.set(entry.id, saved);
    lastVisit.set(entry.route, saved);
    if (write) Router.updateCurrentEntry(snapshot);
  }

  function render(info, saved = null, initial = false) {
    const token = ++generation;
    const input = inputVersion;
    renderRoutePage(info);

    const view = document.querySelector(".view.active");
    const { title } = decorateNavigation(view, info);
    reading.prepare(view, info);

    const restore = () => {
      if (token !== generation || input !== inputVersion) return;
      reading.updateVisibility();

      const focus = saved?.focusId ? byId(saved.focusId) : null;
      if (saved) {
        if (focus && view.contains(focus) && focus.getClientRects().length) {
          focus.focus({ preventScroll: true });
        } else if (!initial) {
          title.focus({ preventScroll: true });
        }
        window.scrollTo({ left: saved.x || 0, top: saved.y || 0, behavior: "instant" });
      } else if (!info.section || !reading.moveToSection(info.section)) {
        if (!initial) title.focus({ preventScroll: true });
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }

      remember();
      reading.updatePosition();
    };

    requestAnimationFrame(restore);
    if (document.fonts?.status === "loading") {
      document.fonts.ready.then(() => requestAnimationFrame(restore));
    }
  }

  function start() {
    attachListeners();
    Router.start({
      render,
      remember: (focus) => remember(true, focus),
      rememberPrevious: () => remember(false),
      getSaved: (route) => lastVisit.get(route),
      getSavedById: (id) => memory.get(id),
      onSection: (id) => reading.moveToSection(id, true),
      onSameRoute: () => {
        document.querySelector(".view.active h1")?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        remember();
      },
    });
  }

  return Object.freeze({ start });
})();
