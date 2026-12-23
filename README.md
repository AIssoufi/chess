# Chess

A chess game in the browser, in React, for two players on one screen or against the computer, a
Stockfish engine that runs in the page, at six levels. It plays every rule: castling, en passant,
promotion, check, checkmate, stalemate and the draw rules (insufficient material, fifty moves,
threefold repetition). The moves show in a list, in French algebraic notation; the players may take
back a move, agree to a draw or resign, and find the local game they left after a reload. The app
works offline once loaded, and installs as an app.

**Live demo:** https://chess.issoufi.fr

<p align="center">
  <img src="docs/screenshot.webp" alt="A local game after 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5, listed in the move list beside the board: f8 and c5, the squares of the last move, are tinted; the white knight on f3 is selected, dots mark its empty targets and a ring marks its capture on e5" width="800">
</p>

## Tech stack

| Tool                           | Role                                                        |
| ------------------------------ | ----------------------------------------------------------- |
| JavaScript (ES modules)        | Rules of the game in `packages/rules`, no framework         |
| React 19, React Router 8       | Interface of the app in `apps/web`                          |
| TanStack Query 5               | Account of the session and the requests of the accounts     |
| Fontsource fonts               | Self-hosted fonts of the texts and of the chess pieces      |
| vite-plugin-pwa 2, Workbox 7   | Service worker of `apps/web`, which keeps it for offline    |
| sharp 0.35                     | Icons of `apps/web`, drawn from the logo at build time      |
| Vite 8                         | Dev server and production build                             |
| Vitest 5, happy-dom 21         | Unit tests, with a DOM for the UI                           |
| Testing Library 16             | Component tests of the React app                            |
| Playwright 1.64                | Browser tests in Chromium, Firefox and WebKit, on the build |
| Prettier 3                     | Code formatting                                             |
| ESLint 10                      | Linting, with the recommended rules and those of React      |
| Husky, lint-staged, commitlint | Git hooks: formatting, linting, commit format               |
| pnpm 12, Node.js 26            | Package manager, with a workspace, and runtime              |
| Cloudflare Workers, Wrangler 4 | Hosting: the Worker of `apps/server` serves the site        |
| Cloudflare Vite plugin         | Builds the Worker and the app, runs them in workerd         |
| Cloudflare Vitest plugin       | Tests of the Worker, in workerd                             |
| Better Auth 1.7                | Accounts of the Worker: e-mail and password, sessions       |
| Cloudflare D1, Durable Objects | Database of the accounts; hashing of their passwords        |
| Resend                         | E-mails of the accounts, through its HTTP API               |
| Cloudflare Pages               | Former host, a fallback off the domain until its removal    |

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

## Documentation

| Page                                              | Read it when                                                  |
| ------------------------------------------------- | ------------------------------------------------------------- |
| [scripts.md](docs/scripts.md)                     | You look for a script or its options                          |
| [project-structure.md](docs/project-structure.md) | You look for the folder of a piece of code                    |
| [conventions.md](docs/conventions.md)             | You change anything: commits, linting, dependencies, styles   |
| [unit-tests.md](docs/unit-tests.md)               | You write or run a Vitest test                                |
| [browser-tests.md](docs/browser-tests.md)         | You write or run a Playwright spec, or refresh the screenshot |
| [rules-api.md](docs/rules-api.md)                 | You use the SAN, FEN, UCI or PGN functions of `@chess/rules`  |
| [ci.md](docs/ci.md)                               | You change a workflow, or a check of a pull request fails     |
| [deployment.md](docs/deployment.md)               | You change how the site is deployed, or roll it back          |
| [domain.md](docs/domain.md)                       | You touch the domain `chess.issoufi.fr`                       |
| [cloudflare-pages.md](docs/cloudflare-pages.md)   | You touch the former host, until its removal                  |
| [response-headers.md](docs/response-headers.md)   | You add a resource, a page or a header                        |
| [monitoring.md](docs/monitoring.md)               | The site is down, an alert came, or the page title changes    |
| [offline.md](docs/offline.md)                     | You change the service worker, the manifest or the icons      |
| [accounts.md](docs/accounts.md)                   | You change the API of the accounts, or how the app calls it   |
| [accounts-setup.md](docs/accounts-setup.md)       | You need the database, the secrets or a migration             |

[docs/ai-workflow/](docs/ai-workflow/overview.md) explains how Claude Code agents maintain this
repository, from an issue to a deployment. [CLAUDE.md](CLAUDE.md) holds the few rules that each of
their sessions loads, `.claude/rules/` and `packages/rules/CLAUDE.md` those that load with the files
they are about, and the skill [run-chess](.claude/skills/run-chess/SKILL.md) the commands to start
and check the app.

The redesign of the game is specified in [docs/design/](docs/design/README.md), its mockup and
design system, and in [docs/architecture.md](docs/architecture.md), with the decision records 0011
to 0018. The deviations of each ticket, the gaps between the design and the build included, are
GitHub issues labelled `deviation`, which the designer and the owner answer on GitHub:
[docs/ai-workflow/ticket-lifecycle.md](docs/ai-workflow/ticket-lifecycle.md) describes them, and
[docs/deviations/README.md](docs/deviations/README.md) is the designer's guide, in French.
[docs/design/deviations.md](docs/design/deviations.md) keeps the gaps of the redesign written
until 2026-12-08, and the decision taken on each one.

## History

[docs/evolution.md](docs/evolution.md) traces the tools and the architecture since 2018.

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
