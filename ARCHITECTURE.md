# Technical Architecture

## Runtime model

The site is a static, client-rendered portfolio built with native HTML, CSS and JavaScript ES modules. It has no framework, bundler or package runtime. index.html is the document shell: it declares the stylesheet cascade, provides the page host and loads one module entry point.

At startup, js/bootstrap.js imports feature entry points, mounts their HTML templates into #page-root, starts navigation, then initializes visual effects. Existing public hash routes and route type names are compatibility contracts; a feature refactor must not change them without an explicit product decision.

## Ownership boundaries

```text
index.html
js/                    Application infrastructure
  bootstrap.js         Composition root; imports feature entry points
  page-registry.js     Renderer and template registration
  page-template-loader.js
  route-resolver.js    Public hash → normalized route descriptor
  router.js            Browser history coordination
  experience.js        Navigation, reading and page lifecycle behavior
  navigation.js
  effects/             Explicitly initialized visual effects
shared/                Reusable primitives and cross-feature contracts
  dom.js
  content-registry.js  Category metadata and ContentCatalog API
features/<feature>/    Feature-owned code, data, templates and styles
  page.js              Feature registration entry point
  data.js              Feature data registration (when applicable)
  styles.css
  *.html               Feature page templates
```

- A feature owns its renderer, data, templates and styles. A change to one feature should normally stay inside its directory.
- shared/ may depend only on other shared modules. It must not import application infrastructure or feature internals.
- A feature may depend on shared/ and the public registration APIs in js/, but must not import another feature's private files.
- js/bootstrap.js is the sole composition root allowed to import feature entry points. Other infrastructure modules must not depend on feature implementations.
- Cross-feature behavior belongs in js/ or shared/ only when it is genuinely generic; avoid turning these directories into a dumping ground.

## Content and route flow

Feature data modules register content with ContentCatalog. Feature page modules import their own data module so registration occurs before routing begins. RouteResolver reads category and content contracts, creates a normalized route descriptor, and Router coordinates browser history. PageRegistry dispatches the descriptor to the matching feature renderer. The renderer updates the mounted template for that route.

Templates are stored beside their owning feature and loaded by PageTemplateLoader before the initial route is rendered. Keep stable element IDs used by renderers, stable content slugs and existing route type names unless a deliberate migration includes all dependent contracts.

## Verification

Run node scripts/check.mjs before merging. It checks local ES module resolution, module reachability from the bootstrap entry point, syntax, dependency boundaries, route contracts, registered templates, template IDs and resources, feature renderer execution and router behavior. Renderer tests use a minimal DOM double; they are not a substitute for browser-based visual and interaction testing.

## Adding or changing a feature

1. Work within features/<feature>/; keep its page renderer, registered data, templates and CSS together.
2. Import shared APIs from shared/ and registration APIs from js/. Do not reach into another feature.
3. Register route handlers and template paths from the feature's page.js entry point. Add that entry point to js/bootstrap.js.
4. Add the feature stylesheet to index.html in the feature layer of the cascade.
5. Add or update renderer/route checks in scripts/check.mjs and run the quality workflow.
