import { FADE_ANIMATION, MOVE_ANIMATION } from '../apps/web/src/components/Board/constants.js';
import { SHAKE_ANIMATION } from '../apps/web/src/components/Board/hooks/usePieceDrag/constants.js';
import { NBSP } from '../apps/web/src/game/labels/constants.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import {
  dragPiece,
  dragPieceToPoint,
  expectMoveList,
  getBoardSquare,
  holdPieceAtPoint,
} from './helpers/game-screen/utils.js';

/** What the live region reads before the first move. */
const FIRST_TURN_TEXT = 'Aux blancs de jouer.';

/** The share of its side, from its center, where a drop still lands on the square it left. */
const OWN_SQUARE_DROP_SHARE = 0.4;

/** How far left of the board, in pixels, a piece is let go off it. */
const OFF_BOARD_PX = 4;

/** How far above the board a piece is held, as a share of the side of a square. */
const ABOVE_BOARD_SHARE = 0.5;

/**
 * How far, in pixels, the center of a held piece may sit from the pointer: a selected piece rises
 * 6 px (Board.css), and its box rounds to the pixel.
 */
const HELD_PIECE_TOLERANCE_PX = 8;

/** How far, in pixels, Firefox and WebKit may move a pointer as they round it to the pixel. */
const POINTER_ROUNDING_PX = 1;

/** The pattern of the slide of a moved piece: its first keyframe, `translate(<x>px, <y>px)`. */
const SLIDE_START_PATTERN = /^translate\((-?[\d.e-]+)px, (-?[\d.e-]+)px\)$/;

/**
 * Records each animation that a script plays on the page, with the square of its element, its
 * keyframes and its timing, in `window.playedAnimations`. It runs as an init script, before the
 * scripts of the page, since a shake ends before a test could read it from the piece.
 */
function recordAnimations() {
  const { animate } = Element.prototype;
  window.playedAnimations = [];
  Element.prototype.animate = function recordAnimation(keyframes, options) {
    const square = this.closest('[data-square]')?.dataset.square ?? null;
    window.playedAnimations.push({ square, keyframes, options });
    return animate.call(this, keyframes, options);
  };
}

/**
 * Reads the animations played on the piece of a square since the page loaded.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square.
 * @returns {Promise<{ keyframes: Keyframe[], options: KeyframeAnimationOptions }[]>} The
 *   animations, in the order played.
 */
function readAnimations({ page, square }) {
  return page.evaluate(
    (target) => window.playedAnimations.filter((animation) => animation.square === target),
    square
  );
}

/**
 * Reads the horizontal and vertical parts of a value of the CSS `translate` property.
 *
 * @param {string} value The value, such as `'12px -4px'`.
 * @returns {{ x: number, y: number }} Its parts, in pixels.
 */
function parseTranslate(value) {
  const [x, y] = value.split(' ').map((part) => Number.parseFloat(part));
  return { x, y };
}

/**
 * Finds the center of a square of the board, from the top left corner of the window, and the
 * side of the square.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square.
 * @returns {Promise<{ x: number, y: number, side: number }>} The center and the side, in pixels.
 */
async function measureSquare({ page, square }) {
  const box = await getBoardSquare({ page, square }).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, side: box.width };
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(recordAnimations);
  await page.goto(ROUTE_PATHS.localGame);
  await page.getByRole('grid', { name: 'Échiquier' }).scrollIntoViewIfNeeded();
});

test('plays moves by dragging the pieces, with a mouse or a finger, without scrolling the page', async ({
  page,
}) => {
  const scrollY = await page.evaluate(() => window.scrollY);

  await dragPiece({ page, from: 'e2', to: 'e4' });
  await dragPiece({ page, from: 'g8', to: 'f6' });

  await expect(getBoardSquare({ page, square: 'e4' })).toHaveAttribute(
    'aria-label',
    'e4, pion blanc'
  );
  await expect(getBoardSquare({ page, square: 'e2' })).toHaveAttribute('aria-label', 'e2, vide');
  await expect(getBoardSquare({ page, square: 'f6' })).toHaveAttribute(
    'aria-label',
    'f6, cavalier noir'
  );
  await expect(page.getByRole('status')).toHaveText(
    `Dernier coup${NBSP}: cavalier noir de g8 à f6. Aux blancs de jouer.`
  );
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

  // The piece settles on its square from where it was let go, its center, rather than sliding
  // again from the square it left.
  const [settle] = await readAnimations({ page, square: 'f6' });
  const [, x, y] = settle.keyframes[0].transform.match(SLIDE_START_PATTERN);
  const { side } = await measureSquare({ page, square: 'f6' });
  expect(Math.abs(Number(x))).toBeLessThan(side / 2);
  expect(Math.abs(Number(y))).toBeLessThan(side / 2);
  expect(settle.options.duration).toBe(MOVE_ANIMATION.durationMs);

  await expectMoveList({ page, text: '1.e4Cf6' });
});

test('shakes a piece dropped on a square it cannot reach, and leaves the position as it was', async ({
  page,
}) => {
  await dragPiece({ page, from: 'g1', to: 'g3' });

  const knightSquare = getBoardSquare({ page, square: 'g1' });
  await expect(knightSquare).toHaveAttribute('aria-label', 'g1, cavalier blanc, sélectionnée');
  await expect(getBoardSquare({ page, square: 'g3' })).toHaveAttribute('aria-label', 'g3, vide');
  await expect(page.getByRole('status')).toHaveText(FIRST_TURN_TEXT);

  const [shake] = await readAnimations({ page, square: 'g1' });
  expect(shake.options.duration).toBe(SHAKE_ANIMATION.durationMs + MOVE_ANIMATION.durationMs);
  const places = shake.keyframes.map(({ translate }) => parseTranslate(translate));
  const dropPlace = places[0];
  const swings = places.slice(1, -2).map(({ x }) => x - dropPlace.x);
  const { amplitudePx, swingCount } = SHAKE_ANIMATION;
  expect(swings).toHaveLength(swingCount);
  swings.forEach((swing, index) => {
    const isRightSwing = index % 2 === 0;
    expect(swing).toBeCloseTo(isRightSwing ? amplitudePx : -amplitudePx);
  });
  expect(places.at(-2)).toEqual(dropPlace);
  expect(places.at(-1)).toEqual({ x: 0, y: 0 });

  // Back on its square, the piece rests there, and a press still plays it.
  const piece = knightSquare.locator('[data-piece]');
  await expect.poll(() => piece.evaluate((node) => node.getAnimations().length)).toBe(0);
  expect(await piece.evaluate((node) => getComputedStyle(node).translate)).toBe('none');
  await press(getBoardSquare({ page, square: 'f3' }));
  await expect(getBoardSquare({ page, square: 'f3' })).toHaveAttribute(
    'aria-label',
    'f3, cavalier blanc'
  );
});

test('brings a piece dropped on its own square or off the board back, without a move', async ({
  page,
}) => {
  const knight = await measureSquare({ page, square: 'b1' });
  const board = await page.getByRole('grid', { name: 'Échiquier' }).boundingBox();

  const ownSquarePoint = { x: knight.x, y: knight.y - knight.side * OWN_SQUARE_DROP_SHARE };
  await dragPieceToPoint({ page, from: 'b1', point: ownSquarePoint });
  await dragPieceToPoint({ page, from: 'b1', point: { x: board.x - OFF_BOARD_PX, y: knight.y } });

  const returns = await readAnimations({ page, square: 'b1' });
  expect(returns).toHaveLength(2);
  for (const { keyframes, options } of returns) {
    expect(keyframes).toHaveLength(2);
    expect(keyframes[1]).toEqual({ translate: '0px 0px' });
    expect(options.duration).toBe(MOVE_ANIMATION.durationMs);
  }
  expect(parseTranslate(returns[1].keyframes[0].translate).x).toBeLessThan(0);
  await expect(page.getByRole('status')).toHaveText(FIRST_TURN_TEXT);
  await expect(getBoardSquare({ page, square: 'b1' })).toHaveAttribute(
    'aria-label',
    'b1, cavalier blanc, sélectionnée'
  );

  await press(getBoardSquare({ page, square: 'a3' }));
  await expect(getBoardSquare({ page, square: 'a3' })).toHaveAttribute(
    'aria-label',
    'a3, cavalier blanc'
  );
});

test('lifts a dragged piece above every layer, off the board, then back into it on its square', async ({
  page,
}) => {
  const board = await page.getByRole('grid', { name: 'Échiquier' }).boundingBox();
  const knight = await measureSquare({ page, square: 'b1' });
  const piece = getBoardSquare({ page, square: 'b1' }).locator('[data-piece]');
  const isLifted = () => piece.evaluate((node) => node.matches(':popover-open'));
  // Over the strip above the board, where its edge would cut a piece kept inside it.
  const point = { x: knight.x, y: board.y - knight.side * ABOVE_BOARD_SHARE };
  expect(point.y).toBeGreaterThan(0);

  const letGo = await holdPieceAtPoint({ page, from: 'b1', point });

  // The piece is in the top layer of the page, above the board, its corners and the panels, and
  // under the pointer once the browser handled its last move, which a finger sends on a frame.
  expect(await isLifted()).toBe(true);
  await expect(piece).toBeVisible();
  const readGapToPointer = async () => {
    const box = await piece.boundingBox();
    const gapX = Math.abs(box.x + box.width / 2 - point.x);
    const gapY = Math.abs(box.y + box.height / 2 - point.y);
    return Math.max(gapX, gapY);
  };
  await expect.poll(readGapToPointer).toBeLessThan(HELD_PIECE_TOLERANCE_PX);

  await letGo();

  await expect.poll(isLifted).toBe(false);
  await expect(piece).not.toHaveAttribute('popover');
  expect(await piece.evaluate((node) => getComputedStyle(node).position)).toBe('relative');
  // It slid back from where it was let go, above the board.
  const [slide] = await readAnimations({ page, square: 'b1' });
  const slideStartY = parseTranslate(slide.keyframes[0].translate).y;
  expect(Math.abs(slideStartY - (point.y - knight.y))).toBeLessThan(POINTER_ROUNDING_PX);
  await expect(getBoardSquare({ page, square: 'b1' })).toHaveAttribute(
    'aria-label',
    'b1, cavalier blanc, sélectionnée'
  );
  await expect(page.getByRole('status')).toHaveText(FIRST_TURN_TEXT);
});

test('drags no piece of the side that waits', async ({ page }) => {
  await dragPiece({ page, from: 'e7', to: 'e5' });

  await expect(getBoardSquare({ page, square: 'e7' })).toHaveAttribute(
    'aria-label',
    'e7, pion noir'
  );
  await expect(getBoardSquare({ page, square: 'e5' })).toHaveAttribute('aria-label', 'e5, vide');
  await expect(page.getByRole('status')).toHaveText(FIRST_TURN_TEXT);
  expect(await readAnimations({ page, square: 'e7' })).toEqual([]);
});

test.describe('when the device asks for reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('fades a refused piece in on its square instead of shaking it', async ({ page }) => {
    await dragPiece({ page, from: 'g1', to: 'g3' });

    await expect(getBoardSquare({ page, square: 'g1' })).toHaveAttribute(
      'aria-label',
      'g1, cavalier blanc, sélectionnée'
    );
    const [fade] = await readAnimations({ page, square: 'g1' });
    expect(fade.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(fade.options.duration).toBe(FADE_ANIMATION.durationMs);
  });
});
