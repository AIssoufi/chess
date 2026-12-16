# Reviews

Since 2026-12-07 the ticket session checks its own change before it opens the pull request, then
the CI checks it again on the pull request.

## Browser check

The session runs the app of its worktree on a port of its own and opens it in a headless browser
with `playwright-cli`, since the owner's server, where the sessions run, has no screen. For each
acceptance criterion, and for the behavior the change touches, it acts like a player on the elements
of the page, reads the result, looks at a screenshot and reads the console, which must hold no new
error. What only iOS shows, such as the safe areas or the home screen icon, becomes a deviation for
the owner, with the steps to check it in the iOS Simulator of the owner's Mac. It fixes what it
finds and checks again until the whole list passes. A change with nothing to see in the page, such
as the CI or the docs, runs the real thing instead: the command, the build or the workflow.

## Tests

What the session checked by hand becomes tests: unit tests of the logic, edge cases included, a
browser test of a flow the ticket adds or changes, and for a bug a test that fails without the
fix. It then runs every check of the CI locally, and never skips, disables or loosens a test, a
lint rule or a coverage threshold to get green.

## Before 2026-12-07

A worker had its committed work reviewed by up to two read-only sub-agents that ran in parallel,
and each pull request stated their verdict in a Review section.

### Conventions review

The conventions reviewer read the diff against the coding rules of the agents and the project's
`CLAUDE.md`: English code and French player text, one change per commit, tests for the logic,
named constants and conditions, an up-to-date README. It reported each violation with its file,
line and fix. The worker fixed the confirmed ones in `fixup!` commits and ran the reviewer once
more on those fixes.

[#41](https://github.com/AIssoufi/chess/pull/41) records two rounds: the first found a README line
in the wrong commit and an ADR section to shorten, the second found no violation.

### Visual test

When something visible changed (styles, HTML, rendering), the visual tester ran the app, took
screenshots of every page at phone, tablet, laptop and large desktop widths, checked that the
requested behavior was visible and worked, and looked for regressions: layout, horizontal scroll,
console errors, failed requests. It was skipped for a change that showed nothing new, which the
pull request said, as #41 did.

[#32](https://github.com/AIssoufi/chess/pull/32) checked thirteen widths, from 320 to 1920 pixels,
for a horizontal scroll.

## What blocks a merge

- A red check: the CI, the commit message check, the Workers Builds build of the branch or, until
  the Pages project is removed, its Cloudflare Pages build.
- An acceptance criterion that fails in the browser and is not the subject of a deviation.
- A branch that lacks the latest `master`, until the session rebases it and the CI passes again.
- A deviation of the ticket labelled `blocks-merge` that still waits for its answer, under
  `needs-designer` or `needs-owner`.
- A change outside the ticket: it is noted as a deviation instead.
