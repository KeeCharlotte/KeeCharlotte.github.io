# Development quality

## Requirements

- Node.js 22 or newer
- npm

## Commands

- `npm install`: install development and test dependencies.
- `npm run check`: run architecture, data-contract, template and router checks.
- `npm run lint`: run ESLint.
- `npm run format`: format JavaScript, CSS, HTML, JSON and YAML with Prettier.
- `npm run format:check`: verify formatting of the feature manifest and tool configuration.
- `npm run test:e2e`: run Playwright against Chromium, Firefox and WebKit.
- `npm run test:e2e:chromium`: run the Chromium project only.

Install the browser binaries with:

```sh
npx playwright install chromium firefox webkit
```

The E2E suite includes axe-core WCAG A/AA semantic checks on representative routes. Automated scans do not replace manual keyboard, screen-reader, visual-contrast and assistive-technology testing.
