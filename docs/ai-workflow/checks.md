# Checks

A ticket session checks its own change before it opens the pull request, then again before it
merges it.

## In the browser

When something visible changes (styles, HTML, rendering), the session runs the app of its worktree
on its own port and opens it in a cmux browser split. For each acceptance criterion, it plays the
move or the action a player would, checks the result, takes a screenshot and reads the console,
which must hold no new error. It also tries the edges the ticket implies, such as a reload, the
keyboard and narrow widths: [#32](https://github.com/AIssoufi/chess/pull/32) checked thirteen
widths, from 320 to 1920 pixels, for a horizontal scroll. A change with nothing to see runs the
real thing instead: the command, the build or the workflow.

## Tests and conventions

What the session checked becomes tests: unit tests of the rules with their edge cases, browser
tests of a flow it adds or changes, and, for a bug, a test that fails without the fix. Then it runs
the checks of the CI: formatting, lint, tests and build.

The conventions (English code and French player text, one change per commit, tests for the logic,
named constants and conditions, an up-to-date README) come from the skills and rules of the owner's
setup and from `CLAUDE.md`, which the session follows as it writes. ESLint, commitlint and the tests
catch what it misses.

## What blocks a merge

- A red check: the CI, the commit message check or the Cloudflare Pages build.
- An acceptance criterion that failed in the browser and has no deviation entry.
- A branch behind `master` that conflicts, until the session rebases it.
- A deviation whose `Blocks` line names what cannot ship before a decision.
- A change outside the ticket: it is set aside for its own ticket.

A session that cannot merge leaves its pull request open, and tells the master `WAITING:` with the
reason.
