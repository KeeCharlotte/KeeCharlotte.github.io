function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneData(value, path = "data") {
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
  if (Array.isArray(value))
    return value.map((item, index) => cloneData(item, path + "[" + index + "]"));
  if (!isPlainRecord(value))
    throw new TypeError(path + " must contain only plain objects, arrays and primitive values");

  const copy = {};
  for (const [key, child] of Object.entries(value)) {
    if (["__proto__", "prototype", "constructor"].includes(key)) {
      throw new TypeError(path + " contains a forbidden property: " + key);
    }
    Object.defineProperty(copy, key, {
      value: cloneData(child, path + "." + key),
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }
  return copy;
}

function deepFreeze(value, seen = new WeakSet()) {
  if (!value || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  Object.values(value).forEach((child) => deepFreeze(child, seen));
  return Object.freeze(value);
}

function assertText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(label + " must be a non-empty string");
  }
}

export const CategoryRegistry = (() => {
  const definitions = [
    {
      slug: "fiction",
      title: "Fiction",
      legacyNames: ["Fiction"],
      group: "left",
      available: true,
      kind: "content",
      routes: { mode: "flat", index: "fiction-index", detail: "fiction-detail" },
    },
    {
      slug: "survival-skills",
      title: "Survival Skills",
      legacyNames: ["Survival Skills"],
      group: "left",
      available: true,
      kind: "tree",
      routes: {
        mode: "tree",
        index: "survival-index",
        section: "survival-category",
        detail: "survival-detail",
      },
    },
    {
      slug: "discipline",
      title: "Discipline",
      legacyNames: ["Discipline"],
      group: "left",
      available: true,
      kind: "timeline",
      routes: { mode: "flat", index: "discipline-index", detail: "discipline-detail" },
    },
    {
      slug: "cognition",
      title: "Cognition",
      legacyNames: ["Cognition"],
      group: "left",
      available: true,
      kind: "content",
      routes: { mode: "flat", index: "cognition-index", detail: "cognition-detail" },
    },
    {
      slug: "civilizational-mastery",
      title: "Civilizational Mastery",
      legacyNames: ["Civilizational Mastery"],
      group: "left",
      available: false,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
    {
      slug: "achievements",
      title: "Achievements",
      legacyNames: ["Achievements"],
      group: "right",
      available: false,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
    {
      slug: "games",
      title: "Games",
      legacyNames: ["Games"],
      legacyIndexes: { 0: "civilization-rebuilt" },
      group: "right",
      available: true,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
    {
      slug: "software",
      title: "Software",
      legacyNames: ["Software"],
      legacyIndexes: { 0: "ledgertrail" },
      group: "right",
      available: true,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
    {
      slug: "music",
      title: "Music",
      legacyNames: ["Music"],
      group: "right",
      available: false,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
    {
      slug: "art",
      title: "Art",
      legacyNames: ["Art"],
      group: "right",
      available: false,
      kind: "projects",
      routes: { mode: "flat", index: "category", detail: "project-detail" },
    },
  ];

  const bySlug = new Map();
  const aliases = new Map();
  const normalize = (value) =>
    String(value ?? "")
      .trim()
      .toLocaleLowerCase();

  definitions.forEach((definition) => {
    assertText(definition.slug, "Category slug");
    assertText(definition.title, "Category title");
    if (bySlug.has(definition.slug)) throw new Error("Duplicate category slug: " + definition.slug);
    const frozen = deepFreeze(cloneData(definition, "category " + definition.slug));
    bySlug.set(frozen.slug, frozen);
    [frozen.slug, frozen.title, ...(frozen.legacyNames || [])].forEach((name) => {
      const key = normalize(name);
      const existing = aliases.get(key);
      if (existing && existing !== frozen.slug)
        throw new Error("Duplicate category alias: " + name);
      aliases.set(key, frozen.slug);
    });
  });

  return Object.freeze({
    list: () => Object.freeze([...bySlug.values()]),
    get: (identifier) => bySlug.get(aliases.get(normalize(identifier)) || "") || null,
    resolveSlug: (identifier) => aliases.get(normalize(identifier)) || "",
  });
})();

export const ContentCatalog = (() => {
  const stores = new Map(CategoryRegistry.list().map(({ slug }) => [slug, null]));

  function normalizeEntries(entries, order, label, validateEntry) {
    if (!isPlainRecord(entries) && !Array.isArray(entries)) {
      throw new TypeError(label + " entries must be an object or array");
    }

    const source = Object.create(null);
    const pairs = Array.isArray(entries)
      ? entries.map((entry, index) => {
          if (!isPlainRecord(entry))
            throw new TypeError(label + "[" + index + "] must be an object");
          assertText(entry.slug, label + "[" + index + "].slug");
          return [entry.slug, entry];
        })
      : Object.entries(entries);

    for (const [slug, raw] of pairs) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new TypeError(label + " contains an invalid stable slug: " + slug);
      }
      if (Object.prototype.hasOwnProperty.call(source, slug)) {
        throw new Error(label + " contains duplicate slug: " + slug);
      }
      if (!isPlainRecord(raw)) throw new TypeError(label + "/" + slug + " must be an object");
      if (raw.slug && raw.slug !== slug)
        throw new Error(label + "/" + slug + " has a conflicting slug property");

      const entry = cloneData(raw, label + "/" + slug);
      entry.slug = slug;
      assertText(entry.routeLabel, label + "/" + slug + ".routeLabel");
      validateEntry?.(entry, slug);
      source[slug] = deepFreeze(entry);
    }

    const keys = Object.keys(source);
    const sequence = order ? [...order] : keys;
    if (new Set(sequence).size !== sequence.length)
      throw new Error(label + " order contains duplicate slugs");
    if (
      sequence.length !== keys.length ||
      sequence.some((slug) => !Object.prototype.hasOwnProperty.call(source, slug))
    ) {
      throw new Error(label + " order must reference every entry exactly once");
    }
    return { source, order: Object.freeze(sequence) };
  }

  function register(categoryIdentifier, definition = {}) {
    const slug = CategoryRegistry.resolveSlug(categoryIdentifier);
    if (!slug) throw new Error("Unknown category registration: " + categoryIdentifier);
    if (stores.get(slug)) throw new Error("Category content registered more than once: " + slug);
    if (!isPlainRecord(definition)) throw new TypeError("Category registration must be an object");

    const meta = cloneData(definition.meta || {}, slug + " metadata");
    if (!isPlainRecord(meta)) throw new TypeError(slug + " metadata must be an object");
    definition.validateMeta?.(meta);
    const normalized = normalizeEntries(
      definition.entries || {},
      definition.order,
      slug,
      definition.validateEntry,
    );
    const sections = Object.create(null);

    for (const [sectionSlug, rawSection] of Object.entries(definition.sections || {})) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sectionSlug)) {
        throw new TypeError(slug + " contains an invalid section slug: " + sectionSlug);
      }
      if (!isPlainRecord(rawSection))
        throw new TypeError(slug + "/" + sectionSlug + " must be an object");
      const section = cloneData(rawSection, slug + "/" + sectionSlug);
      section.slug = sectionSlug;
      assertText(section.routeLabel, slug + "/" + sectionSlug + ".routeLabel");
      definition.validateSection?.(section, sectionSlug);

      const nested = normalizeEntries(
        section.entries || {},
        section.order,
        slug + "/" + sectionSlug,
        definition.validateSectionEntry,
      );
      delete section.entries;
      delete section.order;
      sections[sectionSlug] = Object.freeze({
        metadata: deepFreeze(section),
        entries: nested.source,
        order: nested.order,
      });
    }

    stores.set(
      slug,
      Object.freeze({
        meta: deepFreeze(meta),
        entries: normalized.source,
        order: normalized.order,
        sections: Object.freeze(sections),
      }),
    );
  }

  return Object.freeze({
    register,
    getMeta: (identifier) => stores.get(CategoryRegistry.resolveSlug(identifier))?.meta || null,
    listEntries: (identifier) => {
      const store = stores.get(CategoryRegistry.resolveSlug(identifier));
      return store
        ? Object.freeze(store.order.map((key) => store.entries[key]))
        : Object.freeze([]);
    },
    getEntry: (categoryIdentifier, entrySlug) => {
      const store = stores.get(CategoryRegistry.resolveSlug(categoryIdentifier));
      return store?.entries[entrySlug] || null;
    },
    getSection: (categoryIdentifier, sectionSlug) => {
      return (
        stores.get(CategoryRegistry.resolveSlug(categoryIdentifier))?.sections[sectionSlug]
          ?.metadata || null
      );
    },
    listSectionEntries: (categoryIdentifier, sectionSlug) => {
      const section = stores.get(CategoryRegistry.resolveSlug(categoryIdentifier))?.sections[
        sectionSlug
      ];
      return section
        ? Object.freeze(section.order.map((key) => section.entries[key]))
        : Object.freeze([]);
    },
    getSectionEntry: (categoryIdentifier, sectionSlug, entrySlug) => {
      const section = stores.get(CategoryRegistry.resolveSlug(categoryIdentifier))?.sections[
        sectionSlug
      ];
      return section?.entries[entrySlug] || null;
    },
    isRegistered: (identifier) => Boolean(stores.get(CategoryRegistry.resolveSlug(identifier))),
  });
})();
