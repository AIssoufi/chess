# Continuous integration

No workflow deploys the site: Cloudflare builds it (see [Deployment](deployment.md)).
[Monitoring](monitoring.md) describes the hourly `live-check.yml`.

## CI (`ci.yml`)

On every pull request and every push to `master`:

| Job                  | What it does                                                                     |
| -------------------- | -------------------------------------------------------------------------------- |
| `check`              | The checks below, on the Node.js version of `.nvmrc`                             |
| `playwright-version` | Reads the exact `@playwright/test` version of the lockfile                       |
| `e2e (<project>)`    | `pnpm test:e2e --project=<project>`, one job per Playwright project, in parallel |

`check` and `e2e` install with the frozen lockfile. The steps of `check`:

1. the projects of `playwright.config.js` are those of the matrix of `e2e`;
2. `pnpm audit --audit-level high`, which fails on an advisory of high or critical severity;
3. `pnpm format:check`, then `pnpm lint`;
4. `pnpm test:coverage`, which fails under the coverage thresholds;
5. `pnpm build`, the build of the app that Pages makes;
6. `pnpm --filter @chess/server build`, the build of the Worker and of the app it serves.

The `e2e` jobs run in the official Playwright image of the version of the lockfile, which ships the
browsers and their system libraries. A bump of the package moves the image with it, and the jobs
fail while no image exists for the new version. Their log gives one line per test, with its
duration.

## The other workflows

| Workflow              | Runs on                                   | What it does                                                                                       |
| --------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `commit-messages.yml` | A pull request, or a change of its title  | commitlint on each commit that the base lacks, and on the title, which needs no ticket             |
| `actionlint.yml`      | A pull request that changes a workflow    | actionlint, checked against its SHA-256, with shellcheck on the `run` steps                        |
| `measure.yml`         | A push to a `*-measure` ref, nothing else | Runs the throwaway `e2e/zz-measure.spec.js` on `webkit` and `chromium`, and uploads `test-results` |

`measure.yml` measures a layout on the WebKit of Linux, which macOS does not reproduce:
`.claude/rules/browser-tests.md` gives the steps.

## Dependabot

Each week, `.github/dependabot.yml` opens one pull request for the GitHub Actions, one for the npm
packages within their major, and one for each new major of a package. Their commits and titles start
with `ci(deps):`, `build(deps):` or `build(deps-dev):` and a capitalized `Bump`, which the commit
and title checks let through; other capitalized subjects still fail.
