# Journal

Actions and decisions are recorded in three places, from the most public to the most private.

## In this repository

- **Ticket references**: the branch `CHESS-<n>`, the `Refs: CHESS-<n>` trailer of each commit and
  the `Closes #<n>` of each pull request all name the ticket. `git log --grep 'Refs: CHESS-12'`
  lists the commits of [#12](https://github.com/AIssoufi/chess/issues/12).
- **Pull request bodies**: what changed, how it was tested and what was not, and the deviations
  noted for the ticket. Until 2026-12-07 they also gave the verdict of the review sub-agents, as
  in [#41](https://github.com/AIssoufi/chess/pull/41).
- **Decisions**: a change of tool or architecture writes an ADR in
  [`docs/decisions/`](../decisions/) and a step of [`docs/evolution.md`](../evolution.md) in the
  same pull request, as ESLint did in [#41](https://github.com/AIssoufi/chess/pull/41).
- **Deviations**: each choice a ticket session made without an answer, with the options and the
  owner's decision once taken. The gaps of the redesign are kept in
  [`docs/design/deviations.md`](../design/deviations.md), and the other deviations of each ticket
  in `docs/deviations/<KEY>.md`.

## On GitHub

- **Issues** keep the reason for each ticket and, in their comments, any change of scope.
- **The `chess roadmap` project** keeps the priority and the status of each ticket.

## On the owner's machine

The master keeps its board, the tickets it runs and the deviation answers it has relayed, in
files outside the repository, so that it picks up where it left off after a restart. The
transcripts of the sessions stay on the owner's machine and private.

Until December 2026 a fleet script also kept a registry of the agent sessions and a log of their
actions (workers started, issues created, pull requests merged, the owner's decisions relayed), so
that a merged pull request led back to the transcript behind it. That script no longer runs.
