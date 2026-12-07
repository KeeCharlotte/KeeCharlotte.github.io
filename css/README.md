# CSS ownership and cascade

index.html is the stylesheet manifest. Its order is intentional:

1. css/base.css — design tokens, browser foundation and genuinely reusable global primitives.
2. features/<feature>/styles.css — styles owned by Home, About, Ability, Projects, Discipline, Fiction, Cognition or Survival Skills.
3. css/experience/ — shared navigation, long-form reading and responsive coordination.
4. css/effects/ — isolated ambient visual effects.

## Ownership rules

- Feature-specific layout, components and mobile adjustments belong in that feature's styles.css.
- Put a rule in css/base.css only when it is genuinely reusable across unrelated features.
- Put cross-feature behavior and layout in css/experience/; do not add a one-feature selector there.
- Keep visual effects independent from page content.
- Link stylesheets directly in index.html; avoid CSS @import so the browser can fetch styles in parallel while preserving cascade order.
- Some earlier reading and responsive selectors are still shared across feature pages. Treat them as migration debt: move a selector into its owning feature when that feature is next materially changed.
- scripts/check.mjs validates the manifest, stylesheet existence, feature ownership and module dependency boundaries.
