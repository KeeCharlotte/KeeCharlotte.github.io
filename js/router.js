/*
 * Central route resolver and browser-history coordinator.
 * Page rendering stays in navigation.js; reading and scroll UX stays in experience.js.
 */
const Router = (() => {
  "use strict";

  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  let currentEntry = null;
  let renderedHash = "";
  let busy = false;
  let lifecycle = {};
  let started = false;

  function resolve(hash = window.location.hash) {
    const value = String(hash || "#home");
    const [path, query = ""] = value.replace(/^#/, "").split("?");
    let parts;
    try {
      parts = path.split("/").map(decodeURIComponent);
    } catch {
      parts = ["home"];
    }

    const trail = [{ route: "#home", label: "Home" }];
    let route = "#home";
    let category = "";
    let type = "home";
    let slug = "";
    let detailSlug = "";
    let index = null;

    if (parts[0] === "about") {
      type = "about";
      route = "#about";
      trail.push({ route, label: "About me" });
    } else if (parts[0] === "ability") {
      type = "ability";
      route = "#ability";
      trail.push({ route, label: "Ability" });

      if (parts[1] && own(projects, parts[1])) {
        category = parts[1];
        route += "/" + encodeURIComponent(category);
        trail.push({ route, label: category });
        slug = parts[2] || "";

        if (category === "Fiction") {
          if (slug && own(fictionWorks, slug)) {
            type = "fiction-detail";
            route += "/" + encodeURIComponent(slug);
            trail.push({ route, label: fictionWorks[slug].title });
          } else {
            type = "fiction-index";
            slug = "";
          }
        } else if (category === "Discipline") {
          if (slug === "2022-08-2022-11") {
            type = "discipline-detail";
            route += "/" + encodeURIComponent(slug);
            trail.push({ route, label: "High School · Second Year" });
          } else {
            type = "discipline-index";
            slug = "";
          }
        } else if (category === "Cognition") {
          if (slug && own(cognitionThemes, slug)) {
            type = "cognition-detail";
            route += "/" + encodeURIComponent(slug);
            trail.push({ route, label: cognitionThemes[slug].title });
          } else {
            type = "cognition-index";
            slug = "";
          }
        } else if (category === "Survival Skills") {
          if (!slug) {
            type = "survival-index";
          } else if (slug === "situation-assessment") {
            type = "survival-category";
            route += "/" + encodeURIComponent(slug);
            trail.push({ route, label: "Situation Assessment" });
            detailSlug = parts[3] || "";
            if (detailSlug && own(survivalAssessmentNodes, detailSlug)) {
              type = "survival-detail";
              route += "/" + encodeURIComponent(detailSlug);
              trail.push({ route, label: survivalAssessmentNodes[detailSlug].titleEn });
            }
          } else {
            type = "survival-index";
            slug = "";
          }
        } else {
          type = "category";
          if (slug !== "") {
            const parsedIndex = Number(slug);
            if (Number.isInteger(parsedIndex) && projects[category][parsedIndex]) {
              type = "project-detail";
              index = parsedIndex;
              route += "/" + encodeURIComponent(slug);
              trail.push({ route, label: projects[category][parsedIndex].name });
            }
          }
        }
      } else if (!parts[1]) {
        type = "ability";
      } else {
        type = "ability";
        category = "";
      }
    } else {
      type = "home";
    }

    const candidate = new URLSearchParams(query).get("section") || "";
    const section = /^[A-Za-z0-9_-]+$/.test(candidate) ? candidate : "";
    return {
      type,
      route,
      category,
      slug,
      detailSlug,
      index,
      trail,
      section,
      hash: route + (section ? "?section=" + encodeURIComponent(section) : ""),
      parent: trail.length > 1 ? trail[trail.length - 2] : null
    };
  }

  function makeEntry(route, from = null, saved = null) {
    return {
      id: globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2),
      route,
      from,
      x: saved?.x || 0,
      y: saved?.y || 0,
      focusId: saved?.focusId || ""
    };
  }

  function writeState(hash = window.location.hash || "#home") {
    window.history.replaceState(
      { ...window.history.state, portfolio: currentEntry },
      "",
      hash
    );
  }

  function updateCurrentEntry(snapshot) {
    if (!currentEntry || resolve(window.location.hash || "#home").route !== currentEntry.route) return false;
    currentEntry = { ...currentEntry, ...snapshot };
    writeState();
    return true;
  }

  function render(info, saved = null, initial = false) {
    renderedHash = window.location.hash;
    busy = false;
    lifecycle.render?.(info, saved, initial, { ...currentEntry });
  }

  function navigate(hash, up = false, source = null) {
    const info = resolve(hash);
    const current = resolve(window.location.hash || "#home");
    if (busy) return false;

    if (info.route === current.route && info.section) {
      lifecycle.remember?.(source || document.activeElement);
      if (lifecycle.onSection?.(info.section)) {
        writeState(info.hash);
        renderedHash = info.hash;
      }
      return true;
    }

    if (info.route === current.route) {
      writeState(info.route);
      renderedHash = info.route;
      lifecycle.onSameRoute?.();
      return true;
    }

    lifecycle.remember?.(source || document.activeElement);
    if (up && currentEntry?.from?.route === info.route) {
      busy = true;
      window.history.back();
      return true;
    }

    const from = currentEntry ? { id: currentEntry.id, route: currentEntry.route } : null;
    const saved = up ? lifecycle.getSaved?.(info.route) || null : null;
    currentEntry = makeEntry(info.route, from, saved);
    window.history.pushState({ portfolio: currentEntry }, "", info.hash);
    render(info, saved);
    return true;
  }

  function locationChanged() {
    if (window.location.hash === renderedHash &&
        window.history.state?.portfolio?.id === currentEntry?.id) {
      busy = false;
      return;
    }

    lifecycle.rememberPrevious?.();
    const info = resolve(window.location.hash || "#home");
    const state = window.history.state?.portfolio;
    const saved = state?.route === info.route
      ? lifecycle.getSavedById?.(state.id) || state
      : null;
    currentEntry = saved ? { ...saved } : makeEntry(info.route);
    writeState(info.hash);
    render(info, saved);
  }

  function onLinkClick(event) {
    const anchor = event.target.closest("a");
    if (!anchor || !anchor.dataset.route || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || anchor.target === "_blank" ||
        anchor.hasAttribute("download")) return;
    event.preventDefault();
    navigate(anchor.dataset.route, anchor.dataset.up === "true", anchor);
  }

  function start(handlers = {}) {
    if (started) return;
    started = true;
    lifecycle = handlers;
    document.addEventListener("click", onLinkClick);
    window.addEventListener("popstate", locationChanged);
    window.addEventListener("hashchange", locationChanged);
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

    const initial = resolve(window.location.hash || "#home");
    const previous = window.history.state?.portfolio;
    currentEntry = previous?.route === initial.route
      ? { ...previous }
      : makeEntry(initial.route);
    writeState(initial.hash);
    render(initial, previous?.route === initial.route ? previous : null, true);
  }

  return {
    resolve,
    start,
    navigate,
    getCurrentEntry: () => currentEntry ? { ...currentEntry } : null,
    updateCurrentEntry
  };
})();
