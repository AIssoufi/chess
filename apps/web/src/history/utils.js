import { AGREED_DRAW_REASON, GAME_OUTCOMES } from '../game/constants.js';
import { getUciMoves } from '../game/moves/utils.js';
import { CHOSEN_ENDINGS } from './constants.js';

/**
 * Tells which ending the players of a finished game chose.
 *
 * @param {import('../game/types.js').GameOutcome} outcome The outcome of the game.
 * @returns {string | null} One of `CHOSEN_ENDINGS`, `null` when the last position ended the game.
 * @example
 * getChosenEnding({ outcome: 'draw', drawReason: 'agreement' }); // 'agreement'
 * getChosenEnding({ outcome: 'checkmate', drawReason: null }); // null
 */
export function getChosenEnding({ outcome, drawReason }) {
  if (outcome === GAME_OUTCOMES.resignation) return CHOSEN_ENDINGS.resignation;
  if (drawReason === AGREED_DRAW_REASON) return CHOSEN_ENDINGS.agreement;
  return null;
}

/**
 * @typedef {object} FinishedGameParams
 * @property {string} id The id of the game.
 * @property {string} mode One of `GAME_MODES`.
 * @property {import('../game/types.js').GameView} view The game at its end.
 * @property {number | null} [level] The level of the computer, `null` by default, on one screen.
 * @property {import('../game/types.js').Color | null} [playerColor] The side of the player against
 *   the computer, `null` by default.
 */

/**
 * Describes a finished game as the API receives it: the moves and what they do not say. The API
 * works the result out itself.
 *
 * @param {FinishedGameParams} params
 * @returns {import('./api.js').FinishedGame} The game to send.
 */
export function toFinishedGame({ id, mode, view, level = null, playerColor = null }) {
  return {
    id,
    mode,
    moves: getUciMoves(view.moves),
    ending: getChosenEnding(view.outcome),
    level,
    playerColor,
  };
}
