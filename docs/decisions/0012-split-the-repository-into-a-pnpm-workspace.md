# 0012. Split the repository into a pnpm workspace

- Date: 2026-12-07
- Status: Accepted

## Context

The redesign adds a server ([0013](0013-serve-the-site-and-the-api-from-one-worker.md)) that must
apply the same rules as the browser: an online game is checked by the server
([0014](0014-run-each-online-game-in-a-durable-object.md)). `app/js/Chessboard.js` already holds
every rule without touching the DOM, and its tests run in Node.js, so it can run in a Worker as
it is. It lacks what a server and an engine need: a FEN export (the FEN loader lives in
`test/helpers/fen/`), moves in UCI, standard English SAN and PGN.

## Decision

Turn the repository into a pnpm workspace (`pnpm-workspace.yaml` already exists):

- `packages/rules` (`@chess/rules`): `Chessboard.js`, the pieces, the notation helpers, the FEN
  loader moved out of the tests, plus FEN export, UCI and PGN. No DOM and no network.
- `apps/web`: the React app ([0011](0011-build-the-interface-with-react.md)).
- `apps/server`: the Worker, its Durable Objects and its D1 migrations.
- `e2e/` stays at the root and tests the built site.

The rules move first, with their tests, the perft test included, before any other change.

## Alternatives considered

- **Copy the rules into the server**: two copies that drift apart, and a move accepted by one and
  refused by the other.
- **A chess library such as chess.js on the server**: well tested, but a second implementation
  of the rules next to the one the browser uses, with the same risk of disagreement.
- **Separate repositories**: the rules would need publishing and versioning for every change.

## Consequences

- One `pnpm install` and one lockfile for the three packages; the CI runs each package's tests.
- The CLAUDE.md conventions on the model (colors, squares, the Map snapshot pitfall) move with
  `packages/rules`.

### The rules package (#226)

The pull request that closes #226 realizes this decision in part. `pnpm-workspace.yaml` declares
`packages/*`, and `packages/rules` (`@chess/rules`, private, ES modules, no build step) holds
`Chessboard.js` and every module it imports, with their tests, perft included, and the FEN loader
of the tests. `apps/web` and `apps/server` do not exist yet: the current page stays at the root,
in `app/`, and imports the rules from `@chess/rules`, a `workspace:*` dependency of the root,
until phase 2 of the [build order](../architecture.md#build-order) replaces it; phase 4 adds the
server. The FEN loader becomes part of the package in #227, and FEN export, UCI, English SAN and
PGN come later in phase 1.

- 26 files moved with `git mv` and keep their history: 16 modules of `app/js/` (`Chessboard.js`,
  the 6 pieces, `castling`, `colors`, `draws`, `moves`, and `squares` without `nodes.js`), 8 test
  files and the 2 files of the FEN loader. The page and its tests read the rules from the public
  API of `src/index.js` only, but for two tests of the app that load positions with the FEN
  loader.
- The French labels (`COLOR_LABELS`, `DRAW_REASON_LABELS`, `SPECIAL_MOVE_LABELS`) left the
  constants files of the model for `app/js/labels/constants.js`, and the selectors of the board
  and its squares for `app/js/rendering/constants.js`. `PROMOTION_PIECE_TYPES` moved to
  `moves/constants.js`, so that `promotion/constants.js`, which holds the selectors of the
  promotion choice, stays in the app: the package holds no value of the page, since the server
  imports it too.
- ESLint gives the sources of the packages no global beyond the language: a rule that reaches for
  `document` or `fetch` fails the lint.
- As #226 reads "move with `packages/rules`", the CLAUDE.md conventions on the model now point at
  `packages/rules/src/`. They stay in the root CLAUDE.md, since the colors and the squares are
  also the values of the page.
- Update of 2026-12-22 (#487): they leave the root CLAUDE.md, which every session loads whole. The
  values that the page shares are in `.claude/rules/chess-model.md`, loaded with a file of the app,
  of the packages or of `e2e/`, and the pitfall of the Map snapshot in `packages/rules/CLAUDE.md`.
- Vitest runs one project per package plus `app`, the tests of the page, and its coverage
  thresholds hold for each package on its own. Measured alone, the rules covered 97.67% of their
  branches, under the 98% threshold, which the app had made up for while both were measured
  together: 11 tests of the guards of `getMoves` and `isInCheck` bring them to 98.6%.

Measured on 2026-12-07 on the same machine with Node.js 26.14.0 and pnpm 12.16.1, before on
`34df4a5` and after on the final state of the pull request, in two worktrees run in turn, median
of three runs:

| Figure                                                    | Before                                | After                                              |
| --------------------------------------------------------- | ------------------------------------- | -------------------------------------------------- |
| Tests                                                     | 1,321 in 35 files                     | 1,334 in 35 files: app 1,041 in 27, rules 293 in 8 |
| Coverage of the rules (lines, functions, stmts, branches) | 100, 100, 99.15, 97.67%               | 100, 100, 99.71, 98.6%                             |
| Coverage of the rest of `app/js/`                         | 100, 100, 99.82, 99.39%               | 100, 100, 99.82, 99.39%                            |
| Coverage thresholds                                       | 100, 100, 99, 98%, all files together | the same, for each package                         |
| `pnpm install --frozen-lockfile`, warm store              | 0.45 s                                | 0.46 s                                             |
| `pnpm test` run time                                      | 5.21 s                                | 4.95 s                                             |
| `pnpm build` run time                                     | 0.29 s                                | 0.28 s                                             |
| JavaScript built, raw / gzip                              | 25,314 B / 8,316 B                    | 25,316 B / 8,306 B                                 |
| CSS built, raw / gzip                                     | 12,133 B / 3,312 B                    | 12,133 B / 3,312 B                                 |
| Lockfile lines                                            | 2,278                                 | 2,288                                              |
| `pnpm audit` advisories                                   | 0                                     | 0                                                  |

The built JavaScript holds the same code with its modules in another order, hence the 2 bytes;
the times overlap between runs (`pnpm test` from 4.85 s to 5.73 s before, 4.95 s to 5.65 s
after), so the move costs nothing measurable. The e2e suite passes with only the import paths of
its specs changed. The duration of the CI is in the pull request.

Update of 2026-12-07 (#227): the FEN loader left the tests for `packages/rules/src/fen/`, and
`src/index.js` exports it as `loadFen`, with `STARTING_FEN` and the FEN export, `toFen`, so no
test of the app imports a path inside the package any more. The model counts the full moves;
the loader reads both move counters, counts its position once for the repetition rule and ends
a game loaded in a finished position. `toFen` writes the en passant square after every
two-square pawn step, as the FEN standard says, and returns `null` while a promotion is pending.
The package declares `"sideEffects": false`, without which the page bundle grew by the 1,033
bytes of the unused FEN code: it weighs 25,572 bytes instead of 25,316, the 256 bytes of the
full-move number, the turn start and the castling right names of the model. The rules cover
100% of their lines and functions, 99.80% of their statements and 98.98% of their branches, in
373 tests. UCI, English SAN and PGN still come later in phase 1.

Update of 2026-12-08 (#228): `packages/rules/src/uci/` reads a UCI move into
`{ from, to, promotion }` (`parseUci`), writes it back (`toUci`) and plays it on a game
(`playUci`): `move`, then `promote` for a pawn on the last rank, in one call that leaves the game
unchanged when it refuses the move, a promotion without its letter included. `move` and
`playUci` tell a promotion with the same helper, `isPromotionMove`. The page bundle keeps none
of the UCI code, and that helper takes it from 25,572 to 25,657 bytes. The rules cover 100% of
their lines and functions, 99.82% of their statements and 99.09% of their branches, in 664
tests. English SAN and PGN still come later in phase 1.

Update of 2026-12-08 (#230): `packages/rules/src/pgn/` writes a game as PGN (`toPgn`), in the
export format of the standard, from the UCI moves the server stores and, for a game from a set-up
position, its FEN: it replays the moves and writes each one with the SAN writer of #229. The
model gives the result of a game it ends, and the parameters give a resignation, a flag fall or
an agreed draw, as `PGN_RESULTS` and `PGN_TERMINATIONS`. The page bundle keeps none of the PGN
code. The rules cover 100% of their lines and functions, 99.86% of their statements and 99.33% of
their branches, in 940 tests. The package writes PGN but does not read it, so its PGN tests
compare the output with published games rather than make a round trip, until #231 below.

Update of 2026-12-08 (#231): the package reads what it writes. `parseSan`
(`packages/rules/src/san/reader/`) reads a move in English SAN in the position of a game and
returns the legal move it names, in the shape of `parseUci`, or `null` for a malformed, illegal or
ambiguous SAN. `parsePgn` (`packages/rules/src/pgn/reader.js`) reads one PGN game, its tags and
its movetext, skips comments, glyphs and variations, replays it from the `FEN` tag or the initial
position, and throws `Invalid PGN: <reason>`, as `loadFen` throws, rather than return a game
replayed in part. The PGN tests now make the round trip that the architecture asks for: each game
of the writer tests is read back, reaches the same position and is written again to the same
text, and the SAN of every legal move of the perft positions is read back to its move. The SAN
reader keeps its constants in a folder of its own, so that the page bundle, which imports the SAN
writer, stays at 29,228 bytes and keeps none of the reading code. The rules cover 100% of their
lines and functions, 99.89% of their statements and 99.46% of their branches, in 1,161 tests.
