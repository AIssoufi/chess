# Deviations

Every gap between the [design](README.md) or the [architecture](../architecture.md) and what is
built, and the decision taken on it. The implementing agents write the entries; the owner's side
writes the decisions. An entry stays here once decided, as the record of why the code differs from
the mockup.

## How to add an entry

Add it at the end of "Open entries", numbered after the last entry of the file, in the pull request
of the ticket that found it, and name the entry in the pull request body. Then build the option
marked "Built meanwhile" and go on: an open entry never blocks a ticket unless its "Blocks" line
says so.

```md
### D-001. Short title of the gap

- Found in: CHESS-<n>, <date>
- Where: <artboard file(s), ADR or section of the architecture, code path>
- Kind: missing | contradiction | not feasible | better option | unclear
- The design says: <what the mockup, the design system or the architecture says, quoted or
  pointed to precisely>
- The problem: <why it cannot or should not be built as it is, with evidence>
- Options: <A, B, C, with their cost and their effect on the players>
- Built meanwhile: <the option in the code now, the closest to the design that is safe>
- Blocks: no | <what cannot ship before a decision>
- Decision: open
```

When the decision is taken, the entry moves to "Decided entries" with its `Decision` line
filled in (the option chosen, by whom, the date) and, if the code must change, the ticket that
changes it.

## Open entries

### D-001. The page selectors of the model's constants files stay in the app

- Found in: CHESS-226, 2026-12-07
- Where: [#226](https://github.com/AIssoufi/chess/issues/226) and the "Repository layout" of
  the [architecture](../architecture.md#repository-layout); `app/js/promotion/constants.js`,
  `app/js/squares/constants.js` before the move
- Kind: contradiction
- The design says: #226 moves "`Chessboard.js` and what it imports: the pieces, `colors`,
  `squares` (not `squares/nodes.js`, which touches the DOM), `castling`, `draws`, `moves` and
  `promotion/constants.js`", and splits the constants files only so that "the package holds no
  text shown to players". The architecture says of `packages/rules`: "No DOM, no network."
- The problem: `promotion/constants.js` held one value of the model, `PROMOTION_PIECE_TYPES`,
  beside three values of the page: the selectors of the promotion choice and of its buttons,
  and the key that moves the focus inside it. `squares/constants.js` also held the selectors of
  the board and of its squares. Moved as they were, the rules package would carry the CSS
  selectors of the current page, which the React app of phase 2 does not share, and the server
  would import them.
- Options:
  - A. Move both files whole, as #226 lists them: the package holds 5 page constants that
    nothing of the rules reads.
  - B. Keep the page constants in the app: the board and square selectors join the other page
    selectors in `app/js/rendering/constants.js`, `PROMOTION_PIECE_TYPES` joins the other move
    values in `moves/constants.js`, and `promotion/constants.js` stays in the app with the
    promotion choice that uses it. The package gets no `promotion/` folder.
  - C. Move `promotion/constants.js` with only `PROMOTION_PIECE_TYPES` in it, and give the page
    constants of the promotion choice a new file of the app under another name.
- Built meanwhile: B, which keeps the package free of the page while every file that moves keeps
  its history. Nothing changes for players.
- Blocks: no
- Decision: open

## Decided entries

None yet.
