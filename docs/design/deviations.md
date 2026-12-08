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

None.

## Decided entries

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
- Decision: B, by the design side, 2026-12-08 (CHESS-258). The rules package holds no page constant; the selectors stay with the current page, which phase 2 replaces.

### D-002. The touch icon and the PNG favicon are drawn from the current favicon

- Found in: CHESS-194, 2026-12-08
- Where: "Logo and favicon" of the [design system](system/README.md#logo-and-favicon),
  [`assets/`](assets/README.md) and [#194](https://github.com/AIssoufi/chess/issues/194);
  `app/public/apple-touch-icon.png`, `app/public/favicon-32.png`
- Kind: contradiction
- The design says: "The apple touch icon (180 px) and the manifest icons (192 and 512 px,
  purpose `any maskable`) are PNG files generated from `app-icon.svg` at build time", with the
  new mark (ivory, sage, sage, brass). #194, written for the current page, asks for a 180x180
  `apple-touch-icon.png` "drawn from `favicon.svg`": the favicon that the site shows today, a
  2 × 2 square in the colors of the board with a pawn on top.
- The problem: the current page still shows that favicon in its tab, and the new mark arrives
  with the React app of phase 2, which replaces the page. A touch icon drawn from
  `app-icon.svg` now would put on the home screen a mark that the site does not show yet.
  Generating the PNGs at build time also needs a rasterizer in the build, a new dependency, for
  two files that phase 2 replaces.
- Options:
  - A. Draw both PNGs from the current `favicon.svg` once and commit them; phase 2 replaces them
    with the PNGs generated from `app-icon.svg`, with the manifest and `theme-color`.
  - B. Draw them from `app-icon.svg` now: the home screen shows the new mark before the site.
  - C. Generate them from `favicon.svg` at build time now: the icons of A, plus a rasterizer in
    the build.
- Built meanwhile: A. The links are those of the design system, after the SVG favicon, on the
  game page and the 404 page: `<link rel="icon" href="/favicon-32.png" sizes="32x32" />` and
  `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`. The touch icon is the favicon
  without its rounded corners: iOS rounds them itself and paints transparent pixels black. The
  manifest and `theme-color` wait for phase 2 and its offline mode.
- Blocks: no
- Decision: A, by the design side, 2026-12-08 (CHESS-258). The two PNG files follow the favicon that the site shows; phase 2 generates them from `app-icon.svg` at build time, with the manifest and `theme-color`, as the design system says.

### D-003. The rules write PGN but do not read it, so there is no PGN round trip

- Found in: CHESS-230, 2026-12-08
- Where: "Tests" of the [architecture](../architecture.md#tests), "Data" of the
  [architecture](../architecture.md#data), [#230](https://github.com/AIssoufi/chess/issues/230);
  `packages/rules/src/pgn/`
- Kind: unclear
- The design says: the tests of `@chess/rules` hold "FEN, PGN and UCI round trips". The rest of
  the design only writes PGN: "the PGN, in standard English SAN, is built at the end of the
  game", and the review screen shares a game "by link or as PGN". #230 asks for a writer only.
- The problem: a round trip writes a value, reads it back and compares; with no PGN reader in the
  package, the PGN tests compare the output with published games (the Opera Game, the Immortal
  Game) instead. No screen of the mockup imports a PGN, so a reader would serve only that test.
- Options:
  - A. Keep the writer alone, tested against published games, and read "PGN round trips" as
    "PGN reference games"; a reader comes with a ticket of its own if a screen ever imports a PGN.
  - B. Add a PGN reader (SAN to moves, tags, comments) now: a few hundred lines and their tests,
    for the round trip alone.
- Built meanwhile: A until #231, then B: #231, opened with #230 before this entry, reads SAN and
  PGN (`parseSan`, `parsePgn`), and the PGN tests make round trips (CHESS-231-E1).
- Blocks: no
- Decision: B, by the owner through #231, 2026-12-07, recorded by the design side on 2026-12-08 (CHESS-258). `parseSan` and `parsePgn` read what `toPgn` writes, and the PGN tests make round trips.
