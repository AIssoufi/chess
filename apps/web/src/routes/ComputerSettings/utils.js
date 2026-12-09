import { isColor } from '@chess/rules';
import { WHITE_CHANCE } from './constants.js';

/**
 * @typedef {object} ResolvePlayerColorParams
 * @property {unknown} choice The choice of the player: `'white'`, `'black'`, or any other value,
 *   such as `'random'`, which leaves the color to chance.
 * @property {() => number} [random] Draws a number from 0 to 1, `Math.random` by default.
 */

/**
 * Gives the color the player takes against the computer.
 *
 * @param {ResolvePlayerColorParams} params
 * @returns {'white' | 'black'} The chosen color, or one drawn by chance for any other choice.
 * @example
 * resolvePlayerColor({ choice: 'black' }); // 'black'
 * resolvePlayerColor({ choice: 'random', random: () => 0.2 }); // 'white'
 */
export function resolvePlayerColor({ choice, random = Math.random } = {}) {
  if (isColor(choice)) return choice;
  const isWhiteDrawn = random() < WHITE_CHANCE;
  return isWhiteDrawn ? 'white' : 'black';
}
