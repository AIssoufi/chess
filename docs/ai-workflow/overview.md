# AI agent workflow

Since October 2026 this repository is maintained by a team of
[Claude Code](https://claude.com/claude-code) agents working for its owner. Most commits and pull
requests from then on were written by an agent.

## In short

- The **owner** decides what the game should become, sets the priorities and answers the
  deviations only the owner can settle.
- The **designer**, a Claude session on the owner's server, answers on GitHub the other
  deviations: the issues labelled `deviation` where a ticket session noted a choice it made alone.
  It also delivers the design packages, whose tickets a ticket session opens once the package is
  copied into the repository.
- A **master agent** starts one ticket session per open issue, most urgent first, and keeps the
  free slots filled.
- Each **ticket session** takes one ticket from the issue to the merge, in its own Git worktree:
  it implements, checks the change in a browser, writes the tests, opens the pull request and
  merges it once every check is green.
- Every session runs on the owner's server, in its own window of the tmux session `fleet`, and the
  sessions write to each other with Claude Code's SendMessage tool, addressed by that window's
  name. See [Tooling](tooling.md#the-fleet).
- Every change goes through an issue, a branch named after it, a pull request and the CI before it
  reaches `master`, which Workers Builds deploys to the Worker that serves
  https://chess.issoufi.fr.

This is the workflow since 2026-12-07. Before, the master merged every pull request and the
workers had their changes reviewed by sub-agents: the pull requests linked below date from then.

## Why

- **Parallel work without collisions**: one worktree and one branch per ticket, so several
  sessions can change the code at once. For example, the page metadata of
  [#40](https://github.com/AIssoufi/chess/pull/40) stayed open while ESLint
  ([#41](https://github.com/AIssoufi/chess/pull/41)) and the ADRs
  ([#42](https://github.com/AIssoufi/chess/pull/42)) were opened and merged.
- **A trail for every change**: each commit names its ticket (`Refs: CHESS-<n>`) and each pull
  request closes its issue, so the reason for a line of code is one click away.
- **Small, reviewable steps**: a ticket holds one change; anything found on the way is noted
  instead of growing the pull request, as [#37](https://github.com/AIssoufi/chess/issues/37) was
  while tests were added in [#39](https://github.com/AIssoufi/chess/pull/39).
- **No session waits**: a question nobody has answered yet becomes a deviation issue with a
  provisional choice, so the ticket and the others keep moving while the designer or the owner
  decides.

## Pages

| Page                                    | Topic                                                      |
| --------------------------------------- | ---------------------------------------------------------- |
| [Roles](roles.md)                       | Who decides what: owner, designer, master, ticket sessions |
| [Ticket lifecycle](ticket-lifecycle.md) | From an issue to a deployment                              |
| [Reviews](reviews.md)                   | The browser check, the tests, what blocks a merge          |
| [Journal](journal.md)                   | How actions and decisions are recorded                     |
| [Tooling](tooling.md)                   | The tools the agents share on this repository              |

The agents' own instructions live outside this repository; these pages describe what a reader of
the history needs to know.
