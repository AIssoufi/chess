import { isColor } from '@chess/rules';
import { DEFAULT_COMPUTER_LEVEL } from '../../game/levels/constants.js';
import { isComputerLevel } from '../../game/levels/utils.js';
import { DEFAULT_PLAYER_COLOR } from './constants.js';

/**
 * @typedef {object} ComputerGameSettings
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player.
 */

/**
 * Reads the settings of a game against the computer from the state of the history, which the
 * settings screen fills. A direct visit, or a value that the history kept from another version of
 * the app, falls back on level 4 and white.
 *
 * @param {unknown} state The state of the location.
 * @returns {ComputerGameSettings} The level and the side of the player.
 * @example
 * readComputerGameSettings({ level: 6, playerColor: 'black' }); // { level: 6, playerColor: 'black' }
 * readComputerGameSettings(null); // { level: 4, playerColor: 'white' }
 */
export function readComputerGameSettings(state) {
  const { level, playerColor } = typeof state === 'object' && state !== null ? state : {};
  return {
    level: isComputerLevel(level) ? level : DEFAULT_COMPUTER_LEVEL,
    playerColor: isColor(playerColor) ? playerColor : DEFAULT_PLAYER_COLOR,
  };
}
