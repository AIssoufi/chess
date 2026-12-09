import {
  CAPTURE_SHARDS,
  CONFETTI_RAIN,
} from '../apps/web/src/components/ParticleLayer/constants.js';
import { THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, openKeptGame, playBoardMoves } from './helpers/game-screen/utils.js';
import { readTokenColor } from './helpers/web/utils.js';

/** The scholar's mate but its last move, in UCI. */
const BEFORE_SCHOLARS_MATE = Object.freeze(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']);

/** The last move of the scholar's mate: the queen takes the pawn of f7 and mates. */
const MATING_CAPTURE = Object.freeze({ from: 'h5', to: 'f7' });

/** The first moves of a game, before the pawn of e4 takes the pawn of d5. */
const BEFORE_OPENING_CAPTURE = Object.freeze(['e2e4', 'd7d5']);

/** The pawn of e4 takes the pawn of d5. */
const OPENING_CAPTURE = Object.freeze({ from: 'e4', to: 'd5' });

/** How long the page is watched for a particle while it reduces its motion, in milliseconds. */
const REDUCED_MOTION_WATCH_MS = 1200;

/** How often a poll reads the canvas, in milliseconds, so that it sees the effects as they play. */
const POLL_INTERVAL_MS = 100;

/** How long the effects may take to show, then to go, in milliseconds. */
const EFFECT_TIMEOUT_MS = CONFETTI_RAIN.durationMs + CAPTURE_SHARDS.durationMs;

/**
 * @typedef {object} CanvasReading
 * @property {number} drawn How many pixels of the canvas are not transparent.
 * @property {number} outside How many of them lie outside the area, when one is given.
 * @property {number[]} colors How many opaque pixels have each color asked for, in order.
 */

/**
 * Reads the pixels of the layer of particles.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly string[]} [params.colors] Colors to count, as `getComputedStyle` writes them,
 *   such as `rgb(227, 180, 72)`.
 * @param {{ x: number, y: number, width: number, height: number } | null} [params.area] An area
 *   of the window, in CSS pixels, outside which the drawn pixels are counted apart.
 * @returns {Promise<CanvasReading>} What the canvas shows.
 */
function readParticles({ page, colors = [], area = null }) {
  return page.evaluate(
    ([targets, box]) => {
      const canvas = document.querySelector('.particle-layer');
      const targetValues = targets.map((color) => color.match(/\d+/g).map(Number));
      const reading = { drawn: 0, outside: 0, colors: targets.map(() => 0) };
      if (!canvas.width || !canvas.height) return reading;
      const layer = canvas.getBoundingClientRect();
      const ratio = canvas.width / layer.width;
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      for (let index = 0; index < data.length; index += 4) {
        const alpha = data[index + 3];
        if (alpha === 0) continue;
        reading.drawn += 1;
        const pixel = index / 4;
        const x = layer.left + (pixel % canvas.width) / ratio;
        const y = layer.top + Math.floor(pixel / canvas.width) / ratio;
        const isInside =
          box === null ||
          (x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height);
        if (!isInside) reading.outside += 1;
        if (alpha !== 255) continue;
        targetValues.forEach(([red, green, blue], target) => {
          const isTarget =
            data[index] === red && data[index + 1] === green && data[index + 2] === blue;
          if (isTarget) reading.colors[target] += 1;
        });
      }
      return reading;
    },
    [colors, area]
  );
}

/**
 * Watches the layer of particles at each frame of the screen for a while, from now on.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<number>} The most pixels the canvas ever showed meanwhile.
 */
function watchParticles(page) {
  return page.evaluate(
    (durationMs) =>
      new Promise((resolve) => {
        const canvas = document.querySelector('.particle-layer');
        const endMs = performance.now() + durationMs;
        let most = 0;
        const read = (nowMs) => {
          if (canvas.width && canvas.height) {
            const context = canvas.getContext('2d');
            const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
            let drawn = 0;
            for (let index = 3; index < data.length; index += 4) if (data[index] > 0) drawn += 1;
            most = Math.max(most, drawn);
          }
          if (nowMs < endMs) requestAnimationFrame(read);
          else resolve(most);
        };
        requestAnimationFrame(read);
      }),
    REDUCED_MOTION_WATCH_MS
  );
}

/**
 * Starts watching the layer of particles at each frame of the screen, on the clock of the page,
 * for colors drawn opaque: until every one of them has shown, in any frame, or until the canvas,
 * once drawn, is empty again, its effects over. Its colors are read across frames rather than in
 * one, and its end is the one of the page, not a time of the test: WebKit on the CI may handle a
 * click a few seconds after Playwright sends it, then draw its large canvas a few times a second
 * (#436).
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly string[]} params.colors Colors to watch for, as `getComputedStyle` writes
 *   them, such as `rgb(227, 180, 72)`.
 * @returns {Promise<import('@playwright/test').JSHandle<{ missing: Promise<string[]> }>>} The
 *   watch, whose `missing` gives the colors that never showed once it is over, none when every
 *   color showed.
 */
function watchParticleColors({ page, colors }) {
  return page.evaluateHandle((targets) => {
    const canvas = document.querySelector('.particle-layer');
    const targetValues = targets.map((color) => color.match(/\d+/g).map(Number));
    const isSeen = targets.map(() => false);
    let hasDrawn = false;
    const missing = new Promise((resolve) => {
      const read = () => {
        let drawn = 0;
        if (canvas.width && canvas.height) {
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          for (let index = 0; index < data.length; index += 4) {
            const alpha = data[index + 3];
            if (alpha === 0) continue;
            drawn += 1;
            if (alpha !== 255) continue;
            targetValues.forEach(([red, green, blue], target) => {
              const isTarget =
                data[index] === red && data[index + 1] === green && data[index + 2] === blue;
              if (isTarget) isSeen[target] = true;
            });
          }
        }
        const isOver = hasDrawn && drawn === 0;
        hasDrawn = hasDrawn || drawn > 0;
        const isDone = isSeen.every(Boolean) || isOver;
        if (isDone) resolve(targets.filter((_, target) => !isSeen[target]));
        else requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
    });
    return { missing };
  }, colors);
}

/**
 * Finds the area of the window that the burst of a capture may cover: its square, and one square
 * around it, which the shards and the ripple never pass.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square of the piece taken.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }>} The area.
 */
async function readBurstArea({ page, square }) {
  const box = await getBoardSquare({ page, square }).boundingBox();
  return {
    x: box.x - box.width,
    y: box.y - box.height,
    width: box.width * 3,
    height: box.height * 3,
  };
}

test('bursts the piece taken into shards around its square, which then fade', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_OPENING_CAPTURE });
  const area = await readBurstArea({ page, square: OPENING_CAPTURE.to });

  await playBoardMoves({ page, moves: [OPENING_CAPTURE] });

  await expect
    .poll(async () => (await readParticles({ page, area })).drawn, {
      timeout: EFFECT_TIMEOUT_MS,
      intervals: [POLL_INTERVAL_MS],
    })
    .toBeGreaterThan(0);
  expect((await readParticles({ page, area })).outside).toBe(0);
  await expect
    .poll(async () => (await readParticles({ page })).drawn, {
      timeout: EFFECT_TIMEOUT_MS,
      intervals: [POLL_INTERVAL_MS],
    })
    .toBe(0);
});

test('drops confetti on a win, which never take the focus nor a click', async ({ page }) => {
  await openKeptGame({ page, moves: BEFORE_SCHOLARS_MATE });
  const layer = page.locator('.particle-layer');
  await expect(layer).toHaveAttribute('aria-hidden', 'true');
  await expect(layer).not.toHaveAttribute('tabindex');

  await playBoardMoves({ page, moves: [MATING_CAPTURE] });

  const card = page.getByRole('region', { name: 'Les blancs gagnent' });
  await expect(card).toBeVisible();
  await expect
    .poll(async () => (await readParticles({ page })).drawn, {
      timeout: EFFECT_TIMEOUT_MS,
      intervals: [POLL_INTERVAL_MS],
    })
    .toBeGreaterThan(0);
  const isLayerFocusable = await layer.evaluate((canvas) => {
    canvas.focus();
    return document.activeElement === canvas;
  });
  expect(isLayerFocusable).toBe(false);
  // The square under the layer still takes the pointer, as does the button of the card.
  const center = await getBoardSquare({ page, square: 'e4' }).boundingBox();
  const target = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-square]')?.dataset.square,
    { x: center.x + center.width / 2, y: center.y + center.height / 2 }
  );
  expect(target).toBe('e4');
  await press(card.getByRole('button', { name: 'Rejouer' }));

  await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
  await expect.poll(async () => (await readParticles({ page })).drawn).toBe(0);
});

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test('draws the shards and the confetti in the colors of the theme', async ({ page }) => {
      await openKeptGame({ page, moves: BEFORE_SCHOLARS_MATE });
      const colors = await Promise.all(
        CONFETTI_RAIN.colorTokens.map((token) => readTokenColor({ page, token }))
      );
      const watch = await watchParticleColors({ page, colors });

      await playBoardMoves({ page, moves: [MATING_CAPTURE] });

      // Every color of the confetti shows while they fall.
      await expect(page.getByRole('region', { name: 'Les blancs gagnent' })).toBeVisible();
      expect(await watch.evaluate(({ missing }) => missing)).toEqual([]);
    });
  });
}

test.describe('when the device asks for reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('draws no particle nor confetti, the win and its card aside', async ({ page }) => {
    await openKeptGame({ page, moves: BEFORE_SCHOLARS_MATE });

    const watching = watchParticles(page);
    await playBoardMoves({ page, moves: [MATING_CAPTURE] });

    await expect(page.getByRole('region', { name: 'Les blancs gagnent' })).toBeVisible();
    expect(await watching).toBe(0);
  });
});
