---
paths:
  - 'packages/**'
  - 'apps/**'
  - 'e2e/**'
---

# The chess model and its values

- `packages/rules/src/Chessboard.js` is the model and holds every rule; it never touches the DOM.
  The app reads it through the game sources of `apps/web/src/game/sources/` after each move.
- The app and its tests import the rules from `@chess/rules`, whose `src/index.js` lists the
  public API; a value missing there is added to it, never imported from a path inside the package.
- `color` is `'white'` or `'black'`, nothing else; piece types are `king`, `queen`, `rook`,
  `bishop`, `knight` and `pawn`.
- Squares are lowercase algebraic notation, `'a1'` to `'h8'`, and the keys of the `board` Map.
- Pawn direction: `getPawnDirection(color)` of `packages/rules/src/colors/utils.js`, white moves
  toward higher ranks; the opponent is `getOpponent(color)`, never an inline ternary.
- A pawn reaching the last rank leaves a pending promotion in `promotionSquare`, and `move`
  returns `null` until `promote` resolves it.
- A value that reaches the page goes through a French label, such as `SIDE_LABELS` or
  `SPECIAL_MOVE_LABELS` of `apps/web/src/game/labels/constants.js`, never the English value
  itself.
