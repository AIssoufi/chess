import { isColor } from '@chess/rules';
import { isComputerLevel } from '../../game/levels/utils.js';

/**
 * @typedef {object} ComputerGameSettings
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player.
 */

/**
 * Reads the settings of a game against the computer from the state of the history, which the
 * settings screen fills and a reload keeps.
 *
 * @param {unknown} state The state of the location.
 * @returns {ComputerGameSettings | null} The level and the side of the player, or `null` when the
 *   state holds no such settings: a direct visit, or a value that the history kept from another
 *   version of the app.
 * @example
 * readComputerGameSettings({ level: 6, playerColor: 'black' }); // { level: 6, playerColor: 'black' }
 * readComputerGameSettings(null); // null
 */
export function readComputerGameSettings(state) {
  const { level, playerColor } = typeof state === 'object' && state !== null ? state : {};
  const areSettings = isComputerLevel(level) && isColor(playerColor);
  return areSettings ? { level, playerColor } : null;
}
