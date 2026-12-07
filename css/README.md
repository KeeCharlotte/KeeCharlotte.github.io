# CSS ownership and cascade

The stylesheet links in `index.html` are the cascade manifest. Their order is intentional:

1. `base.css` — design tokens, browser foundation and reusable shared components.
2. `features/*.css` — page-owned styles for Home, About, Ability, Projects, Discipline, Fiction, Cognition and Survival Skills.
3. `experience/navigation.css` — sticky navigation, breadcrumbs and keyboard navigation layout.
4. `experience/reading.css` — long-form reading layout and table of contents shared by detail pages.
5. `experience/responsive.css` — cross-feature responsive rules and global accessibility overrides.
6. `effects/*.css` — isolated ambient visual effects.

## Ownership rules

- A rule used by one page belongs to that page's stylesheet, including page-specific responsive adjustments.
- A rule intentionally shared across pages belongs in `base.css` or the matching `experience/` stylesheet. Shared files are not a dumping ground for a single feature.
- Keep navigation, long-form reading and ambient effects independent from page content.
- Add stylesheet links to `index.html` in the appropriate layer. Avoid CSS `@import`: direct links can be fetched in parallel while document order preserves the cascade.
- `scripts/check.mjs` validates the stylesheet manifest, file existence and page-style ownership.
