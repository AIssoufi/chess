# 2018 and 2019: gulp and Mocha

## May 2018: gulp, Mocha and a board held in the DOM

The first commit (`d1d7b71`) was a static page: `index.html`, one script and the styles, with no
`package.json`. Within the month the project gained:

- npm, with gulp, browser-sync, Mocha and `gh-pages` in `dependencies` and Babel in
  `devDependencies`;
- gulp 3 running browser-sync on `app/`, which reloaded the page on each change, without a build
  step;
- Mocha 5 with Babel 6 (`babel-register`, `babel-polyfill`, the `env` preset) to load the ES
  modules, and `mocha-jsdom`, added then removed the same day;
- `Plateau.js`, which kept the state of the game in the DOM: piece nodes, CSS classes and `data-`
  attributes;
- a `deploy` script that pushed `app/` to GitHub Pages with the `gh-pages` package.

The 3 tests had empty bodies and imported no game code: the rules needed a document to run.

| Figure                         | Before: `d1d7b71`, 2018-05-04 | After: `2839551`, 2018-05-15                    |
| ------------------------------ | ----------------------------- | ----------------------------------------------- |
| Direct dependencies            | 0, no `package.json`          | 8                                               |
| Install without `node_modules` | No install step               | 7.89 s (`npm ci`)                               |
| Dev server                     | None                          | Not measured: gulp 3 fails on Node.js 24        |
| Build                          | None                          | None, `app/` is served as it is                 |
| Tests                          | None                          | 3 with empty bodies, 0.65 s                     |
| JavaScript served, raw / gzip  | 544 B / 284 B, 1 file         | 21,340 B / 6,538 B, 10 files                    |
| CSS served, raw / gzip         | 1,854 B / 553 B               | 4,730 B / 1,382 B                               |
| Audit advisories               | None                          | 224 (64 critical, 125 high, 30 moderate, 5 low) |

## December 2019: a dependency bump, then a pause

Dependabot bumped the `npm` package, listed as a dependency, from 6.0.0 to 6.13.4 (#2). The
project then had no commit until March 2026. By then gulp 3 no longer ran on a current Node.js, and
the rules still had no test.

| Figure                         | Before: `2839551`, 2018-05-15                   | After: `59bf255`, 2019-12-28                    |
| ------------------------------ | ----------------------------------------------- | ----------------------------------------------- |
| Direct dependencies            | 8                                               | 8                                               |
| Install without `node_modules` | 7.89 s (`npm ci`)                               | 5.18 s (`npm ci`)                               |
| Tests                          | 3 with empty bodies, 0.65 s                     | 3 with empty bodies, 0.60 s                     |
| Audit advisories               | 224 (64 critical, 125 high, 30 moderate, 5 low) | 181 (47 critical, 100 high, 29 moderate, 5 low) |
