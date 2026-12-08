# Development quality

## Requirements

- Node.js 22 or newer
- npm
- A committed `package-lock.json` is required for every CI and local verification run.

## Dependency installation

- `npm ci`: install the exact dependency tree recorded in `package-lock.json`. Use this for clean installs and CI.
- `npm install`: use only when intentionally changing dependencies. Review and commit the resulting `package.json` and `package-lock.json` together.
- Do not delete or regenerate the lockfile as part of routine builds.

## Commands

- `npm run check`: run architecture, data-contract, template and router checks.
- `npm run lint`: run ESLint with zero warnings allowed.
- `npm run format`: format JavaScript, CSS, HTML, JSON and YAML with Prettier.
- `npm run format:check`: verify formatting across the same file set as `npm run format`.
- `npm run test:e2e`: run Playwright against Chromium, Firefox and WebKit.
- `npm run test:e2e:chromium`: run the Chromium project only.

Install the browser binaries with:

```sh
npx playwright install chromium firefox webkit
```

## CI and merge policy

The `Quality Checks` workflow runs static/data integrity, lint and formatting checks before the cross-browser E2E job. Both jobs must pass for a change to be considered ready to merge.

The repository-side protection for `main` must require these exact status checks:

1. `Static and data integrity`
2. `Cross-browser integration`

GitHub branch protection or repository rulesets are configured in repository settings; a workflow file alone cannot require its own status checks. Keep force pushes and branch deletion disabled for `main`.

The E2E suite includes axe-core WCAG A/AA semantic checks on representative routes. Automated scans do not replace manual keyboard, screen-reader, visual-contrast and assistive-technology testing.
