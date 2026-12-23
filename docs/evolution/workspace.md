# December 2026: a pnpm workspace and the rules package

The redesign adds a server that checks the moves of online games with the same rules as the
browser, so the rules model left the page first: the repository became a pnpm workspace, and
`packages/rules` (`@chess/rules`) now holds `Chessboard.js`, the modules it imports and their
tests (#226). The page imports the rules from the package, and the French labels and the page
selectors that shared constants files with the model stayed in the app. The React app and the
Worker, the other packages of the decision, come in later phases.

Measured on 2026-12-07.

| Figure                                   | Before                                | After                                              |
| ---------------------------------------- | ------------------------------------- | -------------------------------------------------- |
| Packages of the workspace                | 1, the root                           | 2, the root and `@chess/rules`                     |
| Tests                                    | 1,321 in 35 files                     | 1,334 in 35 files: app 1,041 in 27, rules 293 in 8 |
| Coverage thresholds                      | 100, 100, 99, 98%, all files together | the same, for each package                         |
| Branches covered by the rules' own tests | 97.67%                                | 98.6%                                              |
| Install (warm store)                     | 0.45 s                                | 0.46 s                                             |
| `pnpm test` run time                     | 5.21 s                                | 4.95 s, within the range of the runs               |
| Build                                    | 0.29 s                                | 0.28 s                                             |
| JavaScript built, raw / gzip             | 25,314 B / 8,316 B                    | 25,316 B / 8,306 B                                 |
| CSS built, raw / gzip                    | 12,133 B / 3,312 B                    | 12,133 B / 3,312 B                                 |

Decision: [0012. Split the repository into a pnpm
workspace](../decisions/0012-split-the-repository-into-a-pnpm-workspace.md)
