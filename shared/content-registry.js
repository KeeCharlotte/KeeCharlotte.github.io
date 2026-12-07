export const CategoryRegistry = (() => {
  const definitions = [
    { slug: "fiction", title: "Fiction", legacyNames: ["Fiction"], group: "left", available: true, kind: "content", routes: { mode: "flat", index: "fiction-index", detail: "fiction-detail" } },
    { slug: "survival-skills", title: "Survival Skills", legacyNames: ["Survival Skills"], group: "left", available: true, kind: "tree", routes: { mode: "tree", index: "survival-index", section: "survival-category", detail: "survival-detail" } },
    { slug: "discipline", title: "Discipline", legacyNames: ["Discipline"], group: "left", available: true, kind: "timeline", routes: { mode: "flat", index: "discipline-index", detail: "discipline-detail" } },
    { slug: "cognition", title: "Cognition", legacyNames: ["Cognition"], group: "left", available: true, kind: "content", routes: { mode: "flat", index: "cognition-index", detail: "cognition-detail" } },
    { slug: "civilizational-mastery", title: "Civilizational Mastery", legacyNames: ["Civilizational Mastery"], group: "left", available: false, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } },
    { slug: "achievements", title: "Achievements", legacyNames: ["Achievements"], group: "right", available: false, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } },
    { slug: "games", title: "Games", legacyNames: ["Games"], legacyIndexes: { "0": "civilization-rebuilt" }, group: "right", available: true, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } },
    { slug: "software", title: "Software", legacyNames: ["Software"], legacyIndexes: { "0": "ledgertrail" }, group: "right", available: true, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } },
    { slug: "music", title: "Music", legacyNames: ["Music"], group: "right", available: false, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } },
    { slug: "art", title: "Art", legacyNames: ["Art"], group: "right", available: false, kind: "projects", routes: { mode: "flat", index: "category", detail: "project-detail" } }
  ];
  const bySlug = new Map(definitions.map((item) => [item.slug, item]));
  const aliases = new Map();
  const normalize = (value) => String(value ?? "").trim().toLocaleLowerCase();
  definitions.forEach((item) => [item.slug, item.title, ...(item.legacyNames || [])].forEach((name) => aliases.set(normalize(name), item.slug)));
  const copy = (item) => item ? { ...item, legacyNames: [...(item.legacyNames || [])], routes: { ...item.routes } } : null;
  return Object.freeze({
    list: () => definitions.map(copy),
    get: (identifier) => copy(bySlug.get(aliases.get(normalize(identifier)) || "")),
    resolveSlug: (identifier) => aliases.get(normalize(identifier)) || ""
  });
})();

export const ContentCatalog = (() => {
  const stores = new Map(CategoryRegistry.list().map(({ slug }) => [slug, { meta: {}, entries: {}, order: [], sections: {}, registered: false }]));
  function normalizeEntries(entries, order, label) {
    const source = Array.isArray(entries) ? entries.reduce((result, entry) => {
      if (!entry || typeof entry.slug !== "string" || !entry.slug) throw new Error(label + " array entries require a stable slug");
      if (Object.prototype.hasOwnProperty.call(result, entry.slug)) throw new Error(label + " duplicate slug: " + entry.slug);
      result[entry.slug] = entry;
      return result;
    }, {}) : { ...(entries || {}) };
    const keys = Object.keys(source), sequence = order ? [...order] : keys;
    if (new Set(sequence).size !== sequence.length) throw new Error(label + " order contains duplicate slugs");
    if (sequence.length !== keys.length || sequence.some((slug) => !Object.prototype.hasOwnProperty.call(source, slug))) throw new Error(label + " order must reference every entry exactly once");
    return { source, order: sequence };
  }
  function register(categorySlug, definition = {}) {
    const slug = CategoryRegistry.resolveSlug(categorySlug);
    if (!slug) throw new Error("Unknown category registration: " + categorySlug);
    if (stores.get(slug).registered) throw new Error("Category content registered more than once: " + slug);
    const normalized = normalizeEntries(definition.entries, definition.order, slug), sections = {};
    Object.entries(definition.sections || {}).forEach(([sectionSlug, section]) => {
      const nested = normalizeEntries(section.entries, section.order, slug + "/" + sectionSlug);
      sections[sectionSlug] = { ...section, entries: nested.source, order: nested.order };
    });
    stores.set(slug, { meta: { ...(definition.meta || {}) }, entries: normalized.source, order: normalized.order, sections, registered: true });
  }
  const projectEntry = (slug, entry) => entry ? { ...entry, slug } : null;
  return Object.freeze({
    register,
    getMeta: (slug) => stores.get(CategoryRegistry.resolveSlug(slug))?.meta || null,
    listEntries: (slug) => {
      const store = stores.get(CategoryRegistry.resolveSlug(slug));
      return store ? store.order.map((key) => projectEntry(key, store.entries[key])) : [];
    },
    getEntry: (categorySlug, entrySlug) => {
      const store = stores.get(CategoryRegistry.resolveSlug(categorySlug));
      return store ? projectEntry(entrySlug, store.entries[entrySlug]) : null;
    },
    getSection: (categorySlug, sectionSlug) => {
      const section = stores.get(CategoryRegistry.resolveSlug(categorySlug))?.sections[sectionSlug];
      return section ? { ...section, slug: sectionSlug } : null;
    },
    listSectionEntries: (categorySlug, sectionSlug) => {
      const section = stores.get(CategoryRegistry.resolveSlug(categorySlug))?.sections[sectionSlug];
      return section ? section.order.map((key) => projectEntry(key, section.entries[key])) : [];
    },
    getSectionEntry: (categorySlug, sectionSlug, entrySlug) => {
      const section = stores.get(CategoryRegistry.resolveSlug(categorySlug))?.sections[sectionSlug];
      return section ? projectEntry(entrySlug, section.entries[entrySlug]) : null;
    },
    isRegistered: (slug) => Boolean(stores.get(CategoryRegistry.resolveSlug(slug))?.registered)
  });
})();
