import { parseUci } from '@chess/rules';
import { SIGNED_IN_STORAGE_KEY } from '../apps/web/src/account/constants.js';
import { ACCOUNT_ENTRY_TEXTS } from '../apps/web/src/App/AppShell/AppHeader/AccountEntry/constants.js';
import { SUB_PAGES } from '../apps/web/src/App/AppShell/AppHeader/constants.js';
import { BACK_LABEL } from '../apps/web/src/App/AppShell/AppHeader/SubPageTitle/constants.js';
import { THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { FOOLS_MATE } from '../apps/web/src/game/test-utils.js';
import { GAMES_API_PATH } from '../apps/web/src/history/constants.js';
import { buildGame, buildGames } from '../apps/web/src/history/test-utils.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../apps/web/src/routes/constants.js';
import { HISTORY_TEXTS } from '../apps/web/src/routes/History/constants.js';
import { OFFLINE_TEXTS } from '../apps/web/src/routes/Offline/constants.js';
import { SIGN_IN_TEXTS } from '../apps/web/src/routes/SignIn/constants.js';
import { MENU_BUTTON_NAME } from './helpers/account/constants.js';
import { answerAccountApi } from './helpers/account/utils.js';
import { SQUARE_COUNT } from './helpers/board/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { playBoardMoves } from './helpers/game-screen/utils.js';
import { SITE_URL } from './helpers/server/constants.js';
import { expectReadableTexts, readPageTexts } from './helpers/web/utils.js';

/** One game more than a page of the history holds. */
const ELEVEN_GAMES = Object.freeze(buildGames(11));

/** A game of every result and of the longest ending, the last to end first. */
const EVERY_RESULT = Object.freeze([
  buildGame({ id: 'win' }),
  buildGame({ id: 'loss', result: 'black', endReason: 'resignation' }),
  buildGame({ id: 'draw', result: 'draw', endReason: 'insufficient-material' }),
  buildGame({ id: 'white', mode: 'local', level: null, playerColor: null }),
  buildGame({ id: 'black', mode: 'local', level: null, playerColor: null, result: 'black' }),
]);

/** The window of the « Historique » artboard. */
const WIDE_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

/** The window of the « Mobile historique » artboard. */
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** Both artboards, and the narrowest window of each of the two layouts. */
const LAYOUT_VIEWPORTS = Object.freeze([
  WIDE_VIEWPORT,
  Object.freeze({ width: 720, height: 900 }),
  PHONE_VIEWPORT,
  Object.freeze({ width: 320, height: 568 }),
]);

/**
 * What is left at least on each side of « Afficher 10 parties de plus » in the window of the phone:
 * the mockup leaves 72 px, less where a font draws the text wider.
 */
const MIN_BUTTON_SIDE_SPACE_PX = 40;

/** How far two equal lengths may be from each other once the browser has rounded them. */
const ROUNDING_PX = 1;

/** What the player types in the sign-in; the API of the tests takes any address and password. */
const CREDENTIALS = Object.freeze({ email: 'issoufi@exemple.fr', password: 'echecs2026' });

/** The header of a phone on the history. */
const HISTORY_SUB_PAGE = SUB_PAGES.find(({ path }) => path === ROUTE_PATHS.history);

/** Gives the full address of a path of the site. */
function toUrl(path) {
  return new URL(path, SITE_URL).href;
}

/**
 * Finds the rows of the games, in the table of a wide window or in the list of a phone.
 *
 * @param {import('@playwright/test').Page} page The page of the history.
 * @returns {import('@playwright/test').Locator} The rows, the last game to end first.
 */
function getGameRows(page) {
  return page.locator('.history > .game-table tbody tr, .history > .game-list li');
}

/** Measures where an element starts in the page and how high it is, in pixels. */
async function measureHeights(locator) {
  const { y: top, height } = await locator.boundingBox();
  return { top, height };
}

/**
 * Holds the answers of the API that give the games, so that the page keeps its skeleton. Called
 * after `answerAccountApi`, which answers once they are released.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<() => void>} What releases the answers.
 */
async function holdGames(page) {
  const { promise: released, resolve: release } = Promise.withResolvers();
  await page.route(`${toUrl(GAMES_API_PATH)}*`, async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}

/** Finds the finished games that the page sent to the account, in order. */
function getSentGames(api) {
  return api.requests.filter(({ path, body }) => path === GAMES_API_PATH && body !== null);
}

/**
 * Plays a whole local game that black wins by checkmate, on the board.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
async function finishLocalGame(page) {
  await page.goto(ROUTE_PATHS.localGame);
  await expect(page.locator('[data-square]')).toHaveCount(SQUARE_COUNT);
  await playBoardMoves({ page, moves: FOOLS_MATE.map(parseUci) });
}

/**
 * Types the credentials of the player in the sign-in screen that shows, then sends them.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
async function signIn(page) {
  const panel = page.getByRole('tabpanel');
  await panel.getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel }).fill(CREDENTIALS.email);
  await panel.getByLabel(SIGN_IN_TEXTS.passwordLabel, { exact: true }).fill(CREDENTIALS.password);
  await panel.getByRole('button', { name: SIGN_IN_TEXTS.signIn }).click();
}

/**
 * Reloads the page of a finished game, then waits until it shows the game and knows the player:
 * from then on, the page could give the game to the account.
 *
 * @param {import('@playwright/test').Page} page The page, with a signed-in player.
 */
async function reloadSignedInGame(page) {
  await page.reload();
  await expect(page.locator('[data-square]')).toHaveCount(SQUARE_COUNT);
  await expect(
    page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME })
  ).toBeVisible();
}

/**
 * Opens the menu of the account in the header and presses one of its items.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page, with a signed-in player.
 * @param {string} params.name The name of the item.
 */
async function pressMenuItem({ page, name }) {
  await press(page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME }));
  await press(page.getByRole('menuitem', { name }));
}

// The service worker would answer in place of `answerAccountApi`, which sees only the page.
test.use({ serviceWorkers: 'block' });

test.describe('on a computer', () => {
  test.use({ viewport: WIDE_VIEWPORT });

  test('shows ten games a page, the last to end first', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
    await page.goto(ROUTE_PATHS.history);

    const rows = getGameRows(page);
    await expect(rows).toHaveCount(10);
    await expect(rows.first()).toContainText(/Victoire.*Ordinateur niv\.\s1.*Ordinateur.*Mat/);
    await expect(page.getByText('Page 1 sur 2')).toBeVisible();

    await press(page.getByRole('button', { name: HISTORY_TEXTS.next }));

    await expect(page.getByText('Page 2 sur 2')).toBeVisible();
    await expect(rows).toHaveCount(1);

    await press(page.getByRole('button', { name: HISTORY_TEXTS.previous }));
    await expect(rows).toHaveCount(10);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('adds the next games under the first ten', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
    await page.goto(ROUTE_PATHS.history);

    const rows = getGameRows(page);
    await expect(rows).toHaveCount(10);
    await expect(page.getByText('10 sur 11')).toBeVisible();

    const showMore = page.getByRole('button', { name: 'Afficher 10 parties de plus' });
    await press(showMore);

    await expect(rows).toHaveCount(11);
    await expect(page.getByText('11 sur 11')).toBeVisible();
    await expect(showMore).toHaveCount(0);
  });

  test('centers the button of the next games, at the width of its text', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
    await page.goto(ROUTE_PATHS.history);

    const list = await page.getByRole('list', { name: SCREEN_NAMES.history }).boundingBox();
    const button = await page.getByRole('button', { name: HISTORY_TEXTS.showMore }).boundingBox();

    const leftSpace = button.x - list.x;
    const rightSpace = list.x + list.width - (button.x + button.width);
    expect(leftSpace).toBeGreaterThan(MIN_BUTTON_SIDE_SPACE_PX);
    expect(Math.abs(leftSpace - rightSpace)).toBeLessThanOrEqual(ROUNDING_PX);
  });

  test('names the page in the header, with an arrow that leads back', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
    await page.goto(ROUTE_PATHS.history);

    const header = page.getByRole('banner');
    await expect(header.getByText(HISTORY_SUB_PAGE.title, { exact: true })).toBeVisible();
    await press(header.getByRole('link', { name: BACK_LABEL, exact: true }));

    await expect(page).toHaveURL(toUrl(HISTORY_SUB_PAGE.backPath));
  });
});

for (const viewport of LAYOUT_VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the width of the window, with no sideways scroll', async ({ page }) => {
      await answerAccountApi({ page, isSignedIn: true, games: EVERY_RESULT });
      await page.goto(ROUTE_PATHS.history);
      await expect(getGameRows(page)).toHaveCount(EVERY_RESULT.length);

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    });
  });
}

for (const viewport of [WIDE_VIEWPORT, PHONE_VIEWPORT]) {
  test.describe(`skeleton, ${viewport.width} px wide`, () => {
    test.use({ viewport });

    test('leaves its place to the games without moving them', async ({ page }) => {
      await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
      const releaseGames = await holdGames(page);
      await page.goto(ROUTE_PATHS.history);
      const shape = await measureHeights(page.locator('.history-skeleton__row').first());

      releaseGames();

      const rows = getGameRows(page);
      await expect(rows).toHaveCount(10);
      const row = await measureHeights(rows.first());
      expect(Math.abs(row.top - shape.top)).toBeLessThanOrEqual(ROUNDING_PX);
      expect(Math.abs(row.height - shape.height)).toBeLessThanOrEqual(ROUNDING_PX);
    });
  });
}

for (const theme of Object.values(THEMES)) {
  for (const viewport of [WIDE_VIEWPORT, PHONE_VIEWPORT]) {
    test.describe(`${theme} theme, ${viewport.width} px wide`, () => {
      test.use({ colorScheme: theme, viewport });

      test('keeps the texts of every result at WCAG AA', async ({ page }) => {
        await answerAccountApi({ page, isSignedIn: true, games: EVERY_RESULT });
        await page.goto(ROUTE_PATHS.history);
        await expect(getGameRows(page)).toHaveCount(EVERY_RESULT.length);

        expectReadableTexts({
          texts: await readPageTexts({ page, rootSelector: 'main' }),
          state: `the history, ${theme} theme, ${viewport.width} px wide`,
        });
      });
    });
  }
}

test('opens from the menu of the account, empty before the first game', async ({ page }) => {
  await answerAccountApi({ page, isSignedIn: true });
  await page.goto(ROUTE_PATHS.home);

  await pressMenuItem({ page, name: ACCOUNT_ENTRY_TEXTS.history });

  await expect(page).toHaveURL(toUrl(ROUTE_PATHS.history));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.history);
  await expect(page.getByText(HISTORY_TEXTS.emptyTitle)).toBeVisible();

  await press(page.getByRole('link', { name: HISTORY_TEXTS.play }));
  await expect(page).toHaveURL(toUrl(ROUTE_PATHS.home));
});

test('asks a visitor to sign in, then shows the history', async ({ page }) => {
  await answerAccountApi({ page, games: ELEVEN_GAMES });
  await page.goto(ROUTE_PATHS.history);
  await expect(page).toHaveURL(toUrl(ROUTE_PATHS.signIn));

  await signIn(page);

  await expect(page).toHaveURL(toUrl(ROUTE_PATHS.history));
  await expect(getGameRows(page)).toHaveCount(10);
});

test('leads home when the player signs out', async ({ page }) => {
  await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
  await page.goto(ROUTE_PATHS.history);
  await expect(getGameRows(page)).toHaveCount(10);

  await pressMenuItem({ page, name: ACCOUNT_ENTRY_TEXTS.signOut });

  await expect(page).toHaveURL(toUrl(ROUTE_PATHS.home));
  await expect(getGameRows(page)).toHaveCount(0);
});

test('says that the network is missing, then shows the games once it is back', async ({ page }) => {
  await answerAccountApi({ page, isSignedIn: true, games: ELEVEN_GAMES });
  // The page itself needs the network of the test, and Firefox fires no `online` event when
  // Playwright gives the network back: the browser only says that it has none.
  await page.addInitScript(() => {
    let isOnline = false;
    Object.defineProperty(Navigator.prototype, 'onLine', { get: () => isOnline });
    window.addEventListener('online', () => (isOnline = true), { capture: true });
  });
  await page.goto(ROUTE_PATHS.history);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(OFFLINE_TEXTS.heading);

  await page.evaluate(() => window.dispatchEvent(new Event('online')));

  await expect(getGameRows(page)).toHaveCount(10);
});

test('gives a finished game to the account once, even after a reload', async ({ page }) => {
  const api = await answerAccountApi({ page, isSignedIn: true });
  await finishLocalGame(page);
  await expect.poll(() => getSentGames(api)).toHaveLength(1);

  await reloadSignedInGame(page);
  await page.goto(ROUTE_PATHS.history);

  const rows = getGameRows(page);
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Noirs gagnent');
  await expect(rows).toContainText('Joueur local');
  await expect(rows).toContainText('Mat');
  expect(getSentGames(api)).toHaveLength(1);
});

test('never gives the account a game finished before the sign-in', async ({ page }) => {
  const api = await answerAccountApi({ page });
  await finishLocalGame(page);
  await expect(page.getByRole('region', { name: 'Les noirs gagnent' })).toBeVisible();

  api.isSignedIn = true;
  await page.evaluate((key) => localStorage.setItem(key, 'true'), SIGNED_IN_STORAGE_KEY);
  await reloadSignedInGame(page);
  await page.goto(ROUTE_PATHS.history);

  await expect(page.getByText(HISTORY_TEXTS.emptyTitle)).toBeVisible();
  expect(getSentGames(api)).toEqual([]);
});
