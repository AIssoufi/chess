import { CHOICE_KEYS } from './constants.js';

/**
 * @typedef {object} ChoiceIndexParams
 * @property {unknown} [index] The index of the option chosen now.
 * @property {unknown} [count] The number of options.
 */

/**
 * @typedef {object} NextChoiceIndexParams
 * @property {unknown} [key] The `key` of the keyboard event, such as `'ArrowRight'`.
 * @property {unknown} [index] The index of the option chosen now.
 * @property {unknown} [count] The number of options.
 */

/**
 * Tells which option of a radio group takes the focus: the chosen one, or the first one when no
 * option is chosen, so that the group always keeps one stop in the tab order.
 *
 * @param {ChoiceIndexParams | null} [params]
 * @returns {number} The index of that option, `0` when the index is not one of an option.
 */
export function getFocusableChoiceIndex(params) {
  const { index, count } = params ?? {};
  const isOptionIndex = Number.isInteger(index) && index >= 0 && index < count;
  return isOptionIndex ? index : 0;
}

/**
 * Gives the option that a key chooses in a radio group, from the one chosen now.
 *
 * @param {NextChoiceIndexParams | null} [params]
 * @returns {number | null} The index of the option to choose, or `null` for a key that chooses
 *   none or a group without options.
 * @example
 * getNextChoiceIndex({ key: 'ArrowRight', index: 4, count: 5 }); // 0
 * getNextChoiceIndex({ key: 'End', index: 1, count: 5 }); // 4
 * getNextChoiceIndex({ key: 'a', index: 1, count: 5 }); // null
 */
export function getNextChoiceIndex(params) {
  const { key, index, count } = params ?? {};
  const hasOptions = Number.isInteger(count) && count > 0;
  if (!hasOptions) return null;

  const currentIndex = getFocusableChoiceIndex({ index, count });
  if (CHOICE_KEYS.next.includes(key)) return (currentIndex + 1) % count;
  if (CHOICE_KEYS.previous.includes(key)) return (currentIndex - 1 + count) % count;
  if (key === CHOICE_KEYS.first) return 0;
  if (key === CHOICE_KEYS.last) return count - 1;
  return null;
}
