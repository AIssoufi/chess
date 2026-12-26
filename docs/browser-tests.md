# Browser tests

`pnpm test:e2e` runs the `*.spec.js` files of `e2e/` with Playwright. It builds the Worker and the
app, serves them in workerd with `vite preview` on a free port, and sends the headers of
`apps/web/public/_headers`, as in production.

## Run them

Locally, run only the specs you add or change, on desktop Chromium. The CI runs all of them on the
five projects (see [Continuous integration](ci.md)).

```bash
pnpm exec playwright install chromium    # once, and after an upgrade of @playwright/test
pnpm test:e2e e2e/local-game.spec.js --project=chromium
```

To reproduce a failure that the CI shows on another project, install that browser alone and run the
failing spec on it: `pnpm test:e2e e2e/layout.spec.js --project=firefox`.

Outside the CI, Playwright runs one test at a time (`workers` of `playwright.config.js`). In the CI,
it keeps its default, one worker per two cores. A failure writes its error context to
`test-results/`, which Git ignores.

## The projects

| Project           | Screen                               |
| ----------------- | ------------------------------------ |
| `chromium`        | Desktop                              |
| `firefox`         | Desktop                              |
| `webkit`          | Desktop                              |
| `mobile-webkit`   | iPhone SE, 320x568, touch, in WebKit |
| `mobile-chromium` | Pixel 7, 412x839, touch, in Chromium |

On the two phones, the helpers tap instead of clicking, and the tests of the mouse hover and of the
keyboard are skipped: a touch screen has no mouse nor Tab key. Two specs run on some projects only:

- `scrollbars.spec.js`: desktop Chromium, launched with classic scrollbars, which take room from the
  page where those of a phone take none;
- `forced-colors.spec.js`: Chromium and Firefox, since WebKit matches the media query under
  emulation but paints the normal colors.

## What every test checks

The fixtures of `e2e/helpers/fixtures.js` fail a test when a page comes without its Content Security
Policy, and on any console error, a blocked script or style included. Only the answers that ADR 0007
lists under « What fails a test » are let through.

## What each spec checks

| Spec                             | What it checks                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `headers`                        | Status and headers of every route, unknown path and public file, offline copies included  |
| `design-system`                  | Theme of a first visit, contrast, line height and font of every text, in both themes      |
| `app-shell`                      | Header, titles, theme control, focus order, scroll position between screens               |
| `home`                           | Links and layout of the home; outline of the small white pieces                           |
| `not-found`                      | Not-found screen                                                                          |
| `sign-in`                        | Sign-up, sign-in, errors, no move on a new try, account menu, e-mail links; header height |
| `settings`                       | Each setting applies at once, survives a reload, follows the account, offline included    |
| `history`                        | History of the games: pages, list of a phone, skeleton, empty, visitor, game sent once    |
| `privacy`                        | Privacy policy: its links, its sections, its column                                       |
| `local-game`                     | Whole games by mouse, touch, keyboard: special moves, draw, resign, reload; outlines      |
| `computer-game`                  | Games against the real engine, levels 1 and 8; moves taken back; kings of the settings    |
| `saved-game`                     | A game kept by the former page goes on; a bad one shows the starting position             |
| `saved-computer-game`            | The game against the computer found again: reload, new tab, home; a bad one, the settings |
| `move-review`, `move-list`       | Past positions, read-only; layout and focus of the list                                   |
| `move-markers`                   | Marks of the targets, of the last move and of the selection                               |
| `piece-drag`, `board-cursor`     | Drag of a piece, by mouse and finger; cursor of each square                               |
| `promotion`                      | Choice of the piece: inside the window, size of the pieces, focus kept and given back     |
| `game-effects`, `capture-flight` | Particles, confetti and the flight of a piece taken; none under reduced motion            |
| `game-result`                    | End of game card, clear of the board                                                      |
| `layout`                         | Whole board without scrolling, from 320x568 to 1280x800, and sideways                     |
| `scrollbars`                     | No sideways scroll with classic scrollbars                                                |
| `forced-colors`                  | The board under forced colors                                                             |
| `ios-button-color`               | No text takes the blue that WebKit gives buttons on iOS                                   |
| `offline`                        | Reload, whole games, a game found again and the « Hors ligne » state without a network    |
| `install`                        | Manifest, icons and `theme-color`                                                         |

Texts keep a contrast of 4.5:1 (WCAG AA) in both themes, those of disabled controls and of hidden
decorations aside, and each control its `brass-ink` focus ring.

A change of what a spec checks updates its line above, in place.
[ADR 0007](decisions/0007-test-in-a-browser-with-playwright.md) gives the limits of each engine and
the traps of a test that fails now and then: read it before you write a spec or fix a flaky one.

Choices that explain a surprising spec:

- `piece-drag` sends the touches of the Chromium phone through the browser, as a real finger does.
- `install` reads the manifest as Chromium parsed it (`Page.getAppManifest`), since
  `Page.getInstallabilityErrors` no longer reports the installability criteria.
- `sign-in`, `settings` and `history` answer the API in place of the Worker: see [Accounts](accounts.md#in-the-browser-tests).

## Refresh the images

`capture-images.spec.js` rewrites two tracked images from the production build, a local game after
three moves with a knight selected: the social preview `apps/web/public/og-image.jpg` (1200x630) and
the README screenshot `docs/screenshot.webp` (1280x800). The suite skips it.

Run it after a visible change of the game screen, in Chromium only:

```bash
CAPTURE_IMAGES=1 pnpm test:e2e e2e/capture-images.spec.js --project=chromium
```

If the scene changes, update its two alt texts: `og:image:alt` in `apps/web/index.html`, and that of
the screenshot in the README.

## A test that fails on an open issue

Mark it `test.fixme`, with the issue number in its title: it shows as skipped until the issue is
fixed. None is marked today.
