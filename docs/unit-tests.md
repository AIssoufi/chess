# Unit tests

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
