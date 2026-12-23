# Browser tests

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
[ADR 0007](decisions/0007-test-in-a-browser-with-playwright.md) lists what they check.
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
runs each project in a job of its own (see [CI and deployment](ci.md)). Locally, run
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
