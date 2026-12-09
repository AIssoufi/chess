import { THEMES } from '../../apps/web/src/design-system/theme/constants.js';
import { NBSP } from '../../apps/web/src/game/labels/constants.js';
import { FOOLS_MATE } from '../../apps/web/src/game/test-utils.js';
import { press } from '../helpers/board/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { getBoardSquare, isPhoneLayout, openKeptGame } from '../helpers/game-screen/utils.js';
import { WEB_BASE_URL } from '../helpers/web/constants.js';
import {
  expectBrassFocusRing,
  expectReadableTexts,
  getNextElementKey,
  readPageTexts,
  readTokenColor,
} from '../helpers/web/utils.js';

test.use({ baseURL: WEB_BASE_URL });

/** Eight turns of an Italian game: black's knight takes on d5 at the tenth move. */
const ITALIAN_GAME = Object.freeze([
  'e2e4',
  'e7e5',
  'g1f3',
  'b8c6',
  'f1c4',
  'g8f6',
  'f3g5',
  'd7d5',
  'e4d5',
  'f6d5',
  'g5f7',
  'e8f7',
  'd1f3',
  'f7e6',
  'b1c3',
  'c6b4',
]);

/** What screen readers read once the tenth move of `ITALIAN_GAME` is shown. */
const TENTH_MOVE_TEXT = `Position après le coup 5 des noirs${NBSP}: cavalier noir de f6 à d5, prend pion blanc.`;

/** What screen readers read once the first move is shown. */
const FIRST_MOVE_TEXT = `Position après le coup 1 des blancs${NBSP}: pion blanc de e2 à e4.`;

/** The part of what screen readers read for the current position of `ITALIAN_GAME`. */
const LAST_MOVE_TEXT = 'cavalier noir de c6 à b4';

/** The names of the buttons under the list, in their order. */
const NAVIGATION_NAMES = Object.freeze([
  'Premier coup',
  'Coup précédent',
  'Coup suivant',
  'Dernier coup',
]);

/** The smallest side of a control that a finger presses, as WCAG 2.5.5 and the tokens set it. */
const TOUCH_TARGET_MIN_PX = 44;

/**
 * Shows the list of the moves: the side panel of a desktop holds it, the sheet that « Coups » of
 * the action bar opens holds it on a phone.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<import('@playwright/test').Locator>} The panel or the sheet, with the list and
 *   the buttons under it.
 */
async function showMoves(page) {
  if (!(await isPhoneLayout(page))) return page.getByRole('complementary');
  await press(page.getByRole('button', { name: 'Coups', exact: true }));
  return page.getByRole('dialog', { name: 'Coups' });
}

test('shows the position after a move of the list, read-only, then the current one again', async ({
  page,
}) => {
  await openKeptGame({ page, moves: ITALIAN_GAME });
  const isPhone = await isPhoneLayout(page);
  const moves = await showMoves(page);
  const move = moves.getByRole('button', { name: 'Cxd5' });

  await press(move);

  await expect(move).toHaveAttribute('aria-current', 'true');
  await expect(move).toHaveCSS(
    'background-color',
    await readTokenColor({ page, token: '--brass' })
  );
  await expect(getBoardSquare({ page, square: 'd5' })).toHaveAccessibleName('d5, cavalier noir');
  await expect(getBoardSquare({ page, square: 'f7' })).toHaveAccessibleName('f7, pion noir');
  await expect(getBoardSquare({ page, square: 'b4' })).toHaveAccessibleName('b4, vide');
  await expect(page.getByRole('status')).toHaveText(TENTH_MOVE_TEXT);

  // On a phone, the sheet closes on the review, which goes on under the board: the line of the
  // moves ends on the move shown, with the buttons of the navigation under it.
  if (isPhone) {
    await press(moves.getByRole('button', { name: 'Fermer' }));
    await expect(moves).toBeHidden();
    const line = page.getByRole('button', { name: 'Voir tous les coups' });
    await expect(line).toContainText('Cxd5');
    await expect(line).not.toContainText('Cb4');
    for (const name of NAVIGATION_NAMES) {
      const { width, height } = await page.getByRole('button', { name }).boundingBox();
      expect(Math.min(width, height), name).toBeGreaterThanOrEqual(TOUCH_TARGET_MIN_PX);
    }
  }

  // The board takes no move of the past position.
  await press(getBoardSquare({ page, square: 'c4' }));
  await expect(getBoardSquare({ page, square: 'c4' })).toHaveAccessibleName('c4, fou blanc');

  await press(page.getByRole('button', { name: 'Dernier coup' }));

  await expect(getBoardSquare({ page, square: 'b4' })).toHaveAccessibleName('b4, cavalier noir');
  await expect(page.getByRole('status')).toContainText(LAST_MOVE_TEXT);
  if (isPhone) await expect(page.getByRole('button', { name: 'Dernier coup' })).toBeHidden();
  await press(getBoardSquare({ page, square: 'c4' }));
  await expect(getBoardSquare({ page, square: 'c4' })).toHaveAccessibleName(
    'c4, fou blanc, sélectionnée'
  );
});

test('reviews a finished game from « Revoir », from its last move', async ({ page }) => {
  await openKeptGame({ page, moves: FOOLS_MATE });
  const isPhone = await isPhoneLayout(page);
  const card = page.getByRole('region', { name: 'Les noirs gagnent' });

  await press(card.getByRole('button', { name: 'Revoir' }));

  // The panel of a desktop shows the list in place of the card, the sheet of a phone opens on it.
  await expect(card).toBeHidden();
  const moves = isPhone
    ? page.getByRole('dialog', { name: 'Coups' })
    : page.getByRole('complementary');
  const mate = moves.getByRole('button', { name: 'Dh4#' });
  await expect(mate).toBeFocused();
  await expect(mate).toHaveAttribute('aria-current', 'true');

  await press(moves.getByRole('button', { name: 'Coup précédent' }));

  await expect(getBoardSquare({ page, square: 'h4' })).toHaveAccessibleName('h4, vide');
  await expect(getBoardSquare({ page, square: 'd8' })).toHaveAccessibleName('d8, dame noire');
  await expect(page.locator('.board__piece--fallen')).toHaveCount(0);
  if (!isPhone) return;

  // Closed, the sheet gives the focus to the line of the moves, since « Revoir » left the page.
  await press(moves.getByRole('button', { name: 'Fermer' }));
  const line = page.getByRole('button', { name: 'Voir tous les coups' });
  await expect(line).toBeFocused();
  await expect(line).not.toContainText('Dh4#');
  await expect(card).toBeHidden();
});

test.describe('with a keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');

  test('goes through the moves with the arrows, Home and End, then the buttons under them', async ({
    page,
    browserName,
  }) => {
    await openKeptGame({ page, moves: ITALIAN_GAME });
    const moves = await showMoves(page);
    const last = moves.getByRole('button', { name: 'Cb4' });
    await last.focus();

    await page.keyboard.press('ArrowLeft');
    const previous = moves.getByRole('button', { name: 'Cc3' });
    await expect(previous).toBeFocused();
    await expect(previous).toHaveAttribute('aria-current', 'true');
    await expectBrassFocusRing(page);

    // Up goes one turn back: the move of the same side, a row above.
    await page.keyboard.press('ArrowUp');
    await expect(moves.getByRole('button', { name: 'Df3+' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(moves.getByRole('button', { name: 'e4' })).toBeFocused();
    await expect(page.getByRole('status')).toHaveText(FIRST_MOVE_TEXT);
    await page.keyboard.press('End');
    await expect(last).toBeFocused();
    await expect(page.getByRole('status')).toContainText(LAST_MOVE_TEXT);

    // The list is one stop of the Tab key: the next one is the first button under it.
    await page.keyboard.press(getNextElementKey(browserName));
    const first = moves.getByRole('button', { name: 'Premier coup' });
    await expect(first).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('Enter');

    await expect(moves.getByRole('button', { name: 'e4' })).toHaveAttribute('aria-current', 'true');
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute('aria-disabled', 'true');
  });
});

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test('keeps every text of the moves at 4.5:1 under review', async ({ page }) => {
      await openKeptGame({ page, moves: ITALIAN_GAME });
      const isPhone = await isPhoneLayout(page);
      const moves = await showMoves(page);
      await press(moves.getByRole('button', { name: 'Cxd5' }));
      await expect(page.getByRole('status')).toHaveText(TENTH_MOVE_TEXT);

      const rootSelector = isPhone ? '.sheet' : '.move-list';
      const texts = await readPageTexts({ page, rootSelector });
      expectReadableTexts({ texts, state: 'move under review' });
    });
  });
}
