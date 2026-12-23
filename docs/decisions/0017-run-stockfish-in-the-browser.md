# 0017. Run Stockfish in the browser

- Date: 2026-12-07
- Status: Accepted

## Context

The mockup offers games against the computer at 8 levels, from about 400 to 2,500 Elo, with
hints, an undo and an evaluation bar, and a review of each game with the accuracy of each player
and the moves marked good, inaccurate, mistake or blunder. The game against the computer must
also work offline ("Hors ligne" offers it).

## Decision

Run the single-threaded lite WebAssembly build of Stockfish.js, from the `stockfish` npm package
(19.0.1 at the time of writing, maintained by Nathan Rugg for Chess.com):
`stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm`, about 1.8 MB, no cross-origin
isolation needed. It runs in a Web Worker and talks UCI through `postMessage`:

- levels 1 to 4 use `Skill Level` with a capped depth, levels 5 to 8 use `UCI_LimitStrength` with
  `UCI_Elo` 1,600, 1,900, 2,200 and 2,500; the settings are tuned by playing the levels against
  each other, and kept in `apps/web/src/engine/levels.js`;
- hints, the evaluation bar and the review use the same worker, with a deeper search;
- the engine files are copied from the package to `apps/web/public/engine/` at build time, with
  the package's `Copying.txt`; they are loaded only when a computer game or a review starts, and
  precached by the service worker for offline play.
- the `.wasm` file must be served as `application/wasm`; the e2e suite checks it on the build.

## Alternatives considered

- **Run the engine on the server**: the same strength on every device, but server time for every
  move of every computer game, and no game offline.
- **A small engine written for the project**: no license question, but far weaker at the top
  levels and a project of its own.
- **The multi-threaded build**: stronger, but it needs cross-origin isolation headers on the
  whole site.

## Consequences

- Stockfish is GPL-3.0, the project MIT. The engine ships as separate files with its license and
  a link to its source, and the app talks to it only through UCI messages. This is how other
  open-source sites use it; check the terms before release, as this record is not legal advice.
  Update of 2026-12-23 (#513): the project is no longer under MIT nor open source, but under the
  PolyForm Strict License 1.0.0 ([0019](0019-license-the-code-under-polyform-strict.md)).
  Stockfish stays a separate program under the GPL.
- Update of 2026-12-23 (#538): the worker runs `apps/web/public/engine-worker/worker.js`, which
  imports `load.js` of the same folder, then the script of Stockfish, unchanged. `load.js` answers
  the `fetch` of the `.wasm` file: Stockfish leaves the promise of that load without a handler, so
  WebKit reported « Load failed » as an error of the page when the player left it meanwhile. A
  `terminate()` on `pagehide` came too late, and the address of the `.wasm` in the fragment of the
  worker's address is lost once the service worker answers it.
- The CSP must allow WebAssembly compilation with `'wasm-unsafe-eval'`
  ([0018](0018-self-host-the-fonts-and-extend-the-csp.md)).
- The rules model needs a FEN export to hand the position to the engine
  ([0012](0012-split-the-repository-into-a-pnpm-workspace.md)).

Update of 2026-12-09 (#355): levels 1 to 4 are measured, and the settings show their rating
again. `pnpm --filter @chess/web engine-strength`, in `apps/web/scripts/engine/strength/`, plays
the levels with the engine of the site under Node.js, the settings of `levels.js` and their think
time: each pair of levels 1 to 4, and each of them against levels 5 and 6, from 24 openings, each
level taking white once per opening. It fits the Elo of levels 1 to 4 to the results by maximum
likelihood (the Bradley-Terry model of the Elo scale, a draw counting as half a win), levels 5 and
6 kept at their `UCI_Elo`. The ratings are therefore on the scale of `UCI_Elo`, which Stockfish
calibrates on games between engines, not on the ratings of a chess federation. The script leaves
out the wait of the site before a quick answer, which changes no move; the load of the machine
changes none either, since Stockfish picks the move of a skill at a fixed depth, the skill plus
one, which it reaches well within the think time.

The settings of #331, `Skill Level` 0, 1, 3 and 5 at depth 1, 2, 4 and 6, measured about 1,190,
1,370, 1,600 and 1,860 Elo over 224 games from the first 8 openings: level 3 as strong as level 5,
and level 4 scored 75% against it. With those two settings, Stockfish plays no weaker than
`Skill Level` 0 at depth 1. So levels 1 to 3 also set `MultiPV`, the number of best moves among
which `Skill Level` picks one at random, 4 at least: the more moves, the worse the moves it may
pick. A round robin of 7 candidate settings, 336 games, put `Skill Level` 0 at depth 1 about
400 Elo lower from 12 moves on, and no lower with more. Levels 1 to 4 now use `Skill Level` 0
among all the moves, 0 among 6, 1 among 8, and 1 among the 4 of Stockfish, at depth 1, 1, 2 and
2, a deeper cap changing no move. Over 672 games, they measure 517 ± 56, 803 ± 41, 1,011 ± 40
and 1,306 ± 42 Elo, which the settings show rounded to the hundred: 500, 800, 1,000 and 1,300.

| Pairing | Games | Wins | Draws | Losses | Score of the lower level |
| ------- | ----- | ---- | ----- | ------ | ------------------------ |
| 1 vs 2  | 48    | 8    | 4     | 36     | 20.8%                    |
| 1 vs 3  | 48    | 1    | 0     | 47     | 2.1%                     |
| 1 vs 4  | 48    | 0    | 0     | 48     | 0.0%                     |
| 1 vs 5  | 48    | 0    | 0     | 48     | 0.0%                     |
| 1 vs 6  | 48    | 0    | 0     | 48     | 0.0%                     |
| 2 vs 3  | 48    | 10   | 4     | 34     | 25.0%                    |
| 2 vs 4  | 48    | 3    | 1     | 44     | 7.3%                     |
| 2 vs 5  | 48    | 1    | 0     | 47     | 2.1%                     |
| 2 vs 6  | 48    | 0    | 0     | 48     | 0.0%                     |
| 3 vs 4  | 48    | 7    | 0     | 41     | 14.6%                    |
| 3 vs 5  | 48    | 1    | 0     | 47     | 2.1%                     |
| 3 vs 6  | 48    | 0    | 1     | 47     | 1.0%                     |
| 4 vs 5  | 48    | 7    | 2     | 39     | 16.7%                    |
| 4 vs 6  | 48    | 1    | 0     | 47     | 2.1%                     |

Run the script again after an update of the `stockfish` package or a change of `levels.js`, and
copy the rounded ratings to `apps/web/src/game/levels/constants.js`; `--openings 8` gives a
first idea in a quarter of the time.
