# Architecture

How the redesigned game is built: the parts, where each one runs, how they talk, and in which
order to build them. The design artifact of the project, which is private, holds the mockup and the
design system: it says what the screens look like; this page says what sits behind them. A gap found
between either of them and what can be built is a deviation of the ticket that finds it, a GitHub
issue labelled `deviation` ([how they work](ai-workflow/ticket-lifecycle.md#when-the-plan-changes)).
Each choice that is costly to undo has its decision record in [`decisions/`](decisions/), from 0011
on.

## Scope

The redesign turns a single page for two players on one screen into a site with:

- a game on one screen, a game against the computer (8 levels), and an online game with clocks;
- accounts (Google, GitHub or e-mail), a rating per time control, a history and a leaderboard;
- a lobby with quick pairing, open challenges, invitations by link and the players online;
- spectators who follow a public game by its link, and comment on it live, without an account;
- a light and a dark theme, a mobile layout, and the loading, network and error states of the
  mockup.

## Overview

```
Browser                                          Cloudflare, one Worker (chess.issoufi.fr)
┌───────────────────────────────┐                ┌────────────────────────────────────────────┐
│ apps/web  React + Vite        │  HTTPS /api/*  │ Worker entry                               │
│  ├─ screens of the mockup     │ ─────────────► │  ├─ static assets (the built apps/web)     │
│  ├─ @chess/rules  (model)     │                │  ├─ /api/auth/*   Better Auth   ──► D1     │
│  ├─ engine worker: Stockfish  │                │  ├─ /api/*        REST          ──► D1     │
│  └─ service worker (offline)  │  WSS /ws/*     │  └─ /ws/*  upgrade, routed to:             │
│                               │ ◄────────────► │      ├─ Lobby      Durable Object (one)    │
└───────────────────────────────┘                │      └─ GameRoom   Durable Object (by game)│
                                                 │           └─ @chess/rules validates moves  │
                                                 └────────────────────────────────────────────┘
```

- **One origin.** The site, the API and the WebSockets share `https://chess.issoufi.fr`, so the
  session cookie needs no CORS and the Content Security Policy stays close to `'self'`
  ([0013](decisions/0013-serve-the-site-and-the-api-from-one-worker.md),
  [0018](decisions/0018-self-host-the-fonts-and-extend-the-csp.md)).
- **One rules model, run on both sides**, `@chess/rules`. The browser uses it to show the legal
  moves at once; the `GameRoom` uses the same code to accept or refuse each move of an online game
  ([0012](decisions/0012-split-the-repository-into-a-pnpm-workspace.md)).
- **The server holds the truth of an online game**: the position, the clocks, the result. The
  browser shows it and predicts it, never decides it
  ([0014](decisions/0014-run-each-online-game-in-a-durable-object.md)).
- **The computer plays in the browser.** Stockfish runs in a Web Worker, so games against the
  computer cost no server time and work offline
  ([0017](decisions/0017-run-stockfish-in-the-browser.md)).

## Repository layout

[Project structure](project-structure.md) describes the folders. Two rules decide where new code
goes:

- `packages/rules/` holds the rules and nothing else. No DOM, no network.
- The parts of online play, not built yet, get a folder each in `apps/server/src/`: `lobby/` and
  `game-room/` for the two Durable Objects, and `ratings/` for the Elo, as pure functions tested in
  Node.js.

## Pages

| Page                                          | Read it when you change or build                                     |
| --------------------------------------------- | -------------------------------------------------------------------- |
| [web-app.md](architecture/web-app.md)         | A screen, a route, the theme, an animation or the offline behaviour  |
| [server.md](architecture/server.md)           | The Worker entry, a REST endpoint, an e-mail, or what security needs |
| [online-play.md](architecture/online-play.md) | The lobby, an online game, its clocks or its WebSocket messages      |
| [data.md](architecture/data.md)               | A table of D1, what a game keeps, or a rating                        |
| [packages.md](architecture/packages.md)       | The dependencies: which package does what, and which ones to avoid   |

## Tests

[Unit tests](unit-tests.md), FEN, PGN and UCI round trips included, and
[Browser tests](browser-tests.md) say how each part is tested. What online play adds to them:

- Ratings, pairing and clocks: pure functions, Vitest in Node.js.
- An online game is played with two browser contexts; a third one spectates and comments, and the
  test checks that the players never receive the comments.

## Build order

Each phase ships on its own, behind nothing.

1. **Workspace and rules.** Move `Chessboard.js` and its tests into `@chess/rules`, add FEN
   export, UCI, English SAN and PGN. The current page keeps working on top of the package.
2. **New interface, without a server.** React app, design system, home, local game, game against
   the computer with Stockfish, settings kept in `localStorage`, offline. It replaces the current
   page. Hosting moves to the Worker in this phase. Every interface ticket of this phase follows
   two rules:
   - **Layout** ([#266](https://github.com/AIssoufi/chess/issues/266)): no layout depends on the
     default line height nor on the width of the piece glyphs, which the system fonts draw
     differently from one browser to another. Line heights and the tracks of the captured pieces
     are set by the tokens. The browser tests pass in Firefox on macOS with no `test.fixme`, and
     the three `test.fixme` of the current page leave with its specs.
   - **Page title** ([#260](https://github.com/AIssoufi/chess/issues/260)): the served home page
     keeps `Jeu d'échecs` in its title, which the Better Stack keyword monitor "Échecs accueil"
     checks. A ticket that changes that title also updates the
     [Uptime monitor settings](monitoring.md#uptime-monitor-settings) section of its page and
     `live-check.yml`, which checks the title too, and asks the owner's super master session to
     change the keyword in Better Stack, with a question sent through `ask-super.sh` of the
     `repo-master` skill, not the designer.
   - **Home** ([#301](https://github.com/AIssoufi/chess/issues/301)): the home shows only what
     works without a server, with no disabled button and no « (bientôt) ». It leaves out « Créer un
     compte », the card of online play and the sections « Partie rapide en ligne » and « Suivez
     votre progression », and its title and texts speak only of the local game and of the
     computer. Phases 3 and 4 bring each of them back as the mockup draws it; the code of the two
     sections is in the history of the repository, at `61a7d65`.
3. **Accounts.** Better Auth, D1, profile, history of local and computer games, settings in the
   account. The home gets back « Créer un compte », « Créer un compte gratuit » and its section
   « Suivez votre progression », left out until then (#301). Until the history and the ratings
   exist, « Choisissez votre pseudo » stands in place of that section, and the sign-in screen
   leaves out the advantages that the mockup lists (#492).
4. **Online play.** `GameRoom`, lobby, quick pairing, challenges, invitations, ratings,
   leaderboard, the network states of the mockup. The home gets back the card of online play,
   the section « Partie rapide en ligne » with « Trouver un adversaire », « Ouvrir le salon », and
   the texts of the mockup for its title, its lead and the lead of its ways to play (#301).
5. **Spectators.** Public games, spectator view, comments and reactions, live games in the lobby.
