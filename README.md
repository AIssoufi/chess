# Chess

A chess game in the browser, in React, for two players on one screen or against the computer, a
Stockfish engine that runs in the page, at eight levels. It plays every rule: castling, en passant,
promotion, check, checkmate, stalemate and the draw rules (insufficient material, fifty moves,
threefold repetition). The moves show in a list, in French algebraic notation; the players may take
back a move, agree to a draw or resign, and find the game they left after a reload, the local one
and the one against the computer. The app works offline once loaded, and installs as an app.

**Live demo:** https://chess.issoufi.fr

<p align="center">
  <img src="docs/screenshot.webp" alt="A local game after 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5, listed in the move list beside the board: f8 and c5, the squares of the last move, are tinted; the white knight on f3 is selected, dots mark its empty targets and a ring marks its capture on e5" width="800">
</p>

## Tech stack

| Part                 | Tools                                                  |
| -------------------- | ------------------------------------------------------ |
| Rules of the game    | JavaScript (ES modules) with JSDoc, no framework       |
| App                  | React 19, React Router 8, TanStack Query 5, Vite 8     |
| Computer             | Stockfish 19, in a Web Worker                          |
| Offline and install  | vite-plugin-pwa 2, Workbox 7                           |
| Server               | Cloudflare Workers, D1 and Durable Objects, Wrangler 4 |
| Accounts             | Better Auth 1.7, with e-mails sent by Resend           |
| Unit tests           | Vitest 5, happy-dom 21, Testing Library 16             |
| Browser tests        | Playwright 1.65, in Chromium, Firefox and WebKit       |
| Quality              | ESLint 10, Prettier 3, Husky, lint-staged, commitlint  |
| Packages and runtime | pnpm 12 with a workspace, Node.js 26                   |

## Getting started

Prerequisites:

- Node.js 26 (`.nvmrc`) or newer: `pnpm install` warns on an older one;
- pnpm 12.16.1, pinned by the `packageManager` field of `package.json`.

```bash
pnpm install    # install the dependencies and the Git hooks
pnpm start      # dev server of the app on http://localhost:5173/
pnpm build      # production build of the app in dist/
pnpm preview    # serve dist/ on http://localhost:4173/
```

The accounts need the Worker, which serves the app and its API together:

```bash
pnpm --filter @chess/server dev      # on port 5173
pnpm --filter @chess/server build    # what the deployment builds
```

[Set up the accounts](docs/accounts-setup.md) gives its database and its secrets.

## Test

```bash
pnpm vitest related --run <changed files>                      # unit tests of what you change
pnpm exec playwright install chromium                          # once, before the browser tests
pnpm test:e2e e2e/local-game.spec.js --project=chromium        # one browser spec
pnpm lint && pnpm format:check
```

The CI runs the whole suite, with the coverage and the five browser projects, on every pull request.
[Scripts](docs/scripts.md) lists the other commands.

## Deploy

A merge into `master` deploys the site: Cloudflare Workers Builds builds the Worker with the app and
puts it online. Every other branch gets a preview with its own URL. No workflow of GitHub deploys
the site. [Deployment](docs/deployment.md) gives the settings, and how to roll back.

## Structure

| Folder                   | What it holds                                                          |
| ------------------------ | ---------------------------------------------------------------------- |
| `apps/web/`              | The React app: screens, computer engine, settings, service worker      |
| `apps/server/`           | The Cloudflare Worker: serves the app and the API of the accounts      |
| `packages/rules/`        | The rules of chess, without DOM or network                             |
| `e2e/`                   | Browser tests                                                          |
| `test/`                  | Tests of the tooling                                                   |
| `docs/`                  | Documentation, listed below                                            |
| `redirect/`              | Page that redirects the old GitHub Pages URL                           |
| `commitlint/`, `.husky/` | Commit rules and Git hooks                                             |
| `.github/`               | Workflows, Dependabot, issue forms                                     |
| `.claude/`               | Rules and skill of the Claude Code agents that maintain the repository |

[Project structure](docs/project-structure.md) goes down to the modules.

## Documentation

To work on the code:

| Page                                              | Read it when                                                  |
| ------------------------------------------------- | ------------------------------------------------------------- |
| [conventions.md](docs/conventions.md)             | You change anything: commits, linting, dependencies, styles   |
| [project-structure.md](docs/project-structure.md) | You look for the folder of a piece of code                    |
| [scripts.md](docs/scripts.md)                     | You look for a script or its options                          |
| [unit-tests.md](docs/unit-tests.md)               | You write or run a Vitest test                                |
| [browser-tests.md](docs/browser-tests.md)         | You write or run a Playwright spec, or refresh the screenshot |
| [rules-api.md](docs/rules-api.md)                 | You use the SAN, FEN, UCI or PGN functions of `@chess/rules`  |
| [accounts.md](docs/accounts.md)                   | You change the API of the accounts, or how the app calls it   |
| [offline.md](docs/offline.md)                     | You change the service worker, the manifest or the icons      |
| [response-headers.md](docs/response-headers.md)   | You add a resource, a page or a header                        |

To run the site:

| Page                                            | Read it when                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| [ci.md](docs/ci.md)                             | You change a workflow, or a check of a pull request fails         |
| [deployment.md](docs/deployment.md)             | You change the Worker settings or the deployment, or roll it back |
| [accounts-setup.md](docs/accounts-setup.md)     | You need the database, the secrets or a migration of the accounts |
| [account-deletion.md](docs/account-deletion.md) | A player asks to have an account deleted                          |
| [domain.md](docs/domain.md)                     | You touch the domain `chess.issoufi.fr`                           |
| [cloudflare-pages.md](docs/cloudflare-pages.md) | You touch the former host, until its removal                      |
| [monitoring.md](docs/monitoring.md)             | The site is down, an alert came, or the page title changes        |

To understand the choices:

| Page                                              | Read it when                                            |
| ------------------------------------------------- | ------------------------------------------------------- |
| [architecture.md](docs/architecture.md)           | You add a screen or a feature of the redesign           |
| [decisions/](docs/decisions/)                     | You make a technical decision, or ask why one was made  |
| [design/README.md](docs/design/README.md)         | You build or change a screen: its mockup and its tokens |
| [design/deviations.md](docs/design/deviations.md) | You meet a gap of the redesign written until 2026-12-08 |
| [evolution.md](docs/evolution.md)                 | You want the history of the tools since 2018            |

How Claude Code agents maintain the repository:

| Page                                                        | Read it when                                           |
| ----------------------------------------------------------- | ------------------------------------------------------ |
| [CLAUDE.md](CLAUDE.md)                                      | You start an agent here: the rules it always loads     |
| [run-chess](.claude/skills/run-chess/SKILL.md)              | You start, sign in to or check the app, step by step   |
| [overview.md](docs/ai-workflow/overview.md)                 | You want the path from an issue to a deployment        |
| [roles.md](docs/ai-workflow/roles.md)                       | You ask who does what                                  |
| [ticket-lifecycle.md](docs/ai-workflow/ticket-lifecycle.md) | You take a ticket, or open a `deviation` issue         |
| [tooling.md](docs/ai-workflow/tooling.md)                   | You change a hook, a rule or a tool of the agents      |
| [reviews.md](docs/ai-workflow/reviews.md)                   | You review a pull request                              |
| [journal.md](docs/ai-workflow/journal.md)                   | You want what changed in this workflow, and why        |
| [deviations/README.md](docs/deviations/README.md)           | You are the designer and answer a deviation, in French |

## License

The code is under the [PolyForm Strict License 1.0.0](LICENSE). You may read it, download it and run
it for a noncommercial purpose. You may not change it, publish it again or sell it.
[ADR 0019](docs/decisions/0019-license-the-code-under-polyform-strict.md) says why, and what stays
under the former license, MIT.

This license does not cover what comes from others:

- Stockfish, the engine of the computer, stays under the GNU GPL version 3, whose text the site
  serves beside it as `/engine/COPYING`;
- the font of the chess pieces, Noto Sans Symbols 2, is under the
  [SIL Open Font License 1.1](apps/web/src/design-system/fonts/noto-sans-symbols-2-OFL.txt);
- the dependencies keep their own licenses.
