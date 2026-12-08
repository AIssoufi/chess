import { GAME_OUTCOMES } from '../constants.js';
import { SIDE_LABELS } from '../labels/constants.js';
import { fillText, getLabel } from '../labels/utils.js';
import { DRAW_ENDING_TEXTS, DRAW_REASON_TEXTS, PLIES_PER_TURN } from './constants.js';

/**
 * Counts the turns of a game, a move of white and the reply of black making one, as the end of
 * game card counts the moves of a checkmate.
 *
 * @param {readonly unknown[]} moves The moves played.
 * @returns {number} The number of turns, the last one counted even without its reply.
 * @example
 * countTurns(['f2f3', 'e7e5', 'g2g4', 'd8h4']); // 2
 * countTurns(['e2e4']); // 1
 */
export function countTurns(moves) {
  return Math.ceil(moves.length / PLIES_PER_TURN);
}

/**
 * Writes the result of a game that ended without a winner, for its end of game card: the
 * stalemate, with the side that cannot move, or the draw and its reason.
 *
 * @param {import('../types.js').GameView} view The game, over and not won.
 * @returns {import('../types.js').GameEnding} The result, with an empty subtitle for a reason it
 *   does not know.
 * @example
 * // After a stalemate of black:
 * getDrawEnding(view);
 * // { title: 'Pat', subtitle: 'Les noirs n’ont plus de coup légal et ne sont pas en échec.', isWin: false }
 */
export function getDrawEnding(view) {
  const { outcome, color, drawReason } = view.outcome;
  if (outcome === GAME_OUTCOMES.stalemate) {
    const side = SIDE_LABELS[color];
    return {
      title: DRAW_ENDING_TEXTS.stalemateTitle,
      subtitle: fillText({ text: DRAW_ENDING_TEXTS.stalemate, values: { side } }),
      isWin: false,
    };
  }
  const subtitle = getLabel({ labels: DRAW_REASON_TEXTS, key: drawReason }) ?? '';
  return { title: DRAW_ENDING_TEXTS.drawTitle, subtitle, isWin: false };
}
