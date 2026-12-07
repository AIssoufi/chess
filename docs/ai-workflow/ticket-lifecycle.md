# Ticket lifecycle

```text
issue -> priority -> worktree -> commits -> browser check -> pull request -> CI -> merge -> deploy
```

1. **Issue.** Written in English with its context, the problem and its evidence, a proposed
   solution and acceptance criteria, as in [#12](https://github.com/AIssoufi/chess/issues/12).
2. **Priority.** The issue joins the `chess roadmap` GitHub Project with a priority from `P0` (most
   urgent) to `P3`. [#8](https://github.com/AIssoufi/chess/issues/8), a broken `pnpm install`, was
   `P0`; this documentation is `P3`. The master starts the open tickets in that order. The
   project's own workflows set its Status field as an issue is added, linked to a pull request and
   closed.
3. **Worktree.** The master starts a ticket session in a new worktree on a branch named after the
   ticket, `CHESS-<n>`, from `master`.
4. **Commits.** Conventional Commits, one per part of the change, each ending with a
   `Refs: CHESS-<n>` trailer that the `prepare-commit-msg` hook adds on a ticket branch.
5. **Browser check and tests.** The session runs the app of its worktree, goes through each
   acceptance criterion in a browser, then turns what it checked into tests. See
   [Reviews](reviews.md).
6. **Pull request.** Against `master`, with a Conventional Commit title, a summary, a test plan, the
   deviations noted for the ticket and `Closes #<n>`.
7. **CI.** The CI and the commit message check run on the pull request, and Cloudflare Pages posts
   a preview URL of the branch. See [Tooling](tooling.md).
8. **Merge.** The session merges with a merge commit once every check is green, on a branch
   rebased on the latest `master` (`Merge pull request #45 from AIssoufi/CHESS-26`), and the issue
   closes. Branches never get merge commits.
9. **Deployment.** Cloudflare Pages deploys `master` to https://chess.issoufi.fr. The master then
   removes the worktree and starts the next ticket.

Until 2026-12-07, sub-agents reviewed the change before the pull request opened, and the master
merged it, as in [#39](https://github.com/AIssoufi/chess/pull/39).

## When the plan changes

- A question the ticket does not answer becomes a deviation: the session takes the choice that is
  cheapest to undo, notes it, and keeps going. The gaps between the redesign and what is built go
  to [`docs/design/deviations.md`](../design/deviations.md), and the others to
  `docs/deviations/<KEY>.md`, one file per ticket, as `CLAUDE.md` says. The owner answers later;
  an answer that asks for a change once the ticket has merged gets a follow-up issue.
- A problem outside the ticket is noted too, never added to the pull request:
  [#37](https://github.com/AIssoufi/chess/issues/37) was found while writing the tests of
  [#19](https://github.com/AIssoufi/chess/issues/19).
