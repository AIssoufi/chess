import { expect } from '@playwright/test';
import { PHONE_LAYOUT_QUERY } from '../../../apps/web/src/components/GameScreen/constants.js';
import { press } from '../board/utils.js';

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
