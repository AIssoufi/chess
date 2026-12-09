import { writeFile } from 'node:fs/promises';
import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';

/** The variable that turns the capture on: the images change only when someone asks for it. */
const CAPTURE_FLAG = 'CAPTURE_IMAGES';

/** The project that captures the images, so that each run writes them once. */
const CAPTURE_PROJECT = 'chromium';

/** The opening of the scene: 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5, white to play. */
const SCENE_MOVES = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'e7', to: 'e5' },
  { from: 'g1', to: 'f3' },
  { from: 'b8', to: 'c6' },
  { from: 'f1', to: 'c4' },
  { from: 'f8', to: 'c5' },
]);

/** The knight selected in the scene, whose moves show a dot or a ring. */
const SELECTED_SQUARE = 'f3';

/** The moves of the knight of f3 in the scene: g1, d4, h4, g5, and the capture on e5. */
const KNIGHT_MOVE_COUNT = 5;

/**
 * The preview that a link to the site shows on a social network, as `og:image` names it: 1200x630,
 * the size that the networks ask for, from a window of the same ratio where the whole game fits.
 */
const SOCIAL_IMAGE = Object.freeze({
  file: 'apps/web/public/og-image.jpg',
  viewport: { width: 1680, height: 882 },
  size: { width: 1200, height: 630 },
  type: 'image/jpeg',
  quality: 0.8,
});

/** The screenshot at the top of the README, at the size of its window. */
const README_IMAGE = Object.freeze({
  file: 'docs/screenshot.webp',
  viewport: { width: 1280, height: 800 },
  size: { width: 1280, height: 800 },
  type: 'image/webp',
  quality: 0.8,
});

/**
 * Scales a PNG screenshot to the size of an image and encodes it in its type, in a page of the
 * browser, since Playwright only writes PNG and JPEG at the size of the window.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page A page that can draw on a canvas.
 * @param {Buffer} params.png The screenshot.
 * @param {{ size: { width: number, height: number }, type: string, quality: number }}
 *   params.image The size, the type and the quality, from 0 to 1, of the image.
 * @returns {Promise<Buffer>} The image.
 */
async function encodeImage({ page, png, image }) {
  const base64 = await page.evaluate(
    async ({ source, size, type, quality }) => {
      const blob = await (await fetch(`data:image/png;base64,${source}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(size.width, size.height);
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      const encoded = await canvas.convertToBlob({ type, quality });
      const bytes = new Uint8Array(await encoded.arrayBuffer());
      return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    },
    { source: png.toString('base64'), size: image.size, type: image.type, quality: image.quality }
  );
  return Buffer.from(base64, 'base64');
}

/**
 * Shows the scene of the images: the opening of `SCENE_MOVES` in a local game, with the knight of
 * f3 selected and the mouse away from the board.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {{ width: number, height: number }} params.viewport The size of the image.
 */
async function showScene({ page, viewport }) {
  await page.setViewportSize(viewport);
  await page.goto(ROUTE_PATHS.localGame);
  await playBoardMoves({ page, moves: SCENE_MOVES });
  await press(getBoardSquare({ page, square: SELECTED_SQUARE }));
  await page.mouse.move(0, 0);
  // The focus of the selected square may scroll the page: the image shows it from the top.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.board__hint')).toHaveCount(KNIGHT_MOVE_COUNT);
  // The animations of the move and of the selection end; a pulse that repeats for ever does not.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map(({ finished }) => finished.catch(() => {}))
    )
  );
}

test('captures the social preview and the README screenshot', async ({ page }, testInfo) => {
  const isCaptureOn = Boolean(process.env[CAPTURE_FLAG]);
  const isCaptureProject = testInfo.project.name === CAPTURE_PROJECT;
  test.skip(!isCaptureOn, `Set ${CAPTURE_FLAG}=1 to rewrite the images`);
  test.skip(!isCaptureProject, `Captured in ${CAPTURE_PROJECT} only`);

  // Each capture loads the page again: forget the game that the previous one saved, before the
  // scripts of the page replay it, so both start from the starting position.
  await page.addInitScript((key) => localStorage.removeItem(key), SAVED_GAME_KEY);

  const blankPage = await page.context().newPage();
  for (const image of [SOCIAL_IMAGE, README_IMAGE]) {
    await showScene({ page, viewport: image.viewport });
    const png = await page.screenshot({ type: 'png' });
    await writeFile(image.file, await encodeImage({ page: blankPage, png, image }));
  }
});
