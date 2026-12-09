import { COMPUTER_TEXTS } from '../apps/web/src/game/sources/computer/constants.js';
import { BEFORE_PROMOTION, FOOLS_MATE, REPETITION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../apps/web/src/settings/constants.js';
import { serializeSettings } from '../apps/web/src/settings/utils.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import {
  getBoardSquare,
  holdPieceAtPoint,
  openKeptGame,
  playBoardMoves,
} from './helpers/game-screen/utils.js';

/** The cursor of a piece that the player may play, by a press or a drag (deviation #395). */
const PLAYABLE_CURSOR = 'grab';

/** The cursor of a square that the selected piece can move to (deviation #397). */
const TARGET_CURSOR = 'pointer';

/** The cursor of every square while a piece is dragged (deviation #395). */
const DRAG_CURSOR = 'grabbing';

/** The cursor of a square where a press plays nothing, which `readHandSquares` leaves out. */
const ARROW_CURSOR = 'default';

/** The squares of white that have a move at the start: the pawns and the knights. */
const WHITE_FIRST_MOVERS = Object.freeze([
  ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((file) => `${file}2`),
  'b1',
  'g1',
]);

/** The squares of black that have a move after 1. e4: the pawns, the knights, as at the start. */
const BLACK_FIRST_MOVERS = Object.freeze([
  ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((file) => `${file}7`),
  'b8',
  'g8',
]);

/** The pawn of b7, after `BEFORE_PROMOTION`, takes the rook of a8 and reaches its last rank. */
const PROMOTING_MOVE = Object.freeze({ from: 'b7', to: 'a8' });

/** The title of the promotion choice, which names its dialog. */
const PROMOTION_TITLE = 'Promouvoir le pion en';

/** The name of the button of the queen, in the promotion choice. */
const QUEEN_BUTTON_NAME = 'Dame';

/**
 * Opening moves after which the pawn of e4 can go to e5, an empty square, or take on d5, so that
 * once selected it shows a dot and a ring.
 */
const CAPTURE_OPENING = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'd7', to: 'd5' },
]);

/** The pawn of e4, after `CAPTURE_OPENING`, and the squares it can move to. */
const CAPTURING_PAWN = Object.freeze({ square: 'e4', targets: ['d5', 'e5'] });

/** The squares of white that have a move after `CAPTURE_OPENING`. */
const WHITE_MOVERS_AFTER_CAPTURE_OPENING = Object.freeze([
  'a2',
  'b2',
  'c2',
  'd2',
  'f2',
  'g2',
  'h2',
  'b1',
  'g1',
  'd1',
  'e1',
  'f1',
  'e4',
]);

/** The level of the computer that thinks long enough, 3 s over each move, to read the board. */
const SLOW_LEVEL_NAME = 'Niveau 8, Grand maître';

/** How long the real engine may take to answer on a slow runner. */
const ENGINE_REPLY_TIMEOUT_MS = 20_000;

/** The endings of a local game, after which no piece plays until a new game. */
const ENDINGS = Object.freeze([
  { name: 'a checkmate', moves: FOOLS_MATE },
  { name: 'a draw by repetition, whose pieces could still move', moves: REPETITION },
]);

/** The name of the button of the end of game card that starts a new game. */
const NEW_GAME_BUTTON_NAME = 'Rejouer';

/**
 * Turns moves in UCI into the squares that a player presses.
 *
 * @param {readonly string[]} ucis The moves, such as `'e2e4'`.
 * @returns {{ from: string, to: string }[]} The square of each piece and its destination.
 */
function toBoardMoves(ucis) {
  return ucis.map((uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4) }));
}

/**
 * Reads the cursor of each square of the board that does not show the arrow, as the browser
 * computes it, so without hovering it: a touch screen computes it too.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<Record<string, string>>} The cursor of each such square, by square.
 */
function readHandSquares(page) {
  return page.evaluate((arrow) => {
    const cursors = [...document.querySelectorAll('[data-square]')].map((square) => [
      square.dataset.square,
      getComputedStyle(square).cursor,
    ]);
    return Object.fromEntries(cursors.filter(([, cursor]) => cursor !== arrow));
  }, ARROW_CURSOR);
}

/**
 * Gives each of the squares one cursor, as `readHandSquares` reads them.
 *
 * @param {object} params
 * @param {readonly string[]} params.squares The squares.
 * @param {string} params.cursor Their cursor.
 * @returns {Record<string, string>} The cursor of each square, by square.
 */
function withCursor({ squares, cursor }) {
  return Object.fromEntries(squares.map((square) => [square, cursor]));
}

/**
 * Checks, until it holds, which squares of the board show a cursor other than the arrow.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {Record<string, string>} params.cursors The cursor of each such square, by square; an
 *   empty object for a board that shows the arrow alone.
 * @param {number} [params.timeout] How long the board may take to show them, in milliseconds;
 *   the timeout of `expect` without it.
 * @returns {Promise<void>} Resolves once the board shows them.
 */
function expectHandSquares({ page, cursors, timeout }) {
  return expect.poll(() => readHandSquares(page), { timeout }).toEqual(cursors);
}

/**
 * Chooses a level and white in the settings of a game against the computer, then starts it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.level The name of the radio of the level, such as `Niveau 1, Débutant`.
 * @returns {Promise<void>} Resolves once the game shows.
 */
async function startComputerGameAsWhite({ page, level }) {
  await page.goto(ROUTE_PATHS.computerSettings);
  await press(page.getByRole('radio', { name: level }));
  await press(page.getByRole('radio', { name: 'Blancs' }));
  await press(page.getByRole('button', { name: /^Commencer/ }));
  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));
}

test('shows the open hand on the pieces that can move, the arrow elsewhere', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);

  await expectHandSquares({
    page,
    cursors: withCursor({ squares: WHITE_FIRST_MOVERS, cursor: PLAYABLE_CURSOR }),
  });

  await playBoardMoves({ page, moves: CAPTURE_OPENING.slice(0, 1) });

  await expectHandSquares({
    page,
    cursors: withCursor({ squares: BLACK_FIRST_MOVERS, cursor: PLAYABLE_CURSOR }),
  });
});

test('shows the hand on the squares that the selected piece can move to, empty or taken', async ({
  page,
}) => {
  await page.goto(ROUTE_PATHS.localGame);
  await playBoardMoves({ page, moves: CAPTURE_OPENING });

  await press(getBoardSquare({ page, square: CAPTURING_PAWN.square }));

  await expectHandSquares({
    page,
    cursors: {
      ...withCursor({ squares: WHITE_MOVERS_AFTER_CAPTURE_OPENING, cursor: PLAYABLE_CURSOR }),
      ...withCursor({ squares: CAPTURING_PAWN.targets, cursor: TARGET_CURSOR }),
    },
  });

  await press(getBoardSquare({ page, square: CAPTURING_PAWN.square }));

  await expectHandSquares({
    page,
    cursors: withCursor({ squares: WHITE_MOVERS_AFTER_CAPTURE_OPENING, cursor: PLAYABLE_CURSOR }),
  });
});

test('shows no hand on the moves of the selected piece that the settings hide', async ({
  page,
}) => {
  await page.goto(ROUTE_PATHS.localGame);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [SETTINGS_STORAGE_KEY, serializeSettings({ ...DEFAULT_SETTINGS, showsLegalMoves: false })]
  );
  await page.reload();
  await playBoardMoves({ page, moves: CAPTURE_OPENING });

  await press(getBoardSquare({ page, square: CAPTURING_PAWN.square }));

  await expect(getBoardSquare({ page, square: CAPTURING_PAWN.square })).toHaveAccessibleName(
    /sélectionnée/
  );
  await expectHandSquares({
    page,
    cursors: withCursor({ squares: WHITE_MOVERS_AFTER_CAPTURE_OPENING, cursor: PLAYABLE_CURSOR }),
  });
});

test('shows no hand while a promotion waits for its piece', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_PROMOTION });
  await playBoardMoves({ page, moves: [PROMOTING_MOVE] });
  const choice = page.getByRole('dialog', { name: PROMOTION_TITLE });
  await expect(choice).toBeVisible();

  await expectHandSquares({ page, cursors: {} });

  await press(choice.getByRole('button', { name: QUEEN_BUTTON_NAME, exact: true }));

  await expect(choice).toBeHidden();
  await expect.poll(() => readHandSquares(page)).not.toEqual({});
  const cursors = await readHandSquares(page);
  expect(new Set(Object.values(cursors))).toEqual(new Set([PLAYABLE_CURSOR]));
  expect(cursors[PROMOTING_MOVE.to]).toBeUndefined();
});

test('shows no hand while the computer thinks, then on the pieces of the player', async ({
  page,
}) => {
  await startComputerGameAsWhite({ page, level: SLOW_LEVEL_NAME });
  await expectHandSquares({
    page,
    cursors: withCursor({ squares: WHITE_FIRST_MOVERS, cursor: PLAYABLE_CURSOR }),
  });

  await playBoardMoves({ page, moves: CAPTURE_OPENING.slice(0, 1) });

  await expect(page.getByText(COMPUTER_TEXTS.thinking, { exact: true })).toBeVisible();
  await expectHandSquares({ page, cursors: {} });

  const playerTurn = page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true });
  await expect(playerTurn).toBeVisible({ timeout: ENGINE_REPLY_TIMEOUT_MS });
  await expect.poll(() => readHandSquares(page)).not.toEqual({});
  const cursors = await readHandSquares(page);
  expect(new Set(Object.values(cursors))).toEqual(new Set([PLAYABLE_CURSOR]));
});

for (const ending of ENDINGS) {
  test(`shows no hand after ${ending.name}, until a new game`, async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);

    await playBoardMoves({ page, moves: toBoardMoves(ending.moves) });

    const newGame = page.getByRole('button', { name: NEW_GAME_BUTTON_NAME, exact: true });
    await expect(newGame).toBeVisible();
    await expectHandSquares({ page, cursors: {} });

    await press(newGame);

    await expectHandSquares({
      page,
      cursors: withCursor({ squares: WHITE_FIRST_MOVERS, cursor: PLAYABLE_CURSOR }),
    });
  });
}

test('shows the closed hand on the whole board while a piece is dragged', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await page.getByRole('grid', { name: 'Échiquier' }).scrollIntoViewIfNeeded();
  const target = await getBoardSquare({ page, square: 'f3' }).boundingBox();
  const point = { x: target.x + target.width / 2, y: target.y + target.height / 2 };

  const letGo = await holdPieceAtPoint({ page, from: 'g1', point });

  const everySquare = await page
    .locator('[data-square]')
    .evaluateAll((squares) => squares.map((square) => square.dataset.square));
  await expectHandSquares({
    page,
    cursors: withCursor({ squares: everySquare, cursor: DRAG_CURSOR }),
  });

  await letGo();

  await expect(getBoardSquare({ page, square: 'f3' })).toHaveAccessibleName('f3, cavalier blanc');
  await expectHandSquares({
    page,
    cursors: withCursor({ squares: BLACK_FIRST_MOVERS, cursor: PLAYABLE_CURSOR }),
  });
});
