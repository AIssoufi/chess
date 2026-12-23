import { THEME_ATTRIBUTE, THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { COMPUTER_TEXTS } from '../apps/web/src/game/sources/computer/constants.js';
import { OFFLINE_CHOICES, OFFLINE_TEXTS } from '../apps/web/src/routes/Offline/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../apps/web/src/routes/Home/HomeHero/constants.js';
import { NOT_FOUND_TEXTS } from '../apps/web/src/routes/NotFound/constants.js';
import { press } from './helpers/board/utils.js';
import { letComputerMate } from './helpers/computer-mate/utils.js';
import { waitForEngine } from './helpers/engine/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';
import { DEFAULT_LINE_HEIGHT, FOCUS_RING, UNKNOWN_PATH_SAMPLE } from './helpers/web/constants.js';
import {
  expectReadableTexts,
  getNextElementKey,
  readBox,
  readFocusedElement,
  readPageTexts,
} from './helpers/web/utils.js';
import { SITE_URL } from './helpers/server/constants.js';

/**
 * How long the service worker may take to precache the app, its fonts and the engine (2.4 MB) on
 * a slow runner, then to take the page.
 */
const SERVICE_WORKER_TIMEOUT_MS = 30_000;

/** How long the strongest level of the engine may take over a move on a slow runner (3 s). */
const ENGINE_REPLY_TIMEOUT_MS = 20_000;

/**
 * How long a whole game against the strongest level may take: it mates in a few moves once f3 and
 * g4 open the king of the player, at 3 s each, in 9 to 46 s over 20 runs, which a busy runner may
 * double.
 */
const COMPUTER_GAME_TIMEOUT_MS = 240_000;

/** The fool's mate: black mates on its second move, each move as its two squares. */
const FOOLS_MATE = Object.freeze([
  Object.freeze({ from: 'f2', to: 'f3' }),
  Object.freeze({ from: 'e7', to: 'e5' }),
  Object.freeze({ from: 'g2', to: 'g4' }),
  Object.freeze({ from: 'd8', to: 'h4' }),
]);

/** The most moves of the player before the computer must have mated: it mates in a few. */
const MAX_PLAYER_MOVES = 40;

/** The name of the radio of the strongest level, which never misses a mate. */
const STRONGEST_LEVEL = 'Niveau 8, Grand maître';

/** The desktop of the « Hors ligne » artboard. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1440, height: 1000 });

/** Phone widths, from the widest under 720 px down to the narrowest supported one. */
const PHONE_VIEWPORTS = Object.freeze([
  Object.freeze({ width: 719, height: 900 }),
  Object.freeze({ width: 390, height: 844 }),
  Object.freeze({ width: 320, height: 568 }),
]);

/** The height of a large button of the design system, `control-lg`. */
const LARGE_BUTTON_HEIGHT_PX = 52;

/** The side margins of the screen under 720 px, `space-6`. */
const PHONE_SIDE_MARGIN_PX = 24;

/** The side of the tile that stands for the picture on a phone. */
const TILE_SIDE_PX = 72;

/** How many decimals the boxes of the layout are compared to, a hundredth of a pixel. */
const LAYOUT_PRECISION_DIGITS = 2;

/** The `browserName` of Firefox, which fires no `online` event when Playwright gives the network back. */
const FIREFOX = 'firefox';

/** The most presses of the next element key from the top of the page to « Réessayer ». */
const MAX_FOCUS_STEPS = 20;

/**
 * Visits the app once, as a player does before going offline, and waits until its service worker
 * has precached every file and controls the page, so that no request is left halfway when the
 * network goes.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} [params.path] The address of the visit, the home by default.
 * @returns {Promise<void>} Resolves once the page is under the service worker.
 */
async function visitOnce({ page, path = ROUTE_PATHS.home }) {
  await page.goto(path);
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, {
    timeout: SERVICE_WORKER_TIMEOUT_MS,
  });
}

/**
 * Cuts the network, then reloads the page, which the service worker serves, and waits until the
 * home screen shows, so that no request of the page is left halfway by the next navigation.
 *
 * @param {import('@playwright/test').Page} page The page, under the service worker.
 * @returns {Promise<void>} Resolves once the home screen shows.
 */
async function reloadOffline(page) {
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
}

/**
 * Finds the parts of the « Hors ligne » state that the tests read.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Record<string, import('@playwright/test').Locator>} Its parts.
 */
function findParts(page) {
  const main = page.getByRole('main');
  return {
    picture: main.locator('.offline-picture'),
    tile: main.locator('.offline__tile'),
    label: main.getByText(OFFLINE_TEXTS.label, { exact: true }),
    heading: main.getByRole('heading', { level: 1 }),
    explanation: main.getByText(OFFLINE_TEXTS.explanation, { exact: true }),
    retry: main.getByRole('button', { name: OFFLINE_TEXTS.retry }),
    choices: OFFLINE_CHOICES.map(({ title }) =>
      main.getByRole('link', { name: new RegExp(`^${title}`) })
    ),
  };
}

/**
 * Visits an address that no screen of phase 2 matches, then cuts the network once the service
 * worker controls the page, which turns the not-found screen into the « Hors ligne » state with no
 * reload.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<Record<string, import('@playwright/test').Locator>>} The parts of the state.
 */
async function openOfflineState(page) {
  await visitOnce({ page, path: UNKNOWN_PATH_SAMPLE });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NOT_FOUND_TEXTS.heading);
  await page.context().setOffline(true);
  const parts = findParts(page);
  await expect(parts.heading).toHaveText(OFFLINE_TEXTS.heading);
  return parts;
}

test.describe('after one visit, without a network', () => {
  test('loads the app again and plays a whole local game', async ({ page }) => {
    await visitOnce({ page });
    await reloadOffline(page);

    await page.goto(ROUTE_PATHS.localGame);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.localGame);

    await playBoardMoves({ page, moves: FOOLS_MATE });

    const card = page.getByRole('region', { name: 'Les noirs gagnent' });
    await expect(card).toContainText('Échec et mat en 2 coups.');
  });

  test('plays a whole game against the computer, whose engine the browser kept', async ({
    page,
  }) => {
    test.setTimeout(COMPUTER_GAME_TIMEOUT_MS);
    await visitOnce({ page });
    await reloadOffline(page);

    await page.goto(ROUTE_PATHS.computerSettings);
    await press(page.getByRole('radio', { name: STRONGEST_LEVEL }));
    await press(page.getByRole('radio', { name: 'Blancs' }));
    await press(page.getByRole('button', { name: /^Commencer/ }));
    await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));

    const playerTurn = page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true });
    const endCard = page.getByRole('region', { name: COMPUTER_TEXTS.loss });
    await letComputerMate({
      page,
      playerTurn,
      endCard,
      maxMoves: MAX_PLAYER_MOVES,
      timeout: ENGINE_REPLY_TIMEOUT_MS,
    });

    await expect(endCard).toContainText(/L’ordinateur gagne en \d+ coups\./);
  });

  test('finds the game against the computer after a reload', async ({ page }) => {
    await visitOnce({ page });
    await reloadOffline(page);
    await page.goto(ROUTE_PATHS.computerSettings);
    await press(page.getByRole('radio', { name: 'Niveau 1, Débutant' }));
    await press(page.getByRole('radio', { name: 'Blancs' }));
    await press(page.getByRole('button', { name: /^Commencer/ }));
    // Before the move, while the engine does not think: the reload must not cut its load.
    await waitForEngine(page);
    await playBoardMoves({ page, moves: [{ from: 'e2', to: 'e4' }] });

    await page.reload();

    await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));
    await expect(getBoardSquare({ page, square: 'e4' })).toHaveAccessibleName(/^e4, pion blanc/);
    await expect(page.getByText(COMPUTER_TEXTS.playerTurn, { exact: true })).toBeVisible({
      timeout: ENGINE_REPLY_TIMEOUT_MS,
    });
  });

  test('shows the « Hors ligne » state for an address that needs the server', async ({
    page,
    browserName,
  }) => {
    await visitOnce({ page });
    await page.context().setOffline(true);

    await page.goto(UNKNOWN_PATH_SAMPLE);
    const parts = findParts(page);
    await expect(parts.heading).toHaveText(OFFLINE_TEXTS.heading);
    await expect(page).toHaveTitle(`${SCREEN_NAMES.offline} · Jeu d'échecs`);

    await press(parts.retry);
    await expect(parts.heading).toHaveText(OFFLINE_TEXTS.heading);

    // Back online, the app shows the page of the address on the `online` event, which Firefox does
    // not fire under Playwright: there, « Réessayer » shows it.
    await page.context().setOffline(false);
    if (browserName === FIREFOX) await press(parts.retry);
    await expect(parts.heading).toHaveText(NOT_FOUND_TEXTS.heading);
  });

  test('leads to the local game and to the settings of the computer', async ({ page }) => {
    const parts = await openOfflineState(page);

    await press(parts.choices[0]);
    await expect(page).toHaveURL(new URL(ROUTE_PATHS.localGame, SITE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.localGame);

    await page.goBack();
    await press(findParts(page).choices[1]);
    await expect(page).toHaveURL(new URL(ROUTE_PATHS.computerSettings, SITE_URL).href);
    await expect(page.getByRole('button', { name: /^Commencer/ })).toBeVisible();
  });
});

for (const theme of Object.values(THEMES)) {
  test(`keeps every text of the « Hors ligne » state readable in the ${theme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openOfflineState(page);
    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);

    const texts = await readPageTexts({ page, rootSelector: 'main' });
    expectReadableTexts({ texts, state: `Hors ligne, ${theme}` });
    for (const { text, lineHeight } of texts) {
      expect(lineHeight, text).not.toBe(DEFAULT_LINE_HEIGHT);
    }
  });

  test(`rings each control of the « Hors ligne » state in the ${theme} theme`, async ({
    page,
    browserName,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'A touch screen has no Tab key');
    await page.emulateMedia({ colorScheme: theme });
    const parts = await openOfflineState(page);
    const nextKey = getNextElementKey(browserName);

    const names = [OFFLINE_TEXTS.retry, ...OFFLINE_CHOICES.map(({ title }) => title)];
    let focused = await readFocusedElement(page);
    for (let step = 0; step < MAX_FOCUS_STEPS && focused.name !== names[0]; step += 1) {
      await page.keyboard.press(nextKey);
      focused = await readFocusedElement(page);
    }
    await expect(parts.retry).toBeFocused();

    for (const [index, name] of names.entries()) {
      if (index > 0) {
        await page.keyboard.press(nextKey);
        focused = await readFocusedElement(page);
      }
      expect(focused.name.startsWith(name), focused.name).toBe(true);
      expect(focused.isFocusVisible).toBe(true);
      expect(focused.outlineStyle).toBe(FOCUS_RING.style);
      expect(focused.outlineWidth).toBe(FOCUS_RING.width);
      expect(focused.outlineOffset).toBe(FOCUS_RING.offset);
      expect(focused.outlineColor).toBe(focused.brassInk);
    }
  });
}

test.describe('on a desktop', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('lays out the « Hors ligne » artboard: the picture, the message, then two cards', async ({
    page,
  }) => {
    const parts = await openOfflineState(page);

    await expect(parts.picture).toBeVisible();
    await expect(parts.tile).toBeHidden();
    const boxes = await Promise.all(
      [parts.picture, parts.label, parts.heading, parts.explanation, parts.retry].map(readBox)
    );
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index].y).toBeGreaterThan(boxes[index - 1].y + boxes[index - 1].height);
    }
    for (const { x, width } of boxes) {
      expect(x + width / 2).toBeCloseTo(DESKTOP_VIEWPORT.width / 2, 0);
    }
    const retry = boxes.at(-1);
    expect(retry.height).toBeCloseTo(LARGE_BUTTON_HEIGHT_PX, LAYOUT_PRECISION_DIGITS);

    const [local, computer] = await Promise.all(parts.choices.map(readBox));
    expect(local.y).toBeGreaterThan(retry.y + retry.height);
    expect(computer.y).toBeCloseTo(local.y, LAYOUT_PRECISION_DIGITS);
    expect(computer.x).toBeGreaterThan(local.x + local.width);
    expect(computer.width).toBeCloseTo(local.width, LAYOUT_PRECISION_DIGITS);
    for (const choice of parts.choices) {
      await expect(choice).toContainText(/\S\.$/);
    }
  });
});

test.describe('on a phone', () => {
  for (const viewport of PHONE_VIEWPORTS) {
    test(`stacks the « Hors ligne » state across the screen at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const parts = await openOfflineState(page);

      await expect(parts.picture).toBeHidden();
      const tile = await readBox(parts.tile);
      expect(tile.width).toBeCloseTo(TILE_SIDE_PX, LAYOUT_PRECISION_DIGITS);
      expect(tile.height).toBeCloseTo(TILE_SIDE_PX, LAYOUT_PRECISION_DIGITS);

      const buttons = await Promise.all([parts.retry, ...parts.choices].map(readBox));
      for (const button of buttons) {
        expect(button.x).toBeCloseTo(PHONE_SIDE_MARGIN_PX, LAYOUT_PRECISION_DIGITS);
        expect(button.width).toBeCloseTo(
          viewport.width - 2 * PHONE_SIDE_MARGIN_PX,
          LAYOUT_PRECISION_DIGITS
        );
        expect(button.height).toBeCloseTo(LARGE_BUTTON_HEIGHT_PX, LAYOUT_PRECISION_DIGITS);
      }
      for (let index = 1; index < buttons.length; index += 1) {
        expect(buttons[index].y).toBeGreaterThan(buttons[index - 1].y + buttons[index - 1].height);
      }
      for (const [index, choice] of parts.choices.entries()) {
        await expect(choice).toHaveText(OFFLINE_CHOICES[index].title, { useInnerText: true });
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    });
  }
});
