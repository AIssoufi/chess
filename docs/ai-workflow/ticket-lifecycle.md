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
   ticket, `CHESS-<n>`, from `master`, and in a new window of the tmux session `fleet` of the same
   name. See [Tooling](tooling.md#the-fleet).
4. **Commits.** Conventional Commits, one per part of the change, each ending with a
   `Refs: CHESS-<n>` trailer that the `prepare-commit-msg` hook adds on a ticket branch.
5. **Browser check and tests.** The session runs the app of its worktree, goes through each
   acceptance criterion in a headless browser with `playwright-cli`, then turns what it checked
   into tests, and runs locally only the checks its change touches: the CI runs the full suites.
   See [Reviews](reviews.md#tests).
6. **Pull request.** Against `master`, with a Conventional Commit title, a summary, a test plan, the
   deviation issues of the ticket and `Closes #<n>`.
7. **CI.** The CI and the commit message check run on the pull request, and the session waits
   for them in the foreground ([Reviews](reviews.md#tests)); Workers Builds deploys the branch as a
   Worker Preview. Until its removal, Cloudflare Pages, the fallback host, builds the branch too
   and posts a preview URL. See [Tooling](tooling.md).
8. **Merge.** The session merges with a merge commit once every check is green and no deviation
   of the ticket labelled `blocks-merge` waits for its answer, on a branch rebased on the latest
   `master` (`Merge pull request #45 from AIssoufi/CHESS-26`), and the issue
   closes. Branches never get merge commits.
9. **Deployment.** Workers Builds deploys `master` to the Worker that serves
   https://chess.issoufi.fr. The session reports the merge to the master in a one-line message,
   and the master removes the worktree, closes the window and starts the next ticket.

Until 2026-12-07, sub-agents reviewed the change before the pull request opened, and the master
merged it, as in [#39](https://github.com/AIssoufi/chess/pull/39).

## When the plan changes

- A question the ticket does not answer becomes a deviation: the session takes the choice that is
  cheapest to undo, notes it, and keeps going. Every deviation, a gap between the redesign and
  what is built included, is a GitHub issue labelled `deviation`, a sub-issue of its ticket,
  written in French for the designer and the owner: what the sources say, the provisional choice
  the code makes meanwhile, and one question.
- The labels of the issue carry its state. `needs-designer` waits for the designer, `needs-owner`
  for what only the owner can give (a secret, an account, a permission, a product decision), and
  `blocks-merge` marks the rare deviation whose provisional choice is not safe to merge: its
  ticket merges only once it is answered. The `deviation` label stays once the issue closes, so
  [`label:deviation`](https://github.com/AIssoufi/chess/issues?q=is%3Aissue+label%3Adeviation)
  lists every choice a session made alone.
- The designer answers with exactly one comment on the issue: its first line starts with
  `Décision :` and can be applied as written, and its last line is the signature
  `_Décision du designer._` (`_Décision du designer, transmise par le propriétaire._` when the
  owner posts it). The owner's answers, and the super master's in the owner's place, start with
  `Décision` too. The designer edits no file: when the decision changes a mockup, a screenshot, the
  tokens or a design document, the comment says exactly what changes, and the pull request that
  applies the deviation updates that source. When the provisional choice stays, the issue is
  closed. When a change is wanted, the `needs-*` label is removed and the issue stays open: the
  session of the ticket applies it while the ticket is open, and once the ticket has closed, the
  deviation is a ticket of its own. The pull request that applies it closes it.
  [`docs/deviations/README.md`](../deviations/README.md) is the designer's guide, in French.
- Until 2026-12-08 the deviations were written in `docs/deviations/<KEY>.md`, one file per ticket,
  and answered on their `Réponse` line. Those files are an archive: the entries nobody had
  answered became issues, which quote their old identifier, as
  [#266](https://github.com/AIssoufi/chess/issues/266) quotes CHESS-212-E1. The gaps of the
  redesign were written in [`docs/design/deviations.md`](../design/deviations.md) until the same
  date; its three entries carry their decision, and it is an archive too.
- A problem outside the ticket is noted too, never added to the pull request:
  [#37](https://github.com/AIssoufi/chess/issues/37) was found while writing the tests of
  [#19](https://github.com/AIssoufi/chess/issues/19).
