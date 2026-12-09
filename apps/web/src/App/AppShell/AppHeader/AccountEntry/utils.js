import { ACCOUNT_ENTRY_TEXTS, MENU_KEYS, UNKNOWN_INITIAL } from './constants.js';

/**
 * Gives the letter of the avatar of an account: the first character of its pseudo, else of its
 * e-mail address, in capitals.
 *
 * @param {{ pseudo?: unknown, email?: unknown } | null | undefined} account The account.
 * @returns {string} One character, or `?` for an account without either.
 * @example
 * getInitial({ pseudo: 'issoufi' }); // 'I'
 */
export function getInitial(account) {
  const name = getDisplayName(account);
  if (name === '') return UNKNOWN_INITIAL;
  const [first] = Array.from(name);
  return first.toLocaleUpperCase('fr');
}

/**
 * Gives the name of an account that the header shows: its pseudo, else its e-mail address.
 *
 * @param {{ pseudo?: unknown, email?: unknown } | null | undefined} account The account.
 * @returns {string} The name, empty for an account without either.
 */
export function getDisplayName(account) {
  const name = [account?.pseudo, account?.email].find(isFilledText);
  return name?.trim() ?? '';
}

/**
 * Finds the item of the menu that a key focuses from the current one: the arrows go round, Home
 * and End reach the ends.
 *
 * @param {object} params
 * @param {string} params.key The key pressed.
 * @param {number} params.index The index of the focused item, -1 when none has the focus.
 * @param {number} params.count The number of items.
 * @returns {number | null} The index of the item to focus, or `null` for another key or no items.
 */
export function getNextMenuIndex({ key, index, count }) {
  if (!Number.isInteger(count) || count < 1) return null;
  const current = Number.isInteger(index) && index >= 0 ? index : -1;
  switch (key) {
    case MENU_KEYS.previous:
      return current < 0 ? count - 1 : (current - 1 + count) % count;
    case MENU_KEYS.next:
      return (current + 1) % count;
    case MENU_KEYS.first:
      return 0;
    case MENU_KEYS.last:
      return count - 1;
    default:
      return null;
  }
}

/**
 * Tells whether a value is a text with more than spaces.
 *
 * @param {unknown} value The value.
 * @returns {boolean} Whether it is a string with a character other than a space.
 */
function isFilledText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/**
 * Names the button of the account menu: the pseudo shown, so that a voice command finds it, then
 * what it opens.
 *
 * @param {unknown} name The name of the account, from `getDisplayName`.
 * @returns {string} Such as `Issoufi, menu du compte`, or `Menu du compte` without a name.
 */
export function getMenuLabel(name) {
  const hasName = typeof name === 'string' && name !== '';
  const menu = ACCOUNT_ENTRY_TEXTS.menu;
  return hasName ? `${name}, ${menu.toLocaleLowerCase('fr')}` : menu;
}
