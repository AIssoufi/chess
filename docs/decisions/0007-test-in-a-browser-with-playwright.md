# 0007. Test the layout and a game in a browser with Playwright

- Date: 2026-10-27
- Status: Accepted

## Context

Vitest runs the model in Node.js and the page in happy-dom, which builds a DOM but lays nothing
out: no test could see a board wider than a phone, squares out of their grid, or a dialog that a
player cannot reach. The layout issues (#33, #48, #49) were found by hand, one screen size at a
time, and nothing kept a fixed one from coming back.

## Decision

In the pull request that closes #78:

- `@playwright/test` runs the `*.spec.js` files of `e2e/` in Chromium and WebKit, on the
  production build: its web server runs `pnpm build`, then `vite preview` on a free port picked
  once by `playwright.config.js` and shared with the workers through `E2E_PORT`.
- `layout.spec.js` checks, at 390x800, 768x1024, 844x390 and 1280x800, that the page does not
  scroll sideways and that the 64 squares form a grid, white at the bottom, inside the width.
  `game.spec.js` plays the fool's mate to the checkmate dialog, then a promotion to a queen. A page
  error or a console error fails any test.
- An expectation that fails because of an open issue is written as `test.fixme`, with the issue
  number in its title: the board height at 844x390 (#33) and 15 captured pieces at 1280x800
  (#49). The pull request that fixes the issue turns it into a plain test.
- `pnpm test:e2e` runs the suite, and the CI runs it after the build, with the browsers cached
  per Playwright version.
- Update of 2026-10-27 (#110): the CI now runs the suite in an `e2e` job of its own, in the
  official `mcr.microsoft.com/playwright` image of the exact `@playwright/test` version that the
  `playwright-version` job reads from the lockfile. The image ships the browsers and their system
  libraries, so nothing is cached or installed from apt any more.
- Update of 2026-10-28 (#33): the board height test at 844x390 is a plain test now, and a new one
  fills the move list with 40 turns at 844x390 and 932x430, on both sides of the 900px
  breakpoint, and checks that it stays beside the board, under the panel of white, inside the
  screen, and scrolls. Below 900px, a third one checks that "Aucun coup joué" is centered under
  the title of the move list.
- Update of 2026-10-28 (#48): `scrollbars.spec.js` launches Chromium with the classic scrollbars
  of a desktop window and checks, at 320x568, 390x800, 600x800 and 844x390, that the page does not
  scroll sideways and that the board stays inside the game frame. It runs in Chromium only, the
  one engine that takes classic scrollbars from the command line; the other specs still run in
  both engines.
- Update of 2026-10-28 (#74): `move-markers.spec.js` selects the pawn on e4 after 1. e4 d5 at
  each layout viewport, and checks that the empty e5 shows a dot and the pawn on d5 a ring, that
  this pawn is painted over its ring, and that no square moves when the markers show.
- Update of 2026-10-28 (#105): `game.spec.js` also closes the checkmate dialog of the fool's mate
  with "Voir la position", checks that the mating queen and the check marker stay on the board and
  that hovering an empty square leaves its background as it was, then starts a new game from
  "Nouvelle partie", where the hover darkens the square again. A last test checks that Escape
  starts a new game at the end of a game played after a reviewed one.
- Update of 2026-10-29 (#131): a `mobile-webkit` project runs the other specs on an emulated
  iPhone SE (320x568, `isMobile` and `hasTouch`), where the `press` helper taps the squares and
  buttons, so the promotion and the mate are played with taps. The hover test skips it, and a
  layout test checks that the board fits the phone's own width without scrolling sideways.
- Update of 2026-10-29 (#149): `move-list.spec.js` checks at 390x800 and 1280x800 that the key
  leaving the board reaches "Nouvelle partie" directly before the first move, and the move list
  after a move, with a focus ring around a box taller than 0px. WebKit presses Option+Tab
  (`Alt+Tab`), since Safari skips buttons on Tab alone.
- Update of 2026-10-29 (#150): `contrast.spec.js` reads, at each layout viewport, the color of
  every text of the game frame outside the board and the background colors of the boxes around
  it, before and after a few moves and captures, and checks that the text keeps 4.5:1 over a
  black and over a white photo, so over any photo. Background images are left out.
- Update of 2026-10-29 (#154): the title sits on the photo itself, and the footer and the social
  icons on a 60% black backdrop over it. At each layout viewport, `contrast.spec.js` makes the
  texts and the icons transparent, which leaves the backdrops in the picture, takes a screenshot at
  one pixel per CSS pixel, and checks their color over every whole pixel behind their boxes: 3:1
  for the large title (WCAG 1.4.3) and the icons (1.4.11), 4.5:1 for the footer text and its
  links. It measures the photo of the site at those viewports only: the crop that another screen
  size shows of it is not measured. The screenshots come from a page of their own, without the
  Content Security Policy, which refuses the stylesheet that WebKit injects for each screenshot.
- Update of 2026-10-30 (#156): `landscape.spec.js` checks the phones held sideways at 568x320,
  640x360, 844x390 and 932x430: the board fits the screen, no two panels overlap and "Nouvelle
  partie" ends inside the game frame, before the first move and after the Scandinavian defense,
  where the move list shows two turns. Up to 360px high, neither player panel scrolls, with one
  captured piece or 15 on each side.
- Update of 2026-10-30 (#158): `landscape.spec.js` adds 667x375 and checks at every landscape
  viewport that neither player panel scrolls, with one captured piece or exactly 15 on each side:
  the compact panels now cover the whole short landscape layout, up to 500px high.
- Update of 2026-10-31 (#166): `landscape.spec.js` adds 719x404 and 720x405, on both sides of the
  720px limit of the smaller panel texts, and runs the check with 15 captured pieces on each side
  once with each side to move, where the move list must also show two turns. With one captured
  piece or 15 on each side, the turn label of the side to move and both capture counts keep one
  line.
- Update of 2026-10-31 (#170): the check of two turns of `landscape.spec.js` plays a game of real
  promotions by capture, whose turns are among the longest of the move list, and checks that each
  of them keeps one line. The injected turns of `TURN_MOVES` stay for the long games of the other
  checks: they are shorter than the longest turns, which every column now holds, so they cannot
  show a turn that wraps.
- Update of 2026-10-31 (#176): `promotion.spec.js` presses Tab and Shift+Tab twice around the
  promotion choice in Chromium and WebKit, since only a real browser moves the focus. Without the
  focus loop, both checks fail in both browsers. It also checks that Escape leaves the choice open,
  that the focus comes back to the board, and that the choice fits each layout and landscape
  viewport. A touch screen has no Tab key, so `mobile-webkit` skips the keyboard tests.
- Update of 2026-10-31 (#173): `layout.spec.js` adds windows wider than tall under the 568px of the
  landscape layout, at 320x256, 480x320 and 567x320: they stay stacked, with squares of at least
  29px, the texts at full size, a page that scrolls and a game that plays.
- Update of 2026-10-31 (#177): `piece-cursor.spec.js` reads the computed cursor of the pieces: the
  pointer only on a piece that a click can select, so not on a piece of the side to move without a
  legal move, on no piece during a promotion or on a finished board, a draw by repetition whose
  pieces could still move included, and the cursors of a selected piece and of its possible moves,
  which need a mouse.
- Update of 2026-10-31 (#174): `forced-colors.spec.js` plays 1. e4 d5 with `forcedColors: 'active'`,
  in the light and dark schemes, and checks the checkerboard, the ring of the selection, the dot,
  the capture ring, the corners of the last move and the contrast of the pieces, a hovered one
  included, then the stripes of the check after 1. e4 f5 2. Qh5+. It runs in Chromium only: WebKit
  matches the media query under emulation, but paints the normal colors of the page. The real
  contrast themes of Windows stay out of its reach.
- Update of 2026-11-01 (#168): `landscape.spec.js` checks that the captured pieces sit in rows at
  640x320, 844x390, 932x430 and 1000x500, with 15 captures on each side and either color to move,
  and keep their one line at 640x319 and 999x500, one pixel past the limits of the rows.
- Update of 2026-11-01 (#196): `game-result.spec.js` plays a checkmate and a threefold repetition,
  then shows the final position and checks that the result shows without moving the frame, the
  board, the panels or the list, at 320x568, the narrowest upright tablet, the layout viewports and
  568x320. It also checks that the longest result stays clear of the name and the captures, and
  that the panels stay apart with it at every landscape viewport.
- Update of 2026-11-01 (#197): `footer.spec.js` checks, after a long game, that the footer stays in
  the page and off the game frame and leaves the whole new game button to the clicks at six windows
  from 1080 to 1920px wide, 1080x810, 1199x720 and 1920x500 included, that the fixed footer stays
  off the frame with the board at its size from 1200x501 to 1920x1080, and that the board keeps
  its size at 1024x768.
- Update of 2026-11-03 (#203): the fixtures lift the blur of the photo behind the page, which
  WebKit on the Linux CI image paints in software on every frame, from an init script of each page.
  `contrast.spec.js` keeps it with `keepPhotoBlur`, and `photo-blur.spec.js` checks both cases.
- Update of 2026-11-03 (#189): `move-markers.spec.js` reads, at each layout viewport, the ring of
  the pawn selected on e4 after 1. e4 d5 outside forced colors mode, checks its color at 3:1
  against a light and a dark square next to it, and that no other square has a ring.
- Update of 2026-11-04 (#211): `promotion.spec.js` and `footer.spec.js` move the pointer over a
  piece of the promotion choice and over a social icon. Under a mouse, the piece grows and turns
  orange and the icon turns orange; on `mobile-webkit`, where a tap leaves the pointer there, both
  keep their resting look. Without `@media (hover: hover)` around their rules, both touch tests
  fail.
- Update of 2026-12-08 (#193): `contrast.spec.js` gives every button the blue that WebKit gives
  buttons on iPhone and iPad, `rgb(0, 122, 255)`, in a `:where(button)` rule that any rule of the
  game overrides, since the iPhone emulation keeps the colors of desktop WebKit. It then reads the
  label of the new game button and of the buttons of the checkmate dialog, at 4.5:1, and the
  pieces of the promotion choice, at 3:1, at rest and under the pointer: none may keep that blue.
  Without its color, either rule fails these tests in every project.
- Update of 2026-12-08 (#136): `saved-game.spec.js` plays four captures and a promotion to a
  queen that gives check, reloads the page, and finds the same pieces on every square, move list,
  captures and side to move, the check marked, then plays on. It also checks that "Nouvelle
  partie" followed by a reload shows the starting position, and that a saved game that is not
  JSON, of another version, or holds an illegal move gives the starting position without a
  console error and is forgotten. Without the replay on load, the first test fails.
- Update of 2026-12-08 (#175): `capture-images.spec.js` writes the social preview and the README
  screenshot from the built game, in Chromium only, and the suite skips it unless
  `CAPTURE_IMAGES=1`, since it rewrites tracked files. It forgets the saved game before each load,
  plays 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 at 1200x630 and at 1280x800, selects the knight on f3 and
  only waits for the turn label and the photo: it checks nothing else. `contrast.spec.js` shares
  its photo wait from `e2e/helpers/photo/`.
- Update of 2026-12-08 (#212): a `firefox` project runs the specs in Desktop Firefox, and a
  `mobile-chromium` project on an emulated Android phone, a Pixel 7 (412x839, `isMobile` and
  `hasTouch`), which the helpers play with taps as on `mobile-webkit`. The phones skip
  `scrollbars.spec.js`, since a phone draws overlay scrollbars that take no room from the page,
  and the hover test of `forced-colors.spec.js`. Firefox paints the forced colors under emulation,
  so that spec runs there too: without them, its hover test fails in Firefox as in Chromium. The
  move list test at 667x375 allows `GRID_TOLERANCE_PX` between the list and the board, where
  Firefox reads 531.00002 for an edge at 531. Firefox on macOS lays out the system fonts
  otherwise, so the longest result at 320x568 and the 15 captured pawns at 640x320 are
  `test.fixme` there only, under CHESS-212-E1 of `docs/deviations/CHESS-212.md`. In the CI, the
  test step sets `HOME=/root`, without which Firefox refuses to start as root in the container,
  and each project runs in an `e2e` job of its own, in parallel: the five projects in one job took
  16.5 min, against 11.5 min for the three before (the median of 11 runs), and would take 56 min
  at the slowest pace measured on a runner, 2 s per test. The five jobs took 2.6 min
  (`chromium`) to 6.4 min (`webkit`) on the pull request. The `check` job fails when that matrix
  and `playwright.config.js` name different projects.
- Update of 2026-12-08 (#281): the suite runs against the Worker of `apps/server`, which the
  Cloudflare Vite plugin builds with the page and serves in workerd with `vite preview`, so the
  pages get the headers of `_headers` from the server, as in production. The fixtures no longer
  add the Content Security Policy to each page: a test fails when a page of the site comes
  without the policy of `_headers`. The screenshots of `contrast.spec.js` come from a page that
  removes it, `openPageWithoutPolicy`, since WebKit injects a stylesheet for each screenshot.
  `headers.spec.js` asks the Worker, in desktop Chromium alone since no browser renders anything,
  for the home page, the hashed script and stylesheet, the public files, an unknown path, the
  navigation to one, `_headers` and `/index.html`, and checks the status, the content type and
  every header of the rules of `_headers` that match. It also checks that the home page carries
  `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, which
  Pages sent by itself and the Worker sends only because `_headers` sets them: without those two
  lines, that test fails.
- Update of 2026-12-08 (#280): the suite also tests the React app of the redesign. A second web
  server builds `apps/web` and serves it with `vite preview` on another free port, which
  `findFreePorts` reserves together with the first one, so that they never collide, and shares
  with the workers through `E2E_WEB_PORT`. The specs of the app live in `e2e/web/`, under the
  same fixtures. That preview sends no header until the Worker serves the app (#289), so they set
  `addPagePolicy`, which gives each page the Content Security Policy of `_headers` before the
  fixture checks that it has it. `design-system.spec.js` checks that a first visit shows the
  theme of a light and of a dark device and keeps no choice, that a kept choice wins over the
  device and that a kept value that is not a theme does not, and that without its script, the
  page already paints the theme of the device, as a slow network shows it before the app sets
  `data-theme`. On every screen, in both themes, it checks that each text keeps the 4.5:1 of WCAG
  AA, at rest and with a link hovered, that no text has the `normal` line height of its font (the
  layout rule of #266), and that each text is drawn in a font that the page loaded from
  `/assets/`, with no request to another origin. It reads the fonts once the screen is rendered:
  the load event can come before React renders it, while no font is asked for yet. A device that
  states no preference is left to the unit tests: under the `no-preference` color scheme,
  Chromium matches the light one, as browsers do when the system states nothing. Its 140 tests
  pass in the five projects, Firefox on macOS included, with no `test.fixme`.
- Update of 2026-12-08 (#293): `e2e/web/app-shell.spec.js` tests the shell of the React app.
  On each screen, the unknown path included, it checks that the header comes right before the
  screen, that the document has its title (`Jeu d'échecs` alone on the home page) and that the
  logo leads home. On a light and on a dark device, it switches the theme with the header
  control and checks that the choice survives two reloads. On a desktop, where the keyboard
  moves the focus (Option+Tab in WebKit, which skips links and buttons on Tab alone), it checks
  in both themes that Tab reaches, on the not-found screen, the logo, « Jouer », the theme
  control, the link to the code and the `.ec-btn` link back home, in that order, each with a 2 px
  solid ring in `--brass-ink` that keeps the 3:1 of WCAG 1.4.11 on what is behind it, as the
  designer decided in #299; the phones skip it, having no keyboard. It sets its own viewports: at
  720x600, the header is 69 px high with the navigation, and the logo, « Jouer » and the controls
  share one center line; at 719x600, the mobile header is 56 px high without the navigation, with
  44 px icon buttons; at 320x568, the header stays inside the screen. Its 60 tests pass in the
  five projects, Firefox on macOS included, the keyboard test skipped on the two phones, with no
  `test.fixme`.
- Update of 2026-12-08 (#295): `home.spec.js` checks the home of the React app. The title of the
  page keeps `Jeu d'échecs`, which the uptime monitor looks for; each action of phase 2 opens its
  route, and those that need an account or the server are disabled; each of the 64 squares of the
  board of the hero is one eighth of its side, so that no glyph sets the size of a square. At
  1440, 720, 719, 390 and 320 px wide, the page has no sideways scroll, shows its wide or its phone
  layout on each side of 720 px, and keeps its square board inside the window. With a keyboard,
  which the phones skip, every stop of the home after the header takes the 2 px `--brass-ink`
  ring of the design system, WebKit reaching links on Option+Tab, and the time controls keep one
  tab stop, the arrows, Home and End choosing among them. `app-shell.spec.js` expects the title
  of the hero as the heading of the home. `design-system.spec.js` leaves out of its contrast
  check the texts that WCAG 1.4.3 leaves out, those of a disabled control and of a picture
  (`role="img"`), such as the pieces and coordinates of the board of the home, and out of its
  font check the font of the pieces, which the Board component of the design system takes from
  the system on purpose. The 315 tests of `e2e/web/` pass in the five projects, Firefox on
  macOS included, with no `test.fixme`; 8 keyboard tests are skipped on the phones.
- Update of 2026-12-08 (#301): the home shows only what works without a server, as the designer
  decided. `home.spec.js` no longer expects disabled actions: it checks that the main landmark
  holds no button, « Choisissez votre façon de jouer » as its only section, the three links of
  phase 2 and none of the texts of the actions of phases 3 and 4 nor « bientôt ». Its phone
  layout is told apart by the short text of the card of the computer, the hero having one lead
  for every width now, and no longer by the profile preview, which left the page. The keyboard
  test expects the three links as the stops of the home, and the test of the time controls left
  with them. The 310 tests of `e2e/web/` pass in the five projects, Firefox on macOS included,
  with no `test.fixme`; 6 keyboard tests are skipped on the phones.
- Update of 2026-12-08 (#278): `e2e/web/not-found.spec.js` tests the not-found screen of the
  React app. At 1440x900, in both themes, it checks the order and the centering of the picture,
  the « Erreur 404 » label, the heading and the sentence, the two 52 px buttons side by side, that
  « Jouer » is not current and that the « ? » of the picture keeps the 4.5:1 of WCAG AA; each
  button leads to its screen. At 719x900, 390x844 and 320x568, the buttons are stacked across the
  screen, 24 px from its sides, and nothing scrolls sideways. The knight sways, and holds still
  when the device asks for reduced motion. `app-shell.spec.js` reads the new heading of the
  not-found screen and adds « Nouvelle partie » to the focus order, and `readBox` moves to
  `e2e/helpers/web/utils.js`. `design-system.spec.js` also leaves out of its contrast check the
  texts of a decoration hidden from assistive technologies (`aria-hidden="true"`), which WCAG
  1.4.3 exempts, such as the lost knight, whose squares are not behind it in the tree; their line
  heights are still checked. Its 45 tests pass in the five projects, with no `test.fixme`.
- Update of 2026-12-08 (#303): `home.spec.js` finds the board of the hero by its exact name,
  « Échiquier, position après 1. e4 e5 2. Cf3 », which no longer gives the side to move, as the
  designer decided. A new test checks that the 16 pieces of each side take the outline of their
  side, `--piece-white-outline` or `--piece-black-outline`, and the `--shadow-piece` shadow,
  compared with a probe that reads those tokens, since browsers write a computed stroke and shadow
  each their own way. It fails when the `ec-piece` rule loses its shadow. The 360 tests of
  `e2e/web/` pass in the five projects, Firefox on macOS included, with no `test.fixme`; 6
  keyboard tests are skipped on the phones.
- Update of 2026-12-08 (#304): the Choice tile of the design system sets its own type and focus
  ring, as the designer decided. No screen of phase 2 shows one, so `design-system.spec.js` puts
  a `role="radiogroup"` group of two `<button type="button" role="radio">` tiles at the start of
  the home, the second one checked. It checks that each tile and its second line have the
  family, size, weight and line height of the `caption` style, and its main line those of `mono`
  at 18 px in 600, as a probe outside any button has them, where a button would keep its own font
  and the `normal` line height (#266). With a keyboard, which the phones skip, in both themes, it
  checks that the next-element key reaches each tile with a 2 px solid ring in `--brass-ink`,
  offset 2 px, that keeps the 3:1 of WCAG 1.4.11 on what is behind it. `readFocusedElement`, the
  focus ring and the next-element key move from `app-shell.spec.js` to `e2e/helpers/web/`. The
  215 tests of `design-system.spec.js` and `app-shell.spec.js` pass in the five projects,
  Firefox on macOS included, with no `test.fixme`; 8 keyboard tests are skipped on the phones.
- Update of 2026-12-08 (#294): `e2e/web/local-game.spec.js` tests the local game of the React
  app, pressing the squares as each project does, a click or a tap. It plays the scholar's mate
  after a selection undone, reads the move list, the end of game card and the live region, then
  starts a new game, without « Hors ligne possible » until the app has a service worker
  (deviation #312); it castles, takes en passant, promotes a pawn to a knight under the hint of
  the way of playing, Escape with a mouse and a press beside the choice on a touch screen alone
  (deviation #313), and cancels a promotion with a press on the scrim. Games kept in
  `localStorage` under `ec-game`, as the current page keeps them, bring a stalemate and a draw by
  repetition, each with its own card, and the review of the board; a reload keeps the game in
  progress. It turns the board, by hand and at each move, and checks at the viewport of each
  project that the board fits the width of the screen with square squares, the panel beside it
  from 720 px and below it under that width. On a desktop, it plays a move with the arrows and
  Enter, and cancels a promotion with Escape, which gives the focus back to the pawn; the phones
  skip those two. In both themes, it checks that each coordinate of the board keeps 4.5:1 at the
  start, on the light and on the dark squares of the last move, and on a light and on a dark
  selected square, as the designer decided in #310. Its 60 tests pass in the five projects,
  Firefox on macOS included, with no `test.fixme`. `design-system.spec.js` still leaves the texts
  hidden from assistive technologies out of its 4.5:1 check, the glyphs of the pieces included,
  but reads the coordinates of the game board all the same (`CONTRAST_CHECKED_SELECTOR`): screen
  readers skip them, but players name the squares by them.
- Update of 2026-12-09 (#326): the site serves the font of the pieces, as the designer decided,
  so `design-system.spec.js` no longer leaves the pieces out of its font check: on every screen,
  in both themes, the face of Noto Sans Symbols 2 must load from `/assets/`, as those of the
  texts. On each screen, it checks that the head preloads that font, as a WOFF2 font asked for
  with CORS, on the home and the local game, which show a board, and on no other screen. In
  Chromium alone, whose DevTools protocol tells which font drew a text, it checks on the home,
  the local game and the not-found screen that every text holding a piece was drawn with that
  font, a font of the site, and not with one of the system: with the pieces left out of the
  subset, Chromium on macOS draws them with Menlo, and the test fails. The 195 tests of
  `design-system.spec.js` pass in the five projects, Firefox on macOS included, with no
  `test.fixme`; the drawing test is skipped outside Chromium (9) and the keyboard tests on the
  phones (4).
- Update of 2026-12-09 (#314): under 720 px, the game screen takes the layout of the mobile
  artboards, so `e2e/web/local-game.spec.js` reads the moves in the sheet that « Coups » of the
  action bar opens on a phone, closed again with its grip, presses the scrim of the promotion
  sheet to cancel it, and reads the hint of that sheet on a touch screen. On the phones, new
  tests check that the action bar sits at the bottom of the window, before and after a scroll to
  the end of the page, with controls of 44 px at least, that the line of the moves opens them all
  and that a press above the sheet closes it, and that a swipe of the sheet down closes it once
  past the quarter of its height but leaves it after a short one. The swipe waits for the slide
  of the sheet to end, or it starts below the title and ends under the window, where no
  `pointerup` comes. With a keyboard, in a desktop window of 390x844, the sheet of the moves takes
  the focus on its list, keeps Tab and Shift+Tab inside, rings its grip in `--brass-ink` at 3:1,
  and gives the focus back to « Coups » with Escape; the promotion sheet takes the focus on the
  queen and gives it to the square of the new piece. In both themes, at that width, every text of
  both sheets keeps 4.5:1. `readPageTexts`, which can now read a part of the page, and
  `expectReadableTexts` move from `design-system.spec.js` to `e2e/helpers/web/`. Of its 95 tests
  in the five projects, 78 pass, Firefox on macOS included, with no `test.fixme`, and 17 are
  skipped: the 9 tests of the phones on the desktops, and the 8 keyboard tests on the phones.
- Update of 2026-12-09 (#334): `e2e/web/settings.spec.js` tests the settings screen of the React
  app. It opens it from the gear of the header, marked as the current page, and checks that each
  setting applies at once, survives a reload and reaches the local game: the theme, in step with
  the header both ways and following the device under « Système » once the kept theme is
  forgotten, chosen with the arrows too; the coordinates and the possible moves hidden on the
  board; the automatic promotion, which plays a queen with no choice; and the turned board of the
  local game, which its panel shows on. With « Réduire les animations » on, it records the
  keyframes of every animation started by a script, of every CSS animation and of every CSS
  transition of a scholar's mate, whose last move takes, checks and ends the game, and checks
  that they fade and move nothing, where the same game without the setting moves its pieces;
  when the device asks for reduced motion, the switch stays on and disabled, and its hint says
  why. A storage whose writes throw shows the warning, and the toast sits 24 px from the bottom
  right corner from 720 px and 16 px from the top and the sides under it. From 1440 down to
  320 px, on each side of 960 and 720 px, nothing scrolls sideways, and the navigation of the
  sections stands beside them from 960 px only. With a keyboard, in both themes, the
  next-element key reaches the links of the sections, the theme chosen, then each switch, with
  the `brass-ink` ring at 3:1. `app-shell.spec.js` adds the settings screen to the screens under
  the header, « Paramètres » to the focus order after the theme control, and the gear to the
  44 px controls of the phone header. The 135 tests of `settings.spec.js` pass in the five
  projects, Firefox on macOS included, with no `test.fixme`; the 6 keyboard tests of the phones
  are skipped. Of the 675 tests of `e2e/web/`, 633 pass and 42 are skipped.
- Update of 2026-12-09 (#331): `e2e/web/computer-game.spec.js` tests the game against the computer
  on the real engine. It checks that the preview serves the Stockfish script, its WebAssembly as
  `application/wasm`, which starts with the magic number of a module, and its license as
  `/engine/COPYING`. It starts a game from the settings as white at level 1, plays two moves and
  waits for each reply in the move list, then as black at level 8, with the board turned and the
  engine moving first; on a phone, it reads the moves in the sheet that « Coups » opens, with
  `expectMoveList`, which moves with `isPhoneLayout` from `local-game.spec.js` to
  `e2e/helpers/game-screen/`. It checks that a direct visit of `/partie/ordinateur` opens the
  settings in place of its entry of the history, with no worker, as decided in #346, waits for the
  worker of the engine to close once the player follows « Changer » back to the settings, and
  checks the layout of the settings on each side of 720 px: the 8 levels on one row beside the
  board, or 4 by row without it and the button on the screen. `addPagePolicy` now gives the policy
  of `_headers` to the script of the engine too, since a worker runs under the policy of its own
  response: without `'wasm-unsafe-eval'`, the engine fails in the five projects, and the console
  error fails the test. The fixture drops its routes at the end of each test, ignoring their
  errors, since a test may end while the worker still loads its script. `app-shell.spec.js` and
  `home.spec.js` expect « Contre l’ordinateur » as the heading of the screens of the computer, as
  their artboards do, and `home.spec.js` reads the short text of the card of the computer, which
  no longer promises hints (#343). `app-shell.spec.js` and `design-system.spec.js` open the game
  against the computer through its settings, with `openScreen` of `e2e/helpers/web/`, and every
  other screen by its path. `design-system.spec.js` expects both screens of the computer to
  preload the font of the pieces, since each shows a board, and the site's font to draw their
  pieces, the kings of the color tiles included; it now reads only the pieces that the page draws,
  since a phone hides the board beside the settings. The 30 tests of `computer-game.spec.js` pass
  in the five projects, as the rest of the suite, Firefox on macOS included, with no `test.fixme`.
- Update of 2026-12-09 (#315): the game screen takes back a move and ends a local game on a draw
  its players agree to, so `e2e/web/local-game.spec.js` checks that « Annuler le coup », in the
  panel of a desktop or the action bar of a phone, is disabled before the first move, takes back
  a promotion and a castling, the move list and the saved game included, and that « Déclarer
  nulle » opens its modal over the board alone on a desktop, or a sheet over the whole window on
  a phone, which « Annuler » closes without a change, while a confirmed draw shows the card
  « Nulle » with both kings lit, tells the live region, and stays after a reload. On a phone, both
  actions of the bar keep 44 px. In both themes, every text of that modal or sheet keeps 4.5:1.
  With a keyboard, taking back the only move gives the focus to the piece that came back, and
  the modal, as the sheet in a window of 390x844, takes the focus on « Annuler », keeps Tab and
  Shift+Tab inside, rings « Déclarer nulle » in `--brass-ink` at 3:1, gives the focus back to its
  opener with Escape, and to « Rejouer » once the draw is confirmed. The check of the focus ring
  moves to `expectBrassFocusRing`. Of its 130 tests in the five projects, 107 pass, Firefox on
  macOS included, with no `test.fixme`, and 23 are skipped: the 9 tests of the phones on the
  desktops, and the 14 keyboard tests on the phones.
- Update of 2026-12-09 (#355): levels 1 to 4 of the computer have a measured rating, so
  `computer-game.spec.js` chooses each of the 8 levels in the settings and checks that the legend
  gives its name and its rating, « Niveau · Débutant, environ 500 Elo » to « Niveau · Grand
  maître, environ 2 500 Elo », as `describeLevel` writes them, and that the legend ends within the
  width of the screen, on a desktop and on a phone, where it takes two lines. Its 35 tests pass in
  the five projects.
- Update of 2026-12-09 (#360): « Abandonner » ends a local game on the resignation of the side to
  play, and a game against the computer on the resignation of the player, so
  `e2e/web/local-game.spec.js` checks that it sits in coral after « Déclarer nulle » on one row,
  in the panel of a desktop as in the action bar of a phone, where it keeps 44 px; that its modal
  covers the board alone on a desktop, or a sheet the whole window on a phone, names the side that
  gives up and the winner, and goes on with « Continuer »; and that a confirmed resignation of
  black shows the card « Les blancs gagnent » with the move, tips the black king over, makes the
  board glow, tells the live region, stays after a reload, and disables the button. In both
  themes, the button and every text of its modal keep 4.5:1. With a keyboard, the modal takes the
  focus on « Continuer », keeps Tab and Shift+Tab inside, rings « Abandonner » in `--brass-ink`,
  gives the focus back to its opener with Escape and « Continuer », and to « Rejouer » once
  confirmed. `e2e/web/computer-game.spec.js` resigns as black at level 8 at the first move:
  no « Annuler le coup » nor « Déclarer nulle », the card « Défaite » with the move, and no glow.
  Of the 155 tests of the local game in the five projects, 130 pass, Firefox on macOS included,
  with no `test.fixme`, and 25 are skipped: the 9 tests of the phones on the desktops, and the 16
  keyboard tests on the phones; the 40 of the computer game pass.
- Update of 2026-12-09 (#369): `danger-bg` and `danger-line` of the light theme follow the darker
  coral, `#a84430`, so `e2e/web/local-game.spec.js` also hovers « Abandonner » in the panel of a
  desktop, waits for its background to be `--danger-bg`, and checks in both themes that its text
  keeps 4.5:1 on it: 4.59:1 in the light theme. The phones skip that test, with no pointer to
  hover with. Of the 165 tests of the local game in the five projects, 136 pass, Firefox on
  macOS included, with no `test.fixme`, and 29 are skipped.
- Update of 2026-12-09 (#365): « Annuler le coup » takes back moves against the computer, so
  `e2e/web/computer-game.spec.js` checks, against the real engine, that the button is disabled
  before the first move of the player and while the engine opens the game, that as white at level
  1 it takes back the reply of the engine with the move of the player, then again down to the
  starting position, where it turns disabled, and that as black at level 8, whose search lasts
  3 s, it takes back the move of the player alone while the engine thinks: the pawn comes back, the
  reply never comes, and the engine answers the next move. It sits before « Abandonner » on one
  row, in the panel of a desktop as in the action bar of a phone, where it keeps 44 px, and keeps
  4.5:1 in both themes; with a keyboard, it shows the ring of `--brass-ink` at 3:1 and, taking back
  the only move of the player, gives the focus to the piece that came back. The resignation test
  now finds the button disabled at the first move. `getGameAction` and `expectBrassFocusRing` move
  to the helpers of `e2e/helpers/`, shared by both specs. The 70 tests of the computer game in the
  five projects pass, Firefox on macOS included, with no `test.fixme`, but the 2 keyboard tests of
  the phones, which are skipped.
- Update of 2026-12-09 (#363): the React app keeps itself for offline with a service worker, so
  the preview of `apps/web` now sends the headers of `_headers` itself, through a plugin of its
  Vite config, and the fixtures drop `addPagePolicy`: Playwright cannot route a request that a
  service worker answers, and the responses that the worker keeps must carry the policy of the
  site, or a page loaded offline would come without it. The specs of `e2e/web/` only set their
  `baseURL`. The new `e2e/web/offline.spec.js` visits the app once and waits until its service
  worker controls the page, then cuts the network with `setOffline` and reloads: the app loads
  again, a whole local game ends in the fool's mate, and a whole game against the engine at level
  8 ends in its mate. For that game, `letComputerMate` of `e2e/helpers/computer-mate/` opens the
  king of the player with f3, then waits with the knight of b1 and the pawns of the queenside
  until the black queen or a black bishop can reach h4, and only then pushes the g pawn, so that
  the engine mates at once whatever it opened with, or later in about 15 moves when its knight
  stays on f6. Offline, an unknown path shows the « Hors ligne » state: the spec checks that it
  leads to the local game and to the settings of the computer, that « Réessayer » keeps it while
  the network is cut, and that the not-found screen comes back with the network, on the `online`
  event, or after « Réessayer » in Firefox, which fires no such event when Playwright gives the
  network back. In both themes, every text of the state keeps 4.5:1 with a line height of the
  tokens, and the next-element key rings « Réessayer » and both cards in `brass-ink`. On a
  desktop of 1440x1000, the picture, the label, the heading, the explanation and « Réessayer »
  stack centered, then the two cards side by side; at 719, 390 and 320 px, the picture gives way
  to a tile of 72 px, and « Réessayer » and both cards stack as buttons of 52 px across the
  screen, with no sideways scroll. `local-game.spec.js` now expects « Hors ligne possible » in
  the panel of a desktop, as decided in #312, and `getBoardSquare` and `playBoardMoves` join
  `e2e/helpers/game-screen/`. Of the 60 tests of `offline.spec.js` in the five projects, 56 pass,
  Firefox on macOS included, with no `test.fixme`, and the 4 keyboard tests of the phones are
  skipped.
- Update of 2026-12-09 (#375): the React app serves a web app manifest, its icons and
  `theme-color`, so the new `e2e/web/install.spec.js` checks, in the two Chromium projects, the
  installability criteria of Chromium on the manifest that `Page.getAppManifest` gives as Chromium
  parsed it: no parse error, a name, a start URL, a standalone display, no related applications,
  icons of 192 and 512 pixels that the page decodes at those sizes, and a secure page. Chromium
  159 no longer reports these criteria through `Page.getInstallabilityErrors`, which answers no
  error even for a page without a manifest, so the spec does not rely on it. In every project, it
  checks that the favicons, the iOS touch icon and the icons of the manifest come as pictures, that
  the service worker keeps the manifest and the icons for offline after one visit, and that both
  `theme-color` elements hold the `ground` of the theme shown: that of the device on a first visit,
  in both appearances, the other one after the switch of the header and a reload, and the theme of
  each tile of the settings, then the device again under « Système ». Of the 30 tests of the spec
  in the five projects, 27 pass, Firefox on macOS included, with no `test.fixme`, and the 3
  installability tests of Firefox and WebKit are skipped.
- Update of 2026-12-09 (#316): a move of the list shows the position after it, so
  `e2e/web/move-review.spec.js` checks, in the panel of a desktop and in the sheet of « Coups » on
  a phone, that the move pressed turns `--brass` with `aria-current`, that the board shows its
  pieces and the live region reads « Position après le coup… », that the board takes no move of
  that position, and that « Dernier coup » shows the current one again, where the board plays.
  On a phone, the review goes on under the board once the sheet is closed: the line of the moves
  ends on the move shown, over four buttons of 44 px at least. « Revoir » of the end card opens
  the review on the last move, which takes the focus, in the panel or in the sheet, which gives
  the focus to the line of the moves once closed, and « Coup précédent » shows the position before
  the mate, without the fallen king. With a keyboard, the arrows, Home and End go through the
  moves, the list is one stop of the Tab key, and the move and the buttons under the list show the
  ring of `--brass-ink` at 3:1; every text of the moves keeps 4.5:1 under review in both themes.
  The list itself no longer takes the focus: the test of the sheet of « Coups » in
  `local-game.spec.js` starts on the move shown and goes through the grip and « Dernier coup »,
  the keyboard test of `computer-game.spec.js` leaves the list from « Dernier coup », and the
  draw test reads the list that « Revoir » shows in the panel or in the sheet. `openKeptGame`
  and `readTokenColor` move to the helpers of `e2e/helpers/`. Of the 25 tests of the review in
  the five projects, 23 pass, Firefox on macOS included, with no `test.fixme`, and the 2 keyboard
  tests of the phones are skipped.
- Update of 2026-12-09 (#317): the pieces of the board can be dragged, so the new
  `e2e/web/piece-drag.spec.js` drags them in the local game with the mouse, and on the Chromium
  phone with a finger, through `Input.dispatchTouchEvent` of the DevTools protocol, whose touches
  go through the browser as a real finger's do: without the `touch-action: none` of a piece that
  may move, the page scrolls and the drag fails. The finger holds still 150 ms before it leaves
  the screen, as a player who sets a piece down does: lifted while it moves, it flings, and
  Chromium on Linux, measured on the CI, then takes a tap that follows within a few hundred
  milliseconds for the stop of that fling, without a click. WebKit sends no touch but a tap, so
  the iPhone drags with the mouse. The spec records each animation that a script plays, through an init
  script that wraps `Element.prototype.animate`, since a shake of 420 ms ends before a test could
  read it from the piece. It checks that a drop plays its move without scrolling the page, that
  the piece settles from where it was let go, that a drop on a square the piece cannot reach
  shakes it 6 px to each side then brings it back, still selected, with the position unchanged,
  that a drop on its own square or off the board slides it back, that the side that waits drags
  nothing, and that reduced motion fades the piece in instead of shaking it. `dragPiece` and
  `dragPieceToPoint` join `e2e/helpers/game-screen/`. The 25 tests of the spec in the five
  projects pass, Firefox on macOS included, with no `test.fixme` and none skipped.
- Update of 2026-12-09 (#389): the Worker serves the React app in place of the page of `app/`, so
  the browser tests run against the app alone. One web server, the build of the Worker in workerd,
  serves every spec; the specs of `e2e/web/`, `move-review.spec.js` and `piece-drag.spec.js`
  included, move to `e2e/`; and the fixture still checks the Content Security Policy of every
  document and fails on any console error, but the failed load of a page that answers 404 on
  purpose. Each check of the former page that still means something is ported to the screens of the
  app: `headers.spec.js` (each route on a direct load and a reload, an unknown path answering 404
  with the not-found screen, the hashed files, the public files, the service worker and the
  manifest), `saved-game.spec.js` (a game kept by the former page goes on in the app, a reload, «
  Rejouer », and the saved games that cannot be replayed), `forced-colors.spec.js` (the board, the
  picture of the home and the pieces paint the same with and without forced colors, in Chromium and
  Firefox, WebKit skipped as before; #390), `move-markers.spec.js`, `move-list.spec.js` (a turn
  number of three digits and the longest moves whole, on one line), `promotion.spec.js` (the whole
  choice in the window, Tab and Shift+Tab kept inside, the focus given back), `layout.spec.js` and
  `scrollbars.spec.js` (from 320x568 to 1280x800), `game-result.spec.js`, `ios-button-color.spec.js`
  (#193; Firefox skips the promotion choice, whose styles crash its page under an adopted style
  sheet) and `capture-images.spec.js`, which captures the social preview from a window of 1680x882
  and scales it down to 1200x630. The checks that only described the former page leave with it:
  `footer.spec.js` and `photo-blur.spec.js` (the app has neither footer nor photo), the photo
  contrast of `contrast.spec.js` (`design-system.spec.js` checks every text at 4.5:1 on every
  screen), `piece-cursor.spec.js` (the app shows the pointer on every square, #397), `game.spec.js`
  (`local-game.spec.js` plays the same games), `landscape.spec.js` (the redesign has no layout for a
  phone held sideways yet, #391), the promotion choice left open on Escape (Escape cancels the move,
  #313), the growth of its pieces under a mouse, and the ring of the selected square, which the
  board of the redesign tints. Of the 1,310 tests in the five projects, 1,111 pass, Firefox on macOS
  included, with no `test.fixme`, and 199 are skipped.
- Update of 2026-12-09 (#318): a capture and a win play their particles on one canvas over the
  game screen, so the new `e2e/game-effects.spec.js` reads the pixels of that canvas with
  `getImageData`, since a screenshot would hold the board under it, and polls it every 100 ms,
  since the shards last 1.6 s and the confetti 3 s. It checks that a capture bursts its shards
  within one square around the square taken, then leaves the canvas blank; that a win draws the
  opaque color of each confetti token of the theme, in both themes; that the canvas is hidden
  from screen readers, takes no focus, leaves the square under it to `elementFromPoint` and lets
  « Rejouer » take a click while the confetti fall, then goes blank for the new game; and, with
  `reducedMotion: 'reduce'`, that a script reading the canvas at each frame for 1.2 s from the
  mating capture finds no pixel drawn. With the `pointer-events: none` of the canvas removed, the
  moves of every test fail to land; with the check of the reduced motion removed, the last test
  reads 7,746 pixels. The 25 tests of the spec in the five projects pass, Firefox on macOS
  included, with no `test.fixme` and none skipped.
- Update of 2026-12-09 (#406): the app gets a privacy policy at `/confidentialite`, so the new
  `e2e/privacy.spec.js` checks that it opens at its top from the link under the settings scrolled
  to their bottom, since a link of the app keeps the scroll position of the screen left; that it
  loads directly, its seven sections in order, and leads back to the settings; that it fits the
  screen at 1440, 720, 719, 390 and 320 px, its heading included, in one column no wider than
  600 px and 16 px at least from each side; and that the keyboard rings its two links in both
  themes. Its path in `ROUTE_PATHS` puts it in the checks of every screen of
  `design-system.spec.js` (every text at 4.5:1, at rest and under each link hovered, with a line
  height of the tokens and a font of the site, in both themes, and no preload of the font of the
  pieces) and of `headers.spec.js` (200 on a direct load); `app-shell.spec.js` checks it under the
  header with its title, and `settings.spec.js` rings the new link of the settings last. Without
  the `useScrollToTop` of the screen, the first test reads a scroll of 336 to 476 px. Of the 45
  tests of the spec in the five projects, 41 pass, Firefox on macOS included, with no
  `test.fixme`, and 4 are skipped: the keyboard on the touch phones.
- Update of 2026-12-09 (#403): a piece taken flies from its square to the reserve of the player
  who took it in 600 ms, so the new `e2e/capture-flight.spec.js` pauses each flight as its piece
  enters the layer, with a `MutationObserver`, and seeks it to its start and its end rather than
  racing it: on a slow runner, a read after the click would find it landed. For a capture by each
  side, en passant and a capture that promotes, it checks that the piece leaves over the glyph
  of the piece taken, hidden on its square, and lands over the glyph of the reserve, within 1 px
  and at its height, animating its transform alone with the duration and the easing of
  `CAPTURE_FLIGHT`, while that glyph waits at an opacity of 0 then shows; that the next move plays
  while the piece flies; and, with `reducedMotion: 'reduce'`, that the piece fades out on its
  square and nothing flies. With the piece taken left visible on its square, the four flights
  fail; with the flight sent to the strip of the side that lost the piece, five tests fail. The 30
  tests of the spec in the five projects pass, Firefox on macOS included, with no `test.fixme`
  and none skipped.
- Update of 2026-12-09 (#418): `useScrollToTop` moves from the privacy policy to `AppShell`, so
  that every screen opens at its top after a link (deviation #417), and `app-shell.spec.js`
  checks the case measured there: from the bottom of the home, « Défier l’ordinateur » opens
  `/ordinateur` at its top, and the back button returns to the bottom of the home, which the
  browser restores itself. It also checks that `/confidentialite#cookies`, loaded directly, opens
  on its section « Cookies », which the browser alone misses, since it looks for the fragment
  before the app renders. The first test of `privacy.spec.js` now checks the hook of the shell.
  Without the hook, both new tests fail in Chromium and WebKit: `/ordinateur` opens scrolled by
  104 px, and the section stays out of the screen. Their 10 runs in the five projects pass,
  Firefox on macOS included.
- Update of 2026-12-09 (#391): a phone held sideways, 500 px high at most, lays the game screens
  out on its own, so `layout.spec.js` adds 568x320 and 844x390 to its windows. There, for the
  local game and for the game against the computer with white, it checks the 64 squares in a grid,
  white at the bottom, inside the width; no header; the whole board without scrolling, the page no
  higher than the window; and the strips of the players and the action bar on the right of the
  board, inside the window. On the local game, it checks that the promotion choice opens inside
  the window, with the page still at its top, and plays the queen. `app-shell.spec.js` finds the
  mark of the logo by its new class, `logo-mark`. With the layout of a phone held sideways turned
  off, the 30 new tests fail. The 70 tests of `layout.spec.js` in the five projects pass, Firefox
  on macOS included, with no `test.fixme` and none skipped.
- Update of 2026-12-09 (#395): a dragged piece rises into the top layer of the page, a popover,
  so that the edge of the board never cuts it, and `piece-drag.spec.js` gets a test that holds the
  knight of b1 half a square above the board, over the strip of black. It checks that the piece
  is an open popover, centered under the pointer within 8 px, the rise of a selected piece, once
  the browser handled the last move, which a finger of Chromium sends on a frame; then, let go
  there, that it slides back from that point, within the 1 px that Firefox and WebKit round a
  pointer to, and goes back into the board, no longer a popover, still selected. To hold a piece,
  `holdPieceAtPoint` joins `e2e/helpers/game-screen/`, and `dragPieceToPoint` now lets go of the
  piece it holds. With a `liftPiece` that lifts nothing, the test fails in Chromium and WebKit.
  Its 15 runs in the five projects pass, Firefox on macOS included.
- Update of 2026-12-09 (#397): the board shows a hand only over what plays, so the new
  `e2e/board-cursor.spec.js` takes the place of the `piece-cursor.spec.js` of the former page. It
  reads the cursor that the browser computes for each of the 64 squares, which needs no hover, so
  the touch phones run it too, and checks the whole board at once: the open hand on the pieces of
  the side to move that have a move, at the start and after 1. e4; the pointer on the empty square
  and on the piece that the selected pawn can reach, gone once it is unselected, and kept off them
  when the settings hide the possible moves (deviation #437); the arrow on every square while the
  promotion choice is open, while level 8 of the computer thinks, and after a checkmate or a draw
  by repetition, until « Rejouer »; and the closed hand on every square while a knight is held.
  With the pointer on every square, as before, the 8 tests fail; without the pointer of the
  target squares, the second one fails. The 40 runs in the five projects pass, Firefox on macOS
  included, with no `test.fixme` and none skipped.
- Update of 2026-12-09 (#436): the test of the colors of the confetti failed now and then in
  WebKit on the CI, whose page may handle a click seconds after Playwright sends it, then draws its
  canvas of 2560 px, at a device scale of 2, about 14 times a second: its poll of 4.6 s from the
  click could end before a reading held the five colors. It now waits for the card of the win,
  then a script of the page reads the canvas at each frame, from before the mating capture, until
  every color of the confetti has shown in some frame or the canvas, once drawn, is blank again,
  and the test lists the colors that never showed. With every confetto drawn in brass, it fails in
  Chromium and WebKit, missing three colors. `waitForServiceWorker` joins `e2e/helpers/web/`, for
  a test that leaves a page right after its load.
- Update of 2026-12-09 (#415): the home ends with a footer of its own (deviation #415), and
  `home.spec.js` checks it: its two links by the names that screen readers read, the one to the
  code opening the repository in a new tab with `noopener noreferrer`, the one to the policy
  opening `/confidentialite`; and, at each of its five windows, from 1440 to 320 px wide, each
  link on one line, each line of links centered within 1 px, 88 px above the footer on a wide
  screen and 32 px on a phone, and 56 px under it, at the end of the page. The keyboard test
  counts the links of the footer among the stops of the home, after those of its main landmark,
  and presses the key 32 times at most. `privacy.spec.js` opens the policy at its top from the
  footer of the home, as from the settings. With the line of links laid out as plain text, the
  check fails at 320 px in Chromium and WebKit, where the link to the code breaks in two; with
  space-10 under the footer, it fails at the five windows. The 35 runs of the new tests in the
  five projects pass, Firefox on macOS included, with no `test.fixme`; the keyboard test stays
  skipped on the touch phones, as before.
- Update of 2026-12-09 (#439): the accounts get their screens, so the new `e2e/sign-in.spec.js`
  follows a player through them on the build. The CI gives the Worker of the tests no secret, so its
  API answers 503 there: `e2e/helpers/account/` answers `/api/**` in place of it, as Better Auth and
  `GET /api/me` answer a success, and blocks the service worker, which would hide the requests
  from `page.route`. It answers successes only, since the fixtures fail on the console error that
  a browser logs for a 4xx or a 5xx: the component tests cover the errors. The spec checks the
  sign-up and the banner of an address to confirm, with « Renvoyer »; the sign-in, the account
  menu and the sign-out; the forgotten password; the new password from the link of the e-mail;
  the link of the confirmation e-mail; a signed-in player sent home; the layout at 1440, 720, 719,
  390 and 320 px; the order of the focus and its brass rings, in both themes; and the contrast of
  the sign-up errors, of the dialog and of the banner and the open menu, in both themes. The header
  gains « Se connecter » after the link to the code, so `app-shell.spec.js`, `privacy.spec.js` and
  `settings.spec.js` start their focus order from it, and the narrowest phone checks its right
  edge and the mark of the logo alone; the home of a visitor shows « Créer un compte », « Créer un
  compte gratuit » and « Suivez votre progression » again, which `home.spec.js` now expects, its
  keyboard test counting them before the links of the footer, and its footer test measuring from
  the last section in the flow of the page, past the fixed live region of the toasts. A player
  signed in opens the settings from the account menu, and finds no link to them in the header
  (deviation #454). The links of the e-mails get a test of their own, with the service worker in
  control of the page (deviation #459): the link of the confirmation and that of a new password,
  under `/api/auth/`, must reach the Worker, never the page of the app. Without the
  `navigateFallbackDenylist` of the service worker, both fail in the five projects, the worker
  answering them with its page. The Worker of the tests answers them with 503, in JSON: the
  fixtures leave out such an answer of the API opened as a page, which carries no Content Security
  Policy of a page and whose status Chromium and WebKit log as a console error. At 390 px, the
  width of the "Mobile connexion" artboard, the header of a visitor fills its row with the fonts of
  the site, but overflowed it by 2 px with the fallback font, so the tests that read the width of
  the page before the fonts arrived failed in four projects; the word of the logo is now cut
  instead, and `sign-in.spec.js` holds the fonts back to measure the header in the fallback font,
  then once they arrive. Without that cut, it fails in the five projects. The app of the accounts
  is heavier, so the browser may now render the privacy policy after its load event; Safari, with
  no scroll anchoring, then left the window where the section of `#cookies` was before the fonts
  set the text above it shorter, and `app-shell.spec.js` failed in three runs of four on the
  emulated iPhone. `useScrollToTop` now brings the section back once the fonts have loaded, and a
  new test of `app-shell.spec.js` holds the fonts back until the policy shows on its section, then
  checks that it stays there once they arrive. WebKit sometimes keeps the section in view by itself,
  when the app renders before the load ends, so without the fix that test fails in a part of the
  runs only: the tests of the hook cover the rest.
  Of the 165 runs of `sign-in.spec.js` in the five projects, 157 pass, Firefox included, with no
  `test.fixme`, and the 8 of the keyboard stay skipped on the touch phones, as in the other specs;
  the whole suite passes, 1561 runs, 219 skipped.
- Update of 2026-12-16 (#479): three WebKit tests still failed now and then on the CI after #436
  (deviation #478). The test of the colors of the confetti missed all five: a measure on the Linux
  WebKit of the CI caught it once in 300 runs, the page rendering no frame for the 3.1 s after the
  mate, longer than the rain, so that no frame ever drew a confetto and no poll could see one. It
  now installs the clock of Playwright, pauses it before the mating capture, and plays the rain in
  steps of 200 ms with `page.clock.runFor`, reading the canvas after each until every color has
  shown or the 3 s are over; with every particle drawn in brass, it fails in Chromium and WebKit,
  missing four colors. The test of a capture under reduced motion observed the layer of the flights
  before React rendered it, after the load event: `openKeptGame` now waits for the 64 squares of
  the board, and `holdFlights` for its layer; with the scheduler of React held back 500 ms after
  the load, the former helpers throw the error of the CI in WebKit, the new ones pass. The offline
  game against the computer pushed the g pawn only once a black queen or bishop could reach h4,
  which the engine had no reason to allow, so some games went on for twenty moves into the
  fallback of `letComputerMate`, where a promotion covered the board with the choice of its piece
  until the timeout of the test, and a press on a piece left selected let it go. The player now
  pushes f3 and g4 first, so that the engine mates as soon as a queen or a bishop reaches h4, in 9
  to 46 s over 20 runs; the fallback selects a piece only when it is not selected, and promotes.
  On the CI, with a CPU loop keeping the runner busy, each of the three tests passes 20 runs in a
  row in WebKit and in mobile WebKit, 160 runs in all, the colors of the confetti 50 more in
  WebKit. No retry is configured, and no test is skipped.
- Update of 2026-12-16 (#482): the test of castling and en passant failed once in Firefox on the
  CI, on « A ServiceWorker intercepted the request and encountered an unexpected error » for the
  font of the pieces (deviation #481). `openKeptGame` opened the local game, wrote the saved game,
  then reloaded the page at once. The page still loads files after its load event: React renders
  the screen then and preloads the font of the pieces, and Firefox fetches the icons of the page.
  Once the service worker controls the page, by the second game of the test, the reload could cut
  one of them while the worker was still serving it from its cache. Firefox logs such a cut as an
  error of the page that leaves, which the fixtures refuse; Chromium logs nothing. On the CI, the
  former helper failed 15 runs of the test in 2000 in Firefox, half of them on a runner kept busy
  by CPU loops, each on that error: for the font of the pieces 9 times, `favicon.svg` 6 times and
  `apple-touch-icon.png` twice. In a throwaway test, a page that reloads while the worker serves it
  the engine, 1.8 MB, logs that error in Firefox 20 times in 20, with the same text and the same
  line of `sw.js`, and the next page loads the font of the pieces: a player meets nothing of it.
  `openKeptGame` now writes the game with an init script, before the app reads it, and opens the
  page once. The test then passes 1200 runs in Firefox on the CI, in four jobs of 300 in a row, two
  of them on a busy runner. No console error joins those that the fixtures accept, and no retry is
  configured.

## Alternatives considered

- **Vitest browser mode**: it would reuse the Vitest config, but it runs each test file in a page
  of the Vitest server, not the built site, and it still needs Playwright or WebdriverIO as its
  provider.
- **Cypress**: its WebKit support is still behind an experimental flag.
- **Chromium only**: Safari, and every browser of an iPhone or an iPad, runs WebKit, and the layout
  relies on viewport units (`svh`, `dvh`) whose support differs between engines.
- **Screenshot comparisons**: they catch any change, wanted or not, and their images depend on the
  fonts of the machine; the geometry checks hold on any machine and name the broken rule.

## Consequences

Measured on 2026-10-27 on the same machine with Node.js 24.22.0 and pnpm 12.14.0, before on
`1f4c9d3` and after on the final state of this pull request.

| Figure                                    | Before    | After                                |
| ----------------------------------------- | --------- | ------------------------------------ |
| `pnpm install --frozen-lockfile` (median) | 0.3 s     | 0.4 s                                |
| Browser tests (Chromium and WebKit)       | none      | 30, 4 of them `test.fixme`           |
| `pnpm test:e2e` run time (median, built)  | no script | 6.0 s                                |
| Direct dev dependencies                   | 14        | 15                                   |
| `pnpm audit` advisories                   | 0         | 0                                    |
| Duration of the CI `check` job (median)   | 32 s      | see the pull request that closes #78 |

- Removing the width term of `--square`, the fix of adefd42 that keeps the board inside a phone,
  makes the sideways scroll and grid tests fail at 390x800 in both browsers: the page grows to
  591px.
- One dev dependency is added, `@playwright/test`, with `playwright` and `playwright-core` under
  it. The browsers are not packages: `pnpm exec playwright install chromium webkit` downloads them
  once per Playwright version.
- The CI installs the system libraries of the browsers from apt on every run, since the cache holds
  only the browsers. Update of 2026-10-27 (#110): a slow apt mirror stalled or timed out the
  `check` job, so the suite moved to the official Playwright image, which needs no apt step, and a
  bump of the package moves the image with it.
- The page is not compared pixel by pixel, so a change of colors or fonts goes unseen.
