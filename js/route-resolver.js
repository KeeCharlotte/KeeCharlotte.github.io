import { CategoryRegistry, ContentCatalog } from "../shared/content-registry.js";

/*
 * Converts public hash URLs into normalized page descriptors.
 * This module knows category route contracts, never individual data structures.
 */
export const RouteResolver = (() => {
  "use strict";

  const homeTrail = [{ route: "#home", label: "Home" }];
  const encode = (value) => encodeURIComponent(value);
  const appendTrail = (trail, route, label) => [...trail, { route, label }];
  const entryLabel = (entry) => entry.routeLabel;

  function fallback(type, route, trail, category = null, section = null) {
    return {
      type,
      route,
      categorySlug: category?.slug || "",
      categoryTitle: category?.title || "",
      sectionSlug: section?.slug || "",
      entrySlug: "",
      trail,
      parent: trail.length > 1 ? trail[trail.length - 2] : null,
    };
  }

  function resolve(hash = window.location.hash) {
    const value = String(hash || "#home");
    const [path, query = ""] = value.replace(/^#/, "").split("?");
    let parts;
    try {
      parts = path.split("/").filter(Boolean).map(decodeURIComponent);
    } catch {
      parts = ["home"];
    }

    let result;
    if (!parts.length || parts[0] === "home") {
      result = fallback("home", "#home", homeTrail);
    } else if (parts[0] === "about") {
      result = fallback("about", "#about", appendTrail(homeTrail, "#about", "About me"));
    } else if (parts[0] !== "ability") {
      result = fallback("home", "#home", homeTrail);
    } else if (parts.length === 1) {
      result = fallback("ability", "#ability", appendTrail(homeTrail, "#ability", "Ability"));
    } else {
      const category = CategoryRegistry.get(parts[1]);
      if (!category) {
        result = fallback("ability", "#ability", appendTrail(homeTrail, "#ability", "Ability"));
      } else {
        const baseRoute = "#ability/" + encode(category.slug);
        const abilityTrail = appendTrail(homeTrail, "#ability", "Ability");
        const categoryTrail = appendTrail(abilityTrail, baseRoute, category.title);
        const routeRules = category.routes;

        if (routeRules.mode === "tree") {
          const requestedSection = parts[2] || "";
          if (!requestedSection) {
            result = fallback(routeRules.index, baseRoute, categoryTrail, category);
          } else {
            const section = ContentCatalog.getSection(category.slug, requestedSection);
            if (!section) {
              result = fallback(routeRules.index, baseRoute, categoryTrail, category);
            } else {
              const sectionRoute = baseRoute + "/" + encode(section.slug);
              const sectionTrail = appendTrail(categoryTrail, sectionRoute, section.routeLabel);
              const requestedEntry = parts[3] || "";
              if (!requestedEntry) {
                result = fallback(
                  routeRules.section,
                  sectionRoute,
                  sectionTrail,
                  category,
                  section,
                );
              } else {
                const entry = ContentCatalog.getSectionEntry(
                  category.slug,
                  section.slug,
                  requestedEntry,
                );
                if (!entry || parts.length > 4) {
                  result = fallback(
                    routeRules.section,
                    sectionRoute,
                    sectionTrail,
                    category,
                    section,
                  );
                } else {
                  const detailRoute = sectionRoute + "/" + encode(entry.slug);
                  result = {
                    ...fallback(
                      routeRules.detail,
                      detailRoute,
                      appendTrail(sectionTrail, detailRoute, entryLabel(entry)),
                      category,
                      section,
                    ),
                    entrySlug: entry.slug,
                  };
                }
              }
            }
          }
        } else {
          const requestedEntry = parts[2] || "";
          if (!requestedEntry) {
            result = fallback(routeRules.index, baseRoute, categoryTrail, category);
          } else {
            let entrySlug = requestedEntry;
            if (/^\d+$/.test(requestedEntry)) {
              // Only explicitly registered legacy indices are accepted; new URLs never depend on array order.
              entrySlug = category.legacyIndexes?.[requestedEntry] || "";
            }
            const entry = entrySlug ? ContentCatalog.getEntry(category.slug, entrySlug) : null;
            if (!entry || parts.length > 3) {
              result = fallback(routeRules.index, baseRoute, categoryTrail, category);
            } else {
              const detailRoute = baseRoute + "/" + encode(entry.slug);
              result = {
                ...fallback(
                  routeRules.detail,
                  detailRoute,
                  appendTrail(categoryTrail, detailRoute, entryLabel(entry)),
                  category,
                ),
                entrySlug: entry.slug,
              };
            }
          }
        }
      }
    }

    const candidate = new URLSearchParams(query).get("section") || "";
    const sectionAnchor = /^[A-Za-z0-9_-]+$/.test(candidate) ? candidate : "";
    const canonicalHash = result.route + (sectionAnchor ? "?section=" + encode(sectionAnchor) : "");
    return {
      ...result,
      section: sectionAnchor,
      hash: canonicalHash,
      parent: result.trail.length > 1 ? result.trail[result.trail.length - 2] : null,
    };
  }

  return Object.freeze({ resolve });
})();
