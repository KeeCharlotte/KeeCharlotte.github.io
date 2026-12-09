const TIER_NAMES = new Set(["full", "balanced", "static"]);

function listenToMediaQuery(query, listener) {
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }

  if (typeof query.addListener === "function") {
    query.addListener(listener);
    return () => query.removeListener(listener);
  }

  return () => {};
}

/**
 * Coordinates visual effects without creating an animation loop of its own.
 * Effects receive a shared profile whenever the active page or device policy changes.
 */
export function createVisualEffectsManager() {
  const effects = new Set();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

  let started = false;
  let pageVisible = true;
  let planetVisible = true;
  let snapshot = null;
  let viewObserver = null;
  let planetObserver = null;
  const removeMediaListeners = [];

  function getTier() {
    if (reducedMotion.matches || connection?.saveData) return "static";

    const cores = Number(navigator.hardwareConcurrency);
    const memory = Number(navigator.deviceMemory);
    const constrainedCpu = Number.isFinite(cores) && cores > 0 && cores <= 4;
    const constrainedMemory = Number.isFinite(memory) && memory > 0 && memory <= 4;

    if (coarsePointer.matches || constrainedCpu || constrainedMemory) return "balanced";
    return "full";
  }

  function readState() {
    const activeView = document.querySelector(".view.active");
    const visible = pageVisible && !document.hidden && document.visibilityState !== "hidden";
    const tier = getTier();
    const hasActiveView = Boolean(activeView && visible);

    return {
      tier,
      activeView: activeView?.id || null,
      visible,
      motionAllowed: hasActiveView && tier !== "static",
      ambientMotionAllowed:
        hasActiveView && activeView.id === "portalPage" && planetVisible && tier === "full",
    };
  }

  function publish(force = false) {
    const next = readState();
    const unchanged =
      snapshot &&
      snapshot.tier === next.tier &&
      snapshot.activeView === next.activeView &&
      snapshot.visible === next.visible &&
      snapshot.motionAllowed === next.motionAllowed &&
      snapshot.ambientMotionAllowed === next.ambientMotionAllowed;

    if (unchanged && !force) return;

    snapshot = next;
    document.documentElement.dataset.effectsTier = next.tier;
    document.documentElement.dataset.effectsVisible = String(next.visible);

    document.querySelectorAll(".view").forEach((view) => {
      view.dataset.effectsTier = next.tier;
      view.dataset.effectsMotion =
        view.id === next.activeView && next.ambientMotionAllowed ? "on" : "off";
    });

    for (const effect of effects) {
      try {
        effect(next);
      } catch (error) {
        console.error("[VisualEffectsManager] Effect update failed", error);
      }
    }
  }

  function onPageHide() {
    pageVisible = false;
    publish();
  }

  function onPageShow() {
    pageVisible = true;
    publish();
  }

  function start() {
    if (started) return;
    started = true;

    document.addEventListener("visibilitychange", publish);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    removeMediaListeners.push(listenToMediaQuery(reducedMotion, publish));
    removeMediaListeners.push(listenToMediaQuery(coarsePointer, publish));
    connection?.addEventListener?.("change", publish);

    viewObserver = new MutationObserver(() => publish());
    viewObserver.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    const planet = document.querySelector(".portal-celestial");
    if (planet && typeof IntersectionObserver !== "undefined") {
      planetVisible = false;
      planetObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            planetVisible = entry.isIntersecting && entry.intersectionRatio > 0;
            publish();
          }
        },
        { threshold: 0.01 },
      );
      planetObserver.observe(planet);
    }

    publish(true);
  }

  function register(effect) {
    if (typeof effect !== "function") {
      throw new TypeError("A visual effect registration must be a function");
    }

    effects.add(effect);
    effect(snapshot || readState());
    return () => effects.delete(effect);
  }

  function destroy() {
    if (!started) return;
    started = false;
    viewObserver?.disconnect();
    planetObserver?.disconnect();
    viewObserver = null;
    planetObserver = null;
    document.removeEventListener("visibilitychange", publish);
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("pageshow", onPageShow);
    removeMediaListeners.splice(0).forEach((remove) => remove());
    connection?.removeEventListener?.("change", publish);
    delete document.documentElement.dataset.effectsTier;
    delete document.documentElement.dataset.effectsVisible;
    document.querySelectorAll(".view").forEach((view) => {
      delete view.dataset.effectsTier;
      delete view.dataset.effectsMotion;
    });
    snapshot = null;
    effects.clear();
  }

  return {
    start,
    register,
    refresh: () => publish(true),
    getState: () => snapshot || readState(),
    destroy,
  };
}
