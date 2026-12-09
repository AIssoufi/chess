import { NBSP } from '../apps/web/src/game/labels/constants.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { areOverlapping, press, toSides } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getGameAction, playBoardMoves } from './helpers/game-screen/utils.js';

/** The windows of the checks, from the smallest phone to a laptop. */
const RESULT_VIEWPORTS = Object.freeze([
  { width: 320, height: 568 },
  { width: 390, height: 800 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]);

/** The fool's mate: black mates on its second move. */
const FOOLS_MATE = Object.freeze([
  { from: 'f2', to: 'f3' },
  { from: 'e7', to: 'e5' },
  { from: 'g2', to: 'g4' },
  { from: 'd8', to: 'h4' },
]);

/** The title of the modal that confirms a resignation, which names its dialog. */
const RESIGNATION_TITLE = `Abandonner la partie${NBSP}?`;

/**
 * The endings of the checks: a checkmate, and a resignation of black, whose sentence is the
 * longest of a card.
 */
const ENDINGS = Object.freeze([
  {
    name: 'a checkmate',
    title: 'Les noirs gagnent',
    play: (page) => playBoardMoves({ page, moves: FOOLS_MATE }),
  },
  {
    name: 'a resignation',
    title: 'Les blancs gagnent',
    play: async (page) => {
      await playBoardMoves({ page, moves: [{ from: 'e2', to: 'e4' }] });
      await press(await getGameAction({ page, name: 'Abandonner' }));
      const modal = page.getByRole('dialog', { name: RESIGNATION_TITLE });
      await press(modal.getByRole('button', { name: 'Abandonner' }));
    },
  },
]);

/**
 * Reads the boxes of the board and of the strips of the players in the page, wherever it is
 * scrolled to: the end of a game must not move them.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }[]>} The boxes, the
 *   board first.
 */
function readBoardBoxes(page) {
  return page.locator('.board, .player-strip').evaluateAll((nodes) =>
    nodes.map((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x: x + window.scrollX, y: y + window.scrollY, width, height };
    })
  );
}

/**
 * Waits for the animations of the page that end, such as the glow of the board and the fall of the
 * king, or their cancellation by the next state; a pulse that repeats for ever does not.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
function waitForEndOfAnimations(page) {
  return page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map(({ finished }) => finished.catch(() => {}))
    )
  );
}

for (const viewport of RESULT_VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    for (const { name, title, play } of ENDINGS) {
      test(`shows the card of ${name} clear of the board, without moving it`, async ({ page }) => {
        await page.goto(ROUTE_PATHS.localGame);
        await expect(page.locator('[data-square="e2"]')).toBeVisible();
        const boxesBefore = await readBoardBoxes(page);

        await play(page);

        const card = page.getByRole('region', { name: title });
        await expect(card).toBeVisible();
        await waitForEndOfAnimations(page);
        const boxesAfter = await readBoardBoxes(page);
        expect(boxesAfter).toHaveLength(boxesBefore.length);
        boxesAfter.forEach((box, index) => {
          for (const side of ['x', 'y', 'width', 'height']) {
            // The scroll of the page leaves a rounding of a few hundred thousandths of a pixel.
            expect(box[side], `${side} of box ${index}`).toBeCloseTo(boxesBefore[index][side], 1);
          }
        });
        const cardBox = await card.boundingBox();
        expect(cardBox.height).toBeLessThanOrEqual(viewport.height);
        const cardSides = toSides(cardBox);
        for (const neighbor of await page.locator('.board, .player-strip').all()) {
          const neighborSides = toSides(await neighbor.boundingBox());
          expect(areOverlapping({ first: cardSides, second: neighborSides })).toBe(false);
        }
      });
    }
  });
}
