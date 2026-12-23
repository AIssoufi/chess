import { expect, test } from '@playwright/test';
import { PHONE_LAYOUT_QUERY } from '../../../apps/web/src/constants/layout.js';
import { SAVED_GAME_KEY } from '../../../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../../../apps/web/src/game/saved-game/utils.js';
import { ROUTE_PATHS } from '../../../apps/web/src/routes/constants.js';
import { SQUARE_COUNT } from '../board/constants.js';
import { press } from '../board/utils.js';

/**
 * Finds a square of the board of a game of the app.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square, from `a1` to `h8`.
 * @returns {import('@playwright/test').Locator} The cell of the square.
 */
export function getBoardSquare({ page, square }) {
  return page.locator(`[data-square="${square}"]`);
}

/**
 * Plays moves by pressing the square of each piece, then its destination, as a player would.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly { from: string, to: string }[]} params.moves The moves, in the order played.
 * @returns {Promise<void>} Resolves once the last move is played.
 */
export async function playBoardMoves({ page, moves }) {
  for (const { from, to } of moves) {
    await press(getBoardSquare({ page, square: from }));
    await press(getBoardSquare({ page, square: to }));
  }
}

/**
 * Tells whether the page lays the game out for a phone, under the 720 px of `PHONE_LAYOUT_QUERY`.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<boolean>} `true` under 720 px.
 */
export function isPhoneLayout(page) {
  return page.evaluate((query) => matchMedia(query).matches, PHONE_LAYOUT_QUERY);
}

/**
 * Checks the list of every move: in the side panel of a desktop, or on a phone in the sheet that
 * « Coups » of the action bar opens, which the check closes again with its grip.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string | RegExp} params.text The text of the list, or a part of it, or its pattern.
 * @param {boolean} [params.isPart] Whether `text` is only a part of the list.
 * @param {number} [params.timeout] How long the list may take to show it, in milliseconds, such
 *   as the time of a reply of the engine; the timeout of `expect` without it.
 */
export async function expectMoveList({ page, text, isPart = false, timeout }) {
  const isPhone = await isPhoneLayout(page);
  if (isPhone) await press(page.getByRole('button', { name: 'Coups', exact: true }));

  const list = page.getByRole('list', { name: 'Coups' });
  if (isPart) await expect(list).toContainText(text, { timeout });
  else await expect(list).toHaveText(text, { timeout });

  if (!isPhone) return;
  const sheet = page.getByRole('dialog', { name: 'Coups' });
  await press(sheet.getByRole('button', { name: 'Fermer' }));
  await expect(sheet).toBeHidden();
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
export async function getGameAction({ page, name }) {
  const actions = (await isPhoneLayout(page))
    ? page.getByRole('navigation', { name: 'Actions de partie' })
    : page.getByRole('complementary');
  return actions.getByRole('button', { name, exact: true });
}

/**
 * Opens a page of the site with the texts that an earlier visit left in `localStorage`.
 *
 * A script of the page writes them before the app reads them, so that the page opens once. A
 * page left right after its load cuts what it still loads, the font of the pieces that React
 * preloads as it renders or the icons of the page: Firefox logs a file that the service worker was
 * still serving it as an error of the page, « A ServiceWorker intercepted the request and
 * encountered an unexpected error » (#482).
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.path The address to open.
 * @param {Readonly<Record<string, string>>} params.texts The text of each key.
 */
export async function openPageWithKeptTexts({ page, path, texts }) {
  const storageScript = await page.addInitScript((entries) => {
    for (const [key, value] of entries) localStorage.setItem(key, value);
  }, Object.entries(texts));
  try {
    await page.goto(path);
  } finally {
    await storageScript.dispose();
  }
}

/**
 * Opens the local game after the moves of an earlier visit, which `localStorage` keeps as the
 * former page kept them, and waits for its screen: `page.goto` waits for `load`, and React may
 * render the screen just after it, its board and its layers with it (#479).
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {readonly string[]} params.moves The moves in UCI.
 */
export async function openKeptGame({ page, moves }) {
  await openPageWithKeptTexts({
    page,
    path: ROUTE_PATHS.localGame,
    texts: { [SAVED_GAME_KEY]: serializeSavedGame({ moves: [...moves] }) },
  });
  await expect(page.locator('[data-square]')).toHaveCount(SQUARE_COUNT);
}

/**
 * How many steps a drag takes to its point, so that the piece follows the pointer as a hand
 * moves it.
 */
const DRAG_STEPS = 8;

/**
 * How long a finger holds still on its point before it leaves the screen, in milliseconds: past
 * the 40 ms after which Chromium takes a pointer for stopped, so that a drag ends without a fling.
 */
const FINGER_HOLD_MS = 150;

/**
 * Finds the center of an element on the screen, from the top left corner of the window.
 *
 * @param {import('@playwright/test').Locator} locator The element.
 * @returns {Promise<{ x: number, y: number }>} Its center, in CSS pixels.
 */
async function getCenter(locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element to drag from or to is not on the screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Lists the points that a pointer goes through from one point to another, in even steps.
 *
 * @param {object} params
 * @param {{ x: number, y: number }} params.start Where it starts.
 * @param {{ x: number, y: number }} params.end Where it ends.
 * @returns {{ x: number, y: number }[]} The points after the start, the end included.
 */
function getDragPath({ start, end }) {
  return Array.from({ length: DRAG_STEPS }, (_, index) => {
    const share = (index + 1) / DRAG_STEPS;
    return { x: start.x + (end.x - start.x) * share, y: start.y + (end.y - start.y) * share };
  });
}

/**
 * Drags with a finger, through the DevTools protocol of Chromium, whose touches go through the
 * browser as a real finger's do: a square that lets the page scroll under a finger would cancel
 * the drag. The finger stays on the screen at its end until the returned function lifts it, after
 * it held still there, as a player who sets a piece down does: lifted while it still moves, it
 * flings, and Chromium on Linux then takes the next tap, within a few hundred milliseconds, for
 * the stop of that fling, without a click (measured on the CI for #317).
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {{ x: number, y: number }} params.start Where the finger touches the screen.
 * @param {{ x: number, y: number }} params.end Where it stays.
 * @returns {Promise<() => Promise<void>>} Lifts the finger off the screen at its end.
 */
async function holdWithFinger({ page, start, end }) {
  const session = await page.context().newCDPSession(page);
  const touch = (type, point) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await touch('touchStart', start);
  for (const point of getDragPath({ start, end })) await touch('touchMove', point);
  return async () => {
    await page.waitForTimeout(FINGER_HOLD_MS);
    await touch('touchMove', end);
    await touch('touchEnd', null);
    await session.detach();
  };
}

/**
 * Drags with the mouse, its button held down from the start to the end, until the returned
 * function lets it go.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {{ x: number, y: number }} params.start Where the button goes down.
 * @param {{ x: number, y: number }} params.end Where it stays down.
 * @returns {Promise<() => Promise<void>>} Lets the button go up at the end.
 */
async function holdWithMouse({ page, start, end }) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: DRAG_STEPS });
  return () => page.mouse.up();
}

/**
 * Drags the piece of a square of the board of a game to a point of the screen, and holds it
 * there, as a player of the running project would: with a finger on the touch screens of
 * Chromium, with the mouse elsewhere, WebKit having no way to send a touch but a tap.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.from The square of the piece.
 * @param {{ x: number, y: number }} params.point Where to hold it, in CSS pixels from the top left
 *   corner of the window.
 * @returns {Promise<() => Promise<void>>} Lets go of the piece there.
 */
export async function holdPieceAtPoint({ page, from, point }) {
  const start = await getCenter(getBoardSquare({ page, square: from }));
  const isTouchProject = Boolean(test.info().project.use.hasTouch);
  const isChromium = page.context().browser()?.browserType().name() === 'chromium';
  const isChromiumFinger = isTouchProject && isChromium;
  if (isChromiumFinger) return holdWithFinger({ page, start, end: point });
  return holdWithMouse({ page, start, end: point });
}

/**
 * Drags the piece of a square of the board of a game to a point of the screen, and lets go of it
 * there, as `holdPieceAtPoint` holds it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.from The square of the piece.
 * @param {{ x: number, y: number }} params.point Where to let go of it, in CSS pixels from the
 *   top left corner of the window.
 * @returns {Promise<void>} Resolves once the piece is let go.
 */
export async function dragPieceToPoint({ page, from, point }) {
  const letGo = await holdPieceAtPoint({ page, from, point });
  await letGo();
}

/**
 * Drags the piece of a square of the board of a game to the center of another square, as
 * `dragPieceToPoint` does.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.from The square of the piece.
 * @param {string} params.to The square to drop it on.
 * @returns {Promise<void>} Resolves once the piece is let go.
 */
export async function dragPiece({ page, from, to }) {
  await page.getByRole('grid', { name: 'Échiquier' }).scrollIntoViewIfNeeded();
  const point = await getCenter(getBoardSquare({ page, square: to }));
  await dragPieceToPoint({ page, from, point });
}
