# AI agent workflow

Since October 2026 this repository is maintained by [Claude Code](https://claude.com/claude-code)
sessions working for its owner. Most commits and pull requests from then on were written by an
agent. Since December 2026, one master session keeps the tickets moving, and one session handles
each ticket from its issue to its merge.

## In short

- The **owner** decides what the game should become, sets the priorities and settles the design
  questions the sessions record.
- A **master session** starts one ticket session per issue, by priority, with a single instruction,
  and removes the finished worktrees. It never writes code and never merges.
- Each **ticket session** implements one ticket in its own Git worktree, checks it in a browser,
  writes its tests, opens the pull request and merges it once every check is green.
- Every change goes through an issue, a branch named after it, a pull request and the CI before it
  reaches `master`, which Cloudflare Pages deploys.

## Why

- **Parallel work without collisions**: one worktree and one branch per ticket, so several
  sessions can change the code at once. For example, the page metadata of
  [#40](https://github.com/AIssoufi/chess/pull/40) stayed open while ESLint
  ([#41](https://github.com/AIssoufi/chess/pull/41)) and the ADRs
  ([#42](https://github.com/AIssoufi/chess/pull/42)) were opened and merged.
- **A trail for every change**: each commit names its ticket (`Refs: CHESS-<n>`) and each pull
  request closes its issue, so the reason for a line of code is one click away.
- **Small, reviewable steps**: a ticket holds one change; anything found on the way is set aside
  for its own ticket instead of growing the pull request, as
  [#37](https://github.com/AIssoufi/chess/issues/37) was while tests were added in
  [#39](https://github.com/AIssoufi/chess/pull/39).
- **No session waits**: a design question becomes an entry of
  [docs/design/deviations.md](../design/deviations.md), with the option built meanwhile, and the
  work goes on while the owner decides.

## Pages

| Page                                    | Topic                                                           |
| --------------------------------------- | --------------------------------------------------------------- |
| [Roles](roles.md)                       | Who decides what: the owner, the master and the ticket sessions |
| [Ticket lifecycle](ticket-lifecycle.md) | From an issue to a deployment                                   |
| [Checks](checks.md)                     | The browser check, the tests, and what blocks a merge           |
| [Traces](traces.md)                     | Where actions and decisions are recorded                        |
| [Tooling](tooling.md)                   | The tools the sessions share on this repository                 |

The agents' own instructions live outside this repository; these pages describe what a reader of
the history needs to know.
