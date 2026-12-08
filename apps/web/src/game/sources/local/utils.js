import { GAME_OUTCOMES } from '../../constants.js';
import { SIDE_LABELS } from '../../labels/constants.js';
import { fillText, getLabel, getPieceLabel } from '../../labels/utils.js';
import { LOCAL_DRAW_TEXTS, LOCAL_TEXTS, PLIES_PER_TURN } from './constants.js';

/**
 * Writes the result of a finished local game for its end of game card: the winner of a
 * checkmate, or the draw and its reason.
 *
 * @param {import('../../types.js').GameView} view The game.
 * @returns {import('../../types.js').GameEnding | null} The result, or `null` while the game goes
 *   on.
 * @example
 * // After the fool's mate:
 * getLocalEnding(view);
 * // { title: 'Les noirs gagnent', subtitle: 'Échec et mat en 2 coups.', isWin: true }
 */
export function getLocalEnding(view) {
  if (!view.isOver) return null;
  const { outcome, color, winner, drawReason } = view.outcome;
  if (outcome === GAME_OUTCOMES.checkmate) {
    const count = String(Math.ceil(view.moves.length / PLIES_PER_TURN));
    return {
      title: fillText({ text: LOCAL_TEXTS.winner, values: { side: SIDE_LABELS[winner] } }),
      subtitle: fillText({ text: LOCAL_TEXTS.checkmate, values: { count } }),
      isWin: true,
    };
  }
  if (outcome === GAME_OUTCOMES.stalemate) {
    return {
      title: LOCAL_TEXTS.stalemateTitle,
      subtitle: fillText({ text: LOCAL_TEXTS.stalemate, values: { side: SIDE_LABELS[color] } }),
      isWin: false,
    };
  }
  const subtitle = getLabel({ labels: LOCAL_DRAW_TEXTS, key: drawReason }) ?? '';
  return { title: LOCAL_TEXTS.drawTitle, subtitle, isWin: false };
}

/**
 * Writes what the side panel of a local game says: the side to play, and whether its king is in
 * check or else whether the other side has just taken a piece, in the third person, since two
 * players share the screen (deviation #308); once the game is over, its result.
 *
 * @param {object} params
 * @param {import('../../types.js').GameView} params.view The game.
 * @param {import('../../types.js').GameEnding | null} params.ending Its result, if it is over.
 * @returns {import('../../types.js').GameStatus} The status.
 * @example
 * getLocalStatus({ view, ending: null }); // { title: 'Aux blancs de jouer', detail: null }
 */
export function getLocalStatus({ view, ending }) {
  if (ending) return { title: ending.title, detail: null };
  const { turn, outcome, lastMove } = view;
  const title = fillText({ text: LOCAL_TEXTS.turn, values: { side: SIDE_LABELS[turn] } });
  if (outcome.isCheck) {
    const king = getPieceLabel({ type: 'king', color: turn });
    return { title, detail: fillText({ text: LOCAL_TEXTS.check, values: { king } }) };
  }
  if (!lastMove?.captured) return { title, detail: null };
  const side = SIDE_LABELS[lastMove.piece.color];
  const detail = fillText({ text: LOCAL_TEXTS.capture, values: { side, square: lastMove.to } });
  return { title, detail };
}
