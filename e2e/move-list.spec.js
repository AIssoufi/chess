import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { isPhoneLayout, playBoardMoves } from './helpers/game-screen/utils.js';

/** The first two moves of the game, which give the list one turn. */
const FIRST_TURN = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'e7', to: 'e5' },
]);

/**
 * The numbers of the turns that the list must show whole: the first with three digits, and the
 * widest of them, past which no real game goes.
 */
const THREE_DIGIT_TURNS = Object.freeze([100, 888]);

/**
 * One layout unit of WebKit, which lays text out in 64ths of a pixel: a text as wide as its cell,
 * such as « 100. » in the 36 px column of the numbers, may measure that much more.
 */
const LAYOUT_UNIT_PX = 1 / 64;

/** The longest moves in French notation: a promotion that checks, a capture that checks. */
const LONGEST_TURN = Object.freeze(['gxf1=D+', 'Cb1xd2+']);

/**
 * Opens the list of the moves: on a phone, in the sheet that « Coups » of the action bar opens.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<import('@playwright/test').Locator>} The list.
 */
async function openMoveList(page) {
  if (await isPhoneLayout(page))
    await press(page.getByRole('button', { name: 'Coups', exact: true }));
  const list = page.getByRole('list', { name: 'Coups' });
  await expect(list).toBeVisible();
  return list;
}

/**
 * Writes a number and moves in the last turn of the list, as a long game would show them.
 *
 * @param {object} params
 * @param {import('@playwright/test').Locator} params.list The list of the moves.
 * @param {number} params.turn The number of the turn.
 */
function writeLastTurn({ list, turn }) {
  return list.evaluate(
    (node, { number, moves }) => {
      const lastTurn = node.lastElementChild;
      lastTurn.querySelector('.move-list__number').textContent = `${number}.`;
      lastTurn.querySelectorAll('.ec-move').forEach((move, index) => {
        move.textContent = moves[index];
      });
    },
    { number: turn, moves: LONGEST_TURN }
  );
}

/**
 * Reads, for the number and each move of the last turn, how wide its text is, how wide its cell is
 * without its padding, and on how many lines its text runs.
 *
 * @param {import('@playwright/test').Locator} list The list of the moves.
 * @returns {Promise<{ text: string, textWidth: number, room: number, lineCount: number }[]>} The
 *   cells of the turn, widths in CSS pixels.
 */
function readLastTurn(list) {
  return list.evaluate((node) =>
    [...node.lastElementChild.children].map((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      const style = getComputedStyle(cell);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      return {
        text: cell.textContent,
        textWidth: range.getBoundingClientRect().width,
        room: cell.getBoundingClientRect().width - padding,
        lineCount: range.getClientRects().length,
      };
    })
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
});

for (const turn of THREE_DIGIT_TURNS) {
  test(`shows the number of turn ${turn} and the longest moves whole, on one line`, async ({
    page,
  }) => {
    await playBoardMoves({ page, moves: FIRST_TURN });
    const list = await openMoveList(page);

    await writeLastTurn({ list, turn });
    // The widths are those of the font of the moves, which may still load under a heavy run.
    await page.evaluate(() => document.fonts.ready);

    const cells = await readLastTurn(list);
    expect(cells.map(({ text }) => text)).toEqual([`${turn}.`, ...LONGEST_TURN]);
    for (const { text, textWidth, room, lineCount } of cells) {
      expect(textWidth, `the width of ${text}`).toBeLessThanOrEqual(room + LAYOUT_UNIT_PX);
      expect(lineCount, `the lines of ${text}`).toBe(1);
    }
  });
}
