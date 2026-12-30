# Chess

A chess game in French, played in the browser: a React app (`apps/web`), the Cloudflare Worker that
serves it with its accounts API (`apps/server`) and the rules of the game (`packages/rules`), in one
pnpm workspace.

## Never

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
- A merge into `master` deploys the site: Cloudflare builds the Worker, no workflow does.

## Read before

- Running, building, testing or taking a screenshot of the app: the skill `run-chess`
  (`.claude/skills/run-chess/SKILL.md`).
- Any change: `docs/conventions.md`. The README lists the other pages of `docs/`, with when to read
  each one.
- A new screen or a change of one: its mockup in the design artifact of the project, the only source
  of the design, and `docs/architecture/web-app.md`.
- The API, the data or online play: the page that `docs/architecture.md` names for it.
- A technical decision: the ADRs of `docs/decisions/`, the reasons of the present choices.

## Rules of some files only

`packages/rules/AGENTS.md` and the files of `.claude/rules/` hold the rules of some files. Claude
Code loads each one when it reads or edits a file it is about, but not when a command, such as
`pnpm add`, makes the change: read it yourself then, or when you plan the change before you open a
file. Any other agent reads, before it changes a file, each one that covers it:
`packages/rules/AGENTS.md` for the files of `packages/rules/`, and for the others the paths that
`grep -A9 '^paths:' .claude/rules/*.md` lists.

- `chess-model.md`: the model, `@chess/rules`, colors, squares, promotion, French labels.
- `app-and-worker.md`: how the Worker serves the app, a new route, `_headers`, no inline code.
- `redesign.md`: what specifies a screen, and what to do when the design is wrong or silent.
- `browser-tests.md`: where a change of a spec is described, thresholds in pixels on Linux.
- `vitest-config.md`: the `vitest.config.js` of a new app or package.
- `dependencies.md`: the pinned pnpm, build scripts of a dependency, `PNPM_VERSION`.
- `hosting.md`: Workers Builds, the domain, the former host, what the workflows do not deploy.
