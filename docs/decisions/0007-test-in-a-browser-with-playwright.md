# 0007. Test the layout and a game in a browser with Playwright

- Date: 2026-10-27
- Status: Accepted. Rewritten by subject on 2026-12-23 (#489): the dated updates it held until then
  are in `git show 95a5168:docs/decisions/0007-test-in-a-browser-with-playwright.md`.

This page says why the browser tests are what they are; [Browser tests](../browser-tests.md) says how
to run them and what each spec checks. A change of the way of testing, or of a limit of an engine,
rewrites its line here, in place, with the number of the issue and no dated entry; a change of what
a spec checks does not touch this page.

## Context

Vitest runs the model in Node.js and the page in happy-dom, which builds a DOM but lays nothing
out: no test could see a board wider than a phone, squares out of their grid, or a dialog that a
player cannot reach. The layout issues (#33, #48, #49) were found by hand, one screen size at a
time, and nothing kept a fixed one from coming back.

## Decision

`@playwright/test` runs the `*.spec.js` files of `e2e/` on the production build, in a real browser
that computes the layout, and the CI runs them on every push.

### The server and the projects

- One web server serves every spec: the build of the Worker, in workerd with `vite preview`, so the
  pages get the headers of `_headers` as in production (#281, #389). `playwright.config.js` picks a
  free port once and shares it with the workers through `E2E_PORT`.
- Five projects: Chromium, Firefox and WebKit on a desktop, and two touch phones, `mobile-webkit`,
  the narrowest supported phone (#131), and `mobile-chromium` (#212). The phones play with taps and
  skip the tests of the mouse hover and of the keyboard, which a touch screen does not have.
- The CI runs them in the official Playwright image of the exact version of the lockfile, which
  ships the browsers and their libraries: apt, the other way to install these, stalled the runs
  (#110). A bump of the package moves the image with it.
- Each project has an `e2e` job of its own, since one job took 16.5 min for the five (#212). The
  `check` job fails when that matrix and `playwright.config.js` name different projects.
- The `e2e` jobs set `HOME=/root`, without which Firefox refuses to start as root in the container.

### What fails a test

- Any page error or console error, a violation of the Content Security Policy included, and any
  page of the site that comes without the policy of `_headers` (#281). The fixtures leave out three
  answers only: the page that answers 404 on purpose (#389), an answer of the API opened as a page,
  as from the link of an e-mail (#439), and a refusal of the API that the test announces with the
  option `refusedApiPaths` (#533).
- No retry is configured: a test that fails now and then is fixed, or its trap is written below
  (#479, #482).
- An expectation that fails because of an open issue is a `test.fixme`, with the issue number in its
  title. The pull request that fixes the issue turns it into a plain test.

### What the measures leave out

- Every text keeps the 4.5:1 of WCAG AA, but those that WCAG 1.4.3 exempts: a disabled control, a
  picture (`role="img"`) and a decoration (`aria-hidden`) (#295, #278). The coordinates of the
  board are hidden from screen readers but checked all the same, since players name the squares by
  them: `CONTRAST_CHECKED_SELECTOR` (#310).
- The focus ring, in `--brass-ink`, keeps the 3:1 of WCAG 1.4.11 on what is behind it (#299).
- No text has the `normal` line height of its font, which differs between systems (#266), and every
  font comes from `/assets/`. The fonts are read once the screen is rendered: the load event can
  come before React renders it, while no font is asked for yet (#280).
- A device that states no color scheme is left to the unit tests: browsers then match the light one
  (#280).

## Limits of the engines

| Engine           | Limit, and what the tests do                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Desktop Chromium | The only one that takes classic scrollbars, from the command line: `scrollbars.spec.js` runs there alone (#48)                                                                                         |
| Chromium         | The only one that tells which font drew a text, through DevTools (#326), and how it reads the manifest: `Page.getAppManifest`, since `Page.getInstallabilityErrors` reports nothing any more (#375)    |
| Chromium phone   | Drags with a finger, through `Input.dispatchTouchEvent`. The finger holds still 150 ms before it lifts: lifted while it moves, it flings, and Chromium on Linux takes the next tap for its stop (#317) |
| Firefox          | Rounds positions otherwise, 531.00002 for an edge at 531: `GRID_TOLERANCE_PX` (#212)                                                                                                                   |
| Firefox          | Fires no `online` event when Playwright gives the network back: the test presses « Réessayer » (#363)                                                                                                  |
| Firefox          | Crashes when a test reads the styles of the promotion choice under an adopted style sheet: `ios-button-color.spec.js` skips it there (#193, #389)                                                      |
| WebKit           | Matches `forced-colors` under emulation, but paints the normal colors: `forced-colors.spec.js` skips it. The contrast themes of Windows stay out of reach (#174, #212)                                 |
| WebKit           | Skips links and buttons on Tab alone, as Safari does: the tests press Option+Tab, `Alt+Tab` (#149)                                                                                                     |
| WebKit           | Sends no touch but a tap: the iPhone drags with the mouse (#317)                                                                                                                                       |
| WebKit           | Keeps the colors of desktop buttons on an emulated iPhone: `ios-button-color.spec.js` gives every button the blue of iOS, `rgb(0, 122, 255)`, in a rule that any rule of the app overrides (#193)      |
| WebKit on Linux  | Lays text out taller than on macOS: `.claude/rules/browser-tests.md` says how to measure a threshold in pixels there                                                                                   |

## Traps of a test that fails now and then

- **A page left right after its load.** React still renders and loads files after the load event. A
  reload then cuts a file that the service worker was serving, which Firefox logs as an error of the
  page (#482). `openKeptGame` writes the saved game with an init script, opens the page once, and
  waits for the 64 squares (#479); `waitForServiceWorker` is for a test that must leave (#436), and
  `waitForEngine` for one that leaves the game against the computer (#538).
- **A request that the service worker answers.** Playwright cannot route it (#363). A spec that
  answers the API itself, with `e2e/helpers/account/`, blocks the service worker. It answers
  successes only, since a browser logs a console error for a 4xx or a 5xx: the component tests cover
  the errors (#439), but what only a layout shows, such as a button that moves (#533). The CI gives
  the Worker no secret, so its own API answers 503.
- **An animation raced by the test.** A slow runner reads it once it is over, and WebKit may render
  no frame for three seconds. The confetti are played by steps on the paused clock of Playwright,
  `page.clock` (#479); the flight of a piece is paused as it starts and sought to its start and its
  end (#403); the keyframes are recorded by wrapping `Element.prototype.animate` (#317).
- **A canvas over the board.** A screenshot would hold the board too: the test reads the pixels of
  the canvas itself, with `getImageData` (#318).
- **A game against the real engine.** It may last long and end anywhere. `letComputerMate` plays f3
  and g4 first, so that the engine mates as soon as a queen or a bishop reaches h4 (#479).
- **A layout read before the fonts arrive.** The test holds the fonts back to measure the fallback
  layout, then lets them come to measure the final one (#439).
- **A cursor.** The browser computes it without a hover, so the touch phones check it too (#397).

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

- One dev dependency is added, `@playwright/test`, with `playwright` and `playwright-core` under
  it. The browsers are not packages: `pnpm exec playwright install <browser>` downloads one, once
  per Playwright version.
- The page is not compared pixel by pixel, so a change of colors or fonts that keeps the contrast
  and the font files goes unseen.
- `capture-images.spec.js` checks nothing: it rewrites the social preview and the README screenshot
  from the build, in Chromium, and only with `CAPTURE_IMAGES=1`, since these files are tracked
  (#175).
