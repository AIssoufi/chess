# Tooling

The tools the agents use in parallel on this repository. The parts shared by every repository of
the owner are described on the
[Tooling](https://github.com/AIssoufi/AIssoufi/blob/main/docs/agentic-architecture/tooling.md)
page of the agentic architecture docs.

| Tool                 | Use on this repository                                                     |
| -------------------- | -------------------------------------------------------------------------- |
| Claude Code          | Runs the master, the designer and each ticket session, one session each    |
| tmux                 | The session `fleet`: one window per Claude session, named after it         |
| SendMessage          | The tool of Claude Code that carries the messages between sessions         |
| `playwright-cli`     | The headless browser of the checks, one browser session per ticket         |
| Remote Control       | The owner follows and answers the sessions from a phone                    |
| Worktrunk (`wt`)     | Creates and removes the Git worktree of each ticket, and gives its port    |
| GitHub CLI (`gh`)    | Issues, project fields, pull requests, checks and merges                   |
| Husky and commitlint | Commit format and ticket reference, locally and in CI                      |
| GitHub Actions       | The checks of each PR, the hourly live check and the GitHub Pages redirect |
| Workers Builds       | Builds the Worker of `apps/server`, deploys `master` and previews branches |
| Cloudflare Pages     | The former host, a fallback off the domain until its removal               |

## The fleet

Every Claude session runs on the owner's server, in its own window of the tmux session `fleet`,
named after the session: `super` for the super master above the masters of every repository,
`chess` for the master of this repository, `designer` for the designer and `CHESS-<n>` for each
ticket session. The master opens the window of a ticket with its session, and closes it once the
ticket is merged. The name of a window is also the address of its session: the sessions write to
each other with the SendMessage tool of Claude Code, sent to that name, as the one-line report of a
ticket session to its master or the answer to a deviation that the master passes on to the session
of its ticket. The owner follows the sessions and answers them from a phone with Remote Control.

The server has no screen, so a session checks its pages in a headless Chromium, Firefox or WebKit
that `playwright-cli` drives, in a browser session named after the ticket (see
[Reviews](reviews.md#browser-check)). What only iOS shows is checked in the iOS Simulator of the
owner's Mac.

Before the fleet, each session ran in a workspace of cmux, a terminal of the owner's Mac, which
also carried the messages between sessions and showed the app in a browser split beside the
terminal.

## Worktrees

Each ticket gets its own worktree, so the ticket sessions never share a working tree. The
repository has no `.config/wt.toml`, so Worktrunk runs no project hook: each session runs
`pnpm install` itself and, when it needs the app, starts Vite on the port of its branch
(`wt step eval '{{ branch | hash_port }}'`, `pnpm start --port <port>`) rather than the default
5173, which another session may hold.

## Commits

Three Husky hooks run on each commit:

- `pre-commit`: lint-staged, which runs ESLint on the staged JavaScript files, then Prettier;
- `prepare-commit-msg`: adds `Refs: CHESS-<n>` on a `CHESS-<n>` branch;
- `commit-msg`: commitlint, which requires Conventional Commits and that ticket reference
  ([#12](https://github.com/AIssoufi/chess/issues/12)); merge, revert, fixup and bot commits are
  exempt.

## Checks on a pull request

| Check                 | Workflow              | Checks                                                               |
| --------------------- | --------------------- | -------------------------------------------------------------------- |
| `check`               | `ci.yml`              | Audit, formatting, lint, tests with coverage and build on `.nvmrc`   |
| `test (node 24)`      | `ci.yml`              | Tests on Node.js 24                                                  |
| `playwright-version`  | `ci.yml`              | Reads the Playwright version of the lockfile for `e2e`               |
| `e2e`                 | `ci.yml`              | Browser tests in the Playwright image of that version                |
| `commitlint`          | `commit-messages.yml` | Each commit the base lacks, and the title                            |
| `actionlint`          | `actionlint.yml`      | The workflows, only when a pull request changes one                  |
| Workers Builds: chess | Git integration       | Builds the Worker of the branch and deploys it as a Worker Preview   |
| Cloudflare Pages      | Git integration       | Builds the branch for the fallback host and comments its preview URL |

[#45](https://github.com/AIssoufi/chess/pull/45) shows the checks of that time, before the second
Node.js job and the browser tests. The CI also runs on each push to `master`; the
[README](../../README.md#ci-and-deployment) lists the steps of each workflow.

## Deployment

The Worker of `apps/server` serves https://chess.issoufi.fr, its Custom Domain since 2026-12-16
([#283](https://github.com/AIssoufi/chess/issues/283)). Workers Builds, the Git integration of
Cloudflare Workers, builds it, deploys `master` to production and every other branch as a Worker
Preview with its own URL ([#282](https://github.com/AIssoufi/chess/issues/282)). Cloudflare Pages,
the host from [#28](https://github.com/AIssoufi/chess/pull/28) to 2026-12-08, stays as a fallback
until its removal ([#284](https://github.com/AIssoufi/chess/issues/284)): it still builds each
branch, but the domain no longer reaches it unless it is rolled back to Pages. The
`deploy.yml` workflow only publishes the page that redirects the old GitHub Pages URL. The
[README](../../README.md#ci-and-deployment) lists the settings.
