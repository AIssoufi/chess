# CLAUDE.md

Conventions and pitfalls for agents. The README describes the stack, the scripts, the structure and
the deployment.

## Tooling

- There is no deploy script: Cloudflare Pages deploys `master` (see the README).
- pnpm is pinned by `packageManager`; no dependency runs build scripts. If one ever must, allow it
  in `allowBuilds` of `pnpm-workspace.yaml`, never in `package.json`.

## Conventions

- `packages/rules/src/Chessboard.js` is the model and holds every rule; it never touches the DOM.
  `app/js/main.js` re-renders the whole board from the model after each move.
  `packages/rules/src/pieces/*.js` only hold the Unicode symbol and the starting squares, never
  movement.
- The page and its tests import the rules from `@chess/rules`, whose `src/index.js` lists the
  public API; a value missing there is added to it, never imported from a path inside the package.
  The one exception is the FEN loader of `packages/rules/test/helpers/fen/`, until #227 makes it
  part of the API. `packages/rules` imports nothing from `app/` and holds no French text shown to
  players nor page selector, and ESLint gives its sources no browser or Node.js global.
- Code, comments, JSDoc, docs and commits are in English; text shown to players stays in French.
  A value that reaches the page goes through a French label of `app/js/labels/constants.js`
  (`COLOR_LABELS`, `SPECIAL_MOVE_LABELS`), never the English value itself.
- `color` is `'white'` or `'black'`, nothing else; piece types are `king`, `queen`, `rook`,
  `bishop`, `knight` and `pawn`.
- Squares are lowercase algebraic notation, `'a1'` to `'h8'`, and the keys of the `board` Map.
- Pawn direction: `getPawnDirection(color)` of `packages/rules/src/colors/utils.js`, white moves
  toward higher ranks; the opponent is `getOpponent(color)`, never an inline ternary.
- A change of the viewports or checks of `e2e/landscape.spec.js` adds its `Update of <date> (#n)`
  entry to ADR 0007 in the same pull request.

## Redesign

- The redesign is specified in [docs/design/](docs/design/README.md) (mockup, screenshots,
  design system, tokens) and [docs/architecture.md](docs/architecture.md), with ADRs 0011 to 0018. The mockup's inline styles and copy are a picture, not code: build with the tokens and
  the `ec-` classes, and fix the French punctuation spaces.
- When what you build differs from the mockup, the design system or the architecture, or when
  they are wrong, unclear or silent, do not decide alone: add an entry to
  [docs/design/deviations.md](docs/design/deviations.md), build the option it marks as "Built
  meanwhile", and name the entry in the pull request.
- Never edit `docs/design/mockup/`: it is an export of the design canvas.

## Pitfalls

- `_leavesKingInCheck` of `Chessboard.js` deletes and re-inserts Map keys to simulate a move,
  which moves them to the end of the Map. Iterate over a snapshot (`[...this.board.entries()]`)
  whenever a loop calls it, as `_hasNoLegalMove` does, or the loop never ends.
- A pawn reaching the last rank leaves a pending promotion in `promotionSquare`, and `move`
  returns `null` until `promote` resolves it.
- WebKit on the Linux CI image lays text out differently from WebKit on macOS (a taller line
  height), so measure any threshold in pixels on Linux too: write a throwaway
  `e2e/zz-measure.spec.js` that saves to `testInfo.outputPath()`, commit it after
  `git switch --detach` with its `Refs:` line by hand, push that commit with
  `git push origin HEAD:refs/heads/<KEY>-measure` and read the `test-results` artifact of
  `measure.yml`. That commit never goes on the ticket branch; delete the ref afterwards.
