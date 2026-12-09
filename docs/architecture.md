# Architecture

How the redesigned game is built: the parts, where each one runs, how they talk, and in which
order to build them. The [design](design/README.md), with its mockup and its design system, says
what the screens look like; this page says what sits behind them. A gap found between either of
them and what can be built is a deviation of the ticket that finds it, a GitHub issue labelled
`deviation` ([how they work](ai-workflow/ticket-lifecycle.md#when-the-plan-changes)). Each choice
that is costly to undo has its decision record in [`decisions/`](decisions/), from 0011 on.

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
- **One rules model, run on both sides.** `Chessboard.js` moves into the `@chess/rules` package.
  The browser uses it to show the legal moves at once; the `GameRoom` uses the same code to
  accept or refuse each move of an online game
  ([0012](decisions/0012-split-the-repository-into-a-pnpm-workspace.md)).
- **The server holds the truth of an online game**: the position, the clocks, the result. The
  browser shows it and predicts it, never decides it
  ([0014](decisions/0014-run-each-online-game-in-a-durable-object.md)).
- **The computer plays in the browser.** Stockfish runs in a Web Worker, so games against the
  computer cost no server time and work offline
  ([0017](decisions/0017-run-stockfish-in-the-browser.md)).

## Repository layout

```
packages/rules/        @chess/rules: Chessboard.js, pieces, FEN, SAN (French and English), PGN,
                       UCI. No DOM, no network. Its current tests and the perft test move with it.
apps/web/              The React app: routes, screens, components of the design system.
  src/routes/          One folder per screen of the mockup.
  src/design-system/   tokens.css (from tokens.json), bundle.css (ec- classes), fonts.
  src/engine/          Stockfish worker wrapper and level settings.
  public/engine/       stockfish-*.js, stockfish-*.wasm, COPYING (GPL-3.0).
apps/server/           The Worker: entry, REST handlers, Durable Objects, D1 migrations.
  src/lobby/           Lobby Durable Object.
  src/game-room/       GameRoom Durable Object: moves, clocks, disconnection, spectators.
  src/ratings/         Elo, pure functions, tested in Node.js.
  migrations/          D1 SQL migrations, numbered.
e2e/                   Playwright, kept at the root: it tests the built site.
docs/                  This page, the decisions, the design README and its captures.
```

## Routes

Paths are in French: players see them. Each route maps to artboards of the mockup.

| Path                 | Screen                                          | Needs an account                   |
| -------------------- | ----------------------------------------------- | ---------------------------------- |
| `/`                  | Accueil                                         | No                                 |
| `/ordinateur`        | Réglages contre l'ordinateur                    | No                                 |
| `/partie/locale`     | Partie locale                                   | No                                 |
| `/partie/ordinateur` | Partie contre l'ordinateur                      | No                                 |
| `/partie/:id`        | Partie en ligne, or Spectateur for a non-player | No (spectator)                     |
| `/partie/:id/revoir` | Revoir la partie                                | No                                 |
| `/salon`             | Salon                                           | To play                            |
| `/classement`        | Classement                                      | No                                 |
| `/joueur/:pseudo`    | Profil public                                   | No                                 |
| `/profil`            | Profil                                          | Yes                                |
| `/profil/historique` | Historique                                      | Yes                                |
| `/parametres`        | Paramètres                                      | No (the Account section needs one) |
| `/connexion`         | Connexion et inscription                        | No                                 |
| `/confidentialite`   | Politique de confidentialité (no artboard)      | No                                 |
| `/invitation/:code`  | Opens the invited game, or "Partie introuvable" | No                                 |
| Any other path       | Page introuvable, with the HTTP status 404      | No                                 |

Modals, sheets, menus and toasts are states of these routes, not routes, except where a modal
must survive a reload (none in the mockup). The "Carte des actions" artboard lists where every
button leads.

## The web app

- **React 19 and Vite**, in JavaScript with JSDoc as today
  ([0011](decisions/0011-build-the-interface-with-react.md)). React Router 8 in declarative mode
  for the routes (a single-page app, no server rendering), TanStack Query for the REST data
  (profile, history, leaderboard, lobby snapshot), the reducer of a game for its state.
- **A game screen is the same component for the three modes.** It takes a "game source": local
  (the rules model alone), computer (the model plus the engine worker) or online (the model plus
  the WebSocket of the `GameRoom`). The board, the player strips, the move list and the end of
  game cards do not know the mode.
- **Design system.** `tokens.json` generates `tokens.css`: one block of custom properties per
  theme, chosen by `data-theme` on `<html>`. The components use the `ec-` classes of
  `bundle.css`. No color, size or radius is written in a component. The inline styles of the
  mockup are a picture of the result, never code to copy: the CSP refuses style attributes.
- **Theme.** On the first visit, the theme follows `prefers-color-scheme`, dark when the device
  says nothing. A choice made in the header or in the settings is kept in `localStorage`, and in
  the account once signed in.
- **Animations.** The move, capture, check and end of game effects are CSS animations, plus one
  `<canvas>` layer for the particles and the confetti. All of them become simple fades when
  `prefers-reduced-motion` is set or when the setting "Réduire les animations" is on.
- **Skeletons** show only after 200 ms of waiting, as the mockup says, so a fast answer never
  flashes one.
- **Offline.** A service worker, generated by `vite-plugin-pwa`, precaches the app shell, the
  fonts, the icons, the web app manifest and the engine. Offline, the
  local game and the game against the computer work; the screens that need the network show
  "Hors ligne" with these two choices.
- **Accessibility** stays at the level of the current game: roving focus on the board, squares
  announced, live region for the moves, focus rings, 4.5:1 contrast in both themes. The current
  Playwright checks of contrast, focus and layout are ported to the new screens.

## The server

### E-mails

Better Auth sends the confirmation and the password reset e-mails through Resend, on its free
plan (100 e-mails a day, 3,000 a month), with the account the maintainer already has. The Worker
calls its HTTP API with `fetch`, so no SDK is bundled; the API key is a Worker secret
(`RESEND_API_KEY`), and `mail.issoufi.fr` is verified in Resend through its DNS records on
Cloudflare. The e-mails are plain HTML written for the game, in French, sent from
`noreply@mail.issoufi.fr`, the domain that the other sites of the maintainer share, since the free
plan of Resend verifies 3 domains at most (#411).

### Worker entry

The Worker serves the built assets first, with `not_found_handling: "single-page-application"`
so that a reload of `/salon` returns the app, and `run_worker_first: ["/api/*", "/ws/*"]` so
that these paths always reach the code. Requests to `/api/auth/*` go to Better Auth
([0016](decisions/0016-authenticate-with-better-auth.md)), the rest of `/api/*` to small REST
handlers, and `/ws/lobby` and `/ws/game/:id` are upgraded to WebSockets and handed to the
Durable Object that owns them. The Worker checks the session cookie before the hand-over and
passes the user (or the guest pseudo) to the object.

### REST endpoints

| Method and path                                         | Use                                              |
| ------------------------------------------------------- | ------------------------------------------------ |
| `GET /api/me`                                           | Session user, pseudo, ratings, settings          |
| `PATCH /api/me`                                         | Pseudo, settings (theme, board colors, sounds…)  |
| `GET /api/players/:pseudo`                              | Public profile                                   |
| `GET /api/players/:pseudo/rating-history?cadence=`      | Points of the rating chart                       |
| `GET /api/games?player=&result=&cadence=&mode=&cursor=` | History, 10 per page                             |
| `GET /api/games/:id`                                    | A finished game: PGN, players, result, comments  |
| `POST /api/games`                                       | Save a finished local or computer game (unrated) |
| `GET /api/leaderboard?cadence=&scope=`                  | Leaderboard, `scope` = all, friends or week      |
| `POST /api/friends/:pseudo`, `DELETE …`                 | Add or remove a friend                           |
| `POST /api/invitations`                                 | Create a game by link, returns its code          |

### Lobby (one Durable Object)

One object named `lobby` holds what changes every second and needs no history:

- the players online and their status (available, in a game, away), from their lobby sockets;
- the open challenges, and the queue of quick pairing per time control;
- the live public games, with their spectator counts, for "Parties en direct".

Quick pairing takes the oldest player of the queue whose rating is within 100 points, and widens
the window by 50 points every 5 seconds. When two players match, the lobby creates a `GameRoom`
and sends both of them its id.

### GameRoom (one Durable Object per game)

Each online game lives in its own object, with the Hibernation WebSocket API and SQLite storage
([0014](decisions/0014-run-each-online-game-in-a-durable-object.md)). It holds the moves, the
clocks, the draw and rematch offers, the connection state of each player and the spectator
comments. Its rules:

- **Moves.** A move arrives as UCI (`e2e4`, `e7e8q`) with the index it expects to have. The
  object replays it on `@chess/rules`; a refused move gets an error and the full state back.
- **Clocks.** The object keeps the time left of each side and the instant the turn started. On a
  move it subtracts the time spent, adds the increment, and sends both clocks; the browsers count
  down between messages. An alarm is set at the instant the side to move runs out of time.
- **Presence.** A closed socket is not always reported at once when a phone loses its network.
  The browser sends a ping every 5 seconds during a game and every 15 seconds in the lobby, answered by `setWebSocketAutoResponse` without
  waking the object; the alarm reads the last ping of each player
  (`getWebSocketAutoResponseTimestamp`) and treats a player silent for 20 seconds as gone.
- **Alarms.** An object has one alarm: it is always set to the earliest of the pending
  deadlines (flag of the side to move, end of a grace, next presence check).
- **Disconnection.** When a player's socket drops, their clock pauses and a 60 second grace
  starts (the "0:52 de pause restante" of the mockup), once per game and per player: after a
  second disconnection the clock keeps running. If they come back, the game goes on. If
  not, the opponent may claim the victory or cancel the game without rating. "Quitter" in the
  mockup sends an explicit `leave`: the clock then keeps running, as its modal says.
- **Spectators** connect to the same object with a `spectator` tag. Players get the spectator
  count only. Comments and reactions are sent to the spectator sockets only, so a player never
  receives them, not even in the network tab. A signed-in player of the game is refused as a
  spectator of it; a player who opens the public link in a private window, as a guest, cannot be
  told apart. This limit is accepted: comments are free talk, not engine lines.
- **End of game.** The object computes the result, then writes the game, the comments and the
  rating changes to D1 in one batch, sends `ended` to everyone, and tells the lobby.

### WebSocket messages

JSON objects with a `type`. Every server message carries `seq`, the index of the last move, so
that a client that missed one asks for the full state.

| From the client                   | Fields                           | Who               |
| --------------------------------- | -------------------------------- | ----------------- |
| `hello`                           | `lastSeq`                        | Everyone          |
| `move`                            | `uci`, `seq`                     | Player to move    |
| `draw-offer`, `draw-answer`       | `accept`                         | Players           |
| `resign`, `leave`                 |                                  | Players           |
| `claim-victory`, `cancel`         |                                  | Player left alone |
| `quick-message`                   | `id` (one of the fixed phrases)  | Players           |
| `rematch-offer`, `rematch-answer` | `accept`                         | Players           |
| `comment`                         | `text` (280 characters at most)  | Spectators        |
| `reaction`                        | `kind` (like, heart, star, fire) | Spectators        |

| From the server                 | Fields                                                               |
| ------------------------------- | -------------------------------------------------------------------- |
| `state`                         | `fen`, `moves`, `clocks`, `turn`, `players`, `status`, `spectators`  |
| `moved`                         | `uci`, `san`, `clocks`, `seq`                                        |
| `draw-offered`, `draw-declined` |                                                                      |
| `opponent-away`                 | `graceMs`                                                            |
| `opponent-back`                 |                                                                      |
| `quick-message`                 | `from`, `id`                                                         |
| `spectators`                    | `count`                                                              |
| `comment`, `reaction`           | spectators only                                                      |
| `ended`                         | `result`, `reason`, `ratings` (before, after, delta)                 |
| `error`                         | `code`: `illegal-move`, `not-your-turn`, `game-over`, `rate-limited` |

The browser reconnects by itself: 5 attempts, 1, 2, 4, 8 then 16 seconds apart ("Tentative 3 sur
5" in the mockup), then "Connexion perdue" with "Réessayer". The round trip of the pings and of
the move acknowledgements shows "Connexion lente" when it stays above 300 ms for 5 seconds, as the
design system says. A move played while the socket is down waits in the browser ("coup en attente
d'envoi") and leaves when it reconnects, with the `seq` it expects; the `GameRoom` refuses it if
the game moved on meanwhile, and the browser then shows the state it receives.

## Data

D1 holds everything that outlives a game
([0015](decisions/0015-keep-accounts-games-and-ratings-in-d1.md)). Better Auth owns its tables
(`user`, `session`, `account`, `verification`); the game adds:

| Table            | Columns                                                                                                                                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`        | `user_id`, `pseudo` (unique), `settings` (JSON), `created_at`                                                                                                                                                                                |
| `rating`         | `user_id`, `cadence`, `elo`, `games`, `wins`, `draws`, `losses`, `best_streak`, `peak`                                                                                                                                                       |
| `rating_history` | `user_id`, `cadence`, `game_id`, `elo_after`, `played_at`                                                                                                                                                                                    |
| `game`           | `id`, `mode` (online, computer, local), `white_id`, `black_id`, `computer_level`, `cadence`, `rated`, `result`, `end_reason`, `pgn`, `ply_count`, `white_elo`, `black_elo`, `white_delta`, `black_delta`, `started_at`, `ended_at`, `public` |
| `game_comment`   | `game_id`, `author` (pseudo, guest or not), `ply`, `text`, `created_at`                                                                                                                                                                      |
| `friendship`     | `user_id`, `friend_id`, `created_at`                                                                                                                                                                                                         |

- Cadences: `bullet` (1+0), `blitz` (3+2), `rapide` (10+0), `classique` (30+0). Local and
  computer games have `cadence` `sans-limite` unless the players set a clock.
- Moves are stored as UCI; the PGN, in standard English SAN, is built at the end of the game.
  The French SAN of the move lists is computed for display only.
- Guests who comment have a pseudo (`invité_482`) in a signed cookie, not a row.

### Ratings

Elo per cadence, in `apps/server/src/ratings/`, as pure functions:

- expected score `1 / (1 + 10^((opponent - player) / 400))`;
- K = 40 for the first 30 rated games of the cadence, then 20;
- the first rating of a cadence comes from the level chosen at sign-up: 800, 1,200 or 1,500;
- a player shows in the leaderboard of a cadence after 5 rated games ("3 parties sur 5 pour être
  classé");
- a game cancelled after a disconnection, and every local or computer game, is unrated.

## Security

- Every move, clock and result of an online game is decided by the `GameRoom`; the browser's
  copy of the rules only draws the legal moves.
- Comments are never sent to the players' sockets. Comments and quick messages are rate limited
  per socket (one comment every 2 seconds), and a comment is plain text, never HTML.
- A rated game offers the fixed quick messages only, as the mockup says.
- The session is an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The WebSocket upgrade checks it
  and the `Origin` header.
- The CSP keeps its current rules and opens only what the redesign needs
  ([0018](decisions/0018-self-host-the-fonts-and-extend-the-csp.md)).

## Tests

- `@chess/rules`: the current Vitest suite, perft included, plus FEN, PGN and UCI round trips.
- Ratings, pairing and clocks: pure functions, Vitest in Node.js.
- Durable Objects and REST handlers: Vitest with `@cloudflare/vitest-plugin` (the former
  `@cloudflare/vitest-pool-workers`, renamed and no longer updated), against a local D1.
- Components: Vitest with happy-dom and Testing Library.
- Playwright on the build, as today, in Chromium, Firefox and WebKit, with the phone projects. An
  online game is played with two browser contexts; a third one spectates and comments, and the
  test checks that the players never receive the comments. The contrast, focus and layout checks
  of `e2e/` are ported to the new screens, in both themes.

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
     [Uptime monitor settings](../README.md#uptime-monitor-settings) section of the README and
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
   « Suivez votre progression », left out until then (#301).
4. **Online play.** `GameRoom`, lobby, quick pairing, challenges, invitations, ratings,
   leaderboard, the network states of the mockup. The home gets back the card of online play,
   the section « Partie rapide en ligne » with « Trouver un adversaire », « Ouvrir le salon », and
   the texts of the mockup for its title, its lead and the lead of its ways to play (#301).
5. **Spectators.** Public games, spectator view, comments and reactions, live games in the lobby.

## Packages

Checked on the npm registry on 2026-12-07: each one had a release in 2026 and none is
deprecated. Pin the exact versions in the lockfile when the phase that needs them starts.

Vitest is shared by the three packages: declare it once in a `catalog` of `pnpm-workspace.yaml`
and refer to it as `catalog:` in each `package.json`, so that the browser, the rules and the
Worker always run the same version. The catalog asks for `^5.1.2`, the latest stable rather than
the 5.2 beta. The `minimumReleaseAge` of the workspace already keeps a release out until it is a
day old.

| Package                                                         | Version checked | Role                                  |
| --------------------------------------------------------------- | --------------- | ------------------------------------- |
| `react`, `react-dom`                                            | 19.3.1          | Interface                             |
| `@vitejs/plugin-react`                                          | 6.3.1           | React in Vite 8 (requires Vite 8)     |
| `react-router`                                                  | 8.5.3           | Routes, declarative mode              |
| `@tanstack/react-query`                                         | 5.108.6         | REST data and its cache               |
| `vite-plugin-pwa`                                               | 2.0.0           | Service worker, offline play          |
| `sharp`                                                         | 0.35.5          | App icons drawn from the logo, build  |
| `@fontsource-variable/space-grotesk`, `inter`, `jetbrains-mono` | 5.3.1           | Self-hosted fonts                     |
| `@fontsource/noto-sans-symbols-2`                               | 5.3.1           | Font of the pieces, as a subset       |
| `stockfish`                                                     | 19.0.1          | Engine, `stockfish-19-lite-single`    |
| `wrangler`                                                      | 4.171.1         | Worker, D1, Durable Objects           |
| `@cloudflare/vite-plugin`                                       | 1.72.1          | Worker and app together in Vite       |
| `vitest`, `@vitest/coverage-v8`                                 | 5.1.2           | Tests of every package, latest stable |
| `@cloudflare/vitest-plugin`                                     | 1.10.4          | Tests of the Worker (Vitest 4 or 5)   |
| `better-auth`                                                   | 1.7.30          | Authentication, with D1 directly      |
| `auth`                                                          | 1.7.30          | Better Auth CLI, `npx auth generate`  |
| `@testing-library/react`                                        | 16.3.3          | Component tests                       |

Avoid: `@cloudflare/vitest-pool-workers` (renamed), `@better-auth/cli` (replaced by `auth`, stuck
at 1.4.21), `arctic` and `oslo` (deprecated), `kysely-d1` (no release since April 2025, and not
needed: Better Auth's Kysely adapter now reads a D1 binding itself).

## Open questions

- **Language of the design README.** It is written in French, while the docs of the repository
  are in English (CLAUDE.md). Translate it before it lands in `docs/`.
