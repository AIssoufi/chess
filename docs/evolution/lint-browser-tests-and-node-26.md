# 2026: ESLint, Playwright and Node.js 26

## October 2026: ESLint

Prettier checked the formatting, but nothing read the code itself, so ESLint 10 now lints every
JavaScript file in the CI, and the dead DOM controller of the 2018 version is gone.

| Figure                                      | Before    | After   |
| ------------------------------------------- | --------- | ------- |
| Lines of JavaScript under `app/`            | 1,159     | 902     |
| Built JavaScript (`dist/assets`), gzipped   | 3,603 B   | 3,724 B |
| ESLint findings (29 files before, 34 after) | 0         | 0       |
| `pnpm lint` run time (warm cache)           | no script | 0.49 s  |

Decision: [0006. Lint the code with ESLint](../decisions/0006-lint-with-eslint.md)

## October 2026: Playwright

happy-dom lays nothing out, so the layout was only checked by hand. Playwright now plays the
built game in Chromium and WebKit at four screen sizes, and the CI runs it after the build.

Measured on 2026-10-27.

| Figure                                   | Before    | After                                                                                   |
| ---------------------------------------- | --------- | --------------------------------------------------------------------------------------- |
| Browser tests (Chromium and WebKit)      | none      | 30, 4 of them `test.fixme`                                                              |
| `pnpm test:e2e` run time (median, built) | no script | 6.0 s                                                                                   |
| Duration of the CI `check` job (median)  | 32 s      | 89 s (101 s and 76 s, [#100](https://github.com/AIssoufi/chess/pull/100) and its merge) |

The CI then installed the system libraries of the browsers from apt on every run, and a slow apt
mirror stalled or timed out the `check` job. #110 moved the browser tests to an `e2e` job in the
official Playwright image of the lockfile's version, with no apt step.

| Figure (CI, 2026-10-27)       | Before #110                  | After #110                            |
| ----------------------------- | ---------------------------- | ------------------------------------- |
| `check` job                   | 70 s (median of 3, `master`) | 22 s and 32 s (2 runs)                |
| Playwright system libraries   | 28 s to 47 s from apt        | none, in the image                    |
| `e2e` job (image pull, tests) | inside `check`               | 70 s (39 s pull, 15 s tests), 1 run   |
| Longest path of the CI run    | `check`, 70 s                | `playwright-version` then `e2e`, 77 s |

Decision: [0007. Test the layout and a game in a browser
with Playwright](../decisions/0007-test-in-a-browser-with-playwright.md)

## October 2026: Node.js 26

Node.js 24 entered maintenance and Node.js 26 became Active LTS, so `.nvmrc`, the CI and the
Cloudflare Pages build moved to 26, and a second CI job keeps the tests running on 24.

Measured on 2026-10-29.

| Figure                                  | Before (Node.js 24)       | After (Node.js 26)                                                                     |
| --------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| Install (warm store)                    | 0.4 s                     | 0.4 s                                                                                  |
| Build                                   | 0.2 s                     | 0.2 s                                                                                  |
| JavaScript built, raw / gzip            | 24,488 B / 8,048 B        | 24,488 B / 8,048 B                                                                     |
| CSS built, raw / gzip                   | 10,658 B / 3,383 B        | 10,658 B / 3,383 B                                                                     |
| `pnpm test` run time                    | 4.4 s                     | 3.9 s, within the range of the runs                                                    |
| Duration of the CI `check` job (median) | 40 s (3 runs of `master`) | 34 s (28 s and 40 s, [#130](https://github.com/AIssoufi/chess/pull/130) and its merge) |

Decision: [0008. Move the project to Node.js 26](../decisions/0008-move-to-node-26.md)
