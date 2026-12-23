# Journal

Actions and decisions are recorded in three places, from the most public to the most private.

## In this repository

- **Ticket references**: the branch `CHESS-<n>`, the `Refs: CHESS-<n>` trailer of each commit and
  the `Closes #<n>` of each pull request all name the ticket. `git log --grep 'Refs: CHESS-12'`
  lists the commits of [#12](https://github.com/AIssoufi/chess/issues/12).
- **Pull request bodies**: what changed, how it was tested and what was not, and the deviation
  issues of the ticket. Until 2026-12-07 they also gave the verdict of the review sub-agents, as
  in [#41](https://github.com/AIssoufi/chess/pull/41).
- **Decisions**: a change of tool or architecture writes an ADR in
  [`docs/decisions/`](../decisions/) and a section in a page of `docs/evolution/`, which
  [`docs/evolution.md`](../evolution.md) lists, in the same pull request, as ESLint did in
  [#41](https://github.com/AIssoufi/chess/pull/41).
- **Deviations of the redesign until 2026-12-08**: each gap between the redesign and what is
  built, with the decision taken on it, in [`docs/design/deviations.md`](../design/deviations.md),
  kept as an archive. The later gaps are deviation issues, as below.

## On GitHub

- **Issues** keep the reason for each ticket and, in their comments, any change of scope.
- **Deviation issues**: every choice a ticket session made without an answer, a gap between the
  redesign and what is built included, is an issue labelled `deviation`, a sub-issue of its
  ticket, with the provisional choice, the question, the `Décision :` comment that answered it
  and the pull request that applied it. The label stays on the closed issues, so
  `is:issue label:deviation` lists every choice made alone. Until 2026-12-08 they were written in
  `docs/deviations/<KEY>.md`, kept as an archive.
- **The `chess roadmap` project** keeps the priority and the status of each ticket.

## On the owner's machine

The master keeps its board, the tickets it runs and the deviation answers it has relayed, in
files outside the repository, so that it picks up where it left off after a restart. The
transcripts of the sessions stay on the owner's machine and private.

Until December 2026 a fleet script also kept a registry of the agent sessions and a log of their
actions (workers started, issues created, pull requests merged, the owner's decisions relayed), so
that a merged pull request led back to the transcript behind it. That script no longer runs.
