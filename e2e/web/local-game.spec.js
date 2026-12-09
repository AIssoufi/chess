import { THEMES } from '../../apps/web/src/design-system/theme/constants.js';
import { NBSP } from '../../apps/web/src/game/labels/constants.js';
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
import {
  AA_NON_TEXT_CONTRAST_RATIO,
  AA_TEXT_CONTRAST_RATIO,
} from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { expectMoveList, isPhoneLayout } from '../helpers/game-screen/utils.js';
import { FOCUS_RING, WEB_BASE_URL } from '../helpers/web/constants.js';
import { expectReadableTexts, readFocusedElement, readPageTexts } from '../helpers/web/utils.js';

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

/**
 * The hint of the promotion choice with a mouse or a trackpad, and on a touch screen alone: over
 * the board, and in the sheet of a phone.
 */
const PROMOTION_HINTS = Object.freeze({
  pointer: 'Échap annule le coup · Dame présélectionnée',
  touch: 'Touchez à côté pour annuler · Dame présélectionnée',
  sheetTouch: 'Glisser la feuille vers le bas annule le coup.',
});

/** The title of the modal that confirms a draw of the local game, which names its dialog. */
const DRAW_TITLE = `Déclarer la partie nulle${NBSP}?`;

/** The title of the modal that confirms a resignation, which names its dialog. */
const RESIGNATION_TITLE = `Abandonner la partie${NBSP}?`;

/** How far below the top edge of the scrim of the promotion choice the test presses it. */
const SCRIM_EDGE_OFFSET_PX = 8;

/** How far apart the width and the height of a square may be, for the rounding of the layout. */
const SQUARE_SIDE_TOLERANCE_PX = 1;

/** A window of a desktop as narrow as a phone, where the game takes the layout of a phone. */
const NARROW_WINDOW = Object.freeze({ width: 390, height: 844 });

/** The smallest side of a control that a finger presses, as WCAG 2.5.5 and the tokens set it. */
const TOUCH_TARGET_MIN_PX = 44;

/**
 * How far a swipe moves the sheet of the moves down: past the quarter of its height with seven
 * turns, and short of the bottom of the window of an iPhone SE, where a mouse would leave the page.
 */
const SHEET_SWIPE_PX = 200;

/** How far a short swipe moves the sheet down, under the 64 px that close it. */
const SHEET_SHORT_SWIPE_PX = 24;

/** How many steps a swipe takes, so that the sheet follows the pointer as a finger moves it. */
const SHEET_SWIPE_STEPS = 10;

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
    [SAVED_GAME_KEY, serializeSavedGame({ moves: [...moves] })]
  );
  await page.reload();
}

/**
 * Reads a color token of the current theme as `getComputedStyle` writes a color, such as
 * `rgb(168, 68, 48)` or `rgba(168, 68, 48, 0.1)`, to compare it with the color of an element.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.token The custom property of the token, such as `--coral`.
 * @returns {Promise<string>} The color of the token.
 */
function readTokenColor({ page, token }) {
  return page.evaluate((property) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${property})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}

/**
 * Finds an action of the game in progress: in the side panel of a desktop, or in the action bar
 * of a phone.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.name The full name of the action, such as `Annuler le coup`.
 * @returns {Promise<import('@playwright/test').Locator>} The button of the action.
 */
async function getGameAction({ page, name }) {
  const actions = (await isPhoneLayout(page))
    ? page.getByRole('navigation', { name: 'Actions de partie' })
    : page.getByRole('complementary');
  return actions.getByRole('button', { name, exact: true });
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
  await expectMoveList({ page, text: '1.e4e52.Fc4Cc63.Dh5Cf6' });

  await playMoves({ page, moves: SCHOLARS_MATE.slice(-1) });

  // The end of game card takes the place of the panel and its move list, or of the line of the
  // moves on a phone.
  await expect(page.getByRole('list', { name: 'Coups' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Voir tous les coups' })).toBeHidden();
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
  await expectMoveList({ page, text: '8.O-O', isPart: true });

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
  // Each way of playing reads how to cancel with it (deviation #313), and the sheet of a phone
  // cancels with a swipe down.
  const { hasTouch } = test.info().project.use;
  const touchHint = (await isPhoneLayout(page))
    ? PROMOTION_HINTS.sheetTouch
    : PROMOTION_HINTS.touch;
  const shownHint = hasTouch ? touchHint : PROMOTION_HINTS.pointer;
  const hiddenHint = hasTouch ? PROMOTION_HINTS.pointer : touchHint;
  await expect(choice.getByText(shownHint)).toBeVisible();
  await expect(choice.getByText(hiddenHint)).toBeHidden();
  await press(choice.getByRole('button', { name: 'Cavalier' }));

  await expect(choice).toBeHidden();
  await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, cavalier blanc');
  await expectMoveList({ page, text: '5.bxa8=C', isPart: true });
});

test('cancels a promotion with a press beside the choice', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_PROMOTION });
  await playMoves({ page, moves: [['b7', 'b8']] });

  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await expect(choice).toBeVisible();
  // The middle of the top edge of the scrim, away from the choice and from the rounded corners of
  // the board, which clip the scrim; on a phone, the scrim of the sheet covers the window.
  const scrim = page.locator((await isPhoneLayout(page)) ? '.sheet' : '.promotion-chooser');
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
  await expectMoveList({ page, text: '1.e4e5' });

  await page.reload();

  await expectMoveList({ page, text: '1.e4e5' });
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
  await expectMoveList({ page, text: '1.Cf3Cf62.Cg1Cg83.Cf3Cf64.Cg1Cg8' });
});

test('takes back the last move, a promotion and a castling included', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  const undo = await getGameAction({ page, name: 'Annuler le coup' });
  await expect(undo).toBeDisabled();

  await openKeptGame({ page, moves: BEFORE_PROMOTION });
  await playMoves({ page, moves: [['b7', 'a8']] });
  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await press(choice.getByRole('button', { name: 'Dame' }));
  await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, dame blanche');
  await press(undo);

  await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, tour noire');
  await expect(getSquare({ page, square: 'b7' })).toHaveAccessibleName('b7, pion blanc');

  await openKeptGame({ page, moves: BEFORE_CASTLING });
  await playMoves({ page, moves: [['e1', 'g1']] });
  await expect(getSquare({ page, square: 'g1' })).toHaveAccessibleName('g1, roi blanc');
  await press(undo);

  await expect(getSquare({ page, square: 'e1' })).toHaveAccessibleName('e1, roi blanc');
  await expect(getSquare({ page, square: 'h1' })).toHaveAccessibleName('h1, tour blanche');
  await expectMoveList({ page, text: '1.e4e52.d4d53.Cf3Cf64.Fd3Fd65.Cc3Cc66.Fe3Fe67.De2De7' });

  await page.reload();

  await expect(getSquare({ page, square: 'e1' })).toHaveAccessibleName('e1, roi blanc');
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
});

test('ends the game on a draw once confirmed, over the board alone, and keeps it', async ({
  page,
}) => {
  await openKeptGame({ page, moves: ['e2e4', 'e7e5'] });
  const opener = await getGameAction({ page, name: 'Déclarer nulle' });
  await press(opener);

  const modal = page.getByRole('dialog', { name: DRAW_TITLE });
  await expect(modal).toContainText(
    `En partie locale, les deux joueurs sont d’accord${NBSP}: la partie s’arrête sur une nulle.`
  );
  // A game modal covers the board alone on a desktop; a sheet covers the window of a phone.
  const isPhone = await isPhoneLayout(page);
  const scrim = await page.locator(isPhone ? '.sheet' : '.modal').boundingBox();
  const cover = isPhone
    ? { x: 0, y: 0, ...page.viewportSize() }
    : await page.locator('.board').boundingBox();
  for (const side of ['x', 'y', 'width', 'height']) {
    expect(Math.abs(scrim[side] - cover[side]), side).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);
  }
  await press(modal.getByRole('button', { name: 'Annuler', exact: true }));

  await expect(modal).toBeHidden();
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();

  await press(opener);
  await press(modal.getByRole('button', { name: 'Déclarer nulle' }));

  const card = page.getByRole('region', { name: 'Nulle' });
  await expect(card).toContainText('Partie nulle d’un commun accord.');
  await expect(page.locator('.board__piece--lit')).toHaveCount(2);
  await expect(page.getByRole('status')).toContainText(`Match nul${NBSP}: d’un commun accord.`);

  await page.reload();

  await expect(card).toContainText('Partie nulle d’un commun accord.');
  await press(card.getByRole('button', { name: 'Rejouer' }));
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
});

test('resigns the side to play once confirmed, over the board alone, and keeps it', async ({
  page,
}) => {
  await openKeptGame({ page, moves: ['e2e4', 'e7e5'] });
  const opener = await getGameAction({ page, name: 'Abandonner' });
  await press(opener);

  const modal = page.getByRole('dialog', { name: RESIGNATION_TITLE });
  await expect(modal).toContainText('Les blancs abandonnent et les noirs gagnent la partie.');
  // A game modal covers the board alone on a desktop; a sheet covers the window of a phone.
  const isPhone = await isPhoneLayout(page);
  const scrim = await page.locator(isPhone ? '.sheet' : '.modal').boundingBox();
  const cover = isPhone
    ? { x: 0, y: 0, ...page.viewportSize() }
    : await page.locator('.board').boundingBox();
  for (const side of ['x', 'y', 'width', 'height']) {
    expect(Math.abs(scrim[side] - cover[side]), side).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);
  }
  await press(modal.getByRole('button', { name: 'Continuer' }));

  await expect(modal).toBeHidden();
  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();

  await playMoves({ page, moves: [['g1', 'f3']] });
  await press(opener);
  await expect(modal).toContainText('Les noirs abandonnent et les blancs gagnent la partie.');
  await press(modal.getByRole('button', { name: 'Abandonner' }));

  const card = page.getByRole('region', { name: 'Les blancs gagnent' });
  await expect(card).toContainText('Les noirs abandonnent au 2e coup.');
  await expect(getSquare({ page, square: 'e8' }).locator('.board__piece--fallen')).toHaveCount(1);
  await expect(page.locator('.board--glowing')).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText(
    'Les noirs abandonnent, les blancs gagnent.'
  );

  await page.reload();

  await expect(card).toContainText('Les noirs abandonnent au 2e coup.');
  await press(card.getByRole('button', { name: 'Revoir' }));
  await expect(await getGameAction({ page, name: 'Abandonner' })).toBeDisabled();
});

test('puts « Abandonner » in coral after « Déclarer nulle », as the artboards do', async ({
  page,
}) => {
  await page.goto(ROUTE_PATHS.localGame);
  const resign = await getGameAction({ page, name: 'Abandonner' });
  const draw = await getGameAction({ page, name: 'Déclarer nulle' });

  await expect(resign).toHaveCSS('color', await readTokenColor({ page, token: '--coral' }));
  const resignBox = await resign.boundingBox();
  const drawBox = await draw.boundingBox();
  // On one row: the panel of a desktop puts the three actions side by side, as the bar of a phone.
  expect(Math.abs(resignBox.y - drawBox.y)).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);
  expect(resignBox.x).toBeGreaterThan(drawBox.x + drawBox.width - SQUARE_SIDE_TOLERANCE_PX);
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
  if (await isPhoneLayout(page)) expect(panel.y).toBeGreaterThanOrEqual(board.y + board.height);
  else expect(panel.x).toBeGreaterThanOrEqual(board.x + board.width);
});

/**
 * Reads the distance from the bottom of the action bar of a phone to the bottom of the window.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<number>} The distance in CSS pixels, 0 when the bar sits at the bottom.
 */
function readActionBarGap(page) {
  return page
    .getByRole('navigation', { name: 'Actions de partie' })
    .evaluate((bar) => window.innerHeight - bar.getBoundingClientRect().bottom);
}

/**
 * Swipes the sheet down from its title, as a finger drags it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {import('@playwright/test').Locator} params.sheet The sheet.
 * @param {number} params.distance How far down the pointer moves, in CSS pixels.
 */
async function swipeSheetDown({ page, sheet, distance }) {
  // The sheet slides in, and back after a short swipe: the title stands still once it is done.
  await sheet.evaluate((element) =>
    Promise.all(element.getAnimations().map(({ finished }) => finished))
  );
  const title = await sheet.getByRole('heading', { level: 2 }).boundingBox();
  const x = title.x + title.width / 2;
  const y = title.y + title.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance, { steps: SHEET_SWIPE_STEPS });
  await page.mouse.up();
}

test.describe('on the screen of a phone', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Partie locale');
    test.skip(!(await isPhoneLayout(page)), 'a desktop has no action bar nor sheet');
  });

  test('keeps the action bar at the bottom, with controls a finger can press', async ({ page }) => {
    const bar = page.getByRole('navigation', { name: 'Actions de partie' });
    const controls = [
      bar.getByRole('button', { name: 'Coups' }),
      bar.getByRole('button', { name: 'Retourner le plateau' }),
      bar.getByRole('button', { name: 'Annuler le coup' }),
      bar.getByRole('button', { name: 'Déclarer nulle' }),
      bar.getByRole('button', { name: 'Abandonner' }),
      page.getByRole('button', { name: 'Voir tous les coups' }),
    ];
    for (const control of controls) {
      const { width, height } = await control.boundingBox();
      expect(Math.min(width, height), await control.innerText()).toBeGreaterThanOrEqual(
        TOUCH_TARGET_MIN_PX
      );
    }
    expect(Math.abs(await readActionBarGap(page))).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    expect(Math.abs(await readActionBarGap(page))).toBeLessThanOrEqual(SQUARE_SIDE_TOLERANCE_PX);
  });

  test('opens every move from the line of the moves, and closes them with a press above', async ({
    page,
  }) => {
    await playMoves({ page, moves: SCHOLARS_MATE.slice(0, 2) });
    const line = page.getByRole('button', { name: 'Voir tous les coups' });
    await expect(line).toHaveText('1.e4e5');

    await press(line);
    const sheet = page.getByRole('dialog', { name: 'Coups' });
    await expect(sheet.getByRole('list', { name: 'Coups' })).toHaveText('1.e4e5');
    const scrim = page.locator('.sheet');
    const { width } = await scrim.boundingBox();
    const position = { x: width / 2, y: SCRIM_EDGE_OFFSET_PX };
    const { hasTouch } = test.info().project.use;
    await (hasTouch ? scrim.tap({ position }) : scrim.click({ position }));

    await expect(sheet).toBeHidden();
  });

  test('closes the sheet of the moves with a swipe down, and keeps it after a short one', async ({
    page,
  }) => {
    await openKeptGame({ page, moves: BEFORE_CASTLING });
    await press(page.getByRole('button', { name: 'Coups', exact: true }));
    const sheet = page.getByRole('dialog', { name: 'Coups' });
    await expect(sheet.getByRole('list', { name: 'Coups' })).toContainText('6.Fe3Fe6');

    await swipeSheetDown({ page, sheet, distance: SHEET_SHORT_SWIPE_PX });
    await expect(sheet).toBeVisible();
    await expect(sheet).not.toHaveAttribute('data-dragging');

    await swipeSheetDown({ page, sheet, distance: SHEET_SWIPE_PX });
    await expect(sheet).toBeHidden();
  });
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

    test('keeps every text of the modal of the draw at 4.5:1', async ({ page }) => {
      await openKeptGame({ page, moves: ['e2e4'] });
      await press(await getGameAction({ page, name: 'Déclarer nulle' }));
      await expect(page.getByRole('dialog', { name: DRAW_TITLE })).toBeVisible();

      const rootSelector = (await isPhoneLayout(page)) ? '.sheet' : '.modal';
      const texts = await readPageTexts({ page, rootSelector });

      expect(texts.map(({ text }) => text)).toContain('Déclarer nulle');
      expectReadableTexts({ texts, state: 'modal of the draw' });
    });

    test('keeps « Abandonner » and every text of its modal at 4.5:1', async ({ page }) => {
      await openKeptGame({ page, moves: ['e2e4'] });
      const isPhone = await isPhoneLayout(page);
      const actionTexts = await readPageTexts({
        page,
        rootSelector: isPhone ? '.game-action-bar' : '.game-panel__actions--wrap',
      });
      expect(actionTexts.map(({ text }) => text)).toContain(isPhone ? 'Abandon' : 'Abandonner');
      expectReadableTexts({ texts: actionTexts, state: 'actions of the game' });

      await press(await getGameAction({ page, name: 'Abandonner' }));
      await expect(page.getByRole('dialog', { name: RESIGNATION_TITLE })).toBeVisible();
      const texts = await readPageTexts({ page, rootSelector: isPhone ? '.sheet' : '.modal' });

      expect(texts.map(({ text }) => text)).toEqual(
        expect.arrayContaining(['Abandonner', 'Continuer'])
      );
      expectReadableTexts({ texts, state: 'modal of the resignation' });
    });

    test('keeps « Abandonner » at 4.5:1 on the coral background of its hover', async ({
      page,
      hasTouch,
    }) => {
      test.skip(hasTouch, 'a touch screen has no pointer to hover with');
      await openKeptGame({ page, moves: ['e2e4'] });
      const resign = await getGameAction({ page, name: 'Abandonner' });

      await resign.hover();
      // Waits for the end of the transition of the button, so that the contrast is the final one.
      await expect(resign).toHaveCSS(
        'background-color',
        await readTokenColor({ page, token: '--danger-bg' })
      );
      const texts = await readPageTexts({ page, rootSelector: '.game-panel__actions--wrap' });
      const resignTexts = texts.filter(({ text }) => text === 'Abandonner');

      expect(resignTexts).toHaveLength(1);
      expectReadableTexts({ texts: resignTexts, state: '« Abandonner » hovered' });
    });

    test.describe('on the screen of a phone', () => {
      test.use({ viewport: NARROW_WINDOW });

      test('keeps every text of the sheets at 4.5:1', async ({ page }) => {
        await openKeptGame({ page, moves: BEFORE_PROMOTION });

        await press(page.getByRole('button', { name: 'Coups', exact: true }));
        const moves = page.getByRole('dialog', { name: 'Coups' });
        await expect(moves).toBeVisible();
        const sheetTexts = await readPageTexts({ page, rootSelector: '.sheet' });
        expectReadableTexts({ texts: sheetTexts, state: 'sheet of the moves' });
        await press(moves.getByRole('button', { name: 'Fermer' }));
        await expect(moves).toBeHidden();

        await playMoves({ page, moves: [['b7', 'a8']] });
        const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
        await expect(choice).toBeVisible();
        const choiceTexts = await readPageTexts({ page, rootSelector: '.sheet' });
        expectReadableTexts({ texts: choiceTexts, state: 'sheet of the promotion' });
      });
    });
  });
}

/**
 * Checks the focus ring of the focused element: shown, in the brass ink of the design system, and
 * at the 3:1 of WCAG on what lies behind it.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 */
async function expectBrassFocusRing(page) {
  const ring = await readFocusedElement(page);
  expect(ring.isFocusVisible, ring.name).toBe(true);
  expect(ring.outlineStyle).toBe(FOCUS_RING.style);
  expect(ring.outlineWidth).toBe(FOCUS_RING.width);
  expect(ring.outlineColor).toBe(ring.brassInk);
  expect(getWorstContrast({ text: ring.outlineColor, layers: ring.layers })).toBeGreaterThanOrEqual(
    AA_NON_TEXT_CONTRAST_RATIO
  );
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

  test('takes back the only move, then gives the focus to the piece that came back', async ({
    page,
  }) => {
    await openKeptGame({ page, moves: ['g1f3'] });
    const undo = page.getByRole('complementary').getByRole('button', { name: 'Annuler le coup' });
    await undo.focus();

    await page.keyboard.press('Enter');

    await expect(getSquare({ page, square: 'g1' })).toHaveAccessibleName('g1, cavalier blanc');
    await expect(getSquare({ page, square: 'g1' })).toBeFocused();
    await expect(undo).toBeDisabled();
  });

  test('keeps the focus in the modal of the draw, and gives it to « Rejouer » once confirmed', async ({
    page,
  }) => {
    await openKeptGame({ page, moves: ['e2e4'] });
    const opener = page.getByRole('complementary').getByRole('button', { name: 'Déclarer nulle' });
    await opener.focus();
    await page.keyboard.press('Enter');

    const modal = page.getByRole('dialog', { name: DRAW_TITLE });
    const cancel = modal.getByRole('button', { name: 'Annuler', exact: true });
    const confirm = modal.getByRole('button', { name: 'Déclarer nulle' });
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(confirm).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(modal).toBeHidden();
    await expect(opener).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    const card = page.getByRole('region', { name: 'Nulle' });
    await expect(card.getByRole('button', { name: 'Rejouer' })).toBeFocused();
  });

  test('keeps the focus in the modal of the resignation, then gives it to « Rejouer »', async ({
    page,
  }) => {
    await openKeptGame({ page, moves: ['e2e4'] });
    const opener = page.getByRole('complementary').getByRole('button', { name: 'Abandonner' });
    await opener.focus();
    await page.keyboard.press('Enter');

    const modal = page.getByRole('dialog', { name: RESIGNATION_TITLE });
    const cancel = modal.getByRole('button', { name: 'Continuer' });
    const confirm = modal.getByRole('button', { name: 'Abandonner' });
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(confirm).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(modal).toBeHidden();
    await expect(opener).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(modal).toBeHidden();
    await expect(opener).toBeFocused();

    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    const card = page.getByRole('region', { name: 'Les blancs gagnent' });
    await expect(card).toContainText('Les noirs abandonnent au 1er coup.');
    await expect(card.getByRole('button', { name: 'Rejouer' })).toBeFocused();
  });

  test.describe('on the screen of a phone', () => {
    test.use({ viewport: NARROW_WINDOW });

    test('keeps the focus in the sheet of « Coups », then gives it back', async ({ page }) => {
      await openKeptGame({ page, moves: ['e2e4', 'e7e5'] });
      const action = page.getByRole('button', { name: 'Coups', exact: true });
      await action.focus();
      await page.keyboard.press('Enter');

      const sheet = page.getByRole('dialog', { name: 'Coups' });
      const list = sheet.getByRole('list', { name: 'Coups' });
      const grip = sheet.getByRole('button', { name: 'Fermer' });
      await expect(list).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(grip).toBeFocused();
      await expectBrassFocusRing(page);
      await page.keyboard.press('Tab');
      await expect(list).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(grip).toBeFocused();
      await page.keyboard.press('Escape');

      await expect(sheet).toBeHidden();
      await expect(action).toBeFocused();
    });

    test('keeps the focus in the sheet of the draw, cancel first, then gives it to « Rejouer »', async ({
      page,
    }) => {
      await openKeptGame({ page, moves: ['e2e4'] });
      const bar = page.getByRole('navigation', { name: 'Actions de partie' });
      const opener = bar.getByRole('button', { name: 'Déclarer nulle' });
      await opener.focus();
      await page.keyboard.press('Enter');

      const sheet = page.getByRole('dialog', { name: DRAW_TITLE });
      const grip = sheet.getByRole('button', { name: 'Fermer' });
      const confirm = sheet.getByRole('button', { name: 'Déclarer nulle' });
      const cancel = sheet.getByRole('button', { name: 'Annuler', exact: true });
      await expect(cancel).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(grip).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(confirm).toBeFocused();
      await expectBrassFocusRing(page);
      await page.keyboard.press('Shift+Tab');
      await expect(grip).toBeFocused();
      await page.keyboard.press('Escape');

      await expect(sheet).toBeHidden();
      await expect(opener).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(cancel).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(confirm).toBeFocused();
      await page.keyboard.press('Enter');

      const card = page.getByRole('region', { name: 'Nulle' });
      await expect(card.getByRole('button', { name: 'Rejouer' })).toBeFocused();
      await expect(opener).toBeDisabled();
      await expect(bar.getByRole('button', { name: 'Annuler le coup' })).toBeDisabled();
    });

    test('chooses the new piece of a pawn in a sheet, then gives the focus to its square', async ({
      page,
    }) => {
      await openKeptGame({ page, moves: BEFORE_PROMOTION });
      await getSquare({ page, square: 'b7' }).focus();

      for (const key of ['Enter', 'ArrowUp', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
      const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
      await expect(page.locator('.sheet')).toBeVisible();
      await expect(choice.getByRole('button', { name: 'Dame' })).toBeFocused();
      await expect(choice.getByText(PROMOTION_HINTS.pointer)).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(choice.getByRole('button', { name: 'Tour' })).toBeFocused();
      await page.keyboard.press('Enter');

      await expect(choice).toBeHidden();
      await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, tour blanche');
      await expect(getSquare({ page, square: 'a8' })).toBeFocused();
    });
  });
});
