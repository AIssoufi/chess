# Project structure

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
