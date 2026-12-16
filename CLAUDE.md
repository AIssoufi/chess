# CLAUDE.md

Conventions and pitfalls for agents. The README describes the stack, the scripts, the structure,
the deployment and more conventions: read its "Conventions" section too.

## Tooling

- The Worker of `apps/server` serves the site: Workers Builds, set up in the Cloudflare dashboard,
  builds it with `pnpm --filter @chess/server build` and runs its `deploy` script on `master` (see
  "Worker settings" in the README). No workflow deploys it: `.github/workflows/deploy.yml` only
  publishes the page that redirects the old GitHub Pages URL. `chess.issoufi.fr` is a Custom
  Domain of the Worker, set in the dashboard and not in `wrangler.jsonc`, whose lack of `routes`
  keeps it and the `workers.dev` URL at each deployment (see "Domain" in the README). Cloudflare
  Pages, the former host, still builds the root `pnpm build`, the app of `apps/web`, and stays as
  a fallback that the domain no longer reaches until its removal (#284).
- The Worker builds the React app of `apps/web` itself, with the plugins of
  `apps/web/vite.config.js` and the Cloudflare Vite plugin of `apps/server/vite.config.js`, serves
  its page on every route of the app and a 404 elsewhere, and the browser tests run against that
  build in workerd: a change of the app or of `_headers` reaches them without a step of its own. A
  new route of the app goes in `ROUTE_PATHS` of `apps/web/src/routes/constants.js`, which the
  Worker reads too.
- `apps/web/public/_headers` sets the headers of every response of the static assets, the page of
  each route included, on the Worker as on Pages, but not of a response that the code of the Worker
  builds itself: set those in the Worker.
- pnpm is pinned by `packageManager`; no dependency runs build scripts. If one ever must, allow it
  in `allowBuilds` of `pnpm-workspace.yaml`, never in `package.json`; a new one that only checks
  its binary, as `esbuild` and `workerd` do, is listed there as `false`.
- A change of `packageManager` needs the same version in `PNPM_VERSION` of the Cloudflare Pages
  settings, outside the repository, as long as the Pages project exists: say so in the pull request,
  so that the owner changes it. Workers Builds reads `packageManager` itself.

## Local checks

- Run locally only what the change touches; the CI runs the full suites on every push. That is
  ESLint and Prettier on the changed files, their tests (`pnpm vitest related --run <files>`) or
  those of the project you touch (`pnpm test --project <web|server|rules|tooling>`), the specs you
  add or change, alone, on desktop Chromium (`pnpm test:e2e <specs> --project=chromium`), and a
  build only when the change can break it (`pnpm --filter @chess/server build`).
- Never run the five Playwright projects, `pnpm test:e2e` without a spec, `pnpm test:coverage` nor
  the whole CI locally: the coverage, the other browsers and every build belong to the CI, so
  Firefox and WebKit need no install (`pnpm exec playwright install chromium`).
- On the shared server, a build or a browser test run goes through
  `~/.claude/skills/verify-and-merge/scripts/heavy.sh`, in the background. Outside the CI, Vitest
  runs two workers at most and Playwright one (`vitest.workers.js`, `playwright.config.js`).
- Wait for the CI with `gh pr checks <pr> --watch` as a background task, never with a loop or a
  watch in the foreground.

## Conventions

- `packages/rules/src/Chessboard.js` is the model and holds every rule; it never touches the DOM.
  The app reads it through the game sources of `apps/web/src/game/sources/` after each move.
  `packages/rules/src/pieces/*.js` only hold the Unicode symbol and the starting squares, never
  movement.
- The app and its tests import the rules from `@chess/rules`, whose `src/index.js` lists the
  public API; a value missing there is added to it, never imported from a path inside the package.
  `packages/rules` imports nothing from `apps/` and holds no French text shown to players, the piece
  letters of the French SAN aside, nor page selector, and ESLint gives its sources no browser or
  Node.js global.
- Code, comments, JSDoc, docs and commits are in English; text shown to players stays in French.
  A value that reaches the page goes through a French label, such as `SIDE_LABELS` or
  `SPECIAL_MOVE_LABELS` of `apps/web/src/game/labels/constants.js`, never the English value
  itself.
- `color` is `'white'` or `'black'`, nothing else; piece types are `king`, `queen`, `rook`,
  `bishop`, `knight` and `pawn`.
- Squares are lowercase algebraic notation, `'a1'` to `'h8'`, and the keys of the `board` Map.
- Pawn direction: `getPawnDirection(color)` of `packages/rules/src/colors/utils.js`, white moves
  toward higher ranks; the opponent is `getOpponent(color)`, never an inline ternary.
- A change of what a spec of `e2e/` checks, or of its viewports, adds its `Update of <date> (#n)`
  entry to ADR 0007 in the same pull request.

## Redesign

- The redesign is specified in [docs/design/](docs/design/README.md) (mockup, screenshots,
  design system, tokens) and [docs/architecture.md](docs/architecture.md), with
  ADRs 0011 to 0018. The mockup's inline styles and copy are a picture, not code: build with the
  tokens and the `ec-` classes, and fix the French punctuation spaces.
- When what you build differs from the mockup, the design system or the architecture, or when
  they are wrong, unclear or silent, do not decide alone: that gap is a deviation like any other.
- Every deviation of a ticket (a gap of the redesign, an unclear ticket, a step that needs the
  owner, a bug found outside the ticket, a part left undone) is a GitHub issue labelled
  `deviation`, a sub-issue of the ticket, opened through the `ticket-deviations` skill. Build its
  provisional choice, the closest to the design that is safe, and name the issue in the pull
  request. `docs/design/deviations.md` only keeps the gaps written until 2026-12-08: never add
  one to it.
- Never edit `docs/design/mockup/`: it is an export of the design canvas.

## Pitfalls

- `_leavesKingInCheck` of `Chessboard.js` deletes and re-inserts Map keys to simulate a move,
  which moves them to the end of the Map. Iterate over a snapshot (`[...this.board.entries()]`)
  whenever a loop calls it, as `_hasNoLegalMove` does, or the loop never ends.
- A pawn reaching the last rank leaves a pending promotion in `promotionSquare`, and `move`
  returns `null` until `promote` resolves it.
- `pnpm test:coverage`, which the CI runs, fails under 100% of lines and functions of the `src/`
  of each app and package (thresholds in `vitest.config.js`): new code comes with its tests.
- The `vitest.config.js` of a new app or package sets `maxWorkers: getMaxWorkers(process.env)`
  of `vitest.workers.js`, as the others do: a file-based project does not inherit it from the root
  config, and Vitest refuses to run together projects whose `maxWorkers` differ.
- The Content Security Policy of `apps/web/public/_headers` forbids inline code: a page holds no
  `<style>`, `style` attribute, inline script nor event handler attribute. The browser tests apply
  that policy and fail on any console error, a blocked style or script included.
- WebKit on the Linux CI image lays text out differently from WebKit on macOS (a taller line
  height), so measure any threshold in pixels on Linux too: write a throwaway
  `e2e/zz-measure.spec.js` that saves to `testInfo.outputPath()`, commit it after
  `git switch --detach` with its `Refs:` line by hand, push that commit with
  `git push origin HEAD:refs/heads/<KEY>-measure` and read the `test-results` artifact of
  `measure.yml`. That commit never goes on the ticket branch; delete the ref afterwards with
  `git push origin --delete <KEY>-measure`.
