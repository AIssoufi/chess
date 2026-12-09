import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';
import { expectReadableTexts, readPageTexts } from './helpers/web/utils.js';

/** The blue that WebKit gives the text of a button on iOS, under the rules of the page. */
const IOS_BUTTON_COLOR = 'rgb(0, 122, 255)';

/**
 * The rule of WebKit on iOS, with the lowest specificity, so that any rule of the page wins over
 * it: a button that no rule gives a color shows that blue in every project, as on an iPhone (#193).
 */
const IOS_BUTTON_STYLE = `:where(button) { color: ${IOS_BUTTON_COLOR}; }`;

/** The scholar's mate: white mates on its fourth move, and the card of the result shows. */
const SCHOLARS_MATE = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'e7', to: 'e5' },
  { from: 'f1', to: 'c4' },
  { from: 'b8', to: 'c6' },
  { from: 'd1', to: 'h5' },
  { from: 'g8', to: 'f6' },
  { from: 'h5', to: 'f7' },
]);

/**
 * Adds a style sheet to the document, after those of the page, as the style sheet of the browser
 * stands under them: an init script, so that it applies before the first paint.
 *
 * @param {string} style The rules of the style sheet.
 */
function adoptStyle(style) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

/**
 * Checks that no text of the page shows the blue of a button of iOS, and that every text keeps a
 * contrast of 4.5:1 with what lies behind it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.state What the page shows, for the message of a failure.
 */
async function expectNoButtonBlue({ page, state }) {
  const texts = await readPageTexts({ page });
  const blueTexts = texts.filter(({ color }) => color === IOS_BUTTON_COLOR);

  expect(texts.length, state).toBeGreaterThan(0);
  expect(
    blueTexts.map(({ text }) => text),
    state
  ).toEqual([]);
  expectReadableTexts({ texts, state });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(adoptStyle, IOS_BUTTON_STYLE);
});

test('gives no button of the home and of the settings the blue of iOS', async ({ page }) => {
  for (const path of [ROUTE_PATHS.home, ROUTE_PATHS.settings, ROUTE_PATHS.computerSettings]) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();

    await expectNoButtonBlue({ page, state: path });
  }
});

test('gives no button of a game the blue of iOS, from the board to its result', async ({
  page,
}) => {
  await page.goto(ROUTE_PATHS.localGame);
  await press(getBoardSquare({ page, square: 'e2' }));
  await expect(page.locator('.board__hint')).toHaveCount(2);
  await expectNoButtonBlue({ page, state: 'a piece selected' });

  await press(getBoardSquare({ page, square: 'e2' }));
  await playBoardMoves({ page, moves: SCHOLARS_MATE });
  await expect(page.getByRole('region', { name: 'Les blancs gagnent' })).toBeVisible();
  await expectNoButtonBlue({ page, state: 'the result of the game' });
});

test('gives no piece of the promotion choice the blue of iOS', async ({ page, browserName }) => {
  test.skip(
    browserName === 'firefox',
    'Firefox crashes the page that reads the styles of the choice under an adopted style sheet'
  );
  await page.goto(ROUTE_PATHS.home);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [SAVED_GAME_KEY, serializeSavedGame({ moves: [...BEFORE_PROMOTION] })]
  );
  await page.goto(ROUTE_PATHS.localGame);
  await playBoardMoves({ page, moves: [{ from: 'b7', to: 'a8' }] });
  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await expect(choice).toBeVisible();

  // Only an element that holds a text paints its color: the glyph, not the button around it.
  const colors = await choice
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons.flatMap((button) =>
        [button, ...button.querySelectorAll('*')]
          .filter((node) =>
            [...node.childNodes].some(
              (child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim() !== ''
            )
          )
          .map((node) => getComputedStyle(node).color)
      )
    );
  expect(colors.length).toBeGreaterThan(0);
  expect(colors.filter((color) => color === IOS_BUTTON_COLOR)).toEqual([]);
});
