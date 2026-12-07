# Roles

| Role           | Works in                            | Decides                                          | Never does                                  |
| -------------- | ----------------------------------- | ------------------------------------------------ | ------------------------------------------- |
| Owner          | GitHub and the master's session     | Scope, priorities, the answers to the deviations |                                             |
| Master agent   | The main checkout, on `master`      | Which ticket starts next                         | Write, review or merge the code of a ticket |
| Ticket session | One worktree, on branch `CHESS-<n>` | How to do its ticket, and when it merges         | Change another ticket, or wait for answers  |

## Owner

Sets the direction, writes or asks for the issues, gives each one a priority, and answers the
deviations: the questions a ticket session had to settle alone with a provisional choice.

## Master agent

One per repository, in its main checkout. It starts one ticket session per open issue, most
urgent first, up to a few at a time, each in its own worktree and cmux workspace, with the single
instruction "Traite le ticket CHESS-<n>." It removes the worktree of a merged ticket, starts the
next one, and relays the owner's answers to the deviations: to the session of the ticket while it
runs, or in a follow-up issue once it has merged. It never writes, reviews or merges code.

## Ticket sessions

One per ticket, in a cmux workspace named after it. A session reads its issue, implements only
what it asks, checks the change in a browser, writes the tests, opens the pull request, waits for
the CI and merges it when every check is green, then reports to the master in one line. A
question nobody has answered, or a problem outside the ticket, becomes a deviation with a
provisional choice: the session never stops to ask.

## Before 2026-12-07

The master also created every issue, reviewed and merged each pull request, and the owner
validated visible changes before they merged, as the layout of
[#32](https://github.com/AIssoufi/chess/pull/32) did. A worker sent the master its findings
outside its ticket, and the master opened the issue:
[#44](https://github.com/AIssoufi/chess/issues/44), the refactor that the rename of
[#26](https://github.com/AIssoufi/chess/issues/26) left out, was created that way a minute before
the rename's pull request opened. Short-lived sub-agents, with no right to change the code,
audited the repository, reviewed each change (see [Reviews](reviews.md)) and proposed
improvements to the agents' instructions.
