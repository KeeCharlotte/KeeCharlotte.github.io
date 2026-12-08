export function validateProjectMeta(meta, categoryName) {
  for (const key of ["introEn", "introZh"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim()) {
      throw new TypeError(categoryName + " metadata." + key + " is required");
    }
  }
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim())
    throw new TypeError(label + " must be a non-empty string");
}

function validateLink(link, label) {
  if (link === undefined || link === null) return;
  requireText(link.label, label + ".label");
  if (typeof link.url !== "string" || !link.url.startsWith("https://")) {
    throw new TypeError(label + ".url must be an HTTPS URL");
  }
}

function validateGroup(group, label) {
  if (group === undefined || group === null) return;
  requireText(group.heading, label + ".heading");
  if (!Array.isArray(group.items) || !group.items.length)
    throw new TypeError(label + ".items must be non-empty");
  group.items.forEach((item, index) => {
    requireText(item.title, label + ".items[" + index + "].title");
    requireText(item.text, label + ".items[" + index + "].text");
  });
  validateLink(group.link, label + ".link");
}

export function validateProjectEntry(entry, slug, categoryName) {
  for (const key of ["name", "descriptionEn", "descriptionZh", "status", "start", "technology"]) {
    requireText(entry[key], categoryName + " " + slug + "." + key);
  }
  if (typeof entry.github !== "string" || !entry.github.startsWith("https://")) {
    throw new TypeError(categoryName + " " + slug + " requires an HTTPS github URL");
  }
  if (
    entry.technologyGroups !== undefined &&
    (!Array.isArray(entry.technologyGroups) ||
      entry.technologyGroups.some((group) => !group || !group.label || !group.value))
  ) {
    throw new TypeError(categoryName + " " + slug + " has invalid technologyGroups");
  }
  if (entry.overview === undefined) return;

  const detail = entry.overview;
  if (!detail || typeof detail !== "object")
    throw new TypeError(categoryName + " " + slug + " overview must be an object");
  validateGroup(detail.scope, categoryName + " " + slug + ".overview.scope");
  validateGroup(detail.cases, categoryName + " " + slug + ".overview.cases");
  validateGroup(detail.progress, categoryName + " " + slug + ".overview.progress");

  if (detail.highlights !== undefined) {
    requireText(detail.focusTitle, categoryName + " " + slug + ".overview.focusTitle");
    if (!Array.isArray(detail.highlights) || !detail.highlights.length)
      throw new TypeError(categoryName + " " + slug + ".overview.highlights must be non-empty");
    detail.highlights.forEach((item, index) => {
      requireText(
        item.title,
        categoryName + " " + slug + ".overview.highlights[" + index + "].title",
      );
      requireText(
        item.text,
        categoryName + " " + slug + ".overview.highlights[" + index + "].text",
      );
    });
  }
  if (detail.workflow !== undefined) {
    if (!Array.isArray(detail.workflow) || !detail.workflow.length)
      throw new TypeError(categoryName + " " + slug + ".overview.workflow must be non-empty");
    detail.workflow.forEach((item, index) => {
      requireText(
        item.title,
        categoryName + " " + slug + ".overview.workflow[" + index + "].title",
      );
      requireText(item.text, categoryName + " " + slug + ".overview.workflow[" + index + "].text");
    });
  }
  if (
    detail.workflowControls !== undefined &&
    (!Array.isArray(detail.workflowControls) ||
      detail.workflowControls.some((item) => typeof item !== "string" || !item.trim()))
  ) {
    throw new TypeError(categoryName + " " + slug + ".overview.workflowControls is invalid");
  }

  if (!detail.example)
    throw new TypeError(categoryName + " " + slug + ".overview.example is required");
  for (const key of ["heading", "title", "text"])
    requireText(detail.example[key], categoryName + " " + slug + ".overview.example." + key);
  validateLink(detail.example.link, categoryName + " " + slug + ".overview.example.link");
  if (
    !Array.isArray(detail.role) ||
    !detail.role.length ||
    detail.role.some((item) => typeof item !== "string" || !item.trim())
  ) {
    throw new TypeError(
      categoryName + " " + slug + ".overview.role must be a non-empty string array",
    );
  }
  validateLink(detail.roleLink, categoryName + " " + slug + ".overview.roleLink");
}
