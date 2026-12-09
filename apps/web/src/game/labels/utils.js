import { getOpponent } from '@chess/rules';
import { GAME_OUTCOMES } from '../constants.js';
import { PLIES_PER_TURN } from '../endings/constants.js';
import {
  ANNOUNCEMENT_TEXTS,
  CHECK_LABEL,
  DRAW_REASON_LABELS,
  EMPTY_SQUARE_LABEL,
  LABEL_SEPARATOR,
  MOVE_PART_SEPARATOR,
  PIECE_LABELS,
  PIECE_TYPE_LABELS,
  PLACEHOLDER_PATTERN,
  POSSIBLE_MOVE_LABEL,
  SELECTED_LABEL,
  SENTENCE_END,
  SENTENCE_SEPARATOR,
  SIDE_LABELS,
  SPECIAL_MOVE_LABELS,
} from './constants.js';

/**
 * Reads a label of a table by its key, without reaching the prototype of the table.
 *
 * @param {object} params
 * @param {Readonly<Record<string, string>>} params.labels The table of labels.
 * @param {unknown} params.key The key, such as a color or a piece type.
 * @returns {string | null} The label, or `null` for a key the table does not hold.
 * @example
 * getLabel({ labels: SIDE_LABELS, key: 'white' }); // 'blancs'
 * getLabel({ labels: SIDE_LABELS, key: 'toString' }); // null
 */
export function getLabel({ labels, key }) {
  const isOwnKey = typeof key === 'string' && Object.hasOwn(labels, key);
  return isOwnKey ? labels[key] : null;
}

/**
 * Replaces each `{name}` placeholder of a text by its value.
 *
 * @param {object} params
 * @param {string} params.text The text, such as `'Aux {side} de jouer.'`.
 * @param {Record<string, string>} params.values The value of each placeholder.
 * @returns {string} The text with its placeholders replaced.
 * @example
 * fillText({ text: 'Aux {side} de jouer.', values: { side: 'noirs' } }); // 'Aux noirs de jouer.'
 */
export function fillText({ text, values }) {
  return text.replace(PLACEHOLDER_PATTERN, (_, name) => values[name]);
}

/**
 * Names a piece with its color, as screen readers read it.
 *
 * @param {{ type?: string, color?: string } | null | undefined} piece The piece.
 * @returns {string | null} The name, such as `'cavalier blanc'`, or `null` for a missing piece,
 *   an unknown type or an unknown color.
 * @example
 * getPieceLabel({ type: 'queen', color: 'black' }); // 'dame noire'
 */
export function getPieceLabel(piece) {
  const colorLabels = PIECE_LABELS[piece?.type];
  return colorLabels ? getLabel({ labels: colorLabels, key: piece.color }) : null;
}

/**
 * Names a square of the board as screen readers read it: the square, its piece or `vide`, then
 * whether its piece is selected, the selected piece can move there, or its king is in check.
 *
 * @param {object} params
 * @param {string} params.square The square, such as `'e4'`.
 * @param {{ type: string, color: string } | null} [params.piece] The piece on the square.
 * @param {boolean} [params.isSelected] Whether the piece of the square is selected.
 * @param {boolean} [params.isTarget] Whether the selected piece can move to the square.
 * @param {boolean} [params.isCheck] Whether the square holds a king in check.
 * @returns {string} The name, such as `'e4, cavalier blanc, coup possible'`.
 * @example
 * getSquareLabel({ square: 'e4' }); // 'e4, vide'
 * getSquareLabel({ square: 'e1', piece: { type: 'king', color: 'white' }, isCheck: true });
 * // 'e1, roi blanc, en échec'
 */
export function getSquareLabel({ square, piece, isSelected, isTarget, isCheck }) {
  const parts = [square, getPieceLabel(piece) ?? EMPTY_SQUARE_LABEL];
  if (isSelected) parts.push(SELECTED_LABEL);
  if (isTarget) parts.push(POSSIBLE_MOVE_LABEL);
  if (isCheck) parts.push(CHECK_LABEL);
  return parts.join(LABEL_SEPARATOR);
}

/**
 * @typedef {object} DescribeMoveParams
 * @property {import('../types.js').PlayedMove} move The move.
 * @property {string} [text] The start of the sentence, whose `{piece}`, `{from}` and `{to}` name
 *   the move; `ANNOUNCEMENT_TEXTS.lastMove` by default.
 * @property {Readonly<Record<string, string>>} [values] The other values of its placeholders.
 */

/**
 * Describes a move in one sentence, such as `Dernier coup : pion blanc de e2 à e4.`.
 *
 * @param {DescribeMoveParams} params
 * @returns {string} The sentence, with the piece taken, the special move and the promotion.
 */
function describeMove({ move, text = ANNOUNCEMENT_TEXTS.lastMove, values = {} }) {
  const { from, to, piece, captured, specialMove, promotion } = move;
  const parts = [fillText({ text, values: { ...values, piece: getPieceLabel(piece), from, to } })];
  if (captured) {
    parts.push(
      fillText({ text: ANNOUNCEMENT_TEXTS.capture, values: { piece: getPieceLabel(captured) } })
    );
  }
  const specialMoveLabel = getLabel({ labels: SPECIAL_MOVE_LABELS, key: specialMove });
  if (specialMoveLabel) parts.push(specialMoveLabel);
  const promotionLabel = getLabel({ labels: PIECE_TYPE_LABELS, key: promotion });
  if (promotionLabel) {
    parts.push(fillText({ text: ANNOUNCEMENT_TEXTS.promotion, values: { type: promotionLabel } }));
  }
  return parts.join(MOVE_PART_SEPARATOR) + SENTENCE_END;
}

/**
 * Describes what a position leaves the side to play in: the end of the game, or that side and
 * whether its king is in check.
 *
 * @param {import('../view/utils.js').GameOutcome} outcome The outcome of the position.
 * @returns {string[]} The sentences.
 */
function describeOutcome({ outcome, color, winner, isCheck, drawReason }) {
  const side = SIDE_LABELS[color];
  const check = fillText({ text: ANNOUNCEMENT_TEXTS.check, values: { side } });
  if (outcome === GAME_OUTCOMES.checkmate) {
    return [
      fillText({ text: ANNOUNCEMENT_TEXTS.checkmate, values: { side: SIDE_LABELS[winner] } }),
    ];
  }
  if (outcome === GAME_OUTCOMES.resignation) {
    const loser = SIDE_LABELS[getOpponent(winner)];
    const values = { side: loser, winner: SIDE_LABELS[winner] };
    return [fillText({ text: ANNOUNCEMENT_TEXTS.resignation, values })];
  }
  if (outcome === GAME_OUTCOMES.stalemate) return [ANNOUNCEMENT_TEXTS.stalemate];
  if (outcome === GAME_OUTCOMES.draw) {
    const reason = getLabel({ labels: DRAW_REASON_LABELS, key: drawReason });
    const draw = fillText({ text: ANNOUNCEMENT_TEXTS.draw, values: { reason } });
    return isCheck ? [check, draw] : [draw];
  }
  const turn = fillText({ text: ANNOUNCEMENT_TEXTS.turn, values: { side } });
  return isCheck ? [check, turn] : [turn];
}

/**
 * Writes what screen readers announce after each move, as the current page does: the move, then
 * the end of the game, or the side to play and whether it is in check.
 *
 * @param {object} params
 * @param {import('../view/utils.js').PlayedMove | null} params.lastMove The last move, `null`
 *   before the first one.
 * @param {import('../view/utils.js').GameOutcome} params.outcome What the position leaves the side
 *   to play in.
 * @returns {string} The announcement.
 * @example
 * getAnnouncement({ lastMove: null, outcome: { outcome: 'ongoing', color: 'white' } });
 * // 'Aux blancs de jouer.'
 */
export function getAnnouncement({ lastMove, outcome }) {
  const sentences = lastMove ? [describeMove({ move: lastMove })] : [];
  sentences.push(...describeOutcome(outcome));
  return sentences.join(SENTENCE_SEPARATOR);
}

/**
 * Writes what screen readers announce when the players review a position of the game: the
 * number and the side of the move shown, the move itself, and whether it checks the king of the
 * other side, so that the position is not taken for the current one.
 *
 * @param {object} params
 * @param {import('../types.js').PlayedMove | null} params.lastMove The move shown, the last one
 *   of the position.
 * @param {import('../types.js').GameOutcome} params.outcome What the position leaves the side to
 *   play in.
 * @returns {string} The announcement, empty without a move.
 * @example
 * getReviewAnnouncement(readReviewView({ moves, ply: 2 }));
 * // 'Position après le coup 1 des noirs : pion noir de e7 à e5.'
 */
export function getReviewAnnouncement({ lastMove, outcome }) {
  if (!lastMove) return '';
  const values = {
    number: String(Math.ceil(lastMove.ply / PLIES_PER_TURN)),
    side: SIDE_LABELS[lastMove.piece.color],
  };
  const sentences = [
    describeMove({ move: lastMove, text: ANNOUNCEMENT_TEXTS.reviewedMove, values }),
  ];
  if (outcome?.isCheck) {
    const side = SIDE_LABELS[outcome.color];
    sentences.push(fillText({ text: ANNOUNCEMENT_TEXTS.check, values: { side } }));
  }
  return sentences.join(SENTENCE_SEPARATOR);
}
