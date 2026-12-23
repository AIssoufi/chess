# 2026: Vite, pnpm, the CI and Cloudflare Pages

## March 2026: Vite, Vitest, pnpm and a board model

One commit (`0900ff4`, 25 files, +3,648 / -9,039 lines) replaced the whole stack: Vite builds and
serves the page, Vitest runs the tests, pnpm installs the packages, and `Echiquier.js` holds the
board and the full rules without DOM. Prettier, Husky and commitlint came in the same commit. A
GitHub Actions workflow then built the game on each push and published it to GitHub Pages under
`/chess/` (`1fc4c4a`, `c65212a`). The next step came because the site could not take a root
domain, custom headers or a preview per branch, and nothing checked a change before `master`.

| Figure                         | Before: `59bf255`, gulp, Mocha, npm      | After: `c65212a`, Vite 5, Vitest 2, pnpm |
| ------------------------------ | ---------------------------------------- | ---------------------------------------- |
| Direct dependencies            | 8                                        | 7                                        |
| Install without `node_modules` | 5.18 s (`npm ci`)                        | 0.87 s                                   |
| Lockfile lines                 | 8,395                                    | 1,826                                    |
| Dev server start               | Not measured: gulp 3 fails on Node.js 24 | 104 ms (Vite's "ready in")               |
| Build, wall clock              | No build step                            | 0.46 s (Vite: 140 ms)                    |
| Tests                          | 3 with empty bodies, 0.60 s              | 25 in 1 file, 1.18 s                     |
| JavaScript served, raw / gzip  | 21,340 B / 6,538 B, 10 files             | 10,937 B / 3,543 B, 1 file               |
| CSS served, raw / gzip         | 4,730 B / 1,382 B                        | 4,063 B / 1,338 B                        |
| Audit advisories               | 181                                      | 30 (3 critical, 18 high, 9 moderate)     |
| Deploy                         | By hand, `npm run deploy`                | 39 s, GitHub Actions run 23566193547     |

Decisions:

- [0001. Build and serve the game with Vite](../decisions/0001-build-with-vite.md)
- [0002. Run the tests with Vitest](../decisions/0002-test-with-vitest.md)
- [0003. Keep the board state in a model without DOM](../decisions/0003-keep-the-board-state-in-a-model.md)
- [0004. Manage the packages with pnpm](../decisions/0004-manage-packages-with-pnpm.md)
- [0009. Format with Prettier and check commits with Husky, lint-staged and commitlint](../decisions/0009-format-and-check-commits.md)

## October 2026: pinned toolchain, CI and Cloudflare Pages

#18 pinned pnpm 12.14.0 (`packageManager`) and Node.js 24 (`.nvmrc`), moved the build allowlist
to `pnpm-workspace.yaml`, and added a CI that runs the Prettier check, the tests and the build on
each pull request. #28 moved the hosting to Cloudflare Pages at `https://chess.issoufi.fr`, with a
preview per branch, and turned GitHub Pages into a redirect. Later pull requests checked the
commit messages (#31), upgraded Vite to 8 and Vitest to 5 (#34), added Dependabot (#36) and
tested the UI controller in happy-dom (#39). The next step came because no tool checked the code
beyond its formatting.

| Figure                         | Before: `c65212a`, GitHub Pages | After: `7d734a8`, Cloudflare Pages      |
| ------------------------------ | ------------------------------- | --------------------------------------- |
| Direct dependencies            | 7                               | 11                                      |
| Install without `node_modules` | 0.87 s                          | 0.66 s                                  |
| Lockfile lines                 | 1,826                           | 1,615                                   |
| Dev server start               | 104 ms (Vite 5)                 | 89 ms (Vite 8)                          |
| Build, wall clock              | 0.46 s (Vite: 140 ms)           | 0.33 s (Vite: 77 ms)                    |
| Tests                          | 25 in 1 file, 1.18 s            | 196 in 7 files, 7.42 s (5.53 to 10.18)  |
| JavaScript served, raw / gzip  | 10,937 B / 3,543 B              | 11,150 B / 3,603 B                      |
| CSS served, raw / gzip         | 4,063 B / 1,338 B               | 5,129 B / 1,661 B                       |
| Audit advisories               | 30                              | 0                                       |
| `cache-control` of JavaScript  | `max-age=600`, on the redirect  | `public, max-age=31536000, immutable`   |
| Checks on a pull request       | None                            | Prettier, tests, build, commit messages |

The test suite grew from 25 to 196 tests, among them the tests of the commit message hook, which
run Git in temporary repositories.

#34 measured its own step, Vite 5.4.21 to 8.3.4 and Vitest 2.1.9 to 5.0.5, on 5865d1b and
b1f9633: `pnpm audit` from 17 advisories to 0, Vite's "built in" from 109 ms to 49 ms, the dev
server's "ready in" from 104 ms to 81 ms, the JavaScript from 11,206 B / 3,696 B to
10,903 B / 3,527 B. It is a version upgrade, so it has no decision record.

Decisions:

- [0005. Host the game on Cloudflare Pages](../decisions/0005-host-on-cloudflare-pages.md)
- [0010. Run CI on GitHub Actions](../decisions/0010-run-ci-on-github-actions.md)
