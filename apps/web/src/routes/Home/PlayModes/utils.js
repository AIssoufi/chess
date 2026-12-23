import { ROUTE_PATHS } from '../../constants.js';
import { COMPUTER_MODE_ID } from './constants.js';

/**
 * Has the button of the game against the computer open the game in progress, rather than the
 * settings of a new one; any other way to play stays as it is.
 *
 * @param {import('./constants.js').PlayMode} mode The way to play.
 * @returns {import('./constants.js').PlayMode} The way to play, its button changed if need be.
 */
export function resumeComputerGame(mode) {
  if (mode.id !== COMPUTER_MODE_ID) return mode;
  return { ...mode, action: { ...mode.action, to: ROUTE_PATHS.computerGame } };
}
