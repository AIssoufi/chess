# Roles

| Role           | Works in                                                               | Decides                                                                    | Never does                                                         |
| -------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Owner          | GitHub and the master's session                                        | Scope, priorities, the deviations labelled `needs-owner`                   |                                                                    |
| Designer       | The fleet window `designer`, and the GitHub issues                     | The deviations labelled `needs-designer`, and what a design package builds | Write the code of a ticket, or edit a file of the repository       |
| Master agent   | The fleet window `chess`, in the main checkout on `master`             | Which ticket starts next                                                   | Write, review or merge the code of a ticket, or answer a deviation |
| Ticket session | The fleet window `CHESS-<n>`, in a worktree on the branch of that name | How to do its ticket, and when it merges                                   | Change another ticket, or wait for answers                         |

## Owner

Sets the direction, writes or asks for the issues, gives each one a priority, and answers the
deviations that only the owner can settle, labelled `needs-owner`: a secret, an account, a
permission, a product decision. A super master session, above the masters of every repository, in
the fleet window `super`, may answer them in the owner's place; it signs its `Décision :` line so,
and its answer is the owner's.

## Designer

A long-running Claude session on the owner's server, in the fleet window `designer`, the designer of
all the owner's repositories, which reads the repository and answers on GitHub the deviations
labelled `needs-designer`: the questions a ticket session had to settle alone with a provisional
choice, each an issue labelled `deviation`. It answers with exactly one comment, whose first line
starts with `Décision :` and whose last line is the signature `_Décision du designer._`
(`_Décision du designer, transmise par le propriétaire._` when the owner posts it), then closes the
issue when the provisional choice stays, or removes `needs-designer` when a change is wanted, and
answers first those labelled `blocks-merge`, which hold the merge of their ticket. It never writes
the code and never edits a file of the repository: when a decision changes the design, it first
changes the design artifact of the project, the only source of the mockups and the design system,
and its comment says exactly what changes; the ticket session that applies the decision changes the
code and the design files that the code reads. The only issue it opens is for a new design package,
which a design job, a Claude session of its own, writes outside the repository with a `TICKETS.md`:
one section per ticket to open, with its title, its priority, what to build, its acceptance criteria
and the files of the package it uses. The issue is titled `Paquet de design : <nom>`, labelled
`design-package`, and gives the folder of the package and what its files replace. The screens of the
package go in the design artifact, never in the repository. The designer decides what to build; the
master decides in which order. Until 2026-12-16 the designer was a Claude Cowork session on the
owner's Mac, which the owner may still use for visual work. Its guide is
[`docs/deviations/README.md`](../deviations/README.md), in French.

## Master agent

One per repository, in its main checkout and in the fleet window named after the repository,
`chess`. It starts one ticket session per open issue, most urgent first, up to a few at a time, each
in its own worktree and its own fleet window, named after the ticket, with the single instruction
"Traite le ticket CHESS-<n>." It removes the worktree and closes the window of a merged ticket,
starts the next one, and routes the answers to the deviation issues: by a message to the session of
the ticket while it runs; once the ticket has closed, a deviation released for a change is a ticket
of its own, which the master gives a session. An issue labelled `design-package` gets a session too,
which opens one issue per ticket of the package's `TICKETS.md`, as written, with its priority and a
line `Paquet de design : #<n>` that links the package's issue, then closes the package's issue. The
master starts those tickets like any other, by priority. It never writes, reviews or merges code,
and never answers a deviation.

## Ticket sessions

One per ticket, in the fleet window named after it, `CHESS-<n>`, which is also its address for
messages. A session reads its issue, implements only what it asks, checks the change in a headless
browser, writes the tests, runs locally only the checks its change touches, opens the pull
request, waits in the foreground for the CI, which runs the full suites, and merges it when every
check is green, then reports to the master in a one-line message. A question nobody has
answered, or a problem outside the ticket, becomes a deviation with a provisional choice, an issue
labelled `deviation` and a sub-issue of the ticket: the session never stops to ask, and only a
deviation labelled `blocks-merge` holds its merge until it is answered. It reads the deviations of
its ticket when it starts, and applies those released for a change.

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
