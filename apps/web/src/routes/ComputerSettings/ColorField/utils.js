import { isColor } from '@chess/rules';
import { COLOR_CHOICES, DEFAULT_COLOR_CHOICE } from '../constants.js';

/**
 * Finds the place of a choice of color in the order of the artboard.
 *
 * @param {unknown} choice The id of the choice, such as `'random'`.
 * @returns {number} Its index in `COLOR_CHOICES`, or the one of the default choice for a value
 *   that is no choice.
 * @example
 * getColorChoiceIndex('black'); // 2
 */
export function getColorChoiceIndex(choice) {
  const index = COLOR_CHOICES.findIndex(({ id }) => id === choice);
  if (index >= 0) return index;
  return COLOR_CHOICES.findIndex(({ id }) => id === DEFAULT_COLOR_CHOICE);
}

/**
 * Builds the classes of the king that draws a color, in the colors of the pieces of that side.
 *
 * @param {unknown} color The id of a choice of color.
 * @returns {string} The classes of the king of that side, or `''` for the choice left to chance,
 *   which shows no king.
 * @example
 * getKingClassName('white'); // 'color-field__king ec-piece ec-piece--white'
 */
export function getKingClassName(color) {
  if (!isColor(color)) return '';
  return `color-field__king ec-piece ec-piece--${color}`;
}
