# Ticket lifecycle

```text
issue -> priority -> worktree -> commits -> browser check -> pull request -> CI -> merge -> deploy
```

1. **Issue.** Written in English with its context, the problem and its evidence, a proposed
   solution and acceptance criteria, as in [#12](https://github.com/AIssoufi/chess/issues/12).
2. **Priority.** The issue joins the `chess roadmap` GitHub Project with a priority from `P0` (most
   urgent) to `P3`. [#8](https://github.com/AIssoufi/chess/issues/8), a broken `pnpm install`, was
   `P0`; this documentation is `P3`. The master session starts the open issues by priority, the
   oldest first within one.
3. **Worktree.** The master starts a ticket session in a new worktree, on a branch named after the
   ticket, `CHESS-<n>`, from `master`, and in a cmux workspace of its own.
4. **Commits.** Conventional Commits, one per part of the change, each ending with a
   `Refs: CHESS-<n>` trailer that the `prepare-commit-msg` hook adds on a ticket branch.
5. **Browser check and tests.** Before the pull request, the session runs the app of its worktree
   on its own port, checks each acceptance criterion in a browser, and turns what it checked into
   tests. See [Checks](checks.md).
6. **Pull request.** Against `master`, with a Conventional Commit title, a summary, a test plan,
   the deviations it added and `Closes #<n>`, as in
   [#39](https://github.com/AIssoufi/chess/pull/39).
7. **CI.** The CI and the commit message check run on the pull request, and Cloudflare Pages posts
   a preview URL of the branch. See [Tooling](tooling.md).
8. **Merge.** The session merges its own pull request with a merge commit once every check is
   green and its branch holds the latest `master`
   (`Merge pull request #45 from AIssoufi/CHESS-26`), and the issue closes. When other pull
   requests merged first, it rebases its branch on `master`: branches never get merge commits.
   The master then removes its worktree.
9. **Deployment.** Cloudflare Pages deploys `master` to https://chess.issoufi.fr, so a merge
   reaches the players at once.

## When the plan changes

- A question the ticket, the design or the architecture does not answer never stops a session: it
  builds the safest option and records the gap in
  [docs/design/deviations.md](../design/deviations.md), where the owner decides it. An entry whose
  `Blocks` line names what cannot ship stops only the merge.
- A problem outside the ticket is set aside for its own ticket, never an extra change in the pull
  request: [#37](https://github.com/AIssoufi/chess/issues/37) was found while writing the tests of
  [#19](https://github.com/AIssoufi/chess/issues/19).
