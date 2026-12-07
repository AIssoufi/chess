# Traces

Actions and decisions are recorded in the repository and on GitHub.

## In this repository

- **Ticket references**: the branch `CHESS-<n>`, the `Refs: CHESS-<n>` trailer of each commit and
  the `Closes #<n>` of each pull request all name the ticket. `git log --grep 'Refs: CHESS-12'`
  lists the commits of [#12](https://github.com/AIssoufi/chess/issues/12).
- **Pull request bodies**: what changed, how it was tested, what was not tested and the deviations
  added, as in [#41](https://github.com/AIssoufi/chess/pull/41).
- **Decisions**: a change of tool or architecture writes an ADR in
  [`docs/decisions/`](../decisions/) and a step of [`docs/evolution.md`](../evolution.md) in the
  same pull request, as ESLint did in [#41](https://github.com/AIssoufi/chess/pull/41).
- **Design deviations**: every gap between the design and the build, the option built meanwhile
  and the owner's decision, in [docs/design/deviations.md](../design/deviations.md).

## On GitHub

- **Issues** keep the reason for each ticket and, in their comments, any change of scope.
- **The `chess roadmap` project** keeps the priority of each ticket.

## On the owner's machine

The master session keeps its state in a few files outside the repository: its settings, the
tickets it started and where each one stands, and the answers it passed on. The transcripts of the
sessions stay there too, and are private.
