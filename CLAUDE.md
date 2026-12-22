# Chess

A chess game in French, played in the browser: a React app (`apps/web`), the Cloudflare Worker that
serves it with its accounts API (`apps/server`) and the rules of the game (`packages/rules`), in one
pnpm workspace.

## Never

- Never edit `docs/design/mockup/`: it is an export of the design canvas.
- Never add a gap to `docs/design/deviations.md`: it only keeps those written until 2026-12-08.
- Never run the five Playwright projects, `pnpm test:e2e` without a spec, `pnpm test:coverage` nor
  the whole CI locally: the coverage, the other browsers and every build belong to the CI, which
  runs the full suites on every push. Run locally only what the change touches (skill `run-chess`).

## Rules

- Code, comments, JSDoc, docs and commits are in English; text shown to players stays in French.
- New code comes with its tests: `pnpm test:coverage`, which the CI runs, fails under 100% of lines
  and functions of the `src/` of each app and package (thresholds in `vitest.config.js`).
- Every deviation of a ticket (a gap of the redesign, an unclear ticket, a step that needs the
  owner, a bug found outside the ticket, a part left undone) is a GitHub issue labelled
  `deviation`, a sub-issue of the ticket, opened through the `ticket-deviations` skill. Build its
  provisional choice, the closest to the design that is safe, and name the issue in the pull
  request.
- Wait for the CI with `gh pr checks <pr> --watch` as a background task, never with a loop or a
  watch in the foreground.
- A merge into `master` deploys the site: Cloudflare builds the Worker, no workflow does.

## Read before

- Running, building, testing or taking a screenshot of the app: the skill `run-chess`.
- Any change: the README, which describes the stack, the scripts, the structure, the deployment and
  more conventions. Read its "Conventions" section too.
- A new screen or a change of one: `docs/design/README.md` and `docs/architecture.md`.
- A technical decision: the ADRs of `docs/decisions/`, the reasons of the present choices.

## Rules that load by themselves

`packages/rules/CLAUDE.md` and the files of `.claude/rules/` load when you read or edit a file they
are about. Read one yourself when you plan such a change before you open a file, or make it with a
command, such as `pnpm add`:

| File                | About                                                                         |
| ------------------- | ----------------------------------------------------------------------------- |
| `chess-model.md`    | The model, `@chess/rules`, colors, squares, promotion, French labels          |
| `app-and-worker.md` | How the Worker serves the app, a new route, `_headers`, no inline code        |
| `redesign.md`       | What specifies a screen, and what to do when the design is wrong or silent    |
| `browser-tests.md`  | The entry of ADR 0007 for a change of a spec, thresholds in pixels on Linux   |
| `vitest-config.md`  | The `vitest.config.js` of a new app or package                                |
| `dependencies.md`   | The pinned pnpm, build scripts of a dependency, `PNPM_VERSION`                |
| `hosting.md`        | Workers Builds, the domain, the former host, what the workflows do not deploy |
