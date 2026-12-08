import { Router } from "../../js/router.js";
import "../../features/home/page.js";
import "../../features/about/page.js";
import "../../features/ability/page.js";
import "../../features/projects/page.js";
import "../../features/fiction/page.js";
import "../../features/cognition/page.js";
import "../../features/discipline/page.js";
import "../../features/survival-skills/page.js";
import { check } from "./shared.mjs";

const historyEntries = [{ hash: "#home", state: null }];
let historyIndex = 0;
const location = { hash: "#home" };
const listeners = Object.create(null);
const fakeHistory = {
  scrollRestoration: "auto",
  get state() {
    return historyEntries[historyIndex]?.state ?? null;
  },
  replaceState(state, _title, url) {
    const hash = String(url || location.hash || "#home");
    historyEntries[historyIndex] = { hash, state };
    location.hash = hash;
  },
  pushState(state, _title, url) {
    const hash = String(url || location.hash || "#home");
    historyEntries.splice(historyIndex + 1);
    historyEntries.push({ hash, state });
    historyIndex = historyEntries.length - 1;
    location.hash = hash;
  },
  back() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    location.hash = historyEntries[historyIndex].hash;
    listeners.popstate?.({});
    listeners.hashchange?.({});
  },
};

globalThis.window = {
  location,
  history: fakeHistory,
  addEventListener(type, listener) {
    listeners[type] = listener;
  },
};
globalThis.document = {
  activeElement: { id: "test-control" },
  addEventListener() {},
};

const renders = [];
const savedById = new Map();
const lastVisit = new Map();
let sectionCalls = 0;
let sameRouteCalls = 0;
function remember(persist) {
  const entry = Router.getCurrentEntry();
  if (!entry) return;
  const saved = { ...entry, x: 36, y: 144, focusId: "test-control" };
  savedById.set(entry.id, saved);
  lastVisit.set(entry.route, saved);
  if (persist) Router.updateCurrentEntry({ x: saved.x, y: saved.y, focusId: saved.focusId });
}

Router.start({
  render(info, saved, initial) {
    renders.push({ route: info.route, savedY: saved?.y ?? null, initial });
  },
  remember() {
    remember(true);
  },
  rememberPrevious() {
    remember(false);
  },
  getSaved(route) {
    return lastVisit.get(route);
  },
  getSavedById(id) {
    return savedById.get(id);
  },
  onSection() {
    sectionCalls += 1;
    return true;
  },
  onSameRoute() {
    sameRouteCalls += 1;
  },
});

Router.navigate("#about");
Router.navigate("#ability");
const countBeforeSection = historyEntries.length;
Router.navigate("#ability?section=chapter");
const countAfterSection = historyEntries.length;
Router.navigate("#ability");
const countAfterSameRoute = historyEntries.length;
Router.navigate("#about", true);
const parentRender = renders[renders.length - 1];
const returnedToParent = Router.getCurrentEntry().route === "#about" && historyIndex === 1;

location.hash = "#unknown";
listeners.hashchange?.({});
check(
  "Router 對閱讀章節與同頁導覽使用 replace 而非 push",
  countBeforeSection === countAfterSection &&
    countAfterSameRoute === countBeforeSection &&
    sectionCalls === 1 &&
    sameRouteCalls === 1,
);
check(
  "Router 返回父頁時恢復先前的捲動狀態",
  returnedToParent && parentRender.route === "#about" && parentRender.savedY === 144,
);
check(
  "Router 會將外部變更的無效網址正規化",
  Router.getCurrentEntry().route === "#home" &&
    location.hash === "#home" &&
    historyEntries.length === 3,
);
