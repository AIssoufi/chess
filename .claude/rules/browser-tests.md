---
paths:
  - 'e2e/**'
  - 'playwright.config.js'
  - '.github/workflows/measure.yml'
---

# Browser tests

- A change of what a spec of `e2e/` checks, or of its viewports, adds its `Update of <date> (#n)`
  entry to ADR 0007 (`docs/decisions/0007-test-in-a-browser-with-playwright.md`) in the same pull
  request.
- WebKit on the Linux CI image lays text out differently from WebKit on macOS (a taller line
  height), so measure any threshold in pixels on Linux too:
  1. Write a throwaway `e2e/zz-measure.spec.js` that saves to `testInfo.outputPath()`.
  2. Commit it after `git switch --detach`, with its `Refs:` line by hand. That commit never goes on
     the ticket branch.
  3. Push that commit with `git push origin HEAD:refs/heads/<KEY>-measure` and read the
     `test-results` artifact of `measure.yml`.
  4. Delete the ref afterwards with `git push origin --delete <KEY>-measure`.
