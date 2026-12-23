import { THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { ENGINE_FILES, ENGINE_FOLDER } from '../apps/web/src/engine/constants.js';
import { NBSP } from '../apps/web/src/game/labels/constants.js';
import { COMPUTER_LEVELS } from '../apps/web/src/game/levels/constants.js';
import { formatElo } from '../apps/web/src/game/levels/utils.js';
import { COMPUTER_TEXTS } from '../apps/web/src/game/sources/computer/constants.js';
import { COMPUTER_SETTINGS_TEXTS } from '../apps/web/src/routes/ComputerSettings/constants.js';
import { describeLevel } from '../apps/web/src/routes/ComputerSettings/LevelField/utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { SMALL_PIECE_MAX_SIZE_PX } from './helpers/board/constants.js';
import { expectOutlineOfWhitePiece, press } from './helpers/board/utils.js';
import { waitForEngine } from './helpers/engine/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { expectMoveList, getGameAction, isPhoneLayout } from './helpers/game-screen/utils.js';
import {
  expectBrassFocusRing,
  expectReadableTexts,
  getNextElementKey,
  readBox,
  readPageTexts,
  waitForServiceWorker,
} from './helpers/web/utils.js';

/** How long the real engine may take to answer on a slow runner, level 1 thinking 0.3 s. */
const ENGINE_REPLY_TIMEOUT_MS = 20_000;

/** The narrowest width where the settings show the board beside the form, as their CSS sets it. */
const WIDE_LAYOUT_MIN_WIDTH_PX = 720;

/** The outline of the black pieces of a board, the same in both themes. */
const BOARD_BLACK_OUTLINE = 'var(--piece-black-outline)';

/**
 * The outline of the black king of « Vous jouez » in each theme: the tile of the dark theme is
 * almost as dark as the king, which takes a lighter outline there (#524).
 */
const KING_OUTLINES = Object.freeze([
  { theme: THEMES.dark, blackKingOutline: '1px var(--ink-muted)' },
  { theme: THEMES.light, blackKingOutline: BOARD_BLACK_OUTLINE },
]);

/** A computer and a phone, where the kings measure 40 px and 30 px. */
const KING_VIEWPORTS = Object.freeze([
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]);

/** The first bytes of every WebAssembly module: `\0asm`. */
const WASM_MAGIC = Object.freeze([0x00, 0x61, 0x73, 0x6d]);

/** A move of the player, as the notation of the move list, after any reply of the engine. */
const MOVE_PATTERNS = Object.freeze({
  /** 1. e4 and a reply of black. */
  afterFirstReply: /^1\.e4\S+$/,
  /** 1. e4, a reply, 2. d4, which no first move of black can prevent, and a reply. */
  afterSecondReply: /^1\.e4\S+2\.d4\S+$/,
  /** A first move of white. */
  afterComputerOpening: /^1\.\S+$/,
  /** A first move of white, 1... e6, which no first move of white can prevent, and a reply. */
  afterBlackReply: /^1\.\S+e62\.\S+$/,
  /** 1. Cf3 and a reply of black. */
  afterKnightReply: /^1\.Cf3\S+$/,
  /** A first move of white, 1... d6, which no first move of white can prevent, and a reply. */
  afterOtherBlackReply: /^1\.\S+d62\.\S+$/,
});

/** The squares of the pieces of black that may move first: the pawns, and the knights. */
const BLACK_FIRST_MOVERS = Object.freeze([
  ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((file) => [`${file}7`, 'pion noir']),
  ['b8', 'cavalier noir'],
  ['g8', 'cavalier noir'],
]);

/** How far apart two boxes on one row may sit, for the rounding of the layout, in pixels. */
const ROW_TOLERANCE_PX = 1;

/** The smallest side of a control that a finger presses, as WCAG 2.5.5 and the tokens set it. */
const TOUCH_TARGET_MIN_PX = 44;

// The preview of apps/web sends the headers of _headers, so the pages and the worker of the engine
// run under the policy of the site: the engine must run under 'wasm-unsafe-eval' alone.
/**
 * Finds a square of the board of the game.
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
 * Plays a move by pressing the square of the piece, then its destination, as a player would.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.from The square of the piece.
 * @param {string} params.to Its destination.
 */
async function playMove({ page, from, to }) {
  await press(getSquare({ page, square: from }));
  await press(getSquare({ page, square: to }));
}

/**
 * Chooses a level and a color in the settings, then starts the game.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the settings.
 * @param {string} params.level The name of the radio of the level, such as `Niveau 1, Débutant`.
 * @param {string} params.color The name of the radio of the color, `Blancs` or `Noirs`.
 */
async function startGame({ page, level, color }) {
  await page.goto(ROUTE_PATHS.computerSettings);
  await press(page.getByRole('radio', { name: level }));
  await press(page.getByRole('radio', { name: color }));
  await press(page.getByRole('button', { name: /^Commencer/ }));
  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));
}

test('serves the engine from the site, with its license', async ({ request }) => {
  const folder = `/${ENGINE_FOLDER}/`;

  const script = await request.get(`${folder}${ENGINE_FILES.script}`);
  expect(script.ok()).toBe(true);
  expect(script.headers()['content-type']).toMatch(/javascript/);

  const wasm = await request.get(`${folder}${ENGINE_FILES.wasm}`);
  expect(wasm.ok()).toBe(true);
  expect(wasm.headers()['content-type']).toBe('application/wasm');
  expect([...(await wasm.body()).subarray(0, WASM_MAGIC.length)]).toEqual(WASM_MAGIC);

  const license = await request.get(`${folder}${ENGINE_FILES.license}`);
  expect(license.ok()).toBe(true);
  expect(await license.text()).toContain('GNU GENERAL PUBLIC LICENSE');
});

test('plays white against the real engine, which answers each move', async ({ page }) => {
  await startGame({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(COMPUTER_TEXTS.title);
  await expect(page.getByText('· niveau 1')).toBeVisible();
  const timeout = ENGINE_REPLY_TIMEOUT_MS;

  await playMove({ page, from: 'e2', to: 'e4' });
  await expectMoveList({ page, text: MOVE_PATTERNS.afterFirstReply, timeout });
  await expect(page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true })).toBeVisible();

  await playMove({ page, from: 'd2', to: 'd4' });
  await expectMoveList({ page, text: MOVE_PATTERNS.afterSecondReply, timeout });
});

test('plays black at the strongest level: the engine opens the game', async ({ page }) => {
  await startGame({ page, level: 'Niveau 8, Grand maître', color: 'Noirs' });
  // Black at the bottom: the first square of the board is h1.
  await expect(page.getByRole('gridcell').first()).toHaveAttribute('data-square', 'h1');
  const timeout = ENGINE_REPLY_TIMEOUT_MS;

  await expectMoveList({ page, text: MOVE_PATTERNS.afterComputerOpening, timeout });
  await playMove({ page, from: 'e7', to: 'e6' });

  await expectMoveList({ page, text: MOVE_PATTERNS.afterBlackReply, timeout });
});

test('resigns the game of the player once confirmed, even while the engine thinks', async ({
  page,
}) => {
  await startGame({ page, level: 'Niveau 8, Grand maître', color: 'Noirs' });
  await expect(await getGameAction({ page, name: 'Annuler le coup' })).toBeDisabled();
  await expect(await getGameAction({ page, name: 'Déclarer nulle' })).toHaveCount(0);
  const opener = await getGameAction({ page, name: 'Abandonner' });
  await press(opener);

  const modal = page.getByRole('dialog', { name: `Abandonner la partie${NBSP}?` });
  await expect(modal).toContainText(COMPUTER_TEXTS.resignationNotice);
  await press(modal.getByRole('button', { name: 'Continuer' }));
  await expect(modal).toBeHidden();
  await press(opener);
  await press(modal.getByRole('button', { name: 'Abandonner' }));

  const card = page.getByRole('region', { name: COMPUTER_TEXTS.loss });
  await expect(card).toContainText('Vous abandonnez au 1er coup.');
  await expect(page.locator('.board--glowing')).toHaveCount(0);
  await expect(getSquare({ page, square: 'e8' }).locator('.board__piece--fallen')).toHaveCount(1);
});

test('takes back the reply of the engine with the move of the player, down to the start', async ({
  page,
}) => {
  await startGame({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
  const undo = await getGameAction({ page, name: 'Annuler le coup' });
  await expect(undo).toBeDisabled();
  const timeout = ENGINE_REPLY_TIMEOUT_MS;
  await playMove({ page, from: 'e2', to: 'e4' });
  await expectMoveList({ page, text: MOVE_PATTERNS.afterFirstReply, timeout });
  await playMove({ page, from: 'd2', to: 'd4' });
  await expectMoveList({ page, text: MOVE_PATTERNS.afterSecondReply, timeout });

  await press(undo);

  await expectMoveList({ page, text: MOVE_PATTERNS.afterFirstReply });
  await expect(getSquare({ page, square: 'd2' })).toHaveAccessibleName('d2, pion blanc');
  await expect(getSquare({ page, square: 'd4' })).toHaveAccessibleName('d4, vide');
  await expect(page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true })).toBeVisible();
  await expect(undo).toBeEnabled();

  await press(undo);

  await expect(getSquare({ page, square: 'e2' })).toHaveAccessibleName('e2, pion blanc');
  for (const [square, piece] of BLACK_FIRST_MOVERS) {
    await expect(getSquare({ page, square })).toHaveAccessibleName(`${square}, ${piece}`);
  }
  await expect(undo).toBeDisabled();
});

test('takes back the move of the player alone while the engine thinks, and drops its reply', async ({
  page,
}) => {
  await startGame({ page, level: 'Niveau 8, Grand maître', color: 'Noirs' });
  const undo = await getGameAction({ page, name: 'Annuler le coup' });
  const timeout = ENGINE_REPLY_TIMEOUT_MS;
  await expectMoveList({ page, text: MOVE_PATTERNS.afterComputerOpening, timeout });
  await expect(undo).toBeDisabled();
  await playMove({ page, from: 'e7', to: 'e6' });
  // Level 8 thinks 3 s over each move: time enough to take the move back during the search.
  await expect(page.getByText(COMPUTER_TEXTS.thinking, { exact: true })).toBeVisible();

  await press(undo);

  await expect(getSquare({ page, square: 'e7' })).toHaveAccessibleName('e7, pion noir');
  await expect(page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true })).toBeVisible();
  await expect(undo).toBeDisabled();
  await expectMoveList({ page, text: MOVE_PATTERNS.afterComputerOpening });
  // The reply to 1... e6 never comes: the next one answers 1... d6, and the engine still plays.
  await playMove({ page, from: 'd7', to: 'd6' });
  await expectMoveList({ page, text: MOVE_PATTERNS.afterOtherBlackReply, timeout });
  await expect(page.getByText(COMPUTER_TEXTS.failed)).toHaveCount(0);
});

test('puts « Annuler le coup » before « Abandonner » on one row, as the artboards do', async ({
  page,
}) => {
  await startGame({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
  const undo = await readBox(await getGameAction({ page, name: 'Annuler le coup' }));
  const resign = await readBox(await getGameAction({ page, name: 'Abandonner' }));

  expect(Math.abs(undo.y - resign.y)).toBeLessThanOrEqual(ROW_TOLERANCE_PX);
  expect(resign.x).toBeGreaterThan(undo.x + undo.width - ROW_TOLERANCE_PX);
  if (await isPhoneLayout(page)) {
    expect(Math.min(undo.width, undo.height)).toBeGreaterThanOrEqual(TOUCH_TARGET_MIN_PX);
  }
});

/**
 * Reads the outline of a piece as `getComputedStyle` writes it.
 *
 * @param {import('@playwright/test').Locator | import('@playwright/test').JSHandle} piece The
 *   glyph of the piece, or any element with an outline.
 * @returns {Promise<{ width: string, color: string }>} Its width and its color.
 */
function readOutline(piece) {
  return piece.evaluate((element) => {
    const { webkitTextStrokeWidth, webkitTextStrokeColor } = getComputedStyle(element);
    return { width: webkitTextStrokeWidth, color: webkitTextStrokeColor };
  });
}

/**
 * Reads the outline that a value of `-webkit-text-stroke` gives in the current theme.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.value The value, such as `1px var(--ink-muted)`.
 * @returns {Promise<{ width: string, color: string }>} Its width and its color.
 */
async function resolveOutline({ page, value }) {
  const probe = await page.evaluateHandle((stroke) => {
    const element = document.createElement('span');
    element.style.webkitTextStroke = stroke;
    document.body.append(element);
    return element;
  }, value);
  const outline = await readOutline(probe);
  await probe.evaluate((element) => element.remove());
  return outline;
}

for (const { theme, blackKingOutline } of KING_OUTLINES) {
  for (const viewport of KING_VIEWPORTS) {
    test.describe(`the kings of « Vous jouez » in the ${theme} theme, ${viewport.width} px wide`, () => {
      test.use({ colorScheme: theme, viewport });

      test('keep their shape, and an outline that shows on their tile, chosen or not', async ({
        page,
      }) => {
        await page.goto(ROUTE_PATHS.computerSettings);
        const whiteKing = page.locator('.color-field__king.ec-piece--white');
        const blackKing = page.locator('.color-field__king.ec-piece--black');
        const white = await resolveOutline({ page, value: 'var(--piece-white-outline)' });
        const black = await resolveOutline({ page, value: blackKingOutline });
        expect(black.width).not.toBe('0px');

        for (const color of ['Blancs', 'Noirs']) {
          await press(page.getByRole('radio', { name: color }));

          await expect(page.getByRole('radio', { name: color })).toBeChecked();
          expect(await readOutline(whiteKing)).toEqual(white);
          expect(await expectOutlineOfWhitePiece(whiteKing)).toBeLessThanOrEqual(
            SMALL_PIECE_MAX_SIZE_PX
          );
          expect(await readOutline(blackKing)).toEqual(black);
        }
      });
    });
  }
}

test.describe('on a light device, before the app sets its theme', () => {
  test.use({ colorScheme: THEMES.light });

  test('keeps the outline of the board on the black king of « Vous jouez »', async ({ page }) => {
    await page.goto(ROUTE_PATHS.computerSettings);
    const blackKing = page.locator('.color-field__king.ec-piece--black');
    await expect(blackKing).toBeVisible();

    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

    expect(await readOutline(blackKing)).toEqual(
      await resolveOutline({ page, value: BOARD_BLACK_OUTLINE })
    );
  });
});

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test('keeps « Annuler le coup » at 4.5:1 once the player has moved', async ({ page }) => {
      await startGame({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
      await playMove({ page, from: 'e2', to: 'e4' });
      const timeout = ENGINE_REPLY_TIMEOUT_MS;
      await expectMoveList({ page, text: MOVE_PATTERNS.afterFirstReply, timeout });
      await expect(await getGameAction({ page, name: 'Annuler le coup' })).toBeEnabled();

      const isPhone = await isPhoneLayout(page);
      const texts = await readPageTexts({
        page,
        rootSelector: isPhone ? '.game-action-bar' : '.game-panel__actions--wrap',
      });

      expect(texts.map(({ text }) => text)).toContain(isPhone ? 'Annuler' : 'Annuler le coup');
      expectReadableTexts({ texts, state: 'actions of the game' });
    });
  });
}

test.describe('with a keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');

  test('rings « Annuler le coup », then gives the focus to the piece that came back', async ({
    page,
    browserName,
  }) => {
    await startGame({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
    await playMove({ page, from: 'g1', to: 'f3' });
    const timeout = ENGINE_REPLY_TIMEOUT_MS;
    await expectMoveList({ page, text: MOVE_PATTERNS.afterKnightReply, timeout });
    const undo = page.getByRole('complementary').getByRole('button', { name: 'Annuler le coup' });

    // « Dernier coup », the last button under the list of the moves, takes the focus, then the next
    // element is the first action.
    await page.getByRole('complementary').getByRole('button', { name: 'Dernier coup' }).focus();
    await page.keyboard.press(getNextElementKey(browserName));
    await expect(undo).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('Enter');

    await expect(getSquare({ page, square: 'g1' })).toHaveAccessibleName('g1, cavalier blanc');
    await expect(getSquare({ page, square: 'g1' })).toBeFocused();
    await expect(undo).toBeDisabled();
  });
});

test('opens the settings on a direct visit of the game, in place of its entry', async ({
  page,
}) => {
  await page.goto(ROUTE_PATHS.home);
  // The home is left at once: its service worker first, whose fetch the next visit would cut.
  await waitForServiceWorker(page);
  const workers = [];
  page.on('worker', (worker) => workers.push(worker));

  await page.goto(ROUTE_PATHS.computerGame);

  await expect(page).toHaveURL(({ pathname }) => pathname === ROUTE_PATHS.computerSettings);
  await expect(page.getByRole('button', { name: /^Commencer/ })).toBeVisible();
  expect(workers).toEqual([]);
  // The game left no entry in the history: going back returns to the home.
  await page.goBack();
  await expect(page).toHaveURL(({ pathname }) => pathname === ROUTE_PATHS.home);
});

test('stops the engine when the player goes back to the settings', async ({ page }) => {
  const workerStart = page.waitForEvent('worker');
  await startGame({ page, level: 'Niveau 2, Novice', color: 'Blancs' });
  const worker = await workerStart;
  const workerEnd = new Promise((resolve) => {
    worker.once('close', resolve);
  });
  await waitForEngine(page);

  await press(page.getByRole('link', { name: 'Changer' }));

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(COMPUTER_SETTINGS_TEXTS.heading);
  await workerEnd;
});

test('gives the rating of each level in the legend, within the screen', async ({ page }) => {
  await page.goto(ROUTE_PATHS.computerSettings);
  const legend = page.locator('.level-field__legend');
  const innerWidth = await page.evaluate(() => window.innerWidth);

  for (const level of COMPUTER_LEVELS) {
    await press(page.getByRole('radio', { name: `Niveau ${level.level}, ${level.name}` }));

    await expect(legend).toHaveText(`Niveau · ${describeLevel(level)}`);
    await expect(legend).toContainText(formatElo(level.elo));
    const box = await readBox(legend);
    expect(box.x + box.width).toBeLessThanOrEqual(innerWidth);
  }
});

test('lays the settings out for the width of the screen', async ({ page }) => {
  await page.goto(ROUTE_PATHS.computerSettings);
  const innerWidth = await page.evaluate(() => window.innerWidth);
  const isWide = innerWidth >= WIDE_LAYOUT_MIN_WIDTH_PX;

  const [first, , , , fifth] = await Promise.all(
    [1, 2, 3, 4, 5].map((level) =>
      readBox(page.getByRole('radio', { name: new RegExp(`^Niveau ${level},`) }))
    )
  );
  const board = page.getByRole('img', { name: 'Échiquier, position de départ' });
  const start = page.getByRole('button', { name: /^Commencer/ });

  if (isWide) {
    // 8 levels in one row, and the board beside the form.
    expect(fifth.y).toBe(first.y);
    await expect(board).toBeVisible();
    await expect(start).toHaveAccessibleName(COMPUTER_SETTINGS_TEXTS.start);
    return;
  }

  // 4 levels by row, no board, and the button on the screen without a scroll, kept at its bottom.
  expect(fifth.y).toBeGreaterThan(first.y);
  expect(fifth.x).toBe(first.x);
  await expect(board).toBeHidden();
  await expect(start).toHaveAccessibleName('Commencer · niveau 4');
  const innerHeight = await page.evaluate(() => window.innerHeight);
  const button = await readBox(start);
  expect(button.y + button.height).toBeLessThanOrEqual(innerHeight);
});
