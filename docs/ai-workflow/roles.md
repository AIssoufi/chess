# Roles

| Role           | Works in                            | Decides                                                  | Never does                                                         |
| -------------- | ----------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------ |
| Owner          | GitHub and the master's session     | Scope, priorities, the deviations labelled `needs-owner` |                                                                    |
| Designer       | Claude Cowork and the GitHub issues | The deviations labelled `needs-designer`                 | Write the code of a ticket                                         |
| Master agent   | The main checkout, on `master`      | Which ticket starts next                                 | Write, review or merge the code of a ticket, or answer a deviation |
| Ticket session | One worktree, on branch `CHESS-<n>` | How to do its ticket, and when it merges                 | Change another ticket, or wait for answers                         |

## Owner

Sets the direction, writes or asks for the issues, gives each one a priority, and answers the
deviations that only the owner can settle, labelled `needs-owner`: a secret, an account, a
permission, a product decision. A super master session, above the masters of every repository,
may answer them in the owner's place; it signs its `Décision :` line so, and its answer is the
owner's.

## Designer

A Claude session in Claude Cowork, which reads the repository and answers on GitHub the deviations
labelled `needs-designer`: the questions a ticket session had to settle alone with a provisional
choice, each an issue labelled `deviation`. It writes a comment with a `Décision :` line, then
closes the issue when the provisional choice stays, or removes `needs-designer` when a change is
wanted, and answers first those labelled `blocks-merge`, which hold the merge of their ticket. It
never writes the code: a ticket session applies the decision. When a decision changes a mockup or
a design document, the designer updates it in its next delivery. Its guide is
[`docs/deviations/README.md`](../deviations/README.md), in French.

## Master agent

One per repository, in its main checkout. It starts one ticket session per open issue, most
urgent first, up to a few at a time, each in its own worktree and cmux workspace, with the single
instruction "Traite le ticket CHESS-<n>." It removes the worktree of a merged ticket, starts the
next one, and routes the answers to the deviation issues: to the session of the ticket while it
runs; once the ticket has closed, a deviation released for a change is a ticket of its own, which
the master gives a session. It never writes, reviews or merges code, and never answers a
deviation.

## Ticket sessions

One per ticket, in a cmux workspace named after it. A session reads its issue, implements only
what it asks, checks the change in a browser, writes the tests, opens the pull request, waits for
the CI and merges it when every check is green, then reports to the master in one line. A
question nobody has answered, or a problem outside the ticket, becomes a deviation with a
provisional choice, an issue labelled `deviation` and a sub-issue of the ticket: the session never
stops to ask, and only a deviation labelled `blocks-merge` holds its merge until it is answered.
It reads the deviations of its ticket when it starts, and applies those released for a change.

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
