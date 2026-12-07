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
- The CSP must allow WebAssembly compilation with `'wasm-unsafe-eval'`
  ([0018](0018-self-host-the-fonts-and-extend-the-csp.md)).
- The rules model needs a FEN export to hand the position to the engine
  ([0012](0012-split-the-repository-into-a-pnpm-workspace.md)).
