import {
  CAPTURE_GRID_SHORTEST_LANDSCAPE_VIEWPORT,
  CAPTURE_GRID_VIEWPORTS,
  CAPTURE_LINE_VIEWPORTS,
  LANDSCAPE_VIEWPORTS,
  LONG_TURNS_MOVES,
  MAX_CAPTURED_PIECES,
  SCANDINAVIAN_MOVES,
} from './helpers/board/constants.js';
import { playMoves } from './helpers/board/utils.js';
import {
  expectCaptureLines,
  expectVisibleCaptures,
  fillCaptures,
} from './helpers/captures/utils.js';
import { test } from './helpers/fixtures.js';
import { LATE_GAME_POSITIONS } from './helpers/landscape/constants.js';
import {
  expectOneLineTexts,
  expectOneLineTurns,
  expectPanelsToFit,
  expectTwoVisibleTurns,
  expectWholeControls,
} from './helpers/landscape/utils.js';
import { isFirefoxOnMacOS } from './helpers/platform/utils.js';
import { expectClearTurnLabel } from './helpers/turn-label/utils.js';

for (const viewport of LANDSCAPE_VIEWPORTS) {
  const viewportLabel = `${viewport.width}x${viewport.height}`;

  test.describe(`on a phone held sideways at ${viewportLabel} (#156)`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await page.goto('/');
    });

    test('fits the panels beside the board before the first move', async ({ page }) => {
      await expectPanelsToFit(page);
    });

    test('keeps the turn label clear of the outline of the name (#169)', async ({ page }) => {
      await expectClearTurnLabel(page);

      await playMoves({ page, moves: SCANDINAVIAN_MOVES });

      await expectClearTurnLabel(page);
    });

    test('shows two long turns of the move list, each on one line', async ({ page }) => {
      await playMoves({ page, moves: LONG_TURNS_MOVES });

      const { controls, moves } = await expectPanelsToFit(page);
      expectOneLineTurns(moves);
      expectTwoVisibleTurns(moves);
      expectWholeControls(controls);
    });

    test('keeps whole player panels after a capture each', async ({ page }) => {
      await playMoves({ page, moves: SCANDINAVIAN_MOVES });

      const { controls } = await expectPanelsToFit(page);
      expectWholeControls(controls);
      expectOneLineTexts({ controls, sideToMove: 'black' });
    });

    for (const { sideToMove, gameMoves } of LATE_GAME_POSITIONS) {
      test(`keeps the panels whole with ${MAX_CAPTURED_PIECES} captured pieces on each side, ${sideToMove} to move`, async ({
        page,
      }) => {
        await fillCaptures({ page, gameMoves });

        const { controls, moves } = await expectPanelsToFit(page);
        expectWholeControls(controls);
        expectOneLineTexts({ controls, sideToMove });
        expectTwoVisibleTurns(moves);
      });
    }
  });
}

for (const viewport of CAPTURE_GRID_VIEWPORTS) {
  test.describe(`on a wide phone held sideways at ${viewport.width}x${viewport.height} (#168)`, () => {
    test.use({ viewport });

    for (const { sideToMove, gameMoves } of LATE_GAME_POSITIONS) {
      test(`shows ${MAX_CAPTURED_PIECES} captured pieces on each side without a sideways scroll, ${sideToMove} to move`, async ({
        page,
        browserName,
      }) => {
        const isShortestGrid = viewport === CAPTURE_GRID_SHORTEST_LANDSCAPE_VIEWPORT;
        test.fixme(
          isShortestGrid && isFirefoxOnMacOS({ browserName }),
          'CHESS-212-E1: the pawn of Firefox on macOS is wider than its track'
        );
        await page.goto('/');
        await fillCaptures({ page, gameMoves });

        await expectVisibleCaptures(page);
      });
    }
  });
}

for (const viewport of CAPTURE_LINE_VIEWPORTS) {
  test.describe(`on a phone held sideways at ${viewport.width}x${viewport.height} (#168)`, () => {
    test.use({ viewport });

    test('keeps the captured pieces on one line', async ({ page }) => {
      await page.goto('/');

      await expectCaptureLines(page);
    });
  });
}
