import { THEMES } from '../../apps/web/src/design-system/theme/constants.js';
import { SAVED_GAME_KEY } from '../../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../../apps/web/src/game/saved-game/utils.js';
import {
  BEFORE_CASTLING,
  BEFORE_EN_PASSANT,
  BEFORE_PROMOTION,
  REPETITION,
  STALEMATE,
} from '../../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../../apps/web/src/routes/constants.js';
import { press } from '../helpers/board/utils.js';
import { AA_TEXT_CONTRAST_RATIO } from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { WEB_BASE_URL } from '../helpers/web/constants.js';

/** The scholar's mate, white mates on its fourth move: each move as its two squares. */
const SCHOLARS_MATE = Object.freeze([
  ['e2', 'e4'],
  ['e7', 'e5'],
  ['f1', 'c4'],
  ['b8', 'c6'],
  ['d1', 'h5'],
  ['g8', 'f6'],
  ['h5', 'f7'],
]);

/** The narrowest width where the panel stands beside the board, as GameScreen.css sets it. */
const WIDE_LAYOUT_MIN_WIDTH_PX = 720;

/** The hint of the promotion choice with a mouse or a trackpad, and on a touch screen alone. */
const PROMOTION_HINTS = Object.freeze({
  pointer: 'Échap annule le coup · Dame présélectionnée',
  touch: 'Touchez à côté pour annuler · Dame présélectionnée',
});

/** How far below the top edge of the scrim of the promotion choice the test presses it. */
const SCRIM_EDGE_OFFSET_PX = 8;

/** How far apart the width and the height of a square may be, for the rounding of the layout. */
const SQUARE_SIDE_TOLERANCE_PX = 1;

// The preview of apps/web sends no header, so the pages get the policy of _headers from the test.
test.use({ baseURL: WEB_BASE_URL, addPagePolicy: true });

/**
 * Finds a square of the board.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square, from `a1` to `h8`.
 * @returns {import('@playwright/test').Locator} The button of the square.
 */
function getSquare({ page, square }) {
  return page.locator(`[data-square="${square}"]`);
}

/**
 * Plays moves by pressing the square of each piece, then its destination, as a player would.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly (readonly [string, string])[]} params.moves The moves, each as its two squares.
 */
async function playMoves({ page, moves }) {
  for (const [from, to] of moves) {
    await press(getSquare({ page, square: from }));
    await press(getSquare({ page, square: to }));
  }
}

/**
 * Opens the local game after the moves of an earlier visit, which `localStorage` keeps as the
 * current page keeps them.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {readonly string[]} params.moves The moves in UCI.
 */
async function openKeptGame({ page, moves }) {
  await page.goto(ROUTE_PATHS.localGame);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [SAVED_GAME_KEY, serializeSavedGame([...moves])]
  );
  await page.reload();
}

test('plays a whole game by pressing the squares, then a new one', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Partie locale');
  // Not before the app has a service worker (deviation #312).
  await expect(page.getByText('Hors ligne possible')).toHaveCount(0);

  await press(getSquare({ page, square: 'e2' }));
  await expect(getSquare({ page, square: 'e2' })).toHaveAccessibleName(
    'e2, pion blanc, sélectionnée'
  );
  await expect(getSquare({ page, square: 'e4' })).toHaveAccessibleName('e4, vide, coup possible');
  await press(getSquare({ page, square: 'e2' }));
  await expect(getSquare({ page, square: 'e2' })).toHaveAccessibleName('e2, pion blanc');

  await playMoves({ page, moves: SCHOLARS_MATE.slice(0, -1) });
  await expect(page.getByRole('list', { name: 'Coups' })).toHaveText('1.e4e52.Fc4Cc63.Dh5Cf6');

  await playMoves({ page, moves: SCHOLARS_MATE.slice(-1) });

  // The end of game card takes the place of the panel and its move list.
  await expect(page.getByRole('list', { name: 'Coups' })).toBeHidden();
  const card = page.getByRole('region', { name: 'Les blancs gagnent' });
  await expect(card).toContainText('Partie locale · Sans limite');
  await expect(card).toContainText('Échec et mat en 4 coups.');
  await expect(page.getByRole('status')).toContainText('Échec et mat, les blancs gagnent.');

  await press(card.getByRole('button', { name: 'Rejouer' }));

  await expect(page.getByText('Aucun coup joué')).toBeVisible();
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
  await expect(getSquare({ page, square: 'f7' })).toHaveAccessibleName('f7, pion noir');
});

test('castles and takes en passant', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_CASTLING });
  await playMoves({ page, moves: [['e1', 'g1']] });

  await expect(getSquare({ page, square: 'g1' })).toHaveAccessibleName('g1, roi blanc');
  await expect(getSquare({ page, square: 'f1' })).toHaveAccessibleName('f1, tour blanche');
  await expect(page.getByRole('list', { name: 'Coups' })).toContainText('8.O-O');

  await openKeptGame({ page, moves: BEFORE_EN_PASSANT });
  await playMoves({ page, moves: [['e5', 'd6']] });

  await expect(getSquare({ page, square: 'd6' })).toHaveAccessibleName('d6, pion blanc');
  await expect(getSquare({ page, square: 'd5' })).toHaveAccessibleName('d5, vide');
});

test('asks for the new piece of a pawn on its last rank', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_PROMOTION });
  await playMoves({ page, moves: [['b7', 'a8']] });

  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await expect(choice.getByRole('button', { name: 'Dame' })).toBeFocused();
  // Each way of playing reads how to cancel with it (deviation #313).
  const { hasTouch } = test.info().project.use;
  const shownHint = hasTouch ? PROMOTION_HINTS.touch : PROMOTION_HINTS.pointer;
  const hiddenHint = hasTouch ? PROMOTION_HINTS.pointer : PROMOTION_HINTS.touch;
  await expect(choice.getByText(shownHint)).toBeVisible();
  await expect(choice.getByText(hiddenHint)).toBeHidden();
  await press(choice.getByRole('button', { name: 'Cavalier' }));

  await expect(choice).toBeHidden();
  await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, cavalier blanc');
  await expect(page.getByRole('list', { name: 'Coups' })).toContainText('5.bxa8=C');
});

test('cancels a promotion with a press beside the choice', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_PROMOTION });
  await playMoves({ page, moves: [['b7', 'b8']] });

  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await expect(choice).toBeVisible();
  // The middle of the top edge of the scrim, away from the choice and from the rounded corners of
  // the board, which clip the scrim.
  const scrim = page.locator('.promotion-chooser');
  const { width } = await scrim.boundingBox();
  const position = { x: width / 2, y: SCRIM_EDGE_OFFSET_PX };
  const { hasTouch } = test.info().project.use;
  await (hasTouch ? scrim.tap({ position }) : scrim.click({ position }));

  await expect(choice).toBeHidden();
  await expect(getSquare({ page, square: 'b7' })).toHaveAccessibleName('b7, pion blanc');
});

test('keeps the game in progress over a reload', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await playMoves({ page, moves: SCHOLARS_MATE.slice(0, 2) });
  await expect(page.getByRole('list', { name: 'Coups' })).toHaveText('1.e4e5');

  await page.reload();

  await expect(page.getByRole('list', { name: 'Coups' })).toHaveText('1.e4e5');
  await expect(getSquare({ page, square: 'e5' })).toHaveAccessibleName('e5, pion noir');
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
});

test('ends a stalemate and a draw with their own card, then reviews the board', async ({
  page,
}) => {
  await openKeptGame({ page, moves: STALEMATE });

  const stalemate = page.getByRole('region', { name: 'Pat' });
  await expect(stalemate).toContainText(
    'Les noirs n’ont plus de coup légal et ne sont pas en échec.'
  );
  await expect(page.locator('.board__piece--lit')).toHaveCount(2);

  await openKeptGame({ page, moves: REPETITION });

  const draw = page.getByRole('region', { name: 'Nulle' });
  await expect(draw).toContainText('Position répétée trois fois.');
  await press(draw.getByRole('button', { name: 'Revoir' }));

  await expect(draw).toBeHidden();
  await expect(page.getByRole('list', { name: 'Coups' })).toHaveText(
    '1.Cf3Cf62.Cg1Cg83.Cf3Cf64.Cg1Cg8'
  );
});

test('turns the board around, and to the side to play when asked to', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  const firstSquare = page.getByRole('gridcell').first();
  await expect(firstSquare).toHaveAttribute('data-square', 'a8');

  await press(page.getByRole('button', { name: 'Retourner le plateau', exact: true }));
  await expect(firstSquare).toHaveAttribute('data-square', 'h1');
  await press(page.getByRole('button', { name: 'Retourner le plateau', exact: true }));

  const option = page.getByRole('switch', { name: 'Retourner le plateau à chaque tour' });
  await press(option);
  await expect(option).toHaveAttribute('aria-checked', 'true');
  await playMoves({ page, moves: SCHOLARS_MATE.slice(0, 1) });

  await expect(firstSquare).toHaveAttribute('data-square', 'h1');
});

test('fits the board in the width of the screen, with square squares', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await expect(getSquare({ page, square: 'e2' })).toBeVisible();

  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  const square = await getSquare({ page, square: 'a1' }).boundingBox();
  expect(Math.abs(square.width - square.height)).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);

  const board = await page.getByRole('region', { name: 'Plateau' }).boundingBox();
  const panel = await page.getByRole('complementary').boundingBox();
  const isWide = innerWidth >= WIDE_LAYOUT_MIN_WIDTH_PX;
  if (isWide) expect(panel.x).toBeGreaterThanOrEqual(board.x + board.width);
  else expect(panel.y).toBeGreaterThanOrEqual(board.y + board.height);
});

/**
 * Reads the coordinates of the board: the text of each, its color and the background colors of the
 * boxes around it, from `<html>` inward.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ text: string, color: string, layers: string[] }[]>} The coordinates.
 */
function readCoordinates(page) {
  return page.locator('.board__coordinate').evaluateAll((nodes) =>
    nodes.map((node) => {
      const layers = [];
      for (let box = node; box !== null; box = box.parentElement) {
        layers.unshift(getComputedStyle(box).backgroundColor);
      }
      return { text: node.textContent, color: getComputedStyle(node).color, layers };
    })
  );
}

/**
 * Checks that each coordinate of the board keeps the 4.5:1 of WCAG AA on its square.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.state What the board shows, for the message of a failure.
 */
async function expectReadableCoordinates({ page, state }) {
  const coordinates = await readCoordinates(page);
  expect(coordinates).toHaveLength(16);
  for (const { text, color, layers } of coordinates) {
    expect(getWorstContrast({ text: color, layers }), `${text} (${state})`).toBeGreaterThanOrEqual(
      AA_TEXT_CONTRAST_RATIO
    );
  }
}

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test('keeps each coordinate at 4.5:1 on the squares of the last move and the selection', async ({
      page,
    }) => {
      await page.goto(ROUTE_PATHS.localGame);
      await expectReadableCoordinates({ page, state: 'at the start' });

      // a2 and a4 are light squares, a1 and a3 dark ones, b1 is light and a3 dark.
      await playMoves({ page, moves: [['a2', 'a4']] });
      await expectReadableCoordinates({ page, state: 'last move on light squares' });

      await playMoves({
        page,
        moves: [
          ['h7', 'h6'],
          ['a1', 'a3'],
        ],
      });
      await expectReadableCoordinates({ page, state: 'last move on dark squares' });

      await playMoves({ page, moves: [['h6', 'h5']] });
      await press(getSquare({ page, square: 'b1' }));
      await expectReadableCoordinates({ page, state: 'light square selected' });

      await press(getSquare({ page, square: 'a3' }));
      await expect(getSquare({ page, square: 'a3' })).toHaveAccessibleName(
        'a3, tour blanche, sélectionnée'
      );
      await expectReadableCoordinates({ page, state: 'dark square selected' });
    });
  });
}

test.describe('with a keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');

  test('moves the focus with the arrows and plays with Enter', async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);
    await getSquare({ page, square: 'e2' }).focus();

    for (const key of ['Enter', 'ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(key);

    await expect(getSquare({ page, square: 'e4' })).toHaveAccessibleName('e4, pion blanc');
    await expect(getSquare({ page, square: 'e4' })).toBeFocused();
    await expect(page.getByRole('status')).toContainText('pion blanc de e2 à e4');
  });

  test('cancels a promotion with Escape and gives the focus back to the pawn', async ({ page }) => {
    await openKeptGame({ page, moves: BEFORE_PROMOTION });
    await getSquare({ page, square: 'b7' }).focus();

    for (const key of ['Enter', 'ArrowUp', 'Enter']) await page.keyboard.press(key);
    const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
    await expect(choice.getByRole('button', { name: 'Dame' })).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(choice).toBeHidden();
    await expect(getSquare({ page, square: 'b7' })).toBeFocused();
    await expect(getSquare({ page, square: 'b8' })).toHaveAccessibleName('b8, vide');
  });
});
