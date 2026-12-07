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
