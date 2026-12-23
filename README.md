# Chess

A chess game in the browser, in React, for two players on one screen or against the computer, a
Stockfish engine that runs in the page, at six levels. It plays every rule: castling, en passant,
promotion, check, checkmate, stalemate and the draw rules (insufficient material, fifty moves,
threefold repetition). The moves show in a list, in French algebraic notation; the players may take
back a move, agree to a draw or resign, and find the local game they left after a reload. The app
works offline once loaded, and installs as an app.

**Live demo:** https://chess.issoufi.fr

<p align="center">
  <img src="docs/screenshot.webp" alt="A local game after 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5, listed in the move list beside the board: f8 and c5, the squares of the last move, are tinted; the white knight on f3 is selected, dots mark its empty targets and a ring marks its capture on e5" width="800">
</p>

## Tech stack

| Tool                           | Role                                                        |
| ------------------------------ | ----------------------------------------------------------- |
| JavaScript (ES modules)        | Rules of the game in `packages/rules`, no framework         |
| React 19, React Router 8       | Interface of the app in `apps/web`                          |
| TanStack Query 5               | Account of the session and the requests of the accounts     |
| Fontsource fonts               | Self-hosted fonts of the texts and of the chess pieces      |
| vite-plugin-pwa 2, Workbox 7   | Service worker of `apps/web`, which keeps it for offline    |
| sharp 0.35                     | Icons of `apps/web`, drawn from the logo at build time      |
| Vite 8                         | Dev server and production build                             |
| Vitest 5, happy-dom 21         | Unit tests, with a DOM for the UI                           |
| Testing Library 16             | Component tests of the React app                            |
| Playwright 1.64                | Browser tests in Chromium, Firefox and WebKit, on the build |
| Prettier 3                     | Code formatting                                             |
| ESLint 10                      | Linting, with the recommended rules and those of React      |
| Husky, lint-staged, commitlint | Git hooks: formatting, linting, commit format               |
| pnpm 12, Node.js 26            | Package manager, with a workspace, and runtime              |
| Cloudflare Workers, Wrangler 4 | Hosting: the Worker of `apps/server` serves the site        |
| Cloudflare Vite plugin         | Builds the Worker and the app, runs them in workerd         |
| Cloudflare Vitest plugin       | Tests of the Worker, in workerd                             |
| Better Auth 1.7                | Accounts of the Worker: e-mail and password, sessions       |
| Cloudflare D1, Durable Objects | Database of the accounts; hashing of their passwords        |
| Resend                         | E-mails of the accounts, through its HTTP API               |
| Cloudflare Pages               | Former host, a fallback off the domain until its removal    |

## Getting started

Prerequisites:

- Node.js 26 (`.nvmrc`) or newer: `pnpm install` warns on an older one;
- pnpm 12.16.1, pinned by the `packageManager` field of `package.json`.

```bash
pnpm install    # install the dependencies and the Git hooks
pnpm start      # dev server of the app on http://localhost:5173/
pnpm build      # production build of the app in dist/
pnpm preview    # serve dist/ on http://localhost:4173/
```

## Scripts

| Script               | Purpose                                                  |
| -------------------- | -------------------------------------------------------- |
| `pnpm start`         | Start the dev server of the app, with Fast Refresh       |
| `pnpm build`         | Build the app into `dist/`, for Cloudflare Pages         |
| `pnpm preview`       | Serve that build, with the headers of `_headers`         |
| `pnpm test`          | Run the unit tests of the app and of every package once  |
| `pnpm test:coverage` | Run them once with a coverage report, per package        |
| `pnpm test:e2e`      | Build the Worker and the app, then run the browser tests |
| `pnpm format`        | Format every file with Prettier                          |
| `pnpm format:check`  | Check the formatting without changing files              |
| `pnpm lint`          | Lint every JavaScript file with ESLint                   |

`pnpm --filter @chess/rules test` runs the tests of the rules alone.

The React app, `apps/web` (`@chess/web`), has its own scripts, run with
`pnpm --filter @chess/web <script>`; the root `start`, `build` and `preview` run its own:

| Script            | Purpose                                                                    |
| ----------------- | -------------------------------------------------------------------------- |
| `dev`             | Start its Vite dev server with Fast Refresh, on http://localhost:5173/     |
| `build`           | Build it into `apps/web/dist/`                                             |
| `preview`         | Serve that build on http://localhost:4173/, with the headers of `_headers` |
| `test`            | Run its tests once; `pnpm test` at the root runs them with the others, too |
| `design-system`   | Write its `tokens.css` and `bundle.css` again from `docs/design/`          |
| `pieces-font`     | Write the font of the chess pieces again from its package, with fontTools  |
| `engine-strength` | Measure the Elo of computer levels 1 to 4 by games between the levels      |

`engine-strength` plays levels 1 to 4 against each other and against levels 5 and 6, from each
opening of `scripts/engine/strength/constants.js` with each side, with the engine of the site under
Node.js and the settings of `src/engine/levels.js`, then prints the score of each pairing and the
Elo of each level, anchored on the `UCI_Elo` of levels 5 and 6 (ADR 0017). The full run takes about
an hour; `--openings <n>` plays the first openings only, `--levels` and `--anchors` take other
levels (`--levels 3,4 --anchors 5`), `--concurrency <n>` sets the games played at once (one per
processor but one by default), and `--output <file>` writes each game as a line of JSON. Run it
again after an update of the `stockfish` package or a change of `levels.js`, and copy the rounded
ratings to `src/game/levels/constants.js`.

The Worker, `apps/server` (`@chess/server`), serves the build of `apps/web` as its static assets:
the page of the app on each of its routes, and with a 404 on any other path, whose screen
« Page introuvable » the app shows. Its scripts, run with `pnpm --filter @chess/server <script>`,
build and run both together in workerd, the runtime of Cloudflare Workers, as in production; the
dev servers of the Worker and of the app both default to port 5173, and the second one started
takes the next free port, which Vite prints:

| Script              | Purpose                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| `dev`               | Run the Worker and the app in workerd on port 5173, without `_headers`         |
| `build`             | Build the app into `apps/server/dist/client/` and the Worker beside it         |
| `preview`           | Serve that build in workerd on port 4173, with the headers of `_headers`       |
| `db:migrate:local`  | Apply the migrations of the accounts to the local database of `dev`, `preview` |
| `deploy:production` | Apply the new migrations to the database `chess`, then deploy that build       |
| `deploy:preview`    | Apply them to `chess-preview`, then deploy that build as the branch's preview  |
| `deploy`, `upload`  | Aliases of `deploy:production` and `deploy:preview`, until #412 drops them     |
| `test`              | Run the tests of the Worker once; the root `pnpm test` runs them with others   |

The build also writes `apps/web/.wrangler/deploy/config.json`, which Git ignores, beside the app
it builds; the deploy scripts name the generated `dist/chess/wrangler.json` instead, while
`wrangler d1 migrations apply`, run from `apps/server`, reads `wrangler.jsonc`. Workers Builds runs
`deploy:production` on `master` and `deploy:preview` on every other branch (see
[Worker settings](#worker-settings)); [Accounts](#accounts) describes the database, the secrets
and the local setup.

## Tests

`pnpm test` runs Vitest on the projects that `vitest.config.js` lists: `tooling`, the tests of the
tooling of the repository in `test/`, and one project per folder of `apps/` and of `packages/`,
which its own `vitest.config.js` describes. The tests are named `*.test.js`, or `*.test.jsx` for
those of React components.

Outside the CI, Vitest runs two test files at once at most, so that a run never takes every thread
of the server that the agents' sessions share, where each worker of the `server` project starts a
workerd of its own: the root config and that of each app and package take the `maxWorkers` of
`vitest.workers.js`. A file-based project does not inherit it from the root config, and Vitest
refuses to run together projects whose `maxWorkers` differ, so a new app or package sets it too. In
the CI, where GitHub Actions sets `CI`, Vitest keeps its default, one worker per core but one.

Locally, run the tests of what you change, and leave the whole suite to the CI, which runs it on
every push: `pnpm vitest related --run <changed files>` runs the tests that import those files, and
`pnpm test --project <project>` the tests of one project, `web`, `server`, `rules` or `tooling`.

The `web` project runs the tests of the React app, `apps/web`, on top of its Vite config, so that
they compile the JSX as the build does:

- in happy-dom, with Testing Library, each component's test beside it in its folder of
  `apps/web/src/`: each screen of `routes/` and the title of its document, the parts of the
  home, such as its sections and their helpers, the lost knight of the not-found screen, the
  « Hors ligne » state of `Offline/`, its picture, its icon and its retry, `UnknownPath/`, which
  shows it for an unknown path while the device is offline, the `PlaceholderScreen` of the
  screens still to build, the glyphs of the pieces of `utils/`, the privacy policy of
  `Privacy/`, its sections, the pieces of their paragraphs, plain text or links, bad values
  included, the routes of `App` (every path of phase 2 and the privacy policy, unknown paths,
  online and offline, the two links of the not-found screen, the way between the settings and the
  policy, and the shell around every screen, which a game screen held sideways shows without the
  header), the header of `App/AppShell/` (its logo, its navigation, its theme control, a blocked
  or full storage included, its link to the settings and its link to the code), the
  `useScrollToTop` of the shell, which opens the screen of a link or a replace at its top, or on
  the section that its fragment targets, an address loaded with a fragment on its section too,
  brought back into view once the fonts have loaded unless the reader moved first, and leaves the
  back and forward buttons and a reload to the browser, and `main.jsx`, which
  starts the settings, shows the theme and the motion, and
  renders the header and the screen of the address of the page; and the registration of the
  service worker of `service-worker/`, in a production build alone, once the page has loaded;
  `vitest.setup.js` unmounts what each test rendered;
- in happy-dom too, the game screen and its parts in `components/`: the board (the names of its
  squares, the arrows as it is shown, the marks of the selection, the last move, the check and the
  end of the game, the piece just taken), the animation of the move just played, the drag of a
  piece with its drop, its shake on a square it cannot reach and its return, the capture it tells
  once with the boxes of its square and of its glyph, the `CaptureFlightLayer`, which flies the
  piece taken to its glyph in the reserve, hidden until it lands, and flies nothing under reduced
  motion or without a place to land, the `ParticleLayer` on a fake 2D context and fake animation
  frames (the ripple and the 12 shards of a capture, the 3 s of confetti of a win in the colors of
  the theme, their Bézier curves and frames, a canvas resized or gone, bad sizes and colors, and
  nothing drawn under reduced motion), `useWinConfetti`, which drops the confetti at the moment of
  a win alone and wipes them for a new game, the player strips,
  the move list and its line of the last moves, whose moves show their position, by a press, the
  arrows, Home and End or the buttons under the list, the promotion choice (Escape, Tab kept inside,
  the scrim) over the board or in a sheet, the `Sheet` of the mobile artboards (its grip, its scrim,
  Escape, the focus kept inside and given back, to a fallback when its opener left the page, and the
  swipe down that closes it), the `Modal` of the design system (a window on its scrim or over the
  board alone, or a sheet on a phone, its cancel button focused first, Escape and the scrim, and the
  coral action of a destructive one), the end of game card, the panel of a desktop with « Annuler le
  coup », « Déclarer nulle » and « Abandonner », the title, the status, the panel and the action bar
  of a phone, and `useGameActions`, which takes back a move, then gives the focus to the piece that
  came back once no move is left to take back, and asks to confirm a draw or a resignation,
  `useReview`, which keeps the move whose position the screen shows, then whole games of the local
  game: a move, a promotion played or cancelled, a move taken back, a promotion and a castling
  included, a draw declared or cancelled, the resignation of each side, cancelled or confirmed, the
  turned board, a checkmate, a stalemate, the review of past positions, read-only, from the list,
  the sheet of a phone or « Revoir », and a new game, the layout of a phone under 720 px, and that
  of a phone held sideways, 500 px high at most: the board on the left, the column of the logo, the
  strips, the status, the moves and the action bar on the right, and the promotion, the modals and
  the end of game card in the windows of a desktop;
- the game of `game/`, beside each module: the moves played and replayed, in French notation, bad
  moves and bad saved games included; the view of a game and of the position after any of its moves,
  its labels and the live region's sentences, a reviewed position included; the captured pieces and
  the material; the saved game, its format, the draw its players agreed to, the resignation, and a
  blocked, missing or full storage; the endings shared by the modes, the number of the move of a
  resignation, and the 8 levels of the computer; the local game source, `useLocalGame`, its status,
  its end, the moves it takes back, the draw it declares and the resignation of the side to play;
  and the source of the computer, `useComputerGame`, on a fake engine: its replies, its thinking, an
  engine that fails or answers an illegal move, a new game, a resignation or a departure during a
  search, its endings, and the moves it takes back: the reply of the computer with the move of the
  player on their turn, the move of the player alone during a search, a promotion and a castling
  included, never before the first move of the player nor once the game is over;
- the engine of `engine/`, on a fake Web Worker: the UCI commands of each level, the searches and
  their order, the think time, `cancel`, `terminate` and a worker that fails or cannot start;
- in happy-dom too, the settings of a game against the computer, their level and color fields,
  the shared `ChoiceGroup` and `BoardPicture`, and the game against the computer of `routes/`;
- in happy-dom too, the settings module of `apps/web/src/settings/`: the defaults of a first
  visit, the device's theme when none is chosen, dark when it states nothing, the settings kept
  in `localStorage`, a blocked, missing or full storage, a kept value of the wrong type and an
  object of an older shape included, the store that applies the theme and the motion and follows
  the device and the other tabs, and `useSettings`; the theme and motion helpers of
  `apps/web/src/design-system/`; the settings screen of `routes/Settings/` and the toast of
  `components/Toast/`; and the `useDocumentTitle`, `useDialogFocus`, `useMediaQuery` and
  `useOnlineStatus` hooks of `apps/web/src/hooks/`;
- in Node.js, `apps/web/test/build.test.js`: a production build in a temporary folder, whose
  `index.html` must hold no inline script, style element, style attribute nor event handler
  attribute, which the Content Security Policy of `apps/web/public/_headers` would block, and whose
  stylesheet loads the Latin subset of the three fonts of the texts and the font of the chess
  pieces, a subset of at most 10 KB, and nothing else, from `/assets/`; the head of its page,
  which links the favicons, the iOS touch icon, the web app manifest and a `theme-color` per
  appearance, and the manifest itself and the icons at their sizes; and its service worker,
  `sw.js` at the root, which precaches every other file of the build, the engine and its license,
  the manifest and the icons included, takes the open pages at once and reloads none, and which
  only the script of the page registers; and the files that a build copies to the root of the
  site as they are, `_headers`, `robots.txt`, the sitemap and the social preview, which the
  service worker leaves out;
- in Node.js, `apps/web/test/index-page.test.js`: the head of the page of the app, its title,
  which the uptime monitor looks for, its description, its canonical address, its tags for social
  networks, its preview image of 1200x630, which `utils.js` reads without decoding it, and the
  no-break space before a colon;
- in Node.js, `apps/web/test/public-files.test.js`: `robots.txt`, the sitemap, which lists the
  home alone, and the HSTS header and the Content Security Policy of `_headers`;
- in Node.js, `apps/web/test/app-icons.test.js`: the icons that the Vite plugin of
  `scripts/app-icons/` writes to `public/`, each at its size, the mark of `app-icon.svg` on the
  dark `ground` and inside the safe zone of a maskable icon, and the plugin itself, which tests
  skip;
- in Node.js, `apps/web/test/preview-headers.test.js`: the Vite plugin that makes `vite preview`
  of the app send the headers of `apps/web/public/_headers`, its patterns, a splat or an exact
  path;
- in Node.js, `apps/web/test/engine-files.test.js`: the copy of the engine, its WebAssembly and its
  license to `public/engine/`, and the Vite plugin that makes it, which tests skip;
- in Node.js, `apps/web/test/engine-strength.test.js` and `engine-strength-games.test.js`: the
  script of `engine-strength`, its openings, its schedule, its options and its Elo estimate, and
  its games, on scripted engines and on the real engine;
- in Node.js, `apps/web/test/design-system.test.js`: the generator of `tokens.css`, and a check
  that fails when `tokens.css` or `bundle.css` of the app drift from `docs/design/`: the same
  output as the generator, every color and shadow of `tokens.json` in each theme, and every value
  of the reference `docs/design/system/tokens.css`.

The `server` project runs the tests of `apps/server/test/` in workerd, with the Cloudflare Vitest
plugin: the bindings of `wrangler.jsonc`, and as the static assets a copy of the page of the app
and of the root files of `apps/web/public/`, which its Vitest config makes, so it needs no build.
`worker.test.js` asks the Worker for every route of the app, in capitals, with a trailing slash,
an encoded letter or a query, for unknown paths, `HEAD` and the methods that static assets refuse,
and for a public file, and checks the status, the page and every header that `_headers` sets on
every page, which its Vitest config reads in Node.js and hands to the tests; `pages.test.js` checks
the matching of a path with the routes of the app, bad values included. V8 measures its coverage
in workerd too.

The tests of the accounts (`test/accounts/`, `test/auth/`, `test/profile/`, `test/passwords/`,
`test/email/`) run against a local D1 database, to which `test/setup.js` applies the migrations
of `apps/server/migrations/`, with the test secrets of `vitest.config.js` and the real
`PasswordHasher` Durable Object; a spy on `fetch` catches the e-mails sent to Resend. They go
through the API as a page does: sign-up, confirmation link, sign-in, sign-out, password reset,
`GET` and `PATCH /api/me`, with a taken pseudo, bad e-mail addresses, wrong and weak passwords,
the rate limits and the cookie attributes. The storage of workerd is not reset between the tests
of a file, so each one empties the tables first (`resetAccounts` of `test/helpers/accounts.js`).

The `rules` project runs the tests of `packages/rules/test/` in Node.js:

- `chessboard.test.js`, `fen.test.js`, `perft.test.js`, `san.test.js`, `uci.test.js` and
  `pgn.test.js`: the board model and its rules, the FEN reader and writer with their round trips,
  the move counts of reference positions, the SAN writer in English and in French with the Opera
  Game, the UCI functions with a round trip on every first move of those positions, and the PGN
  writer with the Opera Game and the Immortal Game, every way a game ends, and its tag values;
- `san-reader.test.js` and `pgn-reader.test.js`: the SAN reader, with a round trip on every legal
  move of the perft positions, and the PGN reader, with a round trip on every game of the PGN
  writer tests, the annotations of other programs and each kind of malformed text; the reference
  games of both PGN test files live in `helpers/pgn/`;
- `castling.test.js`, `colors.test.js`, `draws.test.js`, `moves.test.js` and `squares.test.js`:
  the helpers of the modules of the rules.

The `tooling` project runs the tests of `test/` in Node.js:

- `redirect.test.js`: the page that redirects the old GitHub Pages URL;
- `commitlint.test.js`: the ticket reference rule, the bot commits and the pull request titles of
  commitlint;
- `e2e-helpers.test.js`: the helpers of the browser tests, the contrast ratios of WCAG, the reading
  of `_headers` and the console errors of a 404 page included;
- `prepare-commit-msg.test.js` runs Git in temporary repositories to test the hook that adds the
  ticket trailer;
- `workers.test.js`: the workers of each Vitest config and of the Playwright config, outside the CI
  and in it.

`pnpm test:coverage` adds a V8 coverage report of the `src/` folder of every app and package: a
summary in the terminal and an HTML report in `coverage/`, which Git and Prettier ignore. It fails
when the app or a package, on its own files, drops under the thresholds of `vitest.config.js` (100%
of lines and functions, 99% of statements, 98% of branches), and the CI runs it in the `check` job.
The full coverage belongs to the CI: locally, a change comes with the tests of its new code, and
the CI measures them.

### Browser tests

`pnpm test:e2e` runs Playwright on the production build, in Chromium, Firefox and WebKit, and on a
WebKit and a Chromium phone. It builds the Worker and the app (`pnpm --filter @chess/server build`),
serves them in workerd with `vite preview` on a free port, and runs the `*.spec.js` files of `e2e/`.
The Worker sends the headers of `apps/web/public/_headers`: a test fails when a page comes without
its Content Security Policy, and on any console error, a blocked script or style included, but the
failed load of a page that answers 404 on purpose. `headers.spec.js` checks the status and the
headers of every route of the app on a direct load and a reload, of an unknown path, which answers
404 with the not-found screen, of the hashed scripts and stylesheets, of the public files, of the
service worker and of the manifest, against the rules of `_headers`; the pages, the worker of the
engine and the responses that the service worker keeps for offline all carry the policy of the site.
`design-system.spec.js` checks the theme of a first visit, also as painted before the script runs,
and the kept choice, and, on every screen in both themes, that each text keeps the 4.5:1 of WCAG AA,
at rest and with a link hovered, but those of a disabled control, of a picture or of a decoration
hidden from assistive technologies, which WCAG leaves out, the coordinates of the game board aside,
which players read, has a line height set by the tokens, and is drawn in a font loaded from
`/assets/` of the site, the chess pieces included, which makes no request to another origin. It
checks that the screens with a board, and only those, preload the font of the pieces, and, in
Chromium, whose DevTools protocol tells which font drew a text, that the site's font draws every
piece the page shows. It also lays out on the home a group of Choice tiles, with the classes of the
design system alone, and checks that each tile and its two lines take the type of the tokens, not
the default of a button, and, with a keyboard, the `brass-ink` ring of each tile.
`app-shell.spec.js` checks that every screen sits under the header, whose logo leads home, and has
the title of its document, that the theme control switches the theme and keeps the choice after a
reload, that the keyboard reaches each control of the header, then the two buttons of the not-found
screen, with the `brass-ink` focus ring of the design system, the size of the header on each
side of 720 px and on the narrowest phone, that a link from the bottom of the home opens its screen
at its top while the back button returns to that bottom, and that an address with a fragment
opens on its section, and stays there when the fonts arrive after the screen. `home.spec.js`
checks that each action of phase 2 of the home opens its route, its layouts on each side of 720 px
with no sideways scroll, the squares of its
board, its footer, whose links lead to the privacy policy and open the code in a new tab, stay
whole and centered and keep their spaces down to 320 px, and its focus rings and time controls
under a keyboard. `not-found.spec.js` checks the
not-found screen on a desktop in both themes, its buttons stacked across the screen on three phones,
and its knight, which holds still when the device asks for reduced motion. `local-game.spec.js`
plays the local game by clicks, taps and the keyboard: « Hors ligne possible » in the panel of a
desktop, a checkmate and a new game, castling, en passant, a promotion chosen or cancelled, a
stalemate, a draw and the resignation of each side kept in `localStorage`, « Abandonner » in coral
after « Déclarer nulle », at 4.5:1 also on the background of its hover, with its modal at 4.5:1 and
its focus under a keyboard, a reload, the turned board, a board that fits the width of each screen,
the coordinates at 4.5:1 on every state of their square, and the hint of the promotion choice for a
mouse or for a touch screen; on a phone, the action bar at the bottom of the window, the sheets of
the moves and of the promotion, opened and closed by a press, a swipe or the keyboard, with the
focus kept inside and given back, and their texts at 4.5:1 in both themes. `move-review.spec.js`
shows the position after a move of the list, read-only, in the panel of a desktop and in the sheet
of a phone, where the review goes on under the board, from « Revoir » too, then the current one
again, with the keyboard and its brass rings, and the texts of the moves at 4.5:1 in both themes.
`piece-drag.spec.js` drags the pieces of the local game with the mouse, and with a finger on the
Chromium phone, whose touches go through the browser as a real finger's do: a drop plays its move
without scrolling the page, a piece settles from where it was let go, a drop on a square it cannot
reach shakes it and leaves the position, a drop on its own square or off the board brings it back,
the side that waits drags nothing, and reduced motion fades the piece instead of shaking it.
`board-cursor.spec.js` reads the cursor that the browser computes for each square: the open hand
on the pieces of the side to move that have a move, the hand on the squares that the selected
piece can move to unless the settings hide them, the closed hand over the whole board during a
drag, and the arrow everywhere else, so on the whole board while a promotion waits for its piece,
while the computer thinks and after a checkmate or a draw, until a new game.
`game-effects.spec.js` reads the pixels of the canvas of the particles: a capture bursts into
shards around its square, which then fade, a win drops confetti in every color of the board in
both themes, which never take the focus nor a click and go for a new game, and a device that asks
for reduced motion sees no particle nor confetti.
`capture-flight.spec.js` holds the flight of a piece taken at its start and reads it: for a
capture by each side, en passant and a capture that promotes, the piece leaves over its glyph on
its square, which stays hidden, and lands over its glyph in the reserve of the player who took it,
with the duration and the easing of `CAPTURE_FLIGHT`, animating its transform alone while that
glyph waits at an opacity of 0; the next move plays while it flies, and reduced motion fades the
piece out on its square and flies nothing. `settings.spec.js` opens the settings from the gear of
the header and checks that each setting applies at once, survives a reload and reaches the local
game: the theme, in step with the header and following the device under « Système », the
coordinates, the possible moves, the automatic queen, the turned board, and the reduced motion,
whose animations then move nothing, and which the device can force on. It checks the warning of a storage that keeps nothing, where the toast shows,
the layout on each side of 960 and 720 px down to 320 px with no sideways scroll, and the focus
rings of a keyboard in both themes, the link to the privacy policy last. `privacy.spec.js` opens
the privacy policy at its top from that link, at the bottom of the settings, and from the footer of
the home, loads it directly with
its sections in order and goes back to the settings from its text, lays it out in one column of
600 px at most from 1440 down to 320 px with no sideways scroll, and checks the focus rings of its
links in both themes. `computer-game.spec.js` checks that the site serves the engine,
its WebAssembly and its license from `/engine/`, starts games from the settings and plays them
against the real engine under the policy, as white at level 1 and as black at level 8, takes back
the reply of the engine with the move of the player down to the start, and the move of the player
alone during the search of level 8, whose reply never comes, with « Annuler le coup » before «
Abandonner » on one row, at 4.5:1 in both themes and ringed in brass under a keyboard, checks that a
direct visit of the game opens the settings, that the engine stops when the player leaves, and lays
the settings out on each side of 720 px. `offline.spec.js` visits the app once, waits until its
service worker controls the page, cuts the network and reloads: the app loads again, a whole local
game ends in a checkmate, and a whole game against the engine at level 8 ends in its mate, the
player opening its king to it. Offline, an unknown path shows the « Hors ligne » state, which leads
to the local game and to the settings of the computer and turns back to the not-found screen with
the network; the spec checks its texts at 4.5:1 with a line height of the tokens in both themes, the
`brass-ink` ring of each control, its picture and its two cards on a desktop, and its tile and its
buttons stacked across three phones with no sideways scroll. `install.spec.js` checks, in Chromium,
the installability criteria on the manifest as Chromium parsed it (`Page.getAppManifest`), since
`Page.getInstallabilityErrors` no longer reports them; in every browser, that the icons come as
pictures and stay available offline with the manifest, and that `theme-color` follows the theme of
the device, of the header switch and of each tile of the settings. `saved-game.spec.js` checks that
a game that the former page kept in `localStorage` goes on in the local game of the app, which the
home leads to, the position, the captures and the side to move after a reload, « Rejouer », which
forgets the game, and the saved games that cannot be replayed, which show the starting position.
`move-markers.spec.js` checks the dot of an empty target and the ring of a capture under its piece,
which move no square, and the tints of the last move and of the selection; `move-list.spec.js`, a
turn number of three digits and the longest moves whole on one line, and the focus of the list;
`promotion.spec.js`, the four pieces of the choice within the window, Tab and Shift+Tab kept on
them, and the focus given back to the promoted piece; `layout.spec.js`, from 320x568 to 1280x800,
the 64 squares in a grid, white at the bottom, and the whole board without scrolling, clear of the
strips and of the panel, then, on a phone held sideways at 568x320 and 844x390, the local game and
the game against the computer without the header, the whole board without scrolling, beside the
strips and the action bar, and the promotion choice inside the screen; `game-result.spec.js`, the
card of a checkmate and of a resignation clear of the board, which the end of the game does not
move; `ios-button-color.spec.js`, with the blue that WebKit gives buttons on iOS under the
rules of the page, that no text shows it and that each keeps 4.5:1.
[ADR 0007](docs/decisions/0007-test-in-a-browser-with-playwright.md) lists what they check.
`scrollbars.spec.js` runs in desktop Chromium only, launched with the classic scrollbars of a
desktop window, which take room from the page where the overlay ones of a phone take none.
`forced-colors.spec.js` runs in Chromium and Firefox: WebKit matches the media query under
emulation, but paints the normal colors of the page. The `mobile-webkit` project runs the other
specs on an emulated iPhone SE (320x568, touch), and the `mobile-chromium` project on an emulated
Android phone, a Pixel 7 (412x839, touch). There the helpers tap the squares and buttons instead of
clicking them, and the phones skip the mouse hover tests and the keyboard tests, since a touch
screen has no mouse nor Tab key.

`capture-images.spec.js` rewrites the social preview `apps/web/public/og-image.jpg` (1200x630,
from a window of 1680x882 where the whole game fits) and the README screenshot
`docs/screenshot.webp` (1280x800) from the production build: a local game after three moves, with
a knight selected. The suite skips it, since it changes tracked files. Refresh both images after a
visible change of the game screen, in Chromium only, and update the alt texts of `og:image:alt` in
`apps/web/index.html` and of the screenshot above if the scene changes:

```bash
CAPTURE_IMAGES=1 pnpm test:e2e e2e/capture-images.spec.js --project=chromium
```

Three browsers serve the five projects of `playwright.config.js`: `chromium`, `firefox` and
`webkit` on a desktop, `mobile-webkit` on an iPhone SE and `mobile-chromium` on a Pixel 7. The CI
runs each project in a job of its own (see [CI and deployment](#ci-and-deployment)). Locally, run
only the specs you add or change, on desktop Chromium, never the five projects, so that Chromium is
the only browser to install, once and again after an upgrade of `@playwright/test`:

```bash
pnpm exec playwright install chromium
pnpm test:e2e e2e/local-game.spec.js --project=chromium
```

To reproduce a failure that the CI shows on another project, install that browser alone and run the
failing spec on it, such as `pnpm test:e2e e2e/layout.spec.js --project=firefox`. Outside the CI,
Playwright runs one test at a time (`workers` of `playwright.config.js`); in the CI it keeps its
default, one worker per two cores.

A test that fails on an open layout issue is marked `test.fixme`, with the issue number in its
title, and shows as skipped until that issue is fixed; none is, Firefox on macOS included, whose
system fonts differ from those of the CI ([#266](https://github.com/AIssoufi/chess/issues/266)). A
failure writes its error context to `test-results/`, which Git and Prettier ignore.

## Project structure

```text
.claude/             Instructions of the Claude Code agents, beside CLAUDE.md
  rules/             Conventions and pitfalls, each loaded with the files that its `paths` name
  skills/run-chess/  The commands to install, start, sign in to, check and stop the app
.github/
  ISSUE_TEMPLATE/    Bug report and feature request forms
  dependabot.yml     Weekly updates of the GitHub Actions and the npm packages
  workflows/         CI, commit message checks, actionlint, the layout measure, the live check and
                     the GitHub Pages redirect
.husky/              Git hooks: lint-staged, the ticket trailer and commitlint
apps/                Applications of the pnpm workspace
  server/            @chess/server: the Cloudflare Worker that serves the site
    migrations/      Numbered SQL migrations of the D1 database of the accounts
    src/index.js     Worker entry: answers the API under /api/, and a request that matched no
                     static asset with the page of the app, from the assets binding, with a 200
                     on a route of the app and a 404 elsewhere; pages/ matches a path with the
                     routes of ROUTE_PATHS. Its Cron Trigger deletes the expired counts of the
                     rate limit
    src/api/         The router of /api/: the accounts, or a JSON 404, or a 503 without secrets
    src/auth/        Better Auth: its options, its hooks (pseudo, passwords, privacy) and the
                     storage of its rate limit
    src/me/          GET and PATCH /api/me, the account of the session and its pseudo
    src/profile/     The table profile: the pseudo of each player, its rules and its queries
    src/passwords/   The PasswordHasher Durable Object, which hashes the passwords with scrypt
    src/email/       The French e-mails of the accounts and their sending through Resend
    test/            Tests of the Worker, in workerd
    vite.config.js   Vite config: on the root of apps/web, the plugins of the app and the
                     Cloudflare plugin build the app as the static assets and the Worker beside
                     it, into dist/
    vitest.config.js The Vitest project of the Worker, with the Cloudflare plugin, and the copy
                     of the page and of the root files of the app that it serves as assets
    wrangler.jsonc   Worker config: its name, its compatibility date, its static assets, whose
                     unmatched paths reach the Worker (not_found_handling: none), and the
                     bindings of the accounts, for production and for the previews
  web/               @chess/web: the React app that the site serves
    index.html       The page that Vite builds, around the root element of the app, with its
                     description, its canonical address, its tags for social networks, the
                     links of the icons and a theme-color per appearance of the device
    public/          Files copied as they are to the build: the _headers of the static assets,
                     the 1200x630 social preview (og-image.jpg), robots.txt and the sitemap; and,
                     not tracked, engine/, the Stockfish script, its WebAssembly and its license
                     (COPYING), which the engine-files plugin copies from the stockfish package,
                     and the icons, which the app-icons plugin draws from docs/design/assets/
    scripts/         design-system/: writes tokens.css from docs/design/tokens.json and copies
                     bundle.css, for `pnpm --filter @chess/web design-system`; pieces-font/:
                     writes the font of the pieces, for `pnpm --filter @chess/web pieces-font`;
                     engine/: the Vite plugin that copies the engine to public/engine/ when Vite
                     starts; strength/, which measures the Elo of the levels, for
                     `pnpm --filter @chess/web engine-strength`; preview-headers/: the Vite
                     plugin that makes `vite preview` send the headers of public/_headers;
                     app-icons/: the Vite plugin that draws the favicons, the iOS touch icon
                     and the icons of the manifest in public/ when Vite starts, with sharp
    src/             JavaScript with JSDoc; a component is a .jsx file in its own folder, beside
                     its test and its stylesheet
      account/       The accounts of the players, without React components but its hooks: api.js
                     calls the API of the Worker, store.js and storage.js keep the hint of a
                     session (ec-signed-in), errors.js names the French messages of its codes,
                     hooks/ reads the account with TanStack Query (useAccount) and starts or
                     ends a session (useAccountSession), and test-utils.js answers the API in
                     the component tests
      App/           The routes of the app, in React Router's declarative mode, inside the
                     QueryClientProvider of TanStack Query and the layout route of AppShell/:
                     the header of the mockup (AppHeader/: the logo, the navigation, the theme
                     control, the links to the settings and to the code, and AccountEntry/,
                     « Se connecter » or the menu of the account), but over a game screen held
                     sideways, then the screen
      components/    Components shared by the screens: GameScreen, the screen of every game
                     mode, which plays through a game source, with its GamePanel, and its
                     PhoneGameLayout and LandscapeGameLayout for a phone held upright or
                     sideways; Board, its
                     squares, the hooks that animate the move just played and usePieceDrag,
                     which drags a piece and shakes an illegal drop; ParticleLayer, the canvas
                     of the shards of a capture and the confetti of a win;
                     CaptureFlightLayer, which flies a piece taken to its reserve; PlayerStrip,
                     MoveList, PromotionChooser, Sheet, Modal, GameEndCard, VisuallyHidden and
                     LogoMark, the mark of the logo;
                     Toast and its useToast hook; BoardPicture, a board as a picture;
                     ChoiceGroup, a radio group of Choice tiles; the parts of the forms of the
                     accounts, TextField, FormBanner, SubmitButton, Tabs, Dialog and StrokeIcon;
                     and PlaceholderScreen, which stands in for a screen until its ticket
                     builds it
      constants/     Values shared by the screens: pieces.js, the glyph of each piece type,
                     and layout.js, the media queries of a phone and of a phone held sideways
      game/          The game behind the screen, without React components: moves/ plays and
                     replays the moves with @chess/rules, view/ reads what the screen shows,
                     labels/ the French names of the squares and the live region's sentences,
                     pieces/ the pieces taken and the material, saved-game/ the game kept in
                     localStorage (ec-game, as the page before the app, with the draw its players
                     agreed to or the resignation), endings/ the draws of every mode and the
                     move of a resignation, levels/ the 8 levels of the computer, sources/
                     the game sources, which start and replay their sessions with utils.js:
                     local/ the local game (useLocalGame) and computer/ the game against the
                     computer (useComputerGame), and types.js the game source and its view
      engine/        Stockfish in a Web Worker (ADR 0017): createEngine speaks UCI with it at the
                     strength of each of the 8 levels, and test-utils.js gives a fake engine
      design-system/ index.css, which the app imports: the self-hosted fonts (fonts.css), the
                     custom properties (tokens.css) and the ec- classes (bundle.css), both from
                     docs/design/ and never edited here, and base.css, with the focus ring and
                     the size of a button on a link; theme/ reads, shows and keeps the theme,
                     motion/ shows and reads the reduced motion;
                     fonts/ holds the font of the chess pieces, generated by `pieces-font`, and
                     its license, and pieces-font/ preloads it on the screens with a board
      hooks/         Hooks shared by the screens: useDocumentTitle, which names the document
                     of a screen, the home screen keeping « Jeu d'échecs » alone,
                     useOnlineStatus, which follows the network of the device, and useCountdown,
                     the wait before an e-mail can be sent again
      main.jsx       Entry: starts the settings, which show the theme and the motion, then
                     renders the app in a BrowserRouter into the root element and registers
                     the service worker
      routes/        One folder per screen: Home, ComputerSettings, LocalGame, ComputerGame,
                     Settings, SignIn, the sign-in and the sign-up of /connexion, NotFound
                     for an unknown path, and Offline, the « Hors ligne » state that
                     UnknownPath shows in its place while the device is offline;
                     constants.js holds their paths and names
      service-worker/
                     Registers the service worker that the PWA plugin builds, sw.js, in a
                     production build alone
      settings/      The settings of the visitors, without React components but useSettings:
                     their defaults and checks, their storage in localStorage (ec-settings, the
                     theme under ec-theme), and the store that applies them and follows the
                     device and the other tabs
      utils/         Helpers shared by the screens: pieces.js, toPieceGlyph, which writes the
                     glyph of a piece in its text presentation
    test/            Tests outside the components: the Content Security Policy, the fonts, the
                     icons, the manifest and the service worker of the build, the head of the
                     page, the public files, the plugins of the app icons and of the preview
                     headers, and the drift of tokens.css, bundle.css and the theme colors from
                     docs/design/
    vite.config.js   Vite config: createAppPlugins, which the Worker builds the app with too: the
                     React plugin, kept off the sources of @chess/rules so that their coverage
                     matches their own tests, the plugins of the engine files and of the app
                     icons, and vite-plugin-pwa, which builds the web app manifest and the
                     service worker; then the plugin of the preview headers
    vitest.config.js The Vitest project of the app, on top of its Vite config
    vitest.setup.js  Unmounts what each test rendered
commitlint/          Ticket reference rule, bot commits and the pull request title config
docs/                Documentation, and the README screenshot (screenshot.webp)
  ai-workflow/       How agents work on the project
  architecture.md    Architecture of the redesign: its parts, its data and its build order
  decisions/         Decision records (ADRs)
  design/            Redesign: mockup, screens, design system, tokens, and the gaps written
                     until 2026-12-08
  deviations/        The designer's guide to the deviation issues, in French, and the files
                     where the deviations were written until 2026-12-08
  evolution.md       The tools and the architecture since 2018
e2e/                 Browser tests (Playwright): one spec per screen or concern of the app, the
                     image capture, and helpers/
packages/            Packages of the pnpm workspace
  rules/             @chess/rules: the rules of chess, without DOM or network, and their tests
    src/             ES modules, no build step; index.js is the public API that package.json
                     exports
      castling/      Castling helpers, such as whether a rook may castle with its king
      Chessboard.js  Board model and rules
      colors/        Colors and their helpers, such as the opponent of a color
      draws/         Draw reasons, insufficient material and the position key
      fen/           FEN reader (loadFen), writer (toFen) and the FEN of the starting position
      moves/         Piece steps, special moves, promotion piece types and ranks, and the
                     capture and promotion helpers
      pgn/           PGN writer (toPgn) and reader (parsePgn, reader.js), its tokens
                     (lexer.js), its tag pairs (tags.js) and its movetext (movetext.js), both
                     ways, with its results, terminations and reader errors (errors.js)
      pieces/        Piece configs: Unicode symbol and starting squares
      san/           SAN writer (toSan) in English and French, the rival pieces that its
                     disambiguation names (getRivalSquares), and in reader/ the English SAN
                     reader (parseSan), whose constants the page bundle leaves out
      squares/       Board size and square helpers, such as the square an en passant capture
                     takes
      uci/           UCI moves: reader (parseUci), writer (toUci) and player (playUci)
    test/            Tests of the rules, perft included; helpers/ holds the perft positions
                     and the reference games of the PGN tests
    vitest.config.js The Vitest project of the rules
playwright.config.js Playwright config: the browsers, the preview server on a free port, and one
                     worker outside the CI
redirect/            Page that redirects the old GitHub Pages URL to the new domain
test/                Unit tests of the tooling: the redirect page, commitlint, the Git hook, the
                     helpers of the browser tests and the workers of the test configs
vitest.config.js     Vitest config: the projects of the workspace and the coverage thresholds of
                     each app and package
vitest.workers.js    The most workers of every Vitest config outside the CI
```

## The rules API

Besides `Chessboard` and its values, `@chess/rules` exports the SAN writer and reader, the FEN
and UCI functions, and the PGN writer and reader.

The SAN writer serves the PGN, in standard English SAN (section 8.2.3 of the PGN standard), and
the move lists, in French SAN:

- `toSan({ move, promotedType, isCheck, isCheckmate, rivalSquares, language })` writes a move
  that `Chessboard#move` or `playUci` returned, such as `Nbd7`, `exd8=Q#` or `O-O-O`. `language`
  is one of `SAN_LANGUAGES`, `'en'` (`K Q R B N`, the default) or `'fr'` (`R D T F C`); castling,
  capture, promotion, check and mate signs are the same in both, and an en passant capture takes
  no suffix. Pass the check and the mate of the side to play after the move, and, for a move of
  `Chessboard#move`, the promoted type once the promotion is chosen: a move of `playUci` names it
  in its `promotion`. It returns `null` for an unknown language, a malformed move or a promotion
  without a valid new piece.
- `getRivalSquares({ game, from, to })`, called before the move, lists the other pieces of the
  same kind that could legally reach the target square, which `toSan` tells apart by file, then
  rank, then square.
- `parseSan({ game, san })` reads a move in English SAN in the position of a game, without
  playing it, and returns the legal move it names as `{ from, to, promotion }`, the shape of
  `parseUci`, which `toUci` writes and `playUci` plays. It reads what `toSan` writes and the usual
  variants: `0-0` and `0-0-0`, a promotion without `=` (`e8Q`), a needless file or rank (`Ngf3`),
  and a `+` or `#` that it does not check, followed by `!`, `?`, `!!`, `??`, `!?` or `?!`. It
  returns `null` for a game that is over or awaits a promotion, and for a SAN that is malformed
  (French letters, a pawn capture without its file, `Kg1` for a castling), illegal, wrong about
  its capture or its promotion, or ambiguous: it never guesses between two legal moves.

The FEN and UCI functions:

- `loadFen(fen)` builds a game from a FEN of four to six fields, whose halfmove clock and fullmove
  number default to 0 and 1. The game counts its position once for the repetition rule, has no
  captured piece, and is over at once in a finished position. A FEN that the model cannot play
  throws `Invalid FEN "<fen>": <reason>`.
- `toFen(game)` writes the six fields of the position of a game. Its en passant field names the
  square behind every pawn that has just moved two squares, as the FEN standard says, though the
  repetition rule counts that square only where a pawn can take; `loadFen` reads both forms. It
  returns `null` while a promotion is pending, and for a value that is not a `Chessboard`.
- `STARTING_FEN` is the FEN of the starting position.
- `parseUci(uci)` reads a UCI move, such as `e2e4` or `e7e8q`, into
  `{ from, to, promotion }`, where `promotion` is the type of the promotion piece (`'queen'`) or
  `null`. Castling is the king's two-square move (`e1g1`). It returns `null` for anything that is
  not a well-formed move: not a string, a wrong length, a square off the board, the same square
  twice (the null move `0000`), an unknown or uppercase promotion letter, or any other character.
- `toUci({ from, to, promotion })` writes such a move back, or returns `null` for a bad square or
  a promotion that is not a promotion piece type. The boolean `promotion` that `move` returns is
  refused: name the piece, or leave the field out.
- `playUci({ game, uci })` plays a UCI move on a game, `move` then `promote` when a pawn reaches
  the last rank. It returns what `move` returns, with `promotion` holding the type of the
  promotion piece or `null`, so that `toUci` writes it back. It returns `null` and leaves the game
  unchanged when the move is not well-formed or illegal, a promotion lacks its letter, another
  move has one, the game is over or a promotion is pending.

The PGN writer builds the PGN of a finished game, which the server stores and the review screen
shares:

- `toPgn({ moves, fen, tags, result, termination })` replays the UCI moves of a game, as the
  server stores them, from the initial position or from `fen`, and writes the export format of
  the PGN standard (section 8): the Seven Tag Roster, `Event`, `Site`, `Date`, `Round`, `White`,
  `Black` and `Result`, with `?`, `????.??.??` and `*` for a missing or malformed value; then, in
  the ASCII order of their names, `BlackElo`, `FEN` and `SetUp` for a game from a set-up position,
  `Termination`, `TimeControl` and `WhiteElo`; an empty line, the movetext in English SAN with
  its move numbers (`12...` before a first move of black) and the result, on lines of less than
  80 characters, and an empty line. `tags` holds `event`, `site`, `date` (a `Date`, written as its
  day in UTC, or `'1858.??.??'`), `round`, `white`, `black`, `timeControl` (`'180+2'`, `'-'`),
  `whiteElo` and `blackElo`. Tag values are escaped (`\"`, `\\`), a newline or a tab becomes a
  space, and a value is cut to 255 characters.
- The model gives the result and a `normal` termination of a game it ends: checkmate, stalemate
  and each draw rule. A resignation, a flag fall or an agreed draw come from `result`, one of
  `PGN_RESULTS` (`'1-0'`, `'0-1'`, `'1/2-1/2'`, `'*'`), and `termination`, one of
  `PGN_TERMINATIONS` (`'normal'`, `'time forfeit'`, `'abandoned'`…); without them the game is
  unfinished, `*` and `unterminated`.
- It returns `null` when `moves` is not an array, `fen` is not a FEN that `loadFen` reads, or a
  move is not well-formed UCI or not legal where it is played.

The PGN reader reads a stored game back, for the review screen to replay it move by move:

- `parsePgn(pgn)` reads one game, as `toPgn` or another program writes it, and returns
  `{ tags, fen, moves, result, game }`: every tag by its name (`{ Event: 'Paris', ECO: 'C60' }`),
  unescaped; the FEN of the starting position, that of the `FEN` tag or `STARTING_FEN`; the moves
  in UCI, as `toPgn` takes them; the result, one of `PGN_RESULTS`, from the game termination
  marker, else the `Result` tag, else `*`; and the game once every move is played. It reads the
  moves with `parseSan`, with or without their move numbers, and skips the comments (`{…}` and
  `;` to the end of the line), the lines that start with `%`, the numeric annotation glyphs
  (`$14`), the suffix annotations and the variations `(…)`, nested or not. Windows and old Mac OS
  line ends and a byte order mark are read too.
- It reads the whole game or throws `Invalid PGN: <reason>`, never returning a game replayed in
  part: a value that is not a string, a text without a game, a comment, a string or a variation
  never closed, a `}` or a `)` that closes nothing, an unexpected character, a malformed or
  repeated tag pair, a `FEN` tag that `loadFen` refuses (its error is the `cause`), a move that
  `parseSan` refuses, named with its number, such as
  `move 12... Nf6 is malformed, illegal or ambiguous`, a result that differs from the `Result`
  tag, and any text after the result, such as a second game.

## CI and deployment

- **CI** (`ci.yml`): on every pull request and push to `master`, runs three jobs, the last one once
  per Playwright project; `check` and `e2e` install with the frozen lockfile first:
  - `check`: compares the projects of `playwright.config.js` with the matrix of `e2e`, then runs
    `pnpm audit --audit-level high` (which fails on an advisory of high or critical severity),
    `pnpm format:check`, `pnpm lint`, `pnpm test:coverage` (which fails under the coverage
    thresholds), `pnpm build`, the build of the React app that Pages makes, and
    `pnpm --filter @chess/server build`, the build of the Worker and of the app it serves, on the
    Node.js version of `.nvmrc` (26);
  - `playwright-version`: reads the exact `@playwright/test` version of the lockfile;
  - `e2e (chromium)`, `e2e (firefox)`, `e2e (webkit)`, `e2e (mobile-webkit)` and
    `e2e (mobile-chromium)`: `pnpm test:e2e --project=<project>` in parallel, in the official
    Playwright image of that version, which ships the browsers and their system libraries. A bump
    of the package moves the image with it, and the jobs fail while no image exists for the new
    version. Their log gives one line per test with its duration.
- **Commit messages** (`commit-messages.yml`): on every pull request, and when its title changes,
  runs commitlint on each commit that the base branch lacks, and on the title with
  `commitlint/pr-title.config.js`, which needs no ticket reference.
- **Actionlint** (`actionlint.yml`): on every pull request that changes a file of
  `.github/workflows/`, lints the workflows, and the scripts of their `run` steps with shellcheck,
  using the official actionlint binary checked against its SHA-256.
- **Measure** (`measure.yml`): on a push to a `*-measure` ref and nothing else, runs the throwaway
  `e2e/zz-measure.spec.js` on `webkit` and `chromium` in the Playwright image of the lockfile, and
  uploads `test-results` as an artifact. It measures a layout on Linux WebKit, which macOS does not
  reproduce; `.claude/rules/browser-tests.md` gives the steps.
- **The Worker** (`apps/server`) serves the game on https://chess.issoufi.fr and on
  https://chess.issoufi-adam1.workers.dev: Workers Builds, the Git integration of Cloudflare
  Workers, builds it and deploys `master`, and every other branch as a Worker Preview with its own
  URL, after applying the new migrations of the accounts to their database (see
  [Worker settings](#worker-settings), [Accounts](#accounts) and [Domain](#domain)). The app is
  served from the root of the domain, so Vite keeps its default `base` of `/`. Each route of the
  app answers 200 with its page on a direct load or a reload, and any other path 404 with the same
  page, whose screen « Page introuvable » links back to the game: `not_found_handling` of
  `wrangler.jsonc` is `none`, so a path that matches no static asset reaches the Worker, which
  matches it with `ROUTE_PATHS`; the root `pnpm preview` serves the page with a 200 there instead.
  A visitor of the page that the site served before the app gets the app at the next load: that
  page registered no service worker and its HTML is served with `max-age=0, must-revalidate`, so
  no cache keeps it.
- **Cloudflare Pages**, the former host, stays as a fallback until its retirement, planned 14 days
  after the move of the domain, around 2026-12-30 (#284). It still builds the root `pnpm build` of
  `master` and of every other branch, the React app, and links a preview URL from each pull
  request (see [Cloudflare Pages settings](#cloudflare-pages-settings)), but
  https://chess.issoufi.fr no longer reaches it: it answers only on its own `.pages.dev` URLs,
  until the domain is rolled back to it (see [Domain](#domain)). Both hosts read the same
  `_headers`, so the site keeps its headers on either. Pages serves its own 404 page on a route of
  the app, which only a load from the home reaches there.
- **GitHub Pages redirect** (`deploy.yml`): on a push to `master` that changes `redirect/` or the
  workflow, or when run by hand, publishes `redirect/` to the old URL,
  https://aissoufi.github.io/chess/, with a copy of its `index.html` as `404.html`. The page sends
  every URL below `/chess/` to the same path, query and fragment on https://chess.issoufi.fr, and
  falls back to the home page without JavaScript.
- **Live check**: two checks watch https://chess.issoufi.fr in production.
  - An **uptime monitor** outside GitHub requests the home page every 3 minutes, looks for
    `Jeu d'échecs` in it, and emails the owner when the page fails or loses that text, so an
    outage is seen within minutes. It runs on the owner's Better Stack account (see
    [Uptime monitor settings](#uptime-monitor-settings)).
  - **`live-check.yml`** is the deeper check: every hour on https://chess.issoufi.fr, or by hand
    on any origin, such as https://chess.issoufi-adam1.workers.dev, the Worker's own URL, it
    checks that the site serves its home page, the scripts and styles it links, the social preview
    image, the favicons and the iOS touch icon, the security headers of `_headers` (CSP
    with `script-src 'self'`, HSTS and `nosniff`), an `immutable` cache on the hashed script, a
    404 on an unknown path, and that the old GitHub Pages URL still redirects to
    https://chess.issoufi.fr, whatever the host checked. Its hourly schedule is best effort:
    GitHub delays and drops scheduled runs under load, and from October to December 2026 it ran
    about 3 times a day instead of 24, up to 27 hours apart, so it cannot replace the monitor.
    GitHub emails a failed scheduled run to the last person who changed its `cron` line. GitHub
    pauses the schedule after 60 days without repository activity; re-enable it from the Actions
    tab.
- **Dependabot** (`.github/dependabot.yml`): each week, one pull request bumps the GitHub Actions,
  one bumps the npm packages within their major, and each new major of a package gets its own.
  Their commits and titles start with `ci(deps):`, `build(deps):` or `build(deps-dev):` and a
  capitalized `Bump`, which the commit and title checks let through; other capitalized subjects
  still fail.

### Worker settings

`apps/server/wrangler.jsonc` sets the Worker: its name, `chess`, its entry, its compatibility date
and its static assets, which the Cloudflare Vite plugin points at the app it builds. Workers
Builds and the domain are set up by hand in the Cloudflare dashboard, on the owner's account, not
in this repository. Workers Builds was set up on 2026-12-08 (#282), with these settings:

| Setting                       | Value                                                         |
| ----------------------------- | ------------------------------------------------------------- |
| Worker name                   | `chess`, the `name` of `wrangler.jsonc`, which builds require |
| Git repository                | `AIssoufi/chess`                                              |
| Production branch             | `master`                                                      |
| Root directory                | Empty, the repository root, for the pnpm workspace            |
| Build command                 | `pnpm --filter @chess/server build`                           |
| Deploy command                | `pnpm --filter @chess/server run deploy:production`           |
| Builds for other branches     | Enabled                                                       |
| Non-production deploy command | `pnpm --filter @chess/server run deploy:preview`              |
| Node.js and pnpm versions     | Read from `.nvmrc` (26) and `packageManager` (12.16.1)        |
| Build variables               | None                                                          |
| API token                     | The account's existing build token, `calculator build token`  |
| `workers.dev` URL             | https://chess.issoufi-adam1.workers.dev                       |
| Custom domain                 | `chess.issoufi.fr` (see [Domain](#domain))                    |

Both deploy commands were `run deploy` and `run upload` until the accounts (#405); the package keeps
those two scripts as aliases of the new ones until the dashboard runs the new names, so either
order of the change is safe (#412).

`issoufi-adam1` is the `workers.dev` subdomain of the account. Run `live-check.yml` by hand with
https://chess.issoufi-adam1.workers.dev as its host to check the Worker on its own URL, apart from
the domain.

To roll the site back to an earlier deployment, such as the page that the site served before the
React app (#389), open Workers & Pages › `chess` › Deployments in the Cloudflare dashboard and
choose « Rollback » on that version, or run `pnpm --filter @chess/server exec wrangler rollback
<version-id>` with an API token of the account (`wrangler deployments list` gives the ids). The
rollback takes effect at once, on the domain and on the `workers.dev` URL; the next push to
`master` deploys again, so revert the faulty commit too. A visitor whose app already installed its
service worker keeps the app until that worker finds no `sw.js` to update from: the page before
the app serves none, so the browser keeps the last one it fetched. Deploy a `sw.js` that
unregisters itself to drop it, or roll forward instead.

### Accounts

The Worker answers the API of the accounts (ADR 0016) under `/api/`, before the static assets
(`run_worker_first` of `wrangler.jsonc`), in JSON and with `Cache-Control: no-store`. The app
signs players up and in on `/connexion` (#439), whose `?onglet=inscription` opens the sign-up.

| Route                                    | Answer                                                          |
| ---------------------------------------- | --------------------------------------------------------------- |
| `POST /api/auth/sign-up/email`           | Creates the account (`pseudo`, `email`, `password`), signs in   |
| `GET /api/auth/verify-email?token=`      | The link of the confirmation e-mail: confirms, then goes to `/` |
| `POST /api/auth/send-verification-email` | Sends the confirmation e-mail again, once a minute              |
| `POST /api/auth/sign-in/email`           | Signs in (`email`, `password`): 5 tries per IP in 15 minutes    |
| `POST /api/auth/sign-out`                | Ends the session                                                |
| `POST /api/auth/request-password-reset`  | Sends the reset e-mail (`email`, `redirectTo`), once a minute   |
| `POST /api/auth/reset-password`          | Sets the new password (`newPassword`, `token`), ends sessions   |
| `GET /api/me`                            | The account of the session, with its pseudo; 401 without one    |
| `PATCH /api/me`                          | Changes the pseudo (`{ "pseudo": "…" }`): 400, or 409 if taken  |

[Better Auth](https://www.better-auth.com) answers `/api/auth/*`; its other routes stay open, as
`get-session`. The rules come from the mockup: a pseudo of 3 to 20 Latin letters, digits, `_` or
`-`, unique whatever its case; a password of 10 to 128 characters with a letter and a digit; a
reset link valid for 1 hour, a confirmation link for 24 hours. The session cookie,
`__Secure-better-auth.session_token`, is `HttpOnly`, `Secure` and `SameSite=Lax`, for 7 days.
The passwords are hashed with scrypt in the `PasswordHasher` Durable Object, whose requests may
spend more CPU than the 10 ms that the Workers Free plan gives the Worker (#413). The database
keeps neither the IP address nor the browser of a session nor a photo: `0001_better_auth.sql`
forbids them and the hooks of `src/auth/hooks.js` clear them (#416). The rate limit keeps an HMAC
of each IP address, keyed with `BETTER_AUTH_SECRET`, and deletes it once its window has passed:
at the next request, and every 15 minutes through the Cron Trigger of `wrangler.jsonc`, so that
it stays half an hour at most, as the privacy page says (#423). The Workers Free plan allows 5
Cron Triggers per account; the Worker Previews get none and delete at each request only.

In the app, `apps/web/src/account/` calls these routes and keeps the session with TanStack Query,
which reads `GET /api/me`. The cookie is `HttpOnly`, so the app keeps a hint of a session in
`localStorage` (`ec-signed-in`, no personal data): a visitor without it never calls `/api/me`,
and a 401 clears it. The links of the e-mails come back to the app: the confirmation one to
`/?adresse=confirmee`, which signs the player in and welcomes them, with `&error=` when it has
expired; the reset one, through `/api/auth/reset-password/<token>`, to `/connexion?token=`, which
opens « Choisir un nouveau mot de passe », or `/connexion?error=INVALID_TOKEN`. The browser tests
answer the API in place of the Worker (`e2e/helpers/account/`), with successes only, since the
fixtures fail on the console error of any 4xx or 5xx answer: the component tests cover the errors.
They also open the links of the e-mails with the service worker in control, which the Worker of the
tests, without a secret, answers with 503: the fixtures leave out such an answer of the API opened
as a page, which is no page of the app.

The accounts use these resources of the owner's Cloudflare account; `wrangler.jsonc` binds them,
its `previews` block for the Worker Previews:

| Resource                                  | Production                               | Worker Previews                           |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------- |
| D1 database, binding `DB`                 | `chess`                                  | `chess-preview`, shared by every preview  |
| Durable Object, binding `PASSWORD_HASHER` | Class `PasswordHasher`, migration `v1`   | The same class, in each preview           |
| Variable `EMAIL_FROM`                     | `Jeu d'échecs <noreply@mail.issoufi.fr>` | The same                                  |
| Secret `BETTER_AUTH_SECRET`               | `wrangler secret put`                    | `wrangler preview base-config secret put` |
| Secret `RESEND_API_KEY`                   | `wrangler secret put`                    | `wrangler preview base-config secret put` |

`BETTER_AUTH_SECRET` signs the cookies and the links of the e-mails: 32 random bytes or more
(`openssl rand -base64 32`), one for production and another for the previews; changing it signs
every player out. `RESEND_API_KEY` is a key of the owner's Resend account, allowed to send only,
from `mail.issoufi.fr`, the domain verified there. Run the commands in `apps/server` with an
API token of the account; no secret is ever written in the repository. Without one of them, the
routes of the accounts answer 503 `ACCOUNTS_UNAVAILABLE`, and the rest of the site works.

A preview takes the secrets of the base config when it is created, and keeps none that were set
later, even through a new deployment: a preview created before the secrets answers 503 until it is
deleted (`wrangler preview delete --name <branch>`) and created again by the next push of its
branch (`git push origin --delete <branch>`, then push it again).

`apps/server/migrations/` holds the numbered SQL migrations of the database: the tables of Better
Auth, which its CLI generated (`pnpm dlx auth@1.7.30 generate`), then `profile`, the pseudo of each
player, and `pseudo_key`, the pseudo in lowercase, unique so that `Élodie` and `élodie` are the
same pseudo; the Worker computes that key, since SQLite lowers the ASCII letters only.
`deploy:production` applies the new ones to `chess` with `wrangler d1 migrations apply DB
--remote`, then deploys; `deploy:preview` applies them to `chess-preview` with `--preview`, then
runs `wrangler preview`. Wrangler records each applied migration in the table `d1_migrations` and
skips it at the next run, so the scripts can run again without change, and a migration that fails
stops the deploy before the new code goes live. Never change an applied migration: add the next
one, compatible with the code already deployed, since a migration runs before its deploy.
`test/auth/schema.test.js` fails when Better Auth needs a table or a column that the migrations
lack, after an update of the package.

Each branch gets its preview at `https://<branch>-chess.issoufi-adam1.workers.dev`. The branch
`accounts` is the fixed alias where the accounts are tried end to end, at
https://accounts-chess.issoufi-adam1.workers.dev: push the commit to try there
(`git push --force origin HEAD:accounts`).

On the local machine, `pnpm --filter @chess/server db:migrate:local` creates the database of `dev`
and `preview` in `apps/server/.wrangler/state/`, and `apps/server/.dev.vars`, which Git ignores,
gives them the secrets:

```sh
BETTER_AUTH_SECRET=<openssl rand -base64 32>
RESEND_API_KEY=<a key of Resend, or any text: the e-mails then fail, and the log says so>
```

### Domain

`chess.issoufi.fr` is a Custom Domain of the Worker `chess` since 2026-12-16 (#283), added by hand
in the Cloudflare dashboard, under Workers & Pages › `chess` › Settings › Domains & Routes.
Cloudflare manages its DNS record itself: a proxied `AAAA 100::`, read-only in the zone
`issoufi.fr`. No Workers Route and no CNAME are left on the name. The check:
`curl -sI https://chess.issoufi.fr/` answers `HTTP/2 200` without the
`access-control-allow-origin: *` that Pages sends, and `live-check.yml` passes on
https://chess.issoufi.fr.

`wrangler.jsonc` declares no `routes`, on purpose: a `wrangler deploy` without them makes no call
on the routes or the Custom Domains of the Worker, so every deployment keeps the domain of the
dashboard. Declaring it there, as a route with `custom_domain: true`, would also turn off the
`workers.dev` URL, which Wrangler keeps by default only for a Worker without `routes`, unless
`workers_dev` is set to `true`.

A Custom Domain has no failure mode, unlike the route that served the domain from 2026-12-08 to
2026-12-16 and failed open to Pages: when the Worker passes the 100,000 requests a day of the free
plan, Cloudflare answers its error 1027 until midnight UTC.

To roll the domain back to Pages while the Pages project exists, in this order: delete the Custom
Domain `chess.issoufi.fr` of the Worker, create again the proxied CNAME `chess` to
`chess-89t.pages.dev`, then add `chess.issoufi.fr` to the domains of the Pages project. The few
seconds between the deletion of the Custom Domain and the creation of the CNAME are the only
outage; the uptime monitor polls every 3 minutes. To roll back the code of the site instead, see
[Worker settings](#worker-settings).

The Pages project is kept 14 days after the move, until around 2026-12-30, as the quickest
rollback, then deleted with the owner's agreement (#284); a ticket then removes from this repository
what only serves Pages: the next section, the `PNPM_VERSION` line of
`.claude/rules/dependencies.md` and the pages of `docs/ai-workflow/` that describe its previews.

### Cloudflare Pages settings

The Pages project, the former host, stays in the Cloudflare dashboard, not in this repository,
until its retirement (see [Domain](#domain)):

| Setting                | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| Production branch      | `master`                                                |
| Preview branches       | All non-production branches                             |
| Framework preset       | None                                                    |
| Build command          | `pnpm build`                                            |
| Build output directory | `dist`                                                  |
| Root directory         | Empty, the repository root                              |
| Build system version   | 3                                                       |
| Node.js version        | Read from `.nvmrc` (26)                                 |
| Environment variables  | `PNPM_VERSION=12.16.1`, the version of `packageManager` |
| Custom domain          | None since 2026-12-16, when the Worker took it          |
| Production URL         | https://chess-89t.pages.dev                             |

`PNPM_VERSION` lives in the Pages settings, outside the repository: update it by hand whenever
`packageManager` changes.

### Response headers

`apps/web/public/_headers` sets the response headers of the static assets, which the Worker and
Pages both read, the page of each route of the app included: a one-year immutable cache for the
hashed files of `/assets/`, and a Content Security Policy, a Permissions Policy, HSTS,
`X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every
page. Pages sent the last two by itself, the Worker does not; nor does it send the
`Access-Control-Allow-Origin: *` of Pages, on purpose (#285): nothing reads the files of the site
from another origin, and the API of phase 3, with its session cookies, must not allow it. The policy
only allows the scripts, styles, images, requests and workers of the site itself, `worker-src
'self'` running the worker of the engine and the service worker of the app, and
`'wasm-unsafe-eval'`, which lets the engine of the computer compile its WebAssembly and runs no
JavaScript from a string (ADR 0018), never inline code: a page must hold no `<style>`, `style`
attribute, inline script or event handler attribute. Change `frame-ancestors` in that file to embed
the game in another site. HSTS lasts one year and covers this host only, without `includeSubDomains`
or `preload`, since this repository does not serve the parent `issoufi.fr`. The rules apply to what
the static assets answer, through the assets binding too, but not to a response that the code of the
Worker builds itself: such a response sets its own headers.

### Offline play and updates

The React app of `apps/web` registers a service worker, `sw.js`, that `vite-plugin-pwa` builds with
Workbox, once its page has loaded, in a production build alone. It precaches every file of the
build:
`index.html`, the hashed scripts, stylesheet and fonts of `/assets/`, the icons and the web app
manifest, and the engine of `/engine/`, its WebAssembly and its license, about 2.4 MB. After one
visit, the app loads without a network: the worker answers every address of the app with the
precached `index.html`, and the local game and the game against the computer play to their end.
It leaves the addresses of the API, under `/api/`, to the Worker (`navigateFallbackDenylist`), so
that the links of the e-mails of the accounts reach it from a browser that knows the site (#459).
While the device is offline, an address that needs the server, an unknown path of phase 2
included, shows the « Hors ligne » state, whose « Réessayer » loads the page again; the app shows
the page of the address again as soon as the network comes back.

The app can be installed. `vite-plugin-pwa` writes `manifest.webmanifest` and links it from the
page: « Jeu d'échecs », short name « Échecs », in French, opened at `/` as a standalone app, with
the `ground` of the dark theme as its colors (deviation #382). A Vite plugin of
`apps/web/scripts/app-icons/` draws the icons from `docs/design/assets/` with sharp each time Vite
starts, as D-002 decided: `favicon.svg` and `favicon-32.png` from `favicon.svg`, and the iOS touch
icon (180 px) and the icons of the manifest (192 and 512 px, `any maskable`) from `app-icon.svg`.
The page gives a `theme-color` per appearance of the device, then the app sets both to the
`ground` of the theme it shows, so that the theme chosen in the header or the settings wins.

A deployment reaches the visitors in four steps, without breaking a game in progress:

1. On each load of a page of the app, the browser fetches `sw.js` again, past its HTTP cache. A new
   deployment changes it, since it lists the revision of every precached file.
2. The new worker installs beside the old one and downloads the files that changed, while the open
   pages go on with the old ones.
3. It then takes over at once (`skipWaiting` and `clientsClaim`) without reloading any page, and
   deletes the files of the old version (`cleanupOutdatedCaches`). An open game goes on with the
   code that its page already loaded: the app loads its script with the page, and a game against
   the computer starts its engine before its first move.
4. The next load of a page, a reload or a new tab, runs the new version, which reads back the local
   game that `localStorage` keeps after each move.

The update is silent: no banner asks to reload. `apps/web/test/build.test.js` checks that the
worker skips the wait, claims the pages and reloads none.

### Uptime monitor settings

The uptime monitor is set up by hand in the Better Stack dashboard, on the owner's account, not in
this repository. It does not depend on GitHub's scheduler, which `live-check.yml` waits on:

| Setting       | Value                                                                    |
| ------------- | ------------------------------------------------------------------------ |
| Service       | Better Stack Uptime, free plan                                           |
| Monitor name  | `Échecs accueil`                                                         |
| Monitor type  | Keyword, alerting when the page does not contain the keyword             |
| URL           | `https://chess.issoufi.fr/`                                              |
| Keyword       | `Jeu d'échecs`, the title of the page, which `live-check.yml` checks too |
| Interval      | 3 minutes                                                                |
| Alert contact | The owner's email address                                                |

A failed request, an error status or a page without the keyword counts as down. A new page title
needs the new keyword in both the monitor and `live-check.yml`. To stop the alerts, pause or delete
the monitor in Better Stack, under Monitors › Échecs accueil.

## Conventions

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and name their
  ticket in a `Refs: CHESS-<n>` trailer, which the `prepare-commit-msg` hook adds on a `CHESS-<n>`
  branch. commitlint checks each commit locally and in CI, merge, revert, fixup and bot commits
  aside, and the CI checks each pull request title like a commit header, without the ticket.
- Prettier formats the staged files on each commit, and the CI rejects unformatted files.
- ESLint (`eslint.config.js`) applies its recommended rules, with browser globals for `app/`,
  `apps/web/src/` and `redirect/` and Node.js globals for the configs and the tests. The sources
  of `packages/` get no global beyond the language, so that a rule reaching for the DOM or the
  network fails the lint. The React app adds the rules of hooks (`eslint-plugin-react-hooks`) and
  those of Fast Refresh (`eslint-plugin-react-refresh`); `eslint-plugin-react` does not support
  ESLint 10 yet, and ESLint itself counts the components used in JSX as used. It fixes what it
  can in the staged JavaScript and JSX files on each commit, before Prettier, and the CI rejects
  any finding.
- No module of `@chess/rules` changes anything outside itself when it is imported, so its
  `package.json` declares `"sideEffects": false`: the build of the page leaves out what it does
  not import, such as the FEN reader and writer. A module of the package may build its own
  frozen constants at import time, but must never change the DOM, the network or a global then.
- `pnpm-workspace.yaml` declares the packages of the workspace, the applications of `apps/*` and
  the libraries of `packages/*`, beside the root, which builds the page and depends on
  `@chess/rules` as `workspace:*`, as `@chess/web` does. It sets `minimumReleaseAge` to 1440
  minutes: pnpm resolves no version published less than a day ago. Its `catalog` declares the
  version of `vitest`, `@vitest/coverage-v8` and `happy-dom` once, and each `package.json` asks
  for `catalog:`, so that every package of the workspace runs the same Vitest, with the same
  DOM: change those versions in the catalog, where Dependabot bumps them too. pnpm runs no build
  script of a dependency unless the package is listed as `true` in `allowBuilds` of that file; no
  dependency needs one. Those of `esbuild` and `workerd`, which Wrangler and the Cloudflare
  plugins bring, are listed as `false`: they only check the binary that pnpm installs from the
  platform package, and pnpm 12 fails an install on a build script that the file does not name.
  Its `overrides` lift the `glob` of `workbox-build`, which `vite-plugin-pwa` brings, to version
  14: the version 11 that it asks for depends on a `minimatch` with known advisories, and
  `workbox-build` only calls `globSync` with options that version 14 keeps.
- The React app takes every color, size, radius and type style from the custom properties of
  `apps/web/src/design-system/tokens.css` and the `ec-` classes of `bundle.css`, never a value of
  its own. Both come from `docs/design/`: after a change of `tokens.json` or of the design
  system's `bundle.css`, run `pnpm --filter @chess/web design-system` and commit the result;
  `apps/web/test/design-system.test.js` fails until then. A text sets its font with a type style
  of the tokens, `font: var(--type-<style>)`, which gives it a line height, and its letter spacing
  with `--type-<style>-letter-spacing`.
- The font of the chess pieces,
  `apps/web/src/design-system/fonts/noto-sans-symbols-2-pieces.woff2`, is the subset of the
  twelve pieces of the `@fontsource/noto-sans-symbols-2` package, never edited by hand. After a
  change of the version of that package, run `pnpm --filter @chess/web pieces-font` and commit
  the font and its license: the script needs `pyftsubset` of fontTools with its WOFF2 support
  (`pip install 'fonttools[woff]'`), which neither the build nor the CI needs. A component that
  shows a board calls `preloadPiecesFont` of `apps/web/src/design-system/pieces-font/` while it
  renders.
- The theme of the app is `data-theme` on `<html>`, `dark` or `light`: on a first visit, that of
  the device, and dark when it asks for none; a choice is kept under the `ec-theme` key of
  `localStorage`. The motion is `data-motion`, `full` or `reduced`, reduced when the visitor or
  the device asks for it: a stylesheet reduces its effects under
  `:root[data-motion='reduced']`, never under its own `prefers-reduced-motion` query, and a
  script reads `isMotionReduced` of `apps/web/src/design-system/motion/`.
- The settings of the visitors live in `apps/web/src/settings/`: a component reads them with
  `useSettings` and changes them with `updateSettings`, which applies them at once and keeps them
  in `localStorage`, the theme under `ec-theme` and the others under `ec-settings`, with a
  version. A kept value of the wrong type falls back to its default alone, and the store follows
  the device and the other tabs.

## Documentation

[docs/ai-workflow/](docs/ai-workflow/overview.md) explains how Claude Code agents maintain this
repository, from an issue to a deployment. [CLAUDE.md](CLAUDE.md) holds the few rules that each of
their sessions loads, `.claude/rules/` and `packages/rules/CLAUDE.md` those that load with the files
they are about, and the skill [run-chess](.claude/skills/run-chess/SKILL.md) the commands to start
and check the app.

The redesign of the game is specified in [docs/design/](docs/design/README.md), its mockup and
design system, and in [docs/architecture.md](docs/architecture.md), with the decision records 0011
to 0018. The deviations of each ticket, the gaps between the design and the build included, are
GitHub issues labelled `deviation`, which the designer and the owner answer on GitHub:
[docs/ai-workflow/ticket-lifecycle.md](docs/ai-workflow/ticket-lifecycle.md) describes them, and
[docs/deviations/README.md](docs/deviations/README.md) is the designer's guide, in French.
[docs/design/deviations.md](docs/design/deviations.md) keeps the gaps of the redesign written
until 2026-12-08, and the decision taken on each one.

## History

[docs/evolution.md](docs/evolution.md) traces the tools and the architecture since 2018.

## License

The code is under the [PolyForm Strict License 1.0.0](LICENSE). You may read it, download it and run
it for a noncommercial purpose. You may not change it, publish it again or sell it.
[ADR 0019](docs/decisions/0019-license-the-code-under-polyform-strict.md) says why, and what stays
under the former license, MIT.

This license does not cover what comes from others:

- Stockfish, the engine of the computer, stays under the GNU GPL version 3, whose text the site
  serves beside it as `/engine/COPYING`;
- the font of the chess pieces, Noto Sans Symbols 2, is under the
  [SIL Open Font License 1.1](apps/web/src/design-system/fonts/noto-sans-symbols-2-OFL.txt);
- the dependencies keep their own licenses.
