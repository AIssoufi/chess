# 0011. Build the interface with React

- Date: 2026-12-07
- Status: Accepted

## Context

[0003](0003-keep-the-board-state-in-a-model.md) rejected a UI framework because the page drew a
single board of 64 squares: `main.js` re-renders the whole board from the model after each move,
in 221 lines, and the rendering helpers add about 600 more.

The redesign is no longer one page. The mockup holds about 30 screens, each in a dark and a light
theme and most in a mobile layout, plus some 40 modals, sheets, menus, toasts and on-screen
states, a design system of 16 components, routes, data fetched from an API, and a game that can be
local, against an engine worker or online through a WebSocket. Rendering each of these by hand,
and keeping the focus, the live regions and the transitions right when they change, is the work a
component framework does.

## Decision

Build the new interface with React 19 on Vite, in JavaScript with JSDoc, as the rest of the
repository:

- React Router for the routes, TanStack Query for the REST data;
- one component per component of the design system, styled by its `ec-` classes;
- the game state in a reducer around the `@chess/rules` model, so that the model stays the only
  place that knows the rules ([0003](0003-keep-the-board-state-in-a-model.md) still holds);
- one game screen for the three modes, fed by a "game source": local, computer or online.

## Alternatives considered

- **Keep vanilla JavaScript**: no runtime in the bundle, but a hand-made router, store and
  component model for 30 screens, which would be a framework of our own to maintain.
- **Preact**: the same API in about 4 KB, but the ecosystem (router, query, testing) targets React
  first, and the gain is small next to the 1.8 MB of the engine
  ([0017](0017-run-stockfish-in-the-browser.md)).
- **Svelte or Solid**: lighter at runtime, but a new language or model for the maintainer, whose
  daily stack is React.
- **TypeScript**: safer types across the browser and the server, but a change of language for the
  whole repository; JSDoc with `checkJs` gives most of the checks without it. It can be decided
  on its own later.

## Consequences

- The bundle grows by React, React DOM and the router, about 60 KB gzipped, measured on the first
  build of phase 2.
- The current `app/js/` rendering code and the e2e specs written for its markup are replaced; the
  rules and their tests are kept ([0012](0012-split-the-repository-into-a-pnpm-workspace.md)).
- The description "in vanilla JavaScript" of `package.json` and of the README changes.
