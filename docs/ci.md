# Continuous integration

- **CI** (`ci.yml`): on every pull request and push to `master`, runs three jobs, the last one once
  per Playwright project; `check` and `e2e` install with the frozen lockfile first:
  - `check`: compares the projects of `playwright.config.js` with the matrix of `e2e`, then runs
    `pnpm audit --audit-level high` (which fails on an advisory of high or critical severity),
    `pnpm format:check`, `pnpm lint`, `pnpm test:coverage` (which fails under the coverage
    thresholds), `pnpm build`, the build of the React app that Pages makes, and
    `pnpm --filter @chess/server build`, the build of the Worker and of the app it serves, on the
    Node.js version of `.nvmrc` (26);
  - `playwright-version`: reads the exact `@playwright/test` version of the lockfile;
  - `e2e (chromium)`, `e2e (firefox)`, `e2e (webkit)`, `e2e (mobile-webkit)` and
    `e2e (mobile-chromium)`: `pnpm test:e2e --project=<project>` in parallel, in the official
    Playwright image of that version, which ships the browsers and their system libraries. A bump
    of the package moves the image with it, and the jobs fail while no image exists for the new
    version. Their log gives one line per test with its duration.
- **Commit messages** (`commit-messages.yml`): on every pull request, and when its title changes,
  runs commitlint on each commit that the base branch lacks, and on the title with
  `commitlint/pr-title.config.js`, which needs no ticket reference.
- **Actionlint** (`actionlint.yml`): on every pull request that changes a file of
  `.github/workflows/`, lints the workflows, and the scripts of their `run` steps with shellcheck,
  using the official actionlint binary checked against its SHA-256.
- **Measure** (`measure.yml`): on a push to a `*-measure` ref and nothing else, runs the throwaway
  `e2e/zz-measure.spec.js` on `webkit` and `chromium` in the Playwright image of the lockfile, and
  uploads `test-results` as an artifact. It measures a layout on Linux WebKit, which macOS does not
  reproduce; `.claude/rules/browser-tests.md` gives the steps.
- **Dependabot** (`.github/dependabot.yml`): each week, one pull request bumps the GitHub Actions,
  one bumps the npm packages within their major, and each new major of a package gets its own.
  Their commits and titles start with `ci(deps):`, `build(deps):` or `build(deps-dev):` and a
  capitalized `Bump`, which the commit and title checks let through; other capitalized subjects
  still fail.
