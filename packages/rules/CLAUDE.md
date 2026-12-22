# The rules package, `@chess/rules`

- It imports nothing from `apps/` and holds no French text shown to players, the piece letters of
  the French SAN aside, nor page selector, and ESLint gives its sources no browser or Node.js
  global.
- `src/pieces/*.js` only hold the Unicode symbol and the starting squares, never movement:
  `src/Chessboard.js` holds every rule.
- `_leavesKingInCheck` of `Chessboard.js` deletes and re-inserts Map keys to simulate a move,
  which moves them to the end of the Map. Iterate over a snapshot (`[...this.board.entries()]`)
  whenever a loop calls it, as `_hasNoLegalMove` does, or the loop never ends.
- `.claude/rules/chess-model.md` holds the values that the app shares: colors, squares, the public
  API and the pending promotion.
