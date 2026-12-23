import { PROMOTION_TEXTS } from '../apps/web/src/components/PromotionChooser/constants.js';
import { ENGINE_FILES, ENGINE_FOLDER } from '../apps/web/src/engine/constants.js';
import { SAVED_COMPUTER_GAME_KEY } from '../apps/web/src/game/saved-computer-game/constants.js';
import { serializeSavedComputerGame } from '../apps/web/src/game/saved-computer-game/utils.js';
import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { COMPUTER_TEXTS } from '../apps/web/src/game/sources/computer/constants.js';
import { BEFORE_PROMOTION, FOOLS_MATE } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { SQUARE_COUNT } from './helpers/board/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import {
  expectMoveList,
  getBoardSquare,
  openPageWithKeptTexts,
  playBoardMoves,
} from './helpers/game-screen/utils.js';
import { waitForServiceWorker } from './helpers/web/utils.js';

/** How long the real engine may take to answer on a slow runner, level 8 thinking 3 s. */
const ENGINE_REPLY_TIMEOUT_MS = 20_000;

/** Longer than level 8 thinks, for a second move of the computer to show if it came. */
const SECOND_MOVE_WAIT_MS = 4000;

/** The first move of white. */
const FIRST_MOVE = Object.freeze({ from: 'e2', to: 'e4' });

/** 1. e4 and a single reply of black, as the move list reads. */
const ONE_REPLY = /^1\.e4\S+$/;

/** The move of the pawn of b7, which takes the rook of a8 and promotes after `BEFORE_PROMOTION`. */
const PROMOTING_CAPTURE = Object.freeze({ from: 'b7', to: 'a8' });

/** Kept games that the app cannot go on with, each with what makes it so. */
const UNPLAYABLE_GAMES = Object.freeze([
  { name: 'a text that is not JSON', text: '{"version":1,"level":4' },
  {
    name: 'a format of another version',
    text: '{"version":2,"level":4,"playerColor":"white","moves":[]}',
  },
  {
    name: 'a level outside 1 to 8',
    text: '{"version":1,"level":9,"playerColor":"white","moves":[]}',
  },
  {
    name: 'an illegal move',
    text: '{"version":1,"level":4,"playerColor":"white","moves":["e2e5"]}',
  },
]);

/** The ways to leave the page of the game that cut the requests of its engine. */
const WAYS_TO_LEAVE = Object.freeze([
  { name: 'reloads', leave: (page) => page.reload() },
  { name: 'opens another page', leave: (page) => page.goto(ROUTE_PATHS.localGame) },
]);

/** The address of a route, at the end of the address of the page. */
function endsWith(path) {
  return new RegExp(`${path}$`);
}

/**
 * Opens the game against the computer that an earlier visit left, the player with white.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {readonly string[]} params.moves The moves in UCI.
 * @param {number} [params.level] The level of the computer.
 */
async function openKeptComputerGame({ page, moves, level = 1 }) {
  const text = serializeSavedComputerGame({ level, playerColor: 'white', moves: [...moves] });
  await openPageWithKeptTexts({
    page,
    path: ROUTE_PATHS.computerGame,
    texts: { [SAVED_COMPUTER_GAME_KEY]: text },
  });
  await expect(page.locator('[data-square]')).toHaveCount(SQUARE_COUNT);
}

/**
 * Starts a game from the settings.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the settings.
 * @param {string} params.level The name of the radio of the level.
 * @param {string} params.color The name of the radio of the color.
 */
async function startFromSettings({ page, level, color }) {
  await press(page.getByRole('radio', { name: level }));
  await press(page.getByRole('radio', { name: color }));
  await press(page.getByRole('button', { name: /^Commencer/ }));
  await expect(page).toHaveURL(endsWith(ROUTE_PATHS.computerGame));
}

/** Waits until the computer has answered and the player is to move. */
async function expectPlayerTurn(page) {
  await expect(page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true })).toBeVisible({
    timeout: ENGINE_REPLY_TIMEOUT_MS,
  });
}

/**
 * Reads the game that the screen shows: the name of each square, which says its piece, from the
 * top of the board, and the text of each player strip, which says the level of the computer.
 */
async function readShownGame(page) {
  const cells = page.locator('[data-square]');
  await expect(cells).toHaveCount(SQUARE_COUNT);
  const squares = await cells.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('aria-label'))
  );
  const players = await page.locator('.player-strip').allTextContents();
  return { squares, players };
}

test('finds the game after a reload, in a new tab and from the home', async ({ page, context }) => {
  await page.goto(ROUTE_PATHS.computerSettings);
  await startFromSettings({ page, level: 'Niveau 2', color: 'Noirs' });
  await expectPlayerTurn(page);
  const shownGame = await readShownGame(page);

  await page.reload();
  await expectPlayerTurn(page);
  expect(await readShownGame(page)).toEqual(shownGame);

  const tab = await context.newPage();
  await page.close();
  await tab.goto(ROUTE_PATHS.computerGame);
  await expectPlayerTurn(tab);
  expect(await readShownGame(tab)).toEqual(shownGame);

  await waitForServiceWorker(tab);
  await tab.goto(ROUTE_PATHS.home);
  await press(tab.getByRole('link', { name: 'Défier l’ordinateur' }));
  await expect(tab).toHaveURL(endsWith(ROUTE_PATHS.computerGame));
  await expectPlayerTurn(tab);
  expect(await readShownGame(tab)).toEqual(shownGame);
});

test('has the computer play its move once after a reload while it thinks', async ({ page }) => {
  await page.goto(ROUTE_PATHS.computerSettings);
  await waitForServiceWorker(page);
  await startFromSettings({ page, level: 'Niveau 8, Grand maître', color: 'Blancs' });
  await playBoardMoves({ page, moves: [FIRST_MOVE] });
  await expect(page.getByText(COMPUTER_TEXTS.thinking, { exact: true })).toBeVisible();

  await page.reload();

  await expectMoveList({ page, text: ONE_REPLY, timeout: ENGINE_REPLY_TIMEOUT_MS });
  const shownGame = await readShownGame(page);
  await page.waitForTimeout(SECOND_MOVE_WAIT_MS);
  expect(await readShownGame(page)).toEqual(shownGame);
  await expectPlayerTurn(page);
});

test('replaces the kept game with the one that the settings start', async ({ page }) => {
  await openKeptComputerGame({ page, moves: ['e2e4', 'e7e5'] });
  await waitForServiceWorker(page);
  await expectMoveList({ page, text: '1.e4e5' });

  await press(page.getByRole('link', { name: 'Changer' }));
  await expect(page).toHaveURL(endsWith(ROUTE_PATHS.computerSettings));
  await startFromSettings({ page, level: 'Niveau 3', color: 'Blancs' });

  await expect(getBoardSquare({ page, square: 'e2' })).toHaveAccessibleName('e2, pion blanc');
  await playBoardMoves({ page, moves: [{ from: 'd2', to: 'd4' }] });
  await expectPlayerTurn(page);
  const newGame = await readShownGame(page);
  expect(newGame.players.join()).toContain('niveau 3');
  await page.reload();
  await expectPlayerTurn(page);
  expect(await readShownGame(page)).toEqual(newGame);
});

test('shows a finished game without its card, then the home opens the settings', async ({
  page,
}) => {
  await openKeptComputerGame({ page, moves: FOOLS_MATE });
  await waitForServiceWorker(page);

  await expect(page.getByText(COMPUTER_TEXTS.loss, { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: COMPUTER_TEXTS.loss })).toHaveCount(0);
  await expect(getBoardSquare({ page, square: 'h4' })).toHaveAccessibleName(/^h4, dame noire/);

  await page.goto(ROUTE_PATHS.home);
  await press(page.getByRole('link', { name: 'Défier l’ordinateur' }));
  await expect(page).toHaveURL(endsWith(ROUTE_PATHS.computerSettings));
});

test('puts the pawn back when the page reloads during the choice of its piece', async ({
  page,
}) => {
  await openKeptComputerGame({ page, moves: BEFORE_PROMOTION });
  await waitForServiceWorker(page);
  await playBoardMoves({ page, moves: [PROMOTING_CAPTURE] });
  const choice = page.getByRole('dialog', { name: PROMOTION_TEXTS.title });
  await expect(choice).toBeVisible();

  await page.reload();

  await expect(getBoardSquare({ page, square: 'b7' })).toHaveAccessibleName('b7, pion blanc');
  await expect(choice).toHaveCount(0);
  await playBoardMoves({ page, moves: [PROMOTING_CAPTURE] });
  await press(choice.getByRole('button', { name: 'Dame' }));
  await expect(getBoardSquare({ page, square: 'a8' })).toHaveAccessibleName(/^a8, dame blanche/);
});

test('keeps the local game and the game against the computer apart', async ({ page }) => {
  await openPageWithKeptTexts({
    page,
    path: ROUTE_PATHS.localGame,
    texts: {
      [SAVED_GAME_KEY]: serializeSavedGame({ moves: ['d2d4'] }),
      [SAVED_COMPUTER_GAME_KEY]: serializeSavedComputerGame({
        level: 1,
        playerColor: 'white',
        moves: ['e2e4', 'e7e5'],
      }),
    },
  });
  await expectMoveList({ page, text: '1.d4' });
  await playBoardMoves({ page, moves: [{ from: 'd7', to: 'd5' }] });
  await expectMoveList({ page, text: '1.d4d5' });
  await waitForServiceWorker(page);

  await page.goto(ROUTE_PATHS.computerGame);
  await expectMoveList({ page, text: '1.e4e5' });

  await waitForServiceWorker(page);
  await page.goto(ROUTE_PATHS.localGame);
  await expectMoveList({ page, text: '1.d4d5' });
});

test.describe('while the engine loads', () => {
  // The service worker would answer the request of the engine in place of `route` (ADR 0007).
  test.use({ serviceWorkers: 'block' });

  for (const { name, leave } of WAYS_TO_LEAVE) {
    test(`causes no error when the player ${name}`, async ({ page }) => {
      const wasmPath = `/${ENGINE_FOLDER}/${ENGINE_FILES.wasm}`;
      const engineRequest = page.waitForRequest(`**${wasmPath}`);
      // Never answered: the page is left while the engine loads, however fast the machine is.
      await page.route(`**${wasmPath}`, () => {});
      await openKeptComputerGame({ page, moves: ['e2e4', 'e7e5'] });
      await engineRequest;

      await leave(page);

      // The fixture `pageErrors` fails the test on the error that WebKit reported here (#538).
      await expect(page.locator('[data-square]')).toHaveCount(SQUARE_COUNT);
    });
  }
});

for (const { name, text } of UNPLAYABLE_GAMES) {
  test(`opens the settings from ${name}, then starts a new game`, async ({ page }) => {
    await openPageWithKeptTexts({
      page,
      path: ROUTE_PATHS.computerGame,
      texts: { [SAVED_COMPUTER_GAME_KEY]: text },
    });

    await expect(page).toHaveURL(endsWith(ROUTE_PATHS.computerSettings));
    await startFromSettings({ page, level: 'Niveau 1, Débutant', color: 'Blancs' });
    await expectPlayerTurn(page);
  });
}
