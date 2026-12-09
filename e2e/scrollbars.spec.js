import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { expect, test } from './helpers/fixtures.js';

/** Chromium draws a classic scrollbar, which takes room from the page, with these options. */
const CLASSIC_SCROLLBARS_LAUNCH_OPTIONS = Object.freeze({
  args: ['--disable-features=OverlayScrollbar'],
  ignoreDefaultArgs: ['--hide-scrollbars'],
});

/** The windows where the page of the game scrolls, so that the scrollbar takes room from it. */
const SCROLLING_VIEWPORTS = Object.freeze([
  { width: 320, height: 568 },
  { width: 390, height: 800 },
  { width: 600, height: 800 },
]);

test.use({ launchOptions: CLASSIC_SCROLLBARS_LAUNCH_OPTIONS });

test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'only Chromium can be given classic scrollbars from the command line'
);
test.skip(
  ({ isMobile }) => isMobile,
  'a phone draws overlay scrollbars, which take no room from the page'
);

for (const viewport of SCROLLING_VIEWPORTS) {
  const { width, height } = viewport;

  test.describe(`at ${width}x${height} with a classic scrollbar`, () => {
    test.use({ viewport });

    test('keeps the board inside the page, without scrolling sideways', async ({ page }) => {
      await page.goto(ROUTE_PATHS.localGame);
      const board = page.locator('.board');
      await expect(board).toBeVisible();

      const { scrollWidth, clientWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        innerWidth: window.innerWidth,
      }));
      const { x, width: boardWidth } = await board.boundingBox();

      expect(clientWidth, 'the scrollbar takes room from the page').toBeLessThan(innerWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + boardWidth).toBeLessThanOrEqual(clientWidth);
    });
  });
}
