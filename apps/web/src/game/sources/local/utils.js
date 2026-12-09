import { getOpponent } from '@chess/rules';
import { GAME_OUTCOMES } from '../../constants.js';
import {
  countTurns,
  formatResignationMove,
  getDrawEnding,
  hasWinner,
} from '../../endings/utils.js';
import { SIDE_LABELS } from '../../labels/constants.js';
import { fillText, getPieceLabel } from '../../labels/utils.js';
import { LOCAL_TEXTS } from './constants.js';

/**
 * Writes how a local game was won, for its end of game card: the checkmate and its count of
 * moves, or the side that resigned and the move it gave up on.
 *
 * @param {import('../../types.js').GameView} view The game, won by a side.
 * @returns {string} The subtitle of the card.
 */
function describeWin(view) {
  const { outcome, winner } = view.outcome;
  if (outcome === GAME_OUTCOMES.checkmate) {
    const count = String(countTurns(view.moves));
    return fillText({ text: LOCAL_TEXTS.checkmate, values: { count } });
  }
  const side = SIDE_LABELS[getOpponent(winner)];
  const move = formatResignationMove(view.moves);
  return fillText({ text: LOCAL_TEXTS.resignation, values: { side, move } });
}

/**
 * Writes the result of a finished local game for its end of game card: the winner of a
 * checkmate or of a resignation, or the draw and its reason.
 *
 * @param {import('../../types.js').GameView} view The game.
 * @returns {import('../../types.js').GameEnding | null} The result, or `null` while the game goes
 *   on.
 * @example
 * // After the fool's mate:
 * getLocalEnding(view);
 * // { title: 'Les noirs gagnent', subtitle: 'Échec et mat en 2 coups.', isWin: true }
 * // After white resigned instead of its 27th move:
 * // { title: 'Les noirs gagnent', subtitle: 'Les blancs abandonnent au 27e coup.', isWin: true }
 */
export function getLocalEnding(view) {
  if (!view.isOver) return null;
  if (!hasWinner(view)) return getDrawEnding(view);
  const side = SIDE_LABELS[view.outcome.winner];
  return {
    title: fillText({ text: LOCAL_TEXTS.winner, values: { side } }),
    subtitle: describeWin(view),
    isWin: true,
  };
}

/**
 * Writes what the modal that confirms a resignation says in a local game: the side to play gives
 * up, since both players share the screen, and the other side wins.
 *
 * @param {import('../../types.js').GameView} view The game.
 * @returns {string} The sentence.
 * @example
 * // Black to play:
 * getLocalResignationText(view); // 'Les noirs abandonnent et les blancs gagnent la partie.'
 */
export function getLocalResignationText(view) {
  const side = SIDE_LABELS[view.turn];
  const winner = SIDE_LABELS[getOpponent(view.turn)];
  return fillText({ text: LOCAL_TEXTS.resignationNotice, values: { side, winner } });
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
