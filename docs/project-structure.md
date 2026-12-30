# Project structure

The README gives the top folders. This page goes down to the modules; each file says the rest in its
JSDoc.

## `apps/web`: the React app (`@chess/web`)

```text
index.html           The page that Vite builds, with the tags of its head
public/              Files copied as they are to the build: _headers, og-image.jpg, robots.txt, the
                     sitemap. Not tracked: engine/ (Stockfish and its license) and the icons,
                     written there each time Vite starts
scripts/             What writes or measures files of the app
  app-icons/         Vite plugin: draws the icons from src/design-system/assets/, with sharp
  design-system/     Writes tokens.css from tokens.json (`design-system`)
  engine/            Vite plugin: copies the engine to public/engine/; strength/ measures the Elo of
                     the levels (`engine-strength`)
  pieces-font/       Writes the font of the pieces (`pieces-font`)
  preview-headers/   Vite plugin: sends the headers of _headers in `vite preview`
src/                 JavaScript with JSDoc; a component is a .jsx file in its own folder, beside its
                     test and its stylesheet
test/                Tests of the build, the page, the public files and the scripts
vite.config.js       createAppPlugins, which the Worker builds the app with too: React, kept off the
                     sources of @chess/rules so that their coverage matches their own tests, the
                     engine, the icons and vite-plugin-pwa; then the preview headers
```

The folders of `src/`:

```text
main.jsx             Entry: starts the settings, renders the app, registers the service worker
App/                 The routes, inside the TanStack Query provider and AppShell/, whose AppHeader/
                     every screen shows but a game on a phone held sideways
routes/              One folder per screen; constants.js holds their paths and names
  Home/  ComputerSettings/  LocalGame/  ComputerGame/  Settings/  Privacy/
  SignIn/            Sign-in and sign-up, on /connexion
  History/           « Historique des parties »: a table by pages, or a list on a phone
  NotFound/          An unknown path
  Offline/           The « Hors ligne » state, which UnknownPath/ shows for it without a network
components/          Components shared by the screens
  GameScreen/        The screen of every game mode, which plays through a game source; its layouts
                     for a desktop and for a phone held upright or sideways
  Board/             The squares, the animation of a move and the drag of a piece
  ParticleLayer/     Canvas of the shards of a capture and the confetti of a win
  CaptureFlightLayer/  Flies a piece taken to its reserve
  PlayerStrip/  MoveList/  PromotionChooser/  GameEndCard/  BoardPicture/  LogoMark/
  Modal/  Sheet/  Toast/  VisuallyHidden/  ChoiceGroup/
  TextField/  FormBanner/  SubmitButton/  Tabs/  Dialog/  StrokeIcon/    Forms of the accounts
  PlaceholderScreen/ Stands in for a screen until its ticket builds it
game/                The game behind the screen, without React components
  moves/             Plays and replays the moves with @chess/rules
  view/  labels/  pieces/    What the screen shows, its French texts, the pieces taken
  saved-game/        The local game kept in localStorage (ec-game)
  saved-computer-game/  The game against the computer kept there (ec-computer-game)
  game-id/           The id that each game gets at its start
  endings/  levels/  Draws and resignations; the 8 levels of the computer
  sources/           The game sources: local/ (useLocalGame) and computer/ (useComputerGame)
  types.js           The game source and its view
engine/              Stockfish in a Web Worker: createEngine speaks UCI with it (ADR 0017)
account/             The accounts: api.js calls the Worker, store.js and storage.js keep the hint of
                     a session (ec-signed-in), errors.js holds the French messages, hooks/ reads the
                     account (useAccount) and starts or ends a session (useAccountSession);
                     settings-sync/ keeps the settings of the device and of the account the same
history/             The finished games of the account: useGameKeeping gives it those that end,
                     useGameHistory reads them a page at a time
settings/            The settings of the visitors, their storage (ec-settings) and their store
design-system/       index.css, which the app imports; tokens.json, the source of tokens.css, which
                     is never edited by hand; bundle.css, the ec- classes; assets/, the logos that
                     the icons are drawn from; base.css, fonts.css, fonts/, theme/, motion/ and
                     pieces-font/, which preloads the font of the pieces
hooks/               useDocumentTitle, useDialogFocus, useMediaQuery, useOnlineStatus, useCountdown,
                     useDelay, useAnswerError
service-worker/      Registers sw.js, in a production build alone
constants/  utils/   Glyphs of the pieces; media queries of the phones (layout.js)
```

## `apps/server`: the Cloudflare Worker (`@chess/server`)

```text
migrations/          Numbered SQL migrations of the database of the accounts
src/
  index.js           Entry: the API under /api/, then the page of the app, with a 200 on a route of
                     the app and a 404 elsewhere; its Cron Trigger empties the rate limit
  pages/             Matches a path with the routes of the app (ROUTE_PATHS)
  api/               Router of /api/: the accounts, a JSON 404, or a 503 without the secrets
  auth/              Better Auth: its options, its hooks and the storage of its rate limit
  me/                GET and PATCH /api/me
  profile/           The pseudo of each player: its rules and its queries
  settings/          The settings that each account keeps: their values and their queries
  games/             The finished games of each account: domain/ judges one with @chess/rules,
                     application/ saves it, http/ answers /api/games, infra/ holds the queries and
                     the GameReferee Durable Object, which judges out of the request
  passwords/         The PasswordHasher Durable Object, which hashes with scrypt
  email/             The French e-mails and their sending through Resend
test/                Tests of the Worker, in workerd
vite.config.js       Builds the app as the static assets and the Worker beside it, into dist/
wrangler.jsonc       The Worker: static assets, bindings, Cron Trigger, previews
```

## `packages/rules`: the rules of chess (`@chess/rules`)

Without DOM, network nor build step. `src/index.js` is the public API that `package.json` exports
(see [The rules API](rules-api.md)).

```text
src/
  Chessboard.js      Board model and rules
  castling/  colors/  draws/  moves/  pieces/  squares/    Helpers of the model
  fen/  san/  uci/   Readers and writers; san/reader/ holds the English SAN reader
  pgn/               Writer (toPgn) and reader (parsePgn): lexer.js, tags.js, movetext.js, errors.js
test/                Tests of the rules; helpers/ holds the perft positions and the reference games
```

## The rest of the repository

```text
AGENTS.md            Instructions of the coding agents; CLAUDE.md only imports it
.claude/rules/       Conventions and pitfalls, each loaded with the files that its `paths` name
.claude/skills/run-chess/    Commands to install, start, sign in to, check and stop the app
.github/             Workflows, Dependabot, issue forms
.husky/              Git hooks: lint-staged, the ticket trailer, commitlint
commitlint/          Ticket reference rule, bot commits, pull request titles
docs/                Documentation: the README lists its pages
e2e/                 Browser tests: one spec per screen or concern, and helpers/
redirect/            Page that redirects the old GitHub Pages URL to the domain
test/                Unit tests of the tooling
playwright.config.js Browsers, preview server and workers of the browser tests
vitest.config.js     Projects of the workspace and coverage thresholds
vitest.workers.js    Most workers of every Vitest config outside the CI
```
